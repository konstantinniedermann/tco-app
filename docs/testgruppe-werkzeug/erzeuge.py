"""Erzeugt aus der Einsatzliste in docs/testgruppe.md die Rollenbücher
(docs/testgruppe-rollenbuecher.md) und das Formular-Skript (docs/testgruppe-formular.gs) und
prüft dabei die Regeln des Drehbuchs (Rollen, Zeiten, Nummern, Schritte pro Rolle und Akt, keine
Personennamen). Werkzeug ausserhalb der App, nur Python-Standardbibliothek.

Aufruf im Repo-Ordner: python3 docs/testgruppe-werkzeug/erzeuge.py . [Ordner für die Druckvorlagen]
Nach einer Änderung der Einsatzliste neu laufen lassen; nie die erzeugten Dateien von Hand ändern.
Mit Ordner entsteht zusätzlich pro Rollenbuch eine HTML-Druckvorlage (für die PDFs zum Versand,
nur nach intern/, siehe docs/testgruppe.md#rollenbücher-verschicken)."""
import html
import json
import re
import sys
from pathlib import Path

W = Path(sys.argv[1])
TG = (W / 'docs/testgruppe.md').read_text()
# Daten des Laufs aus dem Abschnitt Kalender; fehlen sie, bleibt der Platzhalter stehen
m_daten = re.search(r'^Daten des Laufs: (.+)$', TG, re.M)
KALENDER = m_daten.group(1).strip().rstrip('.') if m_daten else '[Kalender]'
# Datum je Akt aus derselben Zeile, z. B. {1: 'So 6.12.'}
DATUM = {int(a): d.strip() for a, d in re.findall(r'Akt (\d) ([^·]+)', KALENDER)}

ROLLE = {
    'MV': 'Mitgliederverwaltung', 'CM': 'CM-Leitung', 'DS': 'Doppel-Sucher', 'P': 'Partner',
    'S': 'Spätzünder (Sepp Spät)',
}
REIHENFOLGE = ['MV', 'CM', 'DS', 'P', 'S']
# Ein Rollenbuch pro Person: Die CM-Leitung spielt auf dem zweiten Handy auch Sepp Spät.
BUECHER = [('Mitgliederverwaltung', ['MV']), ('CM-Leitung (+ Sepp Spät)', ['CM', 'S']),
           ('Doppel-Sucher', ['DS']), ('Partner', ['P'])]
NUR_AKT_0 = {'R'}  # die Regie hat Einsätze nur in Akt 0 und kein Rollenbuch
ZEITEN = {'Akt-Beginn': '', 'morgens': 'morgens', 'ab 18 Uhr': 'ab 18 Uhr'}
MAX_SCHRITTE = 16
LETZTER_AKT = 6
# Namen der früheren erfundenen Personas: Echte Namen stehen nie im Repo, alte Personas nicht mehr.
GESPERRT = ['Corinne', 'Markus', 'Daniela', 'Pascal', 'Zora', 'Stefan', 'Olga', 'Erika', 'Rolf']

# Gerät je Rolle aus der Rollentabelle
gerate = {}
for zeile in TG.split('## Rollen\n')[1].split('###')[0].splitlines():
    teile = [t.strip() for t in zeile.strip().strip('|').split('|')]
    if len(teile) == 4 and teile[0] in ROLLE:
        gerate[teile[0]] = teile[3]

# Einsatzliste lesen
liste = TG.split('## Einsatzliste')[1].split('## Abdeckung')[0]
akte = re.split(r'\n### Akt (\d) – ([^\n]+)\n', liste)
einsaetze = []
zusatz = {}  # (kürzel, akt) -> [schritte]
titel = {}
for i in range(1, len(akte), 3):
    akt, name, body = int(akte[i]), akte[i + 1].strip(), akte[i + 2]
    titel[akt] = name
    zeilen = body.splitlines()
    kopf = None
    for idx, zeile in enumerate(zeilen):
        if zeile.startswith('Zusatz '):
            text = zeile
            for f in zeilen[idx + 1:]:
                if not f.strip():
                    break
                text += ' ' + f.strip()
            m = re.match(r'Zusatz (\w+) \(freiwillig[^)]*\): (.*)', text)
            schritte = [s.strip().rstrip('.') for s in m.group(2).split(' · ')]
            zusatz[(m.group(1), akt)] = [s[0].upper() + s[1:] for s in schritte]
            continue
        if not zeile.startswith('|'):
            continue
        teile = [t.strip() for t in zeile.strip().strip('|').split('|')]
        if teile[0] == 'Nr':
            kopf = teile
            continue
        if set(teile[0]) <= set('-'):
            continue
        e = dict(zip(kopf, teile))
        e['akt'] = akt
        einsaetze.append(e)

