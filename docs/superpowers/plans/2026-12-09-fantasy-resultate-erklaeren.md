# TCO Fantasy – Resultate erklären, Regeln, Wischen, Team-Reihenfolge: Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wer eine fertige Runde anschaut, sieht je Team Einzel, Doppel und Total und aufgeklappt die Rechnung jeder gezählten Partie; dazu übersichtliche Regeln, Wischen auf allen Seiten mit Seitenpunkten und überall dieselbe Team-Reihenfolge.

**Architecture:** Der Server zerlegt die Punkte einer Partie in ihre Teile (`partieRechnung`) und schickt sie mit der Aufstellung mit, samt Spiel bzw. «spielfrei» je Team, den fertigen Spaltenwerten und den wählbaren Runden; die Oberfläche formatiert nur. Eine reine Funktion `vergleicheTeams` ordnet die Teams auf Server-Seite überall gleich. Wischen ist ein Svelte-Anhang an der *Rundenwahl*, die auch das Offenbleiben der Aufklappbereiche (Speicher `klappe.ts`) und das Halten der Stelle übernimmt.

**Tech Stack:** SvelteKit 3 / Svelte 5 (Anhänge `{@attach}`), Drizzle ORM + PostgreSQL, Vitest (Einheit, Datenbank), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-fantasy-resultate-erklaeren-design.md` · Entwurf: Design-Artifact «MyTCO TCO Fantasy», Dateien `project/F1-Zugeklappt.dc.html`, `project/F2-Aufgeklappt.dc.html`, `project/F3-Uebernommen.dc.html`, `project/G1-Regeln.dc.html`.

## Global Constraints

- Arbeitsordner `/Users/KN/CAS/projekte/tco-app/.claude/worktrees/issue-111`, Branch `feat/issue-111`. Befehle als `cd <Arbeitsordner> && …`. Dateien einzeln stagen, nie `git add -A`/`.`. Commit-Präfixe `feat:`/`fix:`/`docs:`/`refactor:`/`test:`, Nachricht endet mit den Attributionszeilen der Session.
- **Keine echten Namen:** Spielernamen in Tests, Doku, Plan und Bildern sind erfunden (z. B. «Muster Hans», «Beispiel Paul»); die Namen aus dem Entwurf werden nie übernommen. E2E nutzen die erfundenen Namen der Beispiel-Saison.
- Jede Verhaltensänderung beginnt mit einem roten Test. Tests prüfen Verhalten, lesen keinen Quelltext, keine Schnappschüsse. DB-Tests gegen eigene Datenbank (`legeEigeneDatenbankAn('<name ohne bindestrich>')`).
- Vor Svelte-Code die aktuelle Doku über den Svelte-MCP-Server holen (Anhänge, `$state`/`$derived`, Shallow Routing `replaceState`), danach `svelte-autofixer`.
- Kein `<style>` in Bausteinen; neue Regeln in `src/lib/design/fantasy.css` (Rahmen «Fantasy»). Klassen und Regeln erst ins Leitbild (Task 1), dann in den Code.
- Die Oberfläche rechnet keine Punkte: Zahlen, Verdopplung und Summen kommen vom Server; `anzeige.ts` formatiert nur.
- Die Personennummer (`stId`, `prio1`/`prio2` des Servers) erreicht die Oberfläche nie; Antworten werden per Auswahl der Felder gebaut, nie per Spread eines Server-Objekts.
- Kein `fetch(…)` in `src/`; Seiten holen nur über `src/lib/fantasy/api.ts`. Zeit im Server nur über `jetzt`.
- Feste Zeilen brechen bei normaler Schrift nicht um (`white-space: nowrap`); bei grosser Schrift (App-Rahmen schmaler als `22rem`, wie die Kopfleiste) dürfen sie umbrechen.
- Keine neuen Abhängigkeiten, keine Migration, keine Änderung an Punkte-Rechnung, Ranglisten, Fantasy-Pushes oder gespeicherten Daten.
- Nie zwei Prüfläufe (`make check`, `make e2e`, `npm run build`) gleichzeitig; E2E im Hintergrund (`run_in_background`), Einzeltest mit `npm run e2e -- tests/e2e/<datei> -g "<titel>"`.
- Test-Titel neuer Tests beginnen mit `#111:`.

## Entscheide, die der Plan festlegt (PL bestätigt beim Lesen)

- **E1 Spiel-Zeile:** «Team spielte: So 03.05. gegen <Gegner>» für Heim und Auswärts (es gibt keinen Austragungsort in den Daten, nur Heim/Gast-Namen).
- **E2 Name in kurzen Zeilen:** der volle Name «Nachname Vorname» («Muster Hans (Prio 1) nicht eingesetzt», «Muster Hans gab im 3. Satz auf»), weil «Nachname = erstes Wort» bei mehrteiligen Nachnamen falsch wäre.
- **E3 w.o.:** Rechnungszeile «w.o.: 5 Punkte» bzw. «w.o.: 0 Punkte», Resultat «w.o.»; die Faktor-Zeile steht immer darunter.
- **E4 «Blatt» in Z6** = die gefolgten Teams in der Auskunft (`ladeAlleGefolgtenTeams`); andere Team-Listen in Blättern gibt es nicht.
- **E5 Rundenwechsel auf der Aufstellung** ohne Navigation: Die Seite holt die Runde über `holeFantasyAufstellung` und ersetzt die Adresse per `replaceState` (kein Eintrag im Verlauf, kein Sprung nach oben, keine Bewegung). Die wählbaren Runden schickt der Server (`runden`).
- **E6 Wisch** zählt nur mit Finger oder Stift (`pointerType` `touch`/`pen`), nicht mit der Maus (Tabellen bleiben markierbar). Mindeststrecke 50 px, waagrecht mindestens doppelt so weit wie senkrecht, Start nicht in den äussersten 24 px des Fensters.

## Review Focus

1. **Später Einstieg:** Wer ab Runde 2 mitspielt, bekommt in `runden` keine Runde 1; die Rundenwahl bietet sie nicht an → Test in Task 5.
2. **Zwei Begegnungen eines Teams in einer Runde:** zwei Partien derselben Art in der Rechnung, Summe wie bisher; `spiel` nennt die früheste → Tests in Task 4 und Task 5.
3. **Nach dem 1.1.:** eigene Aufstellung mit `runden` weiter sichtbar, fremde 404 → Test in Task 5.
4. **Lange Namen und grosse Schrift (320 px, 200 %):** keine waagrechte Scrollleiste; bei grosser Schrift brechen die Zeilen um → `pruefeBildschirm` in Task 8 auf allen Projekten, Bild bei grosser Schrift in Task 12.
5. **Screenreader:** Die Kopfzeile der Resultat-Tabelle ist `aria-hidden`; jede Titelzeile sagt selbst «Einzel 29.0, Doppel 14.0, Total 43.0» (Vorlesetexte) → Test in Task 8.

---

### Task 1: UI-Leitbild nachführen, Namen im Entwurf ersetzen (Doku)

**Files:**
- Modify: `docs/ui-leitbild.md` (Abschnitte «Bewegung und Bedienung», «Bausteine im Rahmen», «Seiten des Bereichs», neu «Team-Reihenfolge» nach «Feste Ordnung»)
- Modify: `docs/superpowers/specs/2026-12-09-fantasy-resultate-erklaeren-design.md` (nur Namen)

**Interfaces:**
- Produces: die Klassen `.resultat-kopf`, `details.klappe.resultat.karte-teil`, `summary.resultat-zeile`, `.resultat-team`, `.resultat-zahl`, `.resultat-total`, `.resultat-leer`, `.resultat-detail`, `.resultat-block`, `.resultat-wer`, `.resultat-art`, `.resultat-rechnung`, `.resultat-captain`; `table.regel-tabelle`, `.regel-liste`, `.regel-beispiel`, `.regel` (Karte); `.wischflaeche`; `.rundenwahl-runde` (Rundenwahl ohne Gesamt). Spätere Tasks nutzen genau diese Namen.

- [ ] **Step 1: Namen im Entwurf ersetzen**

Im Beispielblock (Abschnitt «Gestaltung») und in den Null-Fällen die Spielernamen durch erfundene ersetzen: «Muster Hans R6 · Prio 1», «Muster gab im 3. Satz auf» → «Muster Hans gab im 3. Satz auf» (E2), «Muster Hans (Prio 1) nicht eingesetzt», «Beispiel Paul (Prio 2) nicht eingesetzt». Team-Namen («Olten 2») bleiben. Danach: `grep -n "Prio 1" docs/superpowers/specs/2026-12-09-fantasy-resultate-erklaeren-design.md` zeigt nur erfundene Namen.

