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
    return f'wenn die Regie Bescheid gibt, nach {m.group(1)}' if m else ZEITEN[e['Zeit']]


def buch(name, rollen):
    """Ein Rollenbuch als Liste von Tagen: (Überschrift, [(Etikett, [Schritte])])."""
    tage = []
    for akt in range(0, LETZTER_AKT + 1):
        bloecke = []
        schon = set()
        for w in rollen:
            for e in [e for e in einsaetze if e['akt'] == akt and w in e['wer']]:
                teile = (['Sepp, 2. Handy'] if w == 'S' else []) + [e['Nr']]
                z = zeit_text(e)
                liste = e['liste']
                if e['Nr'] in schon and '«Gesamt»' in e['Schritte']:  # das Gesamt-Formular nur einmal pro Person
                    continue
                if e['Nr'] in schon:  # derselbe Einsatz für beide Rollen: nur einmal ausschreiben
                    liste = [f'Dasselbe wie {e["Nr"]} oben, auf dem zweiten Handy als Sepp']
                schon.add(e['Nr'])
                bloecke.append((' · '.join(teile) + (f' – {z}' if z else ''), liste))
            if (w, akt) in zusatz:
                bloecke.append((('Sepp · ' if w == 'S' else '') + 'Zusatz, freiwillig', zusatz[(w, akt)]))
        # Reihenfolge im Tag: morgens, dann ab Akt-Beginn, dann ab 18 Uhr (Sepp morgens vor der CM am Abend)
        bloecke.sort(key=lambda b: 0 if '– morgens' in b[0] else 2 if '– ab 18 Uhr' in b[0] else 1)
        if bloecke:
            tage.append((f'{DATUM.get(akt, f"Tag {akt}")} · Akt {akt} – {titel[akt]}', bloecke))
    return tage


def kopf(rollen):
    zeilen = []
    if rollen == ['CM', 'S']:
        zeilen.append('Du spielst dich selbst als **CM-Leitung**, auf dem zweiten Handy zusätzlich **Sepp Spät** '
                      '(erfunden: Herr, Jahrgang 1958, R9; seine Mails kommen an deine zweite Adresse). '
                      f'Gerät: {gerate["CM"]}, für Sepp das zweite Handy.')
    else:
        zeilen.append(f'Du spielst dich selbst als **{ROLLE[rollen[0]]}**. Gerät: {gerate[rollen[0]]}.')
    abschnitte = ' und '.join(f'«{ROLLE[w]} – Akt N»' for w in rollen)
    formular = (f'- Abends das Formular (Link von der Regie) zweimal, als CM-Leitung und als Sepp: Abschnitt {abschnitte}.'
                if len(rollen) > 1 else f'- Abends das Formular (Link von der Regie), Abschnitt {abschnitte}.')
    return zeilen + ['',
                     '- Pro Tag etwa 15 Minuten. Ein Akt beginnt, wenn die Regie ihn im Chat eröffnet.',
                     '- Fertig: «Akt erledigt» in den Chat. Kein Code und keine Adresse in den Chat.',
                     '- Klemmt es: zuerst «Hilfe» (Fusszeile in MyTCO), dann im Chat mit der Nummer in Klammern.',
                     formular]


out = ['[← Übersicht](index.md)', '', '# Rollenbücher der Testgruppe', '',
       'Ein Rollenbuch pro Person für den [Probelauf](testgruppe.md): nur ihre Schritte, nach Datum.',
       'Erzeugt aus der [Einsatzliste](testgruppe.md#einsatzliste) mit',
       '`python3 docs/testgruppe-werkzeug/erzeuge.py .` (nicht von Hand ändern); die Schritte stehen',
       'wörtlich so im [Formular](testgruppe.md#formular). Versand als PDF:',
       '[Rollenbücher verschicken](testgruppe.md#rollenbücher-verschicken).', '']
druck = {}
for name, rollen in BUECHER:
    out += [f'## Rollenbuch {name}', ''] + kopf(rollen) + ['']
    for ueberschrift, bloecke in buch(name, rollen):
        out += [f'### {ueberschrift}', '']
        for etikett, liste in bloecke:
            out += [f'*({etikett})*', ''] + [f'{i}. {x}' for i, x in enumerate(liste, 1)] + ['']
    druck[name] = (kopf(rollen), buch(name, rollen))
(W / 'docs/testgruppe-rollenbuecher.md').write_text('\n'.join(out).rstrip() + '\n')


def fett(t):
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', html.escape(t))


if len(sys.argv) > 2:
    ziel = Path(sys.argv[2])
    ziel.mkdir(parents=True, exist_ok=True)
    stil = ('body{font:11pt/1.35 -apple-system,Helvetica,Arial,sans-serif;margin:0;color:#111}'
            'h1{font-size:15pt;margin:0 0 6pt}h2{font-size:12pt;margin:12pt 0 3pt;'
            'border-bottom:1px solid #999;break-after:avoid}p,ul{margin:3pt 0}'
            '.etikett{color:#555;font-size:9.5pt;margin:5pt 0 1pt}ol{margin:0 0 2pt;padding-left:18pt}'
            '.tag{break-inside:avoid}')
    for name, (k, tage) in druck.items():
        teile = [f'<h1>MyTCO-Probelauf · {html.escape(name)}</h1>']
        listen = [z[2:] for z in k if z.startswith('- ')]
        teile.append(f'<p>{fett(k[0])}</p><ul>' + ''.join(f'<li>{fett(z)}</li>' for z in listen) + '</ul>')
        for ueberschrift, bloecke in tage:
            b = ''.join(f'<p class="etikett">{html.escape(e)}</p><ol>'
                        + ''.join(f'<li>{html.escape(x)}</li>' for x in liste) + '</ol>' for e, liste in bloecke)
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
    daten['SCHRITTE'][n] = {str(a): [f'{nr} · {s}' for nr, s in l] for a, l in sorted(schritte.get(w, {}).items())}
    z = {str(a): l for (k, a), l in zusatz.items() if k == w}
    if z:
        daten['ZUSATZ'][n] = z
vorlage = (Path(__file__).parent / 'formular-vorlage.gs').read_text()
for k in ('ROLLEN', 'SCHRITTE', 'ZUSATZ'):
    vorlage = vorlage.replace(f'__{k}__', json.dumps(daten[k], ensure_ascii=False, indent=2))
vorlage = vorlage.replace('__LETZTER_AKT__', str(LETZTER_AKT))
(W / 'docs/testgruppe-formular.gs').write_text(vorlage)
print('ok: Rollenbücher und Formular-Skript erzeugt')