fehler = []


def nrkey(n):
    a, b = n.split('.')
    return (int(a), int(b))


gesehen = set()
for e in einsaetze:
    nr = e['Nr']
    if nr in gesehen:
        fehler.append(f'{nr}: Nummer doppelt')
    if not nr.startswith(f"{e['akt']}."):
        fehler.append(f'{nr}: Nummer passt nicht zu Akt {e["akt"]}')
    e['liste'] = [x.strip()[0].upper() + x.strip()[1:] for x in e['Schritte'].split(' · ')]
    r = e['Rolle']
    e['wer'] = REIHENFOLGE if r == 'alle' else [x.strip() for x in r.split(',')]
    for w in e['wer']:
        if w not in ROLLE and not (w in NUR_AKT_0 and e['akt'] == 0):
            fehler.append(f'{nr}: unbekannte Rolle {w}')
    zeit = e['Zeit']
    m = re.fullmatch(r'nach (0\.\d+)', zeit)
    if m:
        if e['akt'] != 0 or m.group(1) not in gesehen:
            fehler.append(f'{nr}: «{zeit}» nur in Akt 0 und auf einen früheren Einsatz')
    elif zeit not in ZEITEN:
        fehler.append(f'{nr}: unbekannte Zeit «{zeit}»')
    for name in GESPERRT:
        if re.search(rf'\b{name}\b', e['Schritte']):
            fehler.append(f'{nr}: Personenname «{name}» in den Schritten')
    gesehen.add(nr)  # erst jetzt: «nach 0.N» darf nicht auf sich selbst zeigen

# Schritte je Rolle und Akt
schritte = {}  # kürzel -> akt -> [(nr, text)]
for e in einsaetze:
    for w in e['wer']:
        if w in ROLLE:
            schritte.setdefault(w, {}).setdefault(e['akt'], []).extend((e['Nr'], s) for s in e['liste'])
for w, akte_w in schritte.items():
    for akt, l in akte_w.items():
        if len(l) > MAX_SCHRITTE:
            fehler.append(f'{w} Akt {akt}: {len(l)} Schritte (höchstens {MAX_SCHRITTE})')

if fehler:
    print('\n'.join(fehler))
    sys.exit(1)


def zeit_text(e):
    m = re.fullmatch(r'nach (0\.\d+)', e['Zeit'])
    return 'wenn die Regie Bescheid gibt' if m else ZEITEN[e['Zeit']]


def ist_pc(text):
    return text.startswith('PC: ')


def schritt(text):
    """«Schritt → Erklärung» in (Schritt, Erklärung oder ''), ohne die Marke «PC: »."""
    text = text[4:] if ist_pc(text) else text
    text = text[:1].upper() + text[1:]
    teil, _, erkl = text.partition(' → ')
    return teil.strip(), (erkl.strip()[:1].upper() + erkl.strip()[1:]) if erkl else ''


def ist_schlussformular(e):
    return 'ganze Woche' in e['Schritte']


if sum(1 for e in einsaetze if ist_schlussformular(e)) != 1:
    print('Einsatzliste: genau ein Einsatz muss «Formular für die ganze Woche» enthalten')
    sys.exit(1)