- [ ] **Step 2: Leitbild – Bausteine im Rahmen**

Neue Zeilen in der Tabelle «Bausteine im Rahmen»:
- **Resultat-Tabelle** (Spec «Gestaltung»): Kopfzeile *Team · Einzel · Doppel · Total* in `--groesse-klein` leise, `aria-hidden`; je Team ein `details.klappe.resultat.karte-teil`, Titelzeile im Raster `minmax(0,1fr) 2.9rem 2.9rem 3.3rem 0.8rem` (letzte Spalte für den Pfeil der Klappe), Abstand `--abstand-2`; Zahlen rechtsbündig, gleiche Ziffernbreite, nie umbrechend; Total fett in `--groesse-gross`; «–» leise für eine Art ohne Punkte; *Captain* hinter dem Team, seine Werte schon verdoppelt; jede Zahl trägt einen *Vorlesetext* («Einzel», «Doppel», «Total»); die Plakette «Spiel fehlt» unter dem Team. Unter dem Kartenkopf leise «Tippe auf ein Team: wer gezählt hat und woher die Punkte kommen.». Aufgeklappt (`.resultat-detail`, `--groesse-klein`, Abstand `--abstand-3`): je Art ein Block (`.resultat-block`) mit Kopf (`.resultat-wer`: fett die Art, rechts fett die Punkte, Linie `--rand-duenn` darunter), dann kurze Zeilen: Name mit leiser Klassierung · «Prio n»; Gründe leise; beim Doppel leise «mit <Partner> <Kl.>»; leise «Einzel 1 gegen R5 · <Sätze>» (Sätze als `.partie-saetze` mit `data-ergebnis`, fett); zwei Rechnungszeilen (`.resultat-rechnung`, leise, gleiche Ziffernbreite); zuletzt beim Captain «Captain: (13.8 + 1.4) × 2 = 30.4» (`.resultat-captain`, halbfett). Null-Fälle als leise Zeilen ohne Kopf. Alle Zeilen `nowrap`; bei grosser Schrift umbrechend. Sortiert nach Total, bei Gleichstand nach der *Team-Reihenfolge*. Anfangs alle zu; offen bleibt, was man öffnet (Schlüssel je Team).
- **Regel-Tabelle** (`table.regel-tabelle` in einer Karte `.regel`): zwei Spalten, Kopfzeile leise normal, Zeilen mit Linie `--rand-duenn`, rechte Spalte fett, rechtsbündig, gleiche Ziffernbreite, nie umbrechend; `--groesse-klein`. Dazu `.regel-liste` (kurze Aufzählung) und `.regel-beispiel` (Fläche `--farbe-marke-zart`, `--radius`, Zeilen `nowrap`).
- **Rundenwahl** (bestehende Zeile ändern): «auf *Rangliste*, *Spieler* und *Aufstellung* nach dem Stichtag»; auf der Aufstellung ohne *Gesamt*: statt des Umschalters steht «Runde n» als Text (`.rundenwahl-runde`, fett, mittig), daneben die Pfeile, darunter die Punkte; nur Runden nach dem Stichtag mit Aufstellung. Satz anfügen: «Darunter ist der Inhalt eine *Wischfläche* (siehe Bewegung und Bedienung).»
- **Platzzeile** (bestehende Zeile kürzen): der Teil «nach dem Stichtag …» entfällt; nach dem Stichtag gilt die *Resultat-Tabelle*. Die Platzzeile ohne Wahl-Kachel zeigt die beiden Prios, solange die Runde nicht fest ist.

- [ ] **Step 3: Leitbild – Bewegung und Bedienung**

Neuer Absatz **Wischen** (nach «Aufklappbereiche im Profil»), Inhalt aus Spec «Verhalten Wischen» und E6: Wo Seitenpunkte stehen, blättert ein Wisch auf der Wischfläche (`.wischflaeche`, `touch-action: pan-y pinch-zoom`) unter der Rundenwahl nach links zur nächsten, nach rechts zur vorherigen Seite, wie die Pfeile; nur Finger oder Stift; Mindeststrecke 50 px, waagrecht mindestens doppelt so weit wie senkrecht; kein Wisch, der in den äussersten 24 px des Fensters beginnt oder auf einem Bereich, der selbst waagrecht scrollt; am Ende der Reihe nichts; keine Bewegung. Beim Blättern (Wisch, Pfeil, Umschalter) bleiben dieselben Aufklappbereiche offen (Schlüssel je Seite und Team, ohne Runde), ein fehlender bleibt gemerkt; der zuletzt geöffnete oder angetippte Bereich bleibt an derselben Höhe im Bildschirm, fehlt er, bleibt die Rundenwahl sichtbar. Gilt für jede Seite mit Seitenpunkten.

- [ ] **Step 4: Leitbild – Seiten des Bereichs und Team-Reihenfolge**

- **Aufstellung nach dem Stichtag:** leise «Runde n · fest seit …» bzw. bei übernommener Aufstellung «Runde n · Aufstellung aus Runde m übernommen»; *Rundenwahl* ohne Gesamt; *Punktestand*; Karte «Deine Plätze» mit Plakette «fest» und der *Resultat-Tabelle*. **Fremde Aufstellung** ebenso mit Karte «Aufstellung Runde n». Die Kachel «Deine Aufstellung in Runde n-1» führt dorthin.
- **Spieler:** «je Team ein Aufklappbereich (beim ersten Aufbau das erste offen, danach wie gemerkt)».
- **Regeln:** Themen Aufstellen (Liste, Tabelle «Wer zählt»), Stichtag (Liste), So gibt es Punkte (Tabellen «Punkte je Partie», «Aufgabe», «Faktoren», Stufen, Rechenbeispiel), Rangliste, Wer sieht was; das erste offen.
- **Neuer Abschnitt «Team-Reihenfolge»** (nach «Feste Ordnung»): die sechs Regeln der Spec Z6 wörtlich, mit Ligen NLA, NLB, NLC, 1L–5L; Team ohne Nummer gilt als Team 1; Junioren (JIC) zuunterst in der Reihenfolge von Swiss Tennis; Liga-Texte ohne erkennbare Liga oder Geschlecht nach den erkennbaren. Gilt für Interclub-Seite, Benachrichtigungen (gefolgte Teams), Interclub-Push, Auskunft (E4), Fantasy *Spieler*, *Aufstellung* vor dem Stichtag und die Vorgaben-Liste. Einzige Ausnahme: die Resultat-Tabelle (nach Punkten). Gebaut in `src/lib/interclub/reihenfolge.ts`.

- [ ] **Step 5: Doku prüfen**

Run: `make docs` — Expected: grün (Links, Struktur, Design-Tokens).

- [ ] **Step 6: Commit** — `docs: Leitbild für Resultat-Tabelle, Regel-Tabelle, Wischen und Team-Reihenfolge (#111)`

---

### Task 2: Rechnung je Partie (Server, rein)

**Files:**
- Modify: `src/lib/server/fantasy/partie.ts`
- Test: `src/lib/server/fantasy/partie.test.ts`

**Interfaces:**
- Produces:
```ts
export type Rechnung = {
	games: number; // gezählte Games (ohne Match-Tiebreak, ohne angefangenen 3. Satz ausser NLA)
	saetze: number; // gezählte Sätze (bei Aufgabe des Gegners immer 2)
	sieg: boolean;
	wo: boolean; // keine Sätze gespielt
	aufgabe: 'tco' | 'gegner' | null;
	grund: number; // wo ? (aufgabe === 'gegner' ? 5 : 0) : games + 3 * saetze + (sieg ? 10 : 0)
	faktor: number; // Tausendstel, 400–2000
	klassierungFehlt: boolean; // eine Klassierung unbekannt oder ein Gegner fehlt → faktor 1000
	halb: boolean; // Doppel
	zehntel: number; // = partieZehntel(p)
};
export function partieRechnung(p: PartieDaten): Rechnung;
```

- [ ] **Step 1: Failing tests schreiben**

