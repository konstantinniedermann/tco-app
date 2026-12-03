"""Erzeugt aus der Einsatzliste in docs/testgruppe.md die Rollenbücher
(docs/testgruppe-rollenbuecher.md) und das Formular-Skript (docs/testgruppe-formular.gs) und
prüft dabei die Regeln des Drehbuchs (Rollen, Zeiten, Nummern, Schritte pro Rolle und Akt, keine
Personennamen). Werkzeug ausserhalb der App, nur Python-Standardbibliothek.

Aufruf im Repo-Ordner: python3 docs/testgruppe-werkzeug/erzeuge.py .
Nach einer Änderung der Einsatzliste neu laufen lassen; nie die erzeugten Dateien von Hand ändern."""
import json
import re
import sys
from pathlib import Path

W = Path(sys.argv[1])
TG = (W / 'docs/testgruppe.md').read_text()
# Daten des Laufs aus dem Abschnitt Kalender; fehlen sie, bleibt der Platzhalter stehen
m_daten = re.search(r'^Daten des Laufs: (.+)$', TG, re.M)
KALENDER = m_daten.group(1).strip().rstrip('.') if m_daten else '[Kalender]'

ROLLE = {
    'MV': 'Mitgliederverwaltung', 'CM': 'CM-Leitung', 'DS': 'Doppel-Sucher', 'P': 'Partner',
    'S': 'Spätzünder (Sepp Spät)',
}
REIHENFOLGE = ['MV', 'CM', 'DS', 'P', 'S']
NUR_AKT_0 = {'R'}  # die Regie hat Einsätze nur in Akt 0 und kein Rollenbuch
ZEITEN = {'Akt-Beginn': 'Sobald d Regie de Akt eröffnet het.', 'morgens': 'Am Morge, vor em Mittag.',
          'ab 18 Uhr': 'Ab 18 Uhr.'}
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
    return f'Sobald d Regie dir Bscheid git (nach {m.group(1)}).' if m else ZEITEN[e['Zeit']]


out = ['[← Übersicht](index.md)', '', '# Rollenbücher der Testgruppe', '',
       'Ein Rollenbuch pro Rolle für den [Probelauf](testgruppe.md). Erzeugt aus der',
       '[Einsatzliste](testgruppe.md#einsatzliste) mit `python3 docs/testgruppe-werkzeug/erzeuge.py .`',
       '(nicht von Hand ändern); die Schritte stehen wörtlich so im',
       '[Formular](testgruppe.md#formular). Jedes Rollenbuch ist ein eigener Abschnitt, damit der',
       'Projektleiter es einzeln als PDF oder Google-Dokument verschicken kann. Platzhalter `[…]`',
       'vor dem Versand ersetzen. Wer welche Rolle spielt, steht in der Begrüssung im Chat.', '']
for w in REIHENFOLGE:
    out += [f'## Rollenbuch {ROLLE[w]}', '']
    if w == 'S':
        out += ['Du spielst **Sepp Spät**, ein erfundenes Mitglied: Herr, Jahrgang 1958, Klassierung R9.',
                f'Gerät: {gerate[w]}. Die Mails für Sepp kommen an deine zweite Adresse.', '']
    else:
        out += [f'Du spielst dich selbst, als **{ROLLE[w]}**. Gerät: {gerate[w]}.', '']
    out += ['**So gaht\'s**', '',
            f'- {LETZTER_AKT} Täg, jede Tag en Akt, öppe 15 Minute'
            + (', dezue Akt 0 vorher' if 0 in schritte.get(w, {}) else '') + '. Date: ' + KALENDER + '.',
            '- Zerscht allei probiere, mit dem Rollebuech und de Hilfe in MyTCO (Fusszeile «Hilfe»).',
            '- Wenn din Akt fertig isch: «Akt erledigt» in Chat. Kei Code und kei Adresse in Chat.',
            '- Wenn öppis nöd gaht: im Chat säge, bi welem Isatz, und im Formular verzelle.',
            f'- Am Abig s Formular, Abschnitt «{ROLLE[w]} – Akt N»: [Formular-Link]', '']
    for akt in range(0, LETZTER_AKT + 1):
        eig_e = [e for e in einsaetze if e['akt'] == akt and w in e['wer']]
        if not eig_e and (w, akt) not in zusatz:
            continue
        out += [f'### Akt {akt} – {titel[akt]}' + ('' if akt == 0 else f' (Tag {akt})'), '']
        if not eig_e:
            out += ['Hüt nur de Zusatz.', '']
        for e in eig_e:
            out += [f'#### {e["Nr"]}', '', zeit_text(e), '']
            out += [f'{i}. {s}' for i, s in enumerate(e['liste'], 1)] + ['']
        if (w, akt) in zusatz:
            out += [f'#### Zusatz Akt {akt} (freiwillig)', '']
            out += [f'{i}. {s}' for i, s in enumerate(zusatz[(w, akt)], 1)] + ['']
        out += ['Fertig? «Akt erledigt» in Chat.', f'Am Abig: Formular, Abschnitt «{ROLLE[w]} – Akt {akt}».', '']
(W / 'docs/testgruppe-rollenbuecher.md').write_text('\n'.join(out).rstrip() + '\n')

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