def buch(rollen):
    """Ein Rollenbuch als Liste von Tagen: (Überschrift, [(Etikett oder '', [(Schritt, Erklärung)])]).
    Ohne Einsatz-Nummern und Gerät; nur Sepp, die Zeit, der Zusatz und bei den Admins der Hinweis
    auf den PC stehen als Etikett."""
    tage = []
    for akt in range(0, LETZTER_AKT + 1):
        bloecke = []  # (Reihenfolge, Etikett, Schritte)
        schon = set()
        for w in rollen:
            for e in [e for e in einsaetze if e['akt'] == akt and w in e['wer']]:
                schluss = ist_schlussformular(e)
                if e['Nr'] in schon and schluss:  # das Formular steht schon beim eigenen Teil
                    continue
                z = zeit_text(e)
                reihe = 4 if schluss else 0 if e['Zeit'] == 'morgens' else 2 if e['Zeit'] == 'ab 18 Uhr' else 1
                # Teilstücke: in gemischten Einsätzen die mit «PC: » markierten Schritte für sich
                stuecke = []
                for x in e['liste']:
                    pc = w in ('MV', 'CM') and (e.get('Wo') == 'PC' or ist_pc(x))
                    if stuecke and stuecke[-1][0] == pc:
                        stuecke[-1][1].append(schritt(x))
                    else:
                        stuecke.append((pc, [schritt(x)]))
                for pc, liste in stuecke:
                    teile = (['Als Sepp, 2. Handy'] if w == 'S' else []) + (['Verwaltung am besten am PC'] if pc else [])
                    teile += [z] if z else []
                    if schluss and rollen == ['CM', 'S']:
                        liste = [(liste[0][0], 'Zweimal: einmal als CM-Leitung, einmal als Sepp')]
                    if e['Nr'] in schon and len(liste) > 2:  # derselbe lange Einsatz für beide Rollen
                        liste = [(f'Die gleichen Schritte wie oben ab «{liste[0][0]}»', '')]
                    etikett = ' · '.join(teile)
                    bloecke.append((reihe, etikett[:1].upper() + etikett[1:], liste))
                schon.add(e['Nr'])
            if (w, akt) in zusatz:
                bloecke.append((3, ('Als Sepp · ' if w == 'S' else '') + 'Zusatz, freiwillig',
                                [schritt(x) for x in zusatz[(w, akt)]]))
        # Reihenfolge im Tag: morgens, ab Akt-Beginn, ab 18 Uhr, der freiwillige Zusatz, zuletzt das Schlussformular
        bloecke.sort(key=lambda b: b[0])
        # Bei den Admins: Schritte als Mitglied von Verwaltung und Sepp unterscheiden
        if ('MV' in rollen or 'CM' in rollen) and any(e for _, e, _ in bloecke):
            bloecke = [(r, e or 'Als Mitglied', l) for r, e, l in bloecke]
        # Aufeinanderfolgende Blöcke mit gleichem Etikett zusammenlegen
        tag = []
        for _, etikett, liste in bloecke:
            if tag and tag[-1][0] == etikett:
                tag[-1] = (etikett, tag[-1][1] + liste)
            else:
                tag.append((etikett, liste))
        if tag:
            tage.append((f'{DATUM.get(akt, f"Tag {akt}")} · Akt {akt} – {titel[akt]}', tag))
    return tage


WICHTIG = ('Halte dich an die Akte und arbeite nicht vor. Ein Akt beginnt erst, wenn die Regie im Chat '
           '«Akt N freigegeben» schreibt.')


def kopf(rollen):
    """Einleitungssatz und die Regeln als (Stichwort, Text)."""
    if rollen == ['CM', 'S']:
        satz = ('Du spielst dich selbst als **CM-Leitung**, auf dem zweiten Handy zusätzlich **Sepp Spät** '
                '(erfunden: Herr, Jahrgang 1958, R9; seine Mails kommen an deine zweite Adresse).')
    else:
        satz = f'Du spielst dich selbst als **{ROLLE[rollen[0]]}**.'
    return satz, [('Fertig?', '«Akt erledigt» in den Chat.'),
                  ('Kommst du nicht weiter?', 'Zuerst «Hilfe» in MyTCO (Fusszeile), dann im Chat fragen, '
                   'mit Tag und Schritt.')]


out = ['[← Übersicht](index.md)', '', '# Rollenbücher der Testgruppe', '',
       'Ein Rollenbuch pro Person für den [Probelauf](testgruppe.md): nur ihre Schritte, nach Datum.',
       'Erzeugt aus der [Einsatzliste](testgruppe.md#einsatzliste) mit',
       '`python3 docs/testgruppe-werkzeug/erzeuge.py .` (nicht von Hand ändern); die Schritte stehen',
       'wörtlich so im [Formular](testgruppe.md#formular). Versand als PDF:',
       '[Rollenbücher verschicken](testgruppe.md#rollenbücher-verschicken).', '']
druck = {}
for name, rollen in BUECHER:
    satz, regeln = kopf(rollen)
    tage = buch(rollen)
    out += [f'## Rollenbuch {name}', '', satz, '', f'> **Wichtig:** {WICHTIG}', ''] + [f'- **{a}** {b}' for a, b in regeln] + ['']
    for ueberschrift, bloecke in tage:
        out += [f'### {ueberschrift}', '']
        for etikett, liste in bloecke:
            if etikett:
                out += [f'**{etikett}**', '']
            for i, (x, erkl) in enumerate(liste, 1):
                out += [f'{i}. {x}' + (f'  \n   *→ {erkl}*' if erkl else '')]
            out += ['']
    druck[name] = (satz, regeln, tage)
(W / 'docs/testgruppe-rollenbuecher.md').write_text('\n'.join(out).rstrip() + '\n')