In `partie.test.ts` neu `describe('#111: partieRechnung', …)`:
- `test('#111: jede bisherige Partie hat dieselben Zehntel und eine aufgehende Rechnung')`: Liste aller `PartieDaten` aus den bestehenden Tests dieser Datei (als Array `FAELLE` oben in der Datei, die bestehenden Tests unverändert); für jede: `r.zehntel === partieZehntel(p)`, `r.grund === (r.wo ? (p.aufgabe === 'gegner' ? 5 : 0) : r.games + 3 * r.saetze + (r.sieg ? 10 : 0))`, `r.zehntel === Math.floor((r.grund * r.faktor * (r.halb ? 5 : 10) + 500) / 1000)`.
- Werte wörtlich:
  - `p({ saetze: ['1:6','6:3','2:6'], gegner: ['R5'] })` → `{ games: 9, saetze: 1, sieg: false, wo: false, grund: 12, faktor: 1150, klassierungFehlt: false, halb: false, zehntel: 138 }`
  - `p({ art: 'doppel', tco: ['R1','R4'], gegner: ['R4','R1'], saetze: ['6:3','6:7','10:7'] })` → `games: 12, saetze: 2, sieg: true, grund: 28, faktor: 1000, halb: true, zehntel: 140`
  - `p({ art: 'doppel', tco: ['R7','R9'], gegner: ['R8','R8'], saetze: ['6:0','4:3'], aufgabe: 'gegner' })` → `games: 10, saetze: 2, sieg: true, grund: 26, zehntel: 130`
  - `p({ saetze: ['6:3','3:6','0:3'], aufgabe: 'tco' })` → `games: 9, saetze: 1, sieg: false, grund: 12, zehntel: 120`
  - `p({ saetze: [], aufgabe: 'gegner' })` → `wo: true, sieg: true, grund: 5, zehntel: 50`; `p({ saetze: [], aufgabe: 'tco' })` → `wo: true, sieg: false, grund: 0`
  - `p({ saetze: ['6:3','6:4'], gegner: [''] })` → `klassierungFehlt: true, faktor: 1000`; `p({ art: 'doppel', tco: ['R6','R7'], gegner: ['R1'], saetze: ['6:3','6:4'] })` → `klassierungFehlt: true`

- [ ] **Step 2: Rot prüfen** — Run: `npx vitest run src/lib/server/fantasy/partie.test.ts` — Expected: FAIL, `partieRechnung` nicht exportiert.

- [ ] **Step 3: Implementieren** — `grundpunkte` liefert die Teile statt der Summe, `gewicht` zusätzlich `klassierungFehlt`; `partieZehntel(p)` gibt `partieRechnung(p).zehntel` zurück. Keine Regel ändert sich.

- [ ] **Step 4: Grün prüfen** — gleicher Befehl, Expected: PASS (alte und neue Tests).

- [ ] **Step 5: Commit** — `feat: Rechnung je Partie mit ihren Teilen (#111)`

---

### Task 3: Team-Reihenfolge als reine Funktion

**Files:**
- Create: `src/lib/interclub/reihenfolge.ts`
- Test: `src/lib/interclub/reihenfolge.test.ts`

**Interfaces:**
- Produces:
```ts
export type TeamOrdnung = { teamId: number; liga: string; wettbewerb: 'ic' | 'jic'; reihenfolge: number };
export function vergleicheTeams(a: TeamOrdnung, b: TeamOrdnung): number;
export function ordneTeams<T extends TeamOrdnung>(teams: readonly T[]): T[]; // neue Liste
```
Schlüssel in dieser Reihenfolge: Wettbewerb (`ic` vor `jic`); bei `ic`: Geschlecht (Damen 0, Herren 1, keines 2), Liga (NLA 0, NLB 1, NLC 2, 1L 3 … 5L 7, keine 8), Senioren (ohne «NN+» 0, sonst 1), Altersklasse (Zahl vor «+», aufsteigend), Team-Nummer (Zahl am Ende nach «Damen»/«Herren», ohne = 1); bei `jic`: `reihenfolge`, dann Team-Nummer (Zahl am Ende); zuletzt immer `reihenfolge`, dann `teamId`. Muster: Alter `^(\d+)\+\s`, Liga `\b(NLA|NLB|NLC|[1-5]L)\b`, Geschlecht `\b(Damen|Herren)\b`, Nummer `\s(\d+)$`.

- [ ] **Step 1: Failing tests schreiben**

```ts
const IC = [
	'40+ 1L Damen', '2L Damen', '30+ 2L Damen',
	'35+ NLA Herren', '35+ NLB Herren', '35+ NLC Herren',
	'35+ 1L Herren 1', '35+ 1L Herren 2', '55+ 1L Herren', '60+ 1L Herren', '65+ 1L Herren',
	'2L Herren 1', '2L Herren 2', '35+ 2L Herren',
	'3L Herren 1', '3L Herren 2', '3L Herren 3'
];
```
- `test('#111: alle IC-Ligen 2021–2026 in der Regel des PL')`: Teams mit diesen Ligen, `reihenfolge` und `teamId` absichtlich rückwärts, in gemischter Reihenfolge → `ordneTeams(…).map(t => t.liga)` gleich `IC`.
- `test('#111: Junioren zuunterst in der Reihenfolge von Swiss Tennis, Team 1 vor Team 2')`: `jic`-Teams `{ liga: '15&U Boys Liga B 2', reihenfolge: 16 }`, `'15&U Boys Liga B 1'` (16), `'Kids 10&U'` (35), `'12&U Girls Liga B'` (31) und ein `ic` `'3L Herren 3'` → `['3L Herren 3', '15&U Boys Liga B 1', '15&U Boys Liga B 2', '12&U Girls Liga B', 'Kids 10&U']`.
- `test('#111: Team ohne Nummer gilt als Team 1')`: `'2L Herren'` vor `'2L Herren 2'`.
- `test('#111: unbekannte Liga-Texte nach den bekannten, dann nach Reihenfolge und Nummer')`: `'NLC'` (ohne Geschlecht, teamId 1) und `'Team 123'` (teamId 2) nach `'3L Herren 1'`, vor jedem `jic`; zwei Teams mit gleichem Text und gleicher `reihenfolge` ordnet `teamId`.

- [ ] **Step 2: Rot prüfen** — Run: `npx vitest run src/lib/interclub/reihenfolge.test.ts` — Expected: FAIL (Modul fehlt).
- [ ] **Step 3: Implementieren** (Schlüssel wie oben; die Funktion ist total, wirft nie).
- [ ] **Step 4: Grün prüfen** — Expected: PASS.
- [ ] **Step 5: Commit** — `feat: eine Team-Reihenfolge nach der Regel des PL (#111)`

---

### Task 4: Einsätze mit Partie-Angaben und das Spiel eines Teams je Runde (Server)

**Files:**
- Modify: `src/lib/server/fantasy/einsatz.ts`
- Test: `src/lib/server/fantasy/einsatz.db.test.ts`

**Interfaces:**
- Consumes: `partieRechnung`, `Rechnung` (Task 2).
- Produces:
```ts
export type Partie = {
	begegnungId: number;
	datum: string; // 'YYYY-MM-DD' der Begegnung
	position: number;
	saetze: string[]; // TCO-Sicht
	aufgabe: 'tco' | 'gegner' | null;
	partner: { name: string; klassierung: string } | null; // nur Doppel: der andere TCO-Spieler
	gegner: string[]; // Klassierungen der Gegner nach `nr`
	rechnung: Rechnung;
};
export type Einsatz = { /* bisherige Felder unverändert */ partie: Partie };
export type SpielDerRunde = { datum: string; gegner: string };
/** Je Team das früheste eigene Spiel (Gruppe oder Auf-/Abstieg) der Runde; fehlt ein Team, ist es spielfrei. */
export async function ladeSpieleDerRunde(db: Db, saison: number, runde: number): Promise<Map<number, SpielDerRunde>>;
```
`ladeEigene` liest zusätzlich `datum` und den Gegner (Gruppe: der Name aus `heim`/`gast`, der nicht `icTeam.teamName` ist; Entscheid: `heimId === teamId ? gastName : heimName`). `einsatz.zehntel` bleibt `partie.rechnung.zehntel`.

- [ ] **Step 1: Failing tests schreiben** (neues `describe('#111: Partie-Angaben', …)` mit eigener DB, Helfer aus `tests/hilfen/fantasy.ts`)
- `test('#111: Doppel trägt Partner, Gegner-Klassierungen, Position, Datum und die Rechnung')`: Team 1, Begegnung 10 (Runde 1, `2027-05-08`), Doppel Position 2 mit `stId` 921001 (`name: 'Muster Hans'`, R6, `nr: 1`) und 921002 (`'Beispiel Paul'`, R7, `nr: 2`), Sätze `['6:3','6:4']`, `gegner: ['R5','R5']` → der Einsatz von 921001 hat `partie.partner` `{ name: 'Beispiel Paul', klassierung: 'R7' }`, `partie.gegner` `['R5','R5']`, `position: 2`, `datum: '2027-05-08'`, `partie.rechnung.zehntel === einsatz.zehntel === 172`.
- `test('#111: Einzel ohne Partner')`: `partie.partner === null`.
- `test('#111: Spiel der Runde: Gruppe und Auf-/Abstieg, früheste Begegnung, spielfrei fehlt')`: Team 1 mit zwei Begegnungen in Runde 1 (`2027-05-09`, `2027-05-08`) → `{ datum: '2027-05-08', gegner: 'TC Gegner' }`; Team 2 nur Entscheid (`legeEntscheidAn`, `tcoHeim: false`) in Runde 1 → `gegner: 'TC Gegner'`; Team 3 ohne Begegnung in Runde 1 → `map.has(3) === false`.

- [ ] **Step 2: Rot prüfen** — Run: `npx vitest run src/lib/server/fantasy/einsatz.db.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implementieren** (Partner = die andere `seite: 'tco'`-Zeile derselben Partie; Gegner nach `nr`).
- [ ] **Step 4: Grün prüfen** — Expected: PASS; dazu `npx vitest run src/lib/server/fantasy` grün (Wertung, Melden unverändert).
- [ ] **Step 5: Commit** — `feat: Einsätze mit Partie-Angaben und Spiel je Runde (#111)`

---

### Task 5: Rechnung je Platz und Schnittstelle der Aufstellung (Server + Abruf-Typ)

**Files:**
- Modify: `src/lib/server/fantasy/platz.ts`, `src/lib/server/fantasy/schnittstellen.ts` (`getFantasyAufstellung`), `src/lib/server/fantasy/spieler.ts` (`ladeTeamNamen`), `src/lib/fantasy/api.ts` (Typ `AufstellungDetail`)
- Test: `src/lib/server/fantasy/platz.test.ts`, `src/lib/server/fantasy/schnittstellen.db.test.ts`

**Interfaces:**
- Consumes: `Partie`, `ladeSpieleDerRunde` (Task 4), `ordneTeams`/`TeamOrdnung` (Task 3).
- Produces (Server): `PlatzPunkte` zusätzlich
```ts
einzelPartien: GezaehltePartie[]; doppelPartien: GezaehltePartie[]; // der zählenden Prio, nach datum, position
prio1Gespielt: boolean; prio2Gespielt: boolean; // irgendeine Partie für das Team in der Runde
export type GezaehltePartie = Partie & { klassierung: string }; // Klassierung des gezählten Spielers
```
`ladeTeamNamen(db, saison)` gibt `Map<number, { teamName; liga; wettbewerb; reihenfolge }>` in der Team-Reihenfolge (Einfügereihenfolge der Map).
- Produces (Oberfläche, `api.ts`):
```ts
export type PartieDetail = {
	position: number; klassierung: string; saetze: string[]; aufgabe: 'tco' | 'gegner' | null;
	partner: { name: string; klassierung: string } | null; gegner: string[];
	games: number; gewonneneSaetze: number; sieg: boolean; wo: boolean; grund: number;
	faktor: number; klassierungFehlt: boolean; halb: boolean; punkte: number; // punkte = zehntel / 10
};
export type AufstellungDetail = {
	herkunft: 'eigene' | 'vorrunde'; runde: number; punkte: number | null;
	/** Runden nach ihrem Stichtag mit gültiger Aufstellung dieser Teilnahme, aufsteigend. */
	runden: number[];
	plaetze: {
		/* bisherige Felder */
		/** Titelzeile: Einzel bzw. Doppel samt Captain-Verdopplung; null = keine Punkte dieser Art oder vor dem Stichtag. */
		einzelSpalte: number | null; doppelSpalte: number | null;
		prio1Gespielt: boolean; prio2Gespielt: boolean;
		rechnung: { einzel: PartieDetail[]; doppel: PartieDetail[] }; // leer vor dem Stichtag
		/** Frühestes Spiel des Teams in der Runde; null = spielfrei. */
		spiel: { datum: string; gegner: string } | null;
	}[];
};
```
Reihenfolge von `plaetze`: Team-Reihenfolge; nach dem Stichtag stabil nach `punkte` absteigend. `runden` enthält nur Runden mit `stichtag <= jetzt`, für die `ladeGueltigeAufstellung` etwas liefert. Jedes Feld wird einzeln gesetzt (kein Spread von `Partie` oder `PlatzPunkte`).

- [ ] **Step 1: Failing Einheitstest** in `platz.test.ts`: `test('#111: Prio 2 zählt im Doppel, Prio 1 hat gespielt; Partien der zählenden Prio')` — Prio 1 nur Einzel, Prio 2 Doppel → `einzel: 1, doppel: 2, prio1Gespielt: true, prio2Gespielt: true, doppelPartien.length === 1`; zwei Einzel derselben Prio in einer Runde → `einzelPartien.length === 2`, `einzelZehntel` = Summe.

- [ ] **Step 2: Failing DB-Tests** in `schnittstellen.db.test.ts`, neues `describe('#111: Aufstellung mit Rechnung', …)` (eigene DB `fantasyrechnung`, Saison 2027): Team 1 `liga: '3L Herren 1'`, Team 2 `'2L Damen'`, Team 3 `'35+ 1L Herren'`, Team 4 `'2L Herren 1'`; Runde 1 `2027-05-08` für Team 1–3, Team 4 ohne Begegnung in Runde 1; Runde 2 `2027-05-22` für alle. Team 1: Einzel Prio 1 (921001, `'Muster Hans'`, R6) 6:4 6:4 gegen N4; Doppel Prio 2 (921002, `'Beispiel Paul'`, R7) mit Partner 921009 (`'Probe Max'`, R8) gegen R7/R8; Captain Team 1. Team 2: Begegnung mit Bericht, aber Prios 921003/921004 ohne Einsatz. Team 3: Begegnung ohne Bericht. Teilnahme ab Runde 1, eigene Aufstellung in Runde 1 mit allen vier Teams, keine eigene in Runde 2.
- `test('#111: Rechnung je Art mit Teilen, Partner und Gegnern; Spalten mit Captain')`: Platz Team 1 `rechnung.einzel[0]` toEqual `{ position: 1, klassierung: 'R6', saetze: ['6:4','6:4'], aufgabe: null, partner: null, gegner: ['N4'], games: 12, gewonneneSaetze: 2, sieg: true, wo: false, grund: 28, faktor: 1900, klassierungFehlt: false, halb: false, punkte: 53.2 }`; `rechnung.doppel[0].partner` `{ name: 'Probe Max', klassierung: 'R8' }`; `einzelSpalte === 2 * einzelPunkte`, `doppelSpalte === 2 * doppelPunkte`, `doppel: 2`, `prio1Gespielt: true`.
- `test('#111: Spiel, spielfrei und Spiel fehlt je Team')`: Team 2 `spiel: { datum: '2027-05-08', gegner: 'TC Gegner' }`, `einzel: null, doppel: null, prio1Gespielt: false, prio2Gespielt: false, spielFehlt: false`; Team 3 `spielFehlt: true`; Team 4 `spiel: null`.
- `test('#111: Plätze nach Punkten, Gleichstand in der Team-Reihenfolge')`: nach dem Stichtag hat nur Team 1 (`3L Herren 1`) Punkte, die übrigen 0 → `plaetze.map(p => p.teamId)` = `[1, 2, 3, 4]` (Gleichstand nach Regel: `2L Damen`, `35+ 1L Herren`, `2L Herren 1`). Vor dem Stichtag (`jetzt` vor Runde 1) gilt die reine Team-Reihenfolge `[2, 3, 4, 1]`.
- `test('#111: Runden der Rundenwahl; Runde 2 übernommen')`: nach Runde 2 → `runden: [1, 2]`; Runde 2 hat `herkunft: 'vorrunde', runde: 1`; vor dem Stichtag von Runde 2 → `runden: [1]`.
- `test('#111: später Einstieg ohne Runde 1')`: zweite Teilnahme mit eigener Aufstellung erst in Runde 2 → `runden: [2]`; Runde 1 → 404.
- `test('#111: nach dem 1.1. eigene mit Runden, fremde 404')`: `jetzt` = `2028-01-02T10:00:00Z` → eigene 200 mit `runden: [1, 2]`, fremde 404.
- `test('#111: keine Personennummer in der Antwort')`: Antworttext matcht nicht `/92\d{4}/`; rekursiver Gang durch das JSON findet keinen Schlüssel `stId`, `begegnungId`, `prio1`/`prio2` als Zahl.
- Bestehenden Test «Aufstellung: fremde vor dem Stichtag 404, danach mit einzel, doppel, punkte; keine Personennummer» (`toEqual` der Plätze) um die neuen Felder ergänzen: `einzelSpalte: 64.4, doppelSpalte: null, prio1Gespielt: true, prio2Gespielt: false, spiel: { datum: expect.any(String), gegner: 'TC Gegner' }, rechnung: { einzel: [expect.objectContaining({ punkte: 32.2, faktor: 1150 })], doppel: [] }` und `runden` im `toMatchObject`.

- [ ] **Step 3: Rot prüfen** — Run: `npx vitest run src/lib/server/fantasy/platz.test.ts src/lib/server/fantasy/schnittstellen.db.test.ts` — Expected: FAIL an den neuen Feldern.
- [ ] **Step 4: Implementieren** — `platzPunkte` sammelt die Partien; `getFantasyAufstellung` lädt `ladeSpieleDerRunde`, baut `PartieDetail` je Feld, ordnet über `ladeTeamNamen` (Team-Reihenfolge) und danach stabil nach Zehnteln, berechnet `runden`. Typ `AufstellungDetail` in `api.ts` nachführen.
- [ ] **Step 5: Grün prüfen** — Expected: PASS; `npx vitest run src/lib/server/fantasy src/lib/fantasy` grün.
- [ ] **Step 6: Commit** — `feat: Aufstellung mit Rechnung je Partie, Spiel je Team und Runden (#111)`

---

### Task 6: Team-Reihenfolge an allen neutralen Stellen (Server)

**Files:**
- Modify: `src/lib/server/interclub/ansicht.ts` (`ladeUebersicht`: Teams; Spiele-Gleichstand statt `teamId`), `src/lib/server/interclub/folgen.ts` (`ladeGefolgteTeams`-Liste Z. 70–83, `ladeAlleGefolgtenTeams`: Saison absteigend, dann Reihenfolge), `src/lib/server/interclub/melden.ts` (`nachReihenfolge`), `src/lib/server/fantasy/spieler.ts` (`ladeWaehlbareTeams`), `src/lib/server/fantasy/vorgabe.ts` (`ladeTeamsOhneVorsaison`), `src/lib/server/fantasy/schnittstellen.ts` (`getFantasySpieler`: `teams` aus `ladeTeamNamen` ohne Sortierung nach Nummer, `spieler[].teams` in Team-Reihenfolge)
- Test: `ansicht.db.test.ts`, `folgen.db.test.ts`, `melden.db.test.ts`, `spieler.db.test.ts`, `vorgabe.db.test.ts`, `schnittstellen.db.test.ts` (je unter `src/lib/server/<modul>/`)

**Interfaces:**
- Consumes: `ordneTeams`, `vergleicheTeams` (Task 3). Abfragen lesen dafür `wettbewerb` und `reihenfolge` mit; `orderBy(reihenfolge, teamId)` entfällt zugunsten von `ordneTeams`.

- [ ] **Step 1: Failing tests** — In jeder genannten Testdatei ein Test `#111: … in der Team-Reihenfolge` mit vier Teams, deren `reihenfolge` der Regel widerspricht: teamId 1 `'3L Herren 1'` (reihenfolge 1), 2 `'2L Damen'` (2), 3 `'35+ NLA Herren'` (3), dazu wo der Wettbewerb vorkommt teamId 4 `jic` `'Kids 10&U'` (0) → erwartete Folge `[2, 3, 1, 4]` (ohne Junioren `[2, 3, 1]`). Für `melden.ts`: zwei gefolgte TCO-Teams im selben Spiel (teamId 1 `'3L Herren 1'`, teamId 2 `'2L Damen'`) → Push-Text und Link nennen Team 2. Bestehende Tests mit Standard-Liga `'NLC'` bleiben unverändert grün (Gleichstand → `reihenfolge` → `teamId`).
- [ ] **Step 2: Rot prüfen** — Run: `npx vitest run src/lib/server/interclub src/lib/server/fantasy` — Expected: FAIL nur in den neuen Tests.
- [ ] **Step 3: Implementieren.**
- [ ] **Step 4: Grün prüfen** — gleicher Befehl, Expected: PASS.
- [ ] **Step 5: Commit** — `feat: Team-Reihenfolge auf Interclub-Seite, Benachrichtigungen, Push, Auskunft und in Fantasy (#111)`

---

### Task 7: Texte der Rechnung und der Gründe (Oberfläche, rein)

**Files:**
- Modify: `src/lib/fantasy/anzeige.ts` (neu unten; `festZeilen` und `FestSpiel` entfernen), `src/lib/fantasy/PlatzzeileFest.svelte` (nur noch der Zweig ohne Punkte: zwei Prios)
- Test: `src/lib/fantasy/anzeige.test.ts` (Tests zu `festZeilen` entfernen)

**Interfaces:**
- Consumes: `PartieDetail`, `AufstellungDetail` (Task 5); `datumText` aus `src/lib/interclub/anzeige.ts`; `punkteText`.
- Produces:
```ts
type Platz = AufstellungDetail['plaetze'][number];
export function faktorZahl(tausendstel: number): string; // 1150 → '1.15', 1000 → '1', 925 → '0.925', 850 → '0.85'
export function partieZeile(art: 'einzel' | 'doppel', p: PartieDetail): string; // 'Einzel 1 gegen R5', 'Doppel 2 gegen R7 / R8'; unbekannte Klassierung '?'; ohne Gegner 'Einzel 1'
export function saetzeText(p: PartieDetail): string; // '1:6 6:3 2:6', mit Aufgabe '6:0 4:3 Aufgabe', w.o. 'w.o.'
export function rechnungZeile(p: PartieDetail): string; // '9 Games · 1 Satz · ohne Sieg = 12' | 'w.o.: 5 Punkte'
export function faktorZeile(p: PartieDetail): string; // 'Gegner stärker × 1.15 = 13.8' | 'Gegner gleich stark × 1 · halb = 14.0' | 'Klassierung fehlt × 1 = 28.0'
export function gruendeDerArt(platz: Platz, art: 'einzel' | 'doppel', name: string): string[];
export function nullGruende(platz: Platz, runde: number, uebernommenAus: number | null): string[]; // [] wenn nicht zutreffend
export function captainZeile(platz: Platz): string | null;
```

- [ ] **Step 1: Failing tests** (Werte wörtlich, Namen erfunden):
- `faktorZahl`: 1150 → `'1.15'`, 1000 → `'1'`, 925 → `'0.925'`, 850 → `'0.85'`, 2000 → `'2'`, 400 → `'0.4'`.
- `rechnungZeile`: `{ games: 9, gewonneneSaetze: 1, sieg: false, grund: 12, wo: false }` → `'9 Games · 1 Satz · ohne Sieg = 12'`; `{ games: 3, gewonneneSaetze: 0, … grund: 3 }` → `'3 Games · 0 Sätze · ohne Sieg = 3'`; `{ games: 12, gewonneneSaetze: 2, sieg: true, grund: 28 }` → `'12 Games · 2 Sätze · Sieg = 28'`; `wo: true, sieg: true` → `'w.o.: 5 Punkte'`; `wo: true, sieg: false` → `'w.o.: 0 Punkte'`.
- `faktorZeile`: `faktor: 1150, halb: false, punkte: 13.8` → `'Gegner stärker × 1.15 = 13.8'`; `faktor: 925, halb: true, punkte: 1.4` → `'Gegner schwächer × 0.925 · halb = 1.4'`; `faktor: 1000, halb: true, punkte: 14` → `'Gegner gleich stark × 1 · halb = 14.0'`; `klassierungFehlt: true, faktor: 1000, punkte: 28` → `'Klassierung fehlt × 1 = 28.0'`.
- `partieZeile('einzel', { position: 1, gegner: ['R5'] })` → `'Einzel 1 gegen R5'`; `('doppel', { position: 2, gegner: ['R7','R8'] })` → `'Doppel 2 gegen R7 / R8'`; `gegner: ['', 'R8']` → `'Doppel 2 gegen ? / R8'`; `gegner: []` → `'Einzel 1'`.
- `saetzeText`: `['6:0','4:3']` mit `aufgabe: 'gegner'` → `'6:0 4:3 Aufgabe'`; `wo: true` → `'w.o.'`.
- `gruendeDerArt`: `einzel: 2, prio1Gespielt: true` → `['Prio 1 ohne Einzel → Prio 2']`; `doppel: 2, prio1Gespielt: false` → `['Prio 1 spielte nicht → Prio 2']`; `doppel: null` → `['Prio 1 und Prio 2 ohne Doppel']`; Einzel mit `aufgabe: 'tco'` und drei Sätzen, Name `'Muster Hans'` → enthält `'Muster Hans gab im 3. Satz auf'`; Doppel mit `aufgabe: 'tco'`, zwei Sätze → `'Doppel gab im 2. Satz auf'`.
- `nullGruende`: beide Arten `null`, `spiel: { datum: '2027-05-03', gegner: 'Zollikofen' }` (ein Montag – Wochentag aus `datumText`), Prios `'Muster Hans'`/`'Beispiel Paul'` → `['Team spielte: Mo 03.05. gegen Zollikofen', 'Muster Hans (Prio 1) nicht eingesetzt', 'Beispiel Paul (Prio 2) nicht eingesetzt']`; `spiel: null`, `teamName: 'Olten 2'`, Runde 2, übernommen aus 1 → `['Olten 2 ist in Runde 2 spielfrei.', 'Aufstellung aus Runde 1 galt weiter.', 'Team ohne Spiel: 0 Punkte']`; ohne Übernahme ohne die mittlere Zeile; `spielFehlt: true` → `[]`; eine Art mit Punkten → `[]`.
- `captainZeile`: `captain: true, einzelPunkte: 13.8, doppelPunkte: 1.4, punkte: 30.4` → `'Captain: (13.8 + 1.4) × 2 = 30.4'`; nur Einzel 13.8, `punkte: 27.6` → `'Captain: 13.8 × 2 = 27.6'`; `captain: false` oder `punkte: 0` → `null`.

- [ ] **Step 2: Rot prüfen** — Run: `npx vitest run src/lib/fantasy/anzeige.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implementieren** (Datum über `datumText(spiel.datum)`; Zahlen über `punkteText`; keine Arithmetik ausser Formatieren).
- [ ] **Step 4: Grün prüfen** — Expected: PASS; `npm run check` (Svelte-Check) ohne Fehler wegen entfernter `festZeilen`.
- [ ] **Step 5: Commit** — `feat: Texte der Rechnung und der Gründe für die Resultat-Tabelle (#111)`

---

### Task 8: Resultat-Tabelle auf der Aufstellung nach dem Stichtag (Oberfläche)

**Files:**
- Create: `src/lib/fantasy/ResultatTabelle.svelte` (Kopfzeile + je Platz `ResultatTeam`), `src/lib/fantasy/ResultatTeam.svelte` (ein `details` mit Titelzeile und Blöcken)
- Modify: `src/lib/design/fantasy.css`, `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.svelte`
- Test: `tests/e2e/fantasy.test.ts`

**Interfaces:**
- Consumes: Task 5 (`AufstellungDetail`), Task 7 (Texte), `istKlappeOffen`/`merkeKlappe` aus `src/lib/ui/klappe.ts`.
- Produces: `ResultatTabelle` Props `{ plaetze: AufstellungDetail['plaetze']; runde: number; uebernommenAus: number | null }`. Jedes `details` trägt `data-stelle="fantasy-resultat:<teamId>"`, öffnet mit `istKlappeOffen('fantasy-resultat:<teamId>')`, merkt sich `ontoggle` per `merkeKlappe`. Task 9/10 bauen darauf.

CSS (aus dem Entwurf, Namen nach Leitbild), in `fantasy.css`:
```css
.resultat-kopf, .resultat-zeile { display: grid; grid-template-columns: minmax(0, 1fr) 2.9rem 2.9rem 3.3rem 0.8rem; column-gap: var(--abstand-2); align-items: baseline; }
.resultat-kopf { font-size: var(--groesse-klein); color: var(--farbe-text-leise); padding-bottom: var(--abstand-2); }
.resultat-kopf > :nth-child(n + 2), .resultat-zahl { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
details.resultat.karte-teil > summary.resultat-zeile { display: grid; font-weight: 400; min-height: var(--tippflaeche); }
details.resultat.karte-teil > summary.resultat-zeile::after { justify-self: end; }
.resultat-team { font-weight: 700; min-width: 0; }
.resultat-total { font-weight: 700; font-size: var(--groesse-gross); }
.resultat-leer { color: var(--farbe-text-leise); }
.resultat-detail { font-size: var(--groesse-klein); display: grid; gap: var(--abstand-3); padding-bottom: var(--abstand-3); }
.resultat-block p { margin: 0; white-space: nowrap; }
.resultat-wer { display: flex; justify-content: space-between; align-items: baseline; border-bottom: var(--rand-duenn) solid var(--farbe-linie); margin-bottom: var(--abstand-1); }
.resultat-wer .resultat-zahl, .resultat-art { font-weight: 700; }
.resultat-rechnung { font-variant-numeric: tabular-nums; }
.resultat-captain { margin: 0; font-weight: 600; white-space: nowrap; }
.resultat-detail .partie-saetze { font-weight: 700; }
```
dazu bei grosser Schrift (dieselbe Bedingung wie die Kopfleiste im Rahmen) `white-space: normal` für `.resultat-block p` und `.resultat-captain`.

- [ ] **Step 1: Failing E2E** — neuer Test `#111: Resultat einer Runde: Tabelle nach Punkten, aufgeklappt die Rechnung` (iPhone und PC, wie die #107-Tests; `spieltBeispielSaisonMit`, `meldeAn`, direkt `/fantasy/aufstellung/<teilnahme>/1`):
  - In der Region «Deine Plätze» stehen `'Tippe auf ein Team: wer gezählt hat und woher die Punkte kommen.'` und die Kopfzeile `Team`, `Einzel`, `Doppel`, `Total`.
  - Die Totals (`.resultat-total`, keine Rolle vorhanden) in DOM-Reihenfolge sind absteigend.
  - Die erste Titelzeile (`getByRole('group')` bzw. `details` → `summary`) hat einen zugänglichen Namen, der `Einzel`, `Doppel` und `Total` enthält.
  - Nach Klick auf die erste Titelzeile: im offenen Bereich eine Zeile `/^\d+ Games · \d+ (Satz|Sätze) · (Sieg|ohne Sieg) = \d+$|^w\.o\.: [05] Punkte$/` und eine Zeile `/× [\d.]+( · halb)? = \d+\.\d$/`.
  - Spielfrei aus der echten Antwort, abgeändert per `aendereAntwort` (ein Platz mit `einzel: null, doppel: null, einzelSpalte: null, doppelSpalte: null, punkte: 0, spiel: null, spielFehlt: false, rechnung: { einzel: [], doppel: [] }`) → nach Aufklappen `'<teamName> ist in Runde 1 spielfrei.'` und `'Team ohne Spiel: 0 Punkte'`.
  - `pruefeBildschirm(page, info, 'fantasy-resultat-zu')`, nach dem Aufklappen `'fantasy-resultat-auf'`.
  - Bestehenden Test «#107: Nach dem Stichtag ist die Aufstellung fest …» anpassen: `plaetze.getByText(/^Einzel: /)` ersetzen durch die Tipp-Zeile oben; «Spiel fehlt» bleibt sichtbar (Plakette in der Titelzeile).
- [ ] **Step 2: Rot prüfen** — Run (Hintergrund): `npm run e2e -- tests/e2e/fantasy.test.ts -g "#111: Resultat"` — Expected: FAIL.
- [ ] **Step 3: Implementieren** — Seite: nach dem Stichtag `ResultatTabelle` statt der `PlatzzeileFest`-Schleife, vorher wie bisher; Untertitel bei `herkunft === 'vorrunde'` «Runde n · Aufstellung aus Runde m übernommen». Titelzeile: Team (+ *Captain*, + Plakette «Spiel fehlt»), `einzelSpalte`, `doppelSpalte` (sonst «–»), `punkte`; jede Zahl mit `<span class="vorlesen">Einzel</span>` usw. Block je Art: Kopf mit `einzelPunkte`/`doppelPunkte` (bzw. «0.0» leise bei `null`), dann je Partie Name + Klassierung + «Prio n», `gruendeDerArt`, Partner-Zeile, `partieZeile` · `saetzeText`, `rechnungZeile`, `faktorZeile`; `captainZeile`; ohne Punkte beider Arten `nullGruende` statt der Blöcke. Danach Svelte-Autofixer.
- [ ] **Step 4: Grün prüfen** — gleicher Befehl, Expected: PASS auf iPhone und PC; danach `npm run e2e -- tests/e2e/fantasy.test.ts` grün.
- [ ] **Step 5: Commit** — `feat: Resultat-Tabelle mit Rechnung je Team (#111)`

---

### Task 9: Wischen, Stelle halten und Offenbleiben in der Rundenwahl; Rangliste und Spieler

**Files:**
- Create: `src/lib/ui/wischen.ts`, `src/lib/ui/wischen.test.ts`, `src/lib/ui/stelle.ts`, `src/lib/ui/stelle.test.ts`
- Modify: `src/lib/ui/klappe.ts` (+ `klappe.test.ts`), `src/lib/fantasy/Rundenwahl.svelte`, `src/lib/design/fantasy.css`, `src/routes/fantasy/rangliste/+page.svelte`, `src/routes/fantasy/spieler/+page.svelte`
- Test: `tests/e2e/fantasy.test.ts`

**Interfaces:**
- Produces:
```ts
// wischen.ts
export const WISCH = { strecke: 50, rand: 24, verhaeltnis: 2 } as const;
export type Punkt = { x: number; y: number };
export function wischRichtung(start: Punkt, ende: Punkt, breite: number): 'vor' | 'zurueck' | null; // nach links = 'vor'
export function wischen(aktion: (r: 'vor' | 'zurueck') => void): Attachment<HTMLElement>; // nur pointerType touch/pen, isPrimary; ignoriert Start in waagrecht scrollendem Nachfahren; pointercancel setzt zurück
// stelle.ts
export function neueScrollhoehe(e: { scrollTop: number; vorher: number | null; nachher: number | null; rundenwahlOben: number; flaecheOben: number }): number;
// vorher/nachher: Abstand des Ankers zur Oberkante des Fensters vor/nach dem Wechsel (null = kein Anker bzw. fehlt jetzt)
// klappe.ts
export function istKlappeOffen(name: string, anfang?: boolean): boolean; // anfang gilt, solange nichts gemerkt ist
export function merktKlappenMit(praefix: string): boolean;
```
`Rundenwahl.svelte` neu: Props zusätzlich `mitGesamt?: boolean` (Vorgabe `true`; `false` → `.rundenwahl-runde` «Runde n» statt Umschalter) und `children: Snippet` (der Inhalt unter der Rundenwahl, in `<div class="wischflaeche" {@attach wischen(…)}>`); `onwahl` darf ein `Promise` zurückgeben. Bei jedem Wechsel (Pfeil, Wisch, Umschalter): Anker = zuletzt per `toggle` (Erfassung am Wrapper, `capture`) oder `pointerdown` berührtes Element mit `data-stelle` innerhalb der Wischfläche; vorher dessen `getBoundingClientRect().top` merken, `await onwahl(neu)`, `await tick()`, dann `rollbereich.scrollTop = neueScrollhoehe(…)` (Rollbereich = `closest('.rollbereich')`, Anker per `[data-stelle="…"]` neu suchen).

- [ ] **Step 1: Failing Einheitstests**
- `wischRichtung({x:200,y:300},{x:120,y:310},390)` → `'vor'`; `{x:120}→{x:200}` → `'zurueck'`; Strecke 49 → `null`; `dx 60, dy 40` → `null`; Start `x: 10` bzw. `x: 375` bei Breite 390 → `null`.
- `neueScrollhoehe({ scrollTop: 400, vorher: 250, nachher: 310, … })` → `460`; `nachher: null`, `rundenwahlOben: -80`, `flaecheOben: 60` → `260`; `nachher: null`, Rundenwahl sichtbar (`rundenwahlOben: 100, flaecheOben: 60`) → `400`; `vorher: null` → `400`.
- `istKlappeOffen('x:1', true)` → `true` ohne Gemerktes; nach `merkeKlappe('x:1', false)` → `false`; `merktKlappenMit('x:')` → `true`, `merktKlappenMit('y:')` → `false`.
- [ ] **Step 2: Failing E2E** — `#111: Spieler: Wischen blättert die Runde, das Team bleibt offen, die Stelle bleibt` (iPhone und PC): Reiter *Spieler*, neueste Runde gewählt; zweites Team öffnen (Titelzeile per Name); dessen `boundingBox().y` merken; Wisch nach rechts auf `.wischflaeche` mit `dispatchEvent('pointerdown'|'pointermove'|'pointerup', { pointerType: 'touch', isPrimary: true, pointerId: 1, clientX, clientY })` von x 120 nach 260 → Umschalter zeigt die vorherige Runde (`getByRole('button', { name: 'Runde 1' })` mit `aria-pressed="true"`), das Team ist offen, seine Titelzeile liegt ±2 px auf derselben Höhe; Wisch ab x 10 ändert nichts; Wisch nach rechts in der ersten Runde ändert nichts; Wisch nach links → neueste Runde. Auf der *Rangliste*: Wisch nach rechts → Kartenkopf «Runde 1».
- [ ] **Step 3: Rot prüfen** — Run: `npx vitest run src/lib/ui` (FAIL) und im Hintergrund `npm run e2e -- tests/e2e/fantasy.test.ts -g "#111: Spieler"` (FAIL).
- [ ] **Step 4: Implementieren** — `wischen.ts`, `stelle.ts`, `klappe.ts`; Rundenwahl wie oben; CSS `.wischflaeche { touch-action: pan-y pinch-zoom; }` und `.rundenwahl-runde` (fett, mittig, Höhe wie der Umschalter) in `fantasy.css`; Rangliste: Inhalt unter der Rundenwahl als `children`; Spieler: `open={i === 0}` ersetzen durch `istKlappeOffen('fantasy-spieler:<teamId>', anfangOffen === teamId)` mit `anfangOffen` = erstes Team beim ersten Aufbau, nur wenn `!merktKlappenMit('fantasy-spieler:')`; `ontoggle` merkt; `data-stelle` je `details`. Svelte-Autofixer.
- [ ] **Step 5: Grün prüfen** — beide Befehle PASS; `npm run e2e -- tests/e2e/fantasy.test.ts` grün (Test «#107: Rangliste blättert …» unverändert).
- [ ] **Step 6: Commit** — `feat: Wischen in der Rundenwahl, offene Bereiche und Stelle bleiben beim Blättern (#111)`

---

### Task 10: Rundenwahl auf der Aufstellung (Oberfläche)

**Files:**
- Modify: `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.svelte`
- Test: `tests/e2e/fantasy.test.ts`

**Interfaces:**
- Consumes: `Rundenwahl` mit `mitGesamt={false}`, `children`, `onwahl` als Promise (Task 9); `AufstellungDetail.runden` (Task 5); `holeFantasyAufstellung` aus `api.ts`; `leiteUmNachAktion` aus `src/lib/login/waechter.ts`; `replaceState` aus `$app/navigation` (Shallow Routing, Doku holen); `ResultatTabelle` (Task 8).

Verhalten: Die Seite hält `angezeigt = { runde, aufstellung }`, beginnend mit `data` (bei neuem `data` wieder von dort). Die Rundenwahl steht nur nach dem Stichtag und wenn `aufstellung.runden` die angezeigte Runde enthält. `onwahl(n)`: `holeFantasyAufstellung(teilnahme, n)`; `abgemeldet` → `leiteUmNachAktion`; `ok` → `angezeigt` ersetzen und `replaceState(<Pfad der Runde n>, {})`; eine ältere Antwort, die nach einer neueren eintrifft, wird verworfen (Zähler); sonst bleibt die Runde. Untertitel, Rang und *Punktestand* folgen der angezeigten Runde (Rang aus der schon geladenen Rangliste). Die Kachel «Deine Aufstellung in Runde n-1» bleibt unverändert.

- [ ] **Step 1: Failing E2E** — `#111: Aufstellung: Runden wählen, Team bleibt offen und gemerkt` (iPhone und PC; `spieltBeispielSaisonMit`, Runden 1 und 2 vorbei):
  - Über *Rangliste* → eigener Name → `/fantasy/aufstellung/<t>/2`; Text «Runde 2» in der Rundenwahl, Pfeil «Nächste Runde» unsichtbar.
  - Ein Team öffnen (Titelzeile per Team-Name), `boundingBox().y` merken; Wisch nach rechts → `toHaveURL(/\/fantasy\/aufstellung\/\d+\/1$/)`, Untertitel `/^Runde 1 · /`, Team offen, Höhe ±2 px.
  - «Nächste Runde» antippen → wieder Runde 2.
  - Mit `aendereAntwort` auf `**/api/fantasy/aufstellung/*/1` das geöffnete Team aus `plaetze` entfernen; in Runde 2 offen → Wisch nach rechts (Team fehlt, Rundenwahl sichtbar) → Wisch nach links → Team wieder offen.
  - `page.goBack()` führt zur *Rangliste* (keine Einträge im Verlauf durch das Blättern).
- [ ] **Step 2: Rot prüfen** — Hintergrund: `npm run e2e -- tests/e2e/fantasy.test.ts -g "#111: Aufstellung"` — Expected: FAIL.
- [ ] **Step 3: Implementieren**, Svelte-Autofixer.
- [ ] **Step 4: Grün prüfen** — Expected: PASS; ganzer `tests/e2e/fantasy.test.ts` grün.
- [ ] **Step 5: Commit** — `feat: Rundenwahl mit Wischen auf der Aufstellung nach dem Stichtag (#111)`

---

### Task 11: Regeln übersichtlich (Oberfläche)

**Files:**
- Modify: `src/routes/fantasy/regeln/+page.svelte`, `src/lib/design/fantasy.css`
- Test: `tests/e2e/fantasy.test.ts`

Inhalt wörtlich aus Entwurf G1 (je Thema eine `details.karte.klappe.regel`, nur das erste offen):
- **Aufstellen** — Liste: «Je Runde **6 Teams**, die spielen; spielen weniger, alle.» · «Je Team **2 Spieler**: Prio 1 und Prio 2.» · «Ein Team ist **Captain** (Captain-Zeichen): zählt doppelt.» — Zwischentitel «Wer zählt», Tabelle *Wenn … | zählt*: Prio 1 spielt Einzel und Doppel | Prio 1 · Prio 1 spielt nur Einzel oder nur Doppel | andere Art: Prio 2 · Prio 1 spielt nicht | Prio 2 · Keiner der beiden spielt | 0 · Team spielt nicht (spielfrei) | 0.
- **Stichtag** — Liste: «Ändern bis **24 Uhr am Tag vor dem ersten Spiel** der Runde (Runde ab Samstag: Freitag 24 Uhr).» · «Nichts eingetragen: Es gilt die Aufstellung der Vorrunde, auch mit Teams, die jetzt spielfrei sind.» · «Für deine erste Runde brauchst du eine eigene.»
- **So gibt es Punkte** — «Je Partie, für deinen Spieler:» Tabelle *Was | Punkte*: Sieg | 10 · Gewonnener Satz | 3 · Gewonnenes Game | 1 · Match-Tiebreak gewonnen | 3, ohne Games · Sieg ohne Spiel (w.o.) | 5. Zwischentitel «Aufgabe», Tabelle *Wer gibt auf | zählt*: Gegner | Games + 2 Sätze + Sieg · Dein Spieler | Games + gewonnene Sätze. Zwischentitel «Faktoren», Tabelle *Was | Faktor*: Gegner 1 Stufe stärker (Einzel) | × 1.15 · Gegner 1 Stufe schwächer (Einzel) | × 0.85 · Doppel: je Stufe beider zusammen | ± 0.075 · Grenzen | 0.4 bis 2.0 · Doppel | halb · Captain | doppelt. Leise: «Stufen: R9 = 1 … R1 = 9, N4 = 10 … N1 = 13. Ohne Klassierung: × 1.» (geprüft gegen `BEREICH`/`stufe`). `.regel-beispiel`: «**Beispiel** R6 gewinnt 6:2 6:3 gegen R7» · «12 Games · 2 Sätze · Sieg = 28» · «Gegner schwächer × 0.85 = 23.8».
- **Rangliste** — «Alle Runden zählen zusammen.» · «Gleich viele Punkte: vorn ist, wer mehr Captain-Punkte hat; sonst gleicher Rang.» · «Eine Runde ist **vorläufig**, bis alle Spielberichte da sind.»
- **Wer sieht was** — «Bis 31.12.: alle Mitglieder sehen die ganze Rangliste und die Aufstellungen, jede erst nach ihrem Stichtag.» · «Ab 1.1.: nur noch die Top 10; dein Rang und deine Aufstellungen bleiben für dich.» · «Punkte der Interclub-Spieler und Spieler der Runde sehen alle.» · «Wer mitspielt, bleibt bis Saisonende dabei.»

CSS (aus G1) in `fantasy.css`: `.regel-tabelle` (Breite 100 %, `border-collapse: collapse`, `--groesse-klein`, Rand `--abstand-2` oben / `--abstand-3` unten; Zellen links, `--abstand-1` innen, Linie `--rand-duenn` `--farbe-linie`; Kopf leise normal; letzte Spalte rechts, fett, `tabular-nums`, `nowrap`, `padding-left: --abstand-3`), `.regel-liste` (`padding-left: 1.2em`, Punkte `--abstand-1`), `.regel h3` (`--groesse-text`, oben `--abstand-3`), `.regel-beispiel` (`--farbe-marke-zart`, `--radius`, `--abstand-2`/`--abstand-3`, `--groesse-klein`, Zeilen `nowrap`).

- [ ] **Step 1: Failing E2E** — `#111: Regeln zeigen vier Tabellen und die Übernahme der Vorrunde` (iPhone und PC): Reiter *Regeln*; «Aufstellen» offen mit Tabelle (Spaltenköpfe `Wenn …`, `zählt`) und Zeile `Team spielt nicht (spielfrei)`; «So gibt es Punkte» öffnen → drei Tabellen mit Spaltenköpfen `Was`/`Punkte`, `Wer gibt auf`/`zählt`, `Was`/`Faktor`; «Stichtag» öffnen → Text `Nichts eingetragen: Es gilt die Aufstellung der Vorrunde, auch mit Teams, die jetzt spielfrei sind.`; `pruefeBildschirm(page, info, 'fantasy-regeln-tabellen')`.
- [ ] **Step 2: Rot prüfen** — Hintergrund: `npm run e2e -- tests/e2e/fantasy.test.ts -g "#111: Regeln"` — FAIL.
- [ ] **Step 3: Implementieren.**
- [ ] **Step 4: Grün prüfen** — PASS; Test «#107: Rangliste blättert … Regeln» weiter grün.
- [ ] **Step 5: Commit** — `feat: Regeln mit kurzen Listen und Tabellen (#111)`

---

### Task 12: Interclub-Reihenfolge im E2E, Doku, Nachweis (Orchestrator)

**Files:**
- Test: `tests/e2e/interclub.test.ts`
- Modify: Doku nach `grep` (unten)

- [ ] **Step 1: E2E Interclub-Seite** — `#111: Teams in der Regel des PL`: Ansicht *Teams*, Abschnitt Interclub: Liga-Zeilen der Kacheln in DOM-Reihenfolge = `['2L Damen', '30+ 2L Damen', '35+ NLA Herren', '35+ 1L Herren', '65+ 1L Herren', '2L Herren 1', '2L Herren 2', '35+ 2L Herren', '3L Herren 1', '3L Herren 2']`; Junioren: `['15&U Boys Liga B 1', '15&U Boys Liga B 2', '15&U Girls Liga B', '12&U Boys Liga B 1', '12&U Boys Liga B 2', '12&U Girls Liga B', 'Kids 10&U']` (Beispieldaten 2026). Die Regel selbst belegen Task 3 und Task 6; dieser Test belegt sie auf der Seite.
- [ ] **Step 2: Doku nachführen** — `grep -rn "spielt in Runde\|Prio 1 hat nicht gespielt\|reihenfolge\|Regeln" docs/arc42.md docs/fachmodell.md docs/glossar.md docs/datenschutz.md` und Fundstellen anpassen (Fantasy-Abschnitt: Schnittstelle der Aufstellung mit Rechnung; Team-Reihenfolge); Datenschutz bleibt (Spec: geprüft, keine neue Angabe). `make docs` grün.
- [ ] **Step 3: `make check`** einmal, im Hintergrund — Expected: grün («grüner Stand gemerkt»).
- [ ] **Step 4: Bilder gegen den Entwurf** — mit der Beispiel-Saison (erfundene Namen): Aufstellung zu (F1), auf (F2), übernommen/spielfrei (F3, per `page.route`), Regeln (G1), je iPhone 390 px; dazu Aufstellung auf bei 200 % Schrift. Bildvergleich mit den Entwurfsdateien; Abweichungen beheben oder dem PL zeigen. Bilder dem PL schicken; keine Namen der Testgruppe.
- [ ] **Step 5: Review** — superpowers Code-Review über den Branch und Agent `merge-reviewer`; Befunde beheben (eigene Commits).
- [ ] **Step 6: Gerät** — PL prüft Wischen auf dem iPhone über `make dev-handy` (synthetische Pointer-Ereignisse im E2E fangen ein `pointercancel` des Browsers nicht).
- [ ] **Step 7: Abschluss** — Fantasy-Ankündigung als PDF neu erzeugen (Regel PL, Quelle `intern/fantasy/`); nach dev mergen (Skill `tco-branching`, Merge-Commit), im Merge-Text «Datenschutz geprüft: keine neuen Angaben über Personen (Interclub-Spieler)».