def fett(t):
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', html.escape(t))


if len(sys.argv) > 2:
    ziel = Path(sys.argv[2])
    ziel.mkdir(parents=True, exist_ok=True)
    stil = ('body{font:11pt/1.35 -apple-system,Helvetica,Arial,sans-serif;margin:0;color:#111}'
            'h1{font-size:16pt;margin:0 0 4pt}.satz{margin:0 0 8pt}'
            '.regeln{background:#eef4ee;border-left:4pt solid #2e7d32;border-radius:3pt;padding:6pt 10pt;'
            'margin:0 0 12pt}.regeln p{margin:2pt 0;display:grid;grid-template-columns:140pt 1fr;column-gap:6pt}'
            '.wichtig{background:#fff4e0;border-left:4pt solid #e08a00;border-radius:3pt;padding:5pt 10pt;margin:0 0 8pt}'
            '.tag{border:1px solid #bbb;border-radius:4pt;margin:0 0 10pt;break-inside:avoid}'
            '.tag h2{font-size:12pt;margin:0;padding:4pt 8pt;background:#f0f0f0;border-radius:4pt 4pt 0 0;'
            'border-bottom:1px solid #bbb}.block{padding:3pt 8pt 4pt}'
            '.etikett{font-size:8.5pt;letter-spacing:.04em;text-transform:uppercase;color:#555;margin:4pt 0 2pt;'
            'font-weight:600}ul{list-style:none;margin:0;padding:0}li{margin:0 0 3pt;padding-left:16pt;'
            'text-indent:-16pt}li::before{content:"☐";display:inline-block;width:16pt;text-indent:0}'
            '.erkl{display:block;text-indent:0;font-size:8.5pt;color:#777;font-style:italic;margin-top:1pt}')
    for name, (satz, regeln, tage) in druck.items():
        teile = [f'<h1>MyTCO-Probelauf · {html.escape(name)}</h1><p class="satz">{fett(satz)}</p>',
                 f'<div class="wichtig"><b>Wichtig:</b> {html.escape(WICHTIG)}</div>',
                 '<div class="regeln">' + ''.join(f'<p><b>{html.escape(a)}</b> {html.escape(b)}</p>'
                                                  for a, b in regeln) + '</div>']
        for ueberschrift, bloecke in tage:
            b = ''.join('<div class="block">' + (f'<p class="etikett">{html.escape(e)}</p>' if e else '') + '<ul>'
                        + ''.join(f'<li>{html.escape(x)}'
                                  + (f'<span class="erkl">→ {html.escape(erkl)}</span>' if erkl else '')
                                  + '</li>' for x, erkl in liste) + '</ul></div>' for e, liste in bloecke)
            teile.append(f'<div class="tag"><h2>{html.escape(ueberschrift)}</h2>{b}</div>')
        datei = re.sub(r'[^a-z]+', '-', name.lower().replace('ä', 'ae')).strip('-') + '.html'
        (ziel / datei).write_text('<!doctype html><html lang="de"><meta charset="utf-8">'
                                  f'<title>{html.escape(name)}</title><style>{stil}</style>'
                                  + ''.join(teile) + '</html>\n')

# Daten fürs Formular
daten = {'ROLLEN': [], 'SCHRITTE': {}, 'ZUSATZ': {}}
for w in REIHENFOLGE:
    n = ROLLE[w]
    daten['ROLLEN'].append(n)
    akte_w = {}
    for a, l in sorted(schritte.get(w, {}).items()):
        zeilen = [schritt(x)[0] for nr, x in l if not any(ist_schlussformular(e) for e in einsaetze if e['Nr'] == nr)]
        if len(set(zeilen)) != len(zeilen):
            print(f'{n} Akt {a}: ein Schritt steht doppelt (das Formular braucht eindeutige Zeilen)')
            sys.exit(1)
        if zeilen:
            akte_w[str(a)] = zeilen
    daten['SCHRITTE'][n] = akte_w
    z = {str(a): [schritt(x)[0] for x in l] for (k, a), l in zusatz.items() if k == w}
    if z:
        daten['ZUSATZ'][n] = z
vorlage = (Path(__file__).parent / 'formular-vorlage.gs').read_text()
for k in ('ROLLEN', 'SCHRITTE', 'ZUSATZ'):
    vorlage = vorlage.replace(f'__{k}__', json.dumps(daten[k], ensure_ascii=False, indent=2))
(W / 'docs/testgruppe-formular.gs').write_text(vorlage)
print('ok: Rollenbücher und Formular-Skript erzeugt')
