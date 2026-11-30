# Probelauf mit der echten Testgruppe – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Test so vorbereiten, dass die echte Testgruppe den Probelauf Akt 0–6 mit ihren eigenen Daten und echten Mails spielen kann.

**Architecture:** Zwei kleine Server-Schalter (`MAIL_ERLAUBT` für die Erlaubt-Liste, `TESTDATEN=aus` für ein leeres Test), ein lokales Umwandel-Werkzeug für den Fairgate-Export, danach Doku: Datenschutz und Drehbuch samt Generator `erzeuge.py`.

**Tech Stack:** TypeScript (Node, Vitest), Bash/Compose im Betrieb, Python-Standardbibliothek für `erzeuge.py`, Markdown.

**Spec:** `docs/superpowers/specs/2026-11-30-probelauf-echte-testgruppe-design.md`

**Worktree / Branch:** `/Users/KN/CAS/projekte/tco-app/.claude/worktrees/issue-40`, `docs/issue-40` (#40).

## Global Constraints

- Nie echte Namen, Adressen, Mail-Adressen oder Kontakt-IDs in Repo, Tests, Commits, Issues. Testdaten sind erfunden (`example.org`).
- Nichts unter `intern/` öffnen oder ausgeben; Werkzeuge geben nur Anzahlen und Feldnamen aus.
- Logs und Fehlertexte nennen nie einen Wert (keine Adresse, keinen Namen).
- Keine neue Abhängigkeit.
- Jede Verhaltensänderung beginnt mit einem roten Test (`npm run test:einheit -- <datei>`).
- Commits: Präfix `feat:`/`docs:`/`test:`, Dateien einzeln stagen, nie `git add -A`.
- Code-Branch → Eintrag unter «Unveröffentlicht» in `docs/versionen.md`.
- Zum Schluss `make check` im Hintergrund (nicht parallel zu einem anderen Prüflauf im selben Ordner).

## Review Focus

- `MAIL_ERLAUBT` mit Leerzeichen um die Kommas, leeren Einträgen (`a@x.org,,b@x.org`) oder Grossbuchstaben: Liste wird trotzdem richtig gelesen, Vergleich ohne Gross-/Kleinschreibung → Test in Task 1.
- `MAIL_ERLAUBT` gesetzt, `MAIL_NUR_AN` leer (Live-Fall): Mailer bleibt unverändert, nichts wird umgeleitet → Test in Task 1.
- `TESTDATEN=aus` zusammen mit einer schon gefüllten Datenbank: endet ohne Fehler, fasst nichts an → Test in Task 2.
- Fairgate-Export mit Windows-Zeilenenden oder ohne BOM: wird gleich gelesen → Test in Task 3.
- Handy mit `/`, `-`, `(0)` oder zu kurz: bereinigt bzw. leer, Ausgabe zählt leer gelassene Felder, kein Wert in der Ausgabe → Test in Task 3.

---

### Task 1: Erlaubt-Liste `MAIL_ERLAUBT`

**Files:**
- Modify: `src/lib/server/einstellungen.ts` (Typ `Einstellungen`, `leseEinstellungen`)
- Modify: `src/lib/server/login/mail.ts:70` (`leiteUm`)
- Modify: `src/lib/server/dienste.ts:53-55` (`baueMailer`), `scripts/testdaten.ts:102-105`
- Modify: `betrieb/compose.umgebung.yml` (nach `MAIL_NUR_AN`), `betrieb/geheim.env.example` (nach `MAIL_NUR_AN`)
- Test: `src/lib/server/einstellungen.test.ts`, `src/lib/server/login/mail.test.ts`

**Interfaces:**
- Produces: `Einstellungen.mailErlaubt: readonly string[]` (klein geschrieben, ohne Leereinträge; leer, wenn nicht gesetzt)
- Produces: `leiteUm(mailer: Mailer, ziel: string | undefined, erlaubt: readonly string[] = []): Mailer`

- [ ] **Step 1: Failing tests in `einstellungen.test.ts`**, neuer `describe('MAIL_ERLAUBT')`:
  - `ohne Angabe oder leer ist mailErlaubt []` → `expect(leseEinstellungen(vollstaendig).mailErlaubt).toEqual([])`, ebenso mit `MAIL_ERLAUBT: ''`.
  - `liest eine Liste, trimmt, ignoriert Leereinträge, schreibt klein` → `MAIL_ERLAUBT: ' A@Example.org , ,b@example.org'` ergibt `['a@example.org', 'b@example.org']`.
  - `wirft bei einem Eintrag ohne Adresse; der Fehlertext nennt keinen Wert` → `MAIL_ERLAUBT: 'a@example.org,keine adresse'` wirft `new Error('MAIL_ERLAUBT enthält keine Mail-Adresse')`.
- [ ] **Step 2: Failing tests in `mail.test.ts`**, im `describe('leiteUm')`:
  - `erlaubte Adresse geht unverändert hinaus` → `leiteUm(mailer, 'pl@example.org', ['testperson@example.org'])({ an: 'Testperson@Example.org', betreff: 'B', text: 'T' })` ruft den Mailer mit `an: 'Testperson@Example.org'`, `betreff: 'B'` auf.
  - `nicht erlaubte Adresse wird weiter umgeleitet` → `an: 'otto@example.org'` landet bei `pl@example.org` mit Betreff `[Test für otto@example.org] B`.
  - `ohne Ziel bleibt der Mailer unverändert, auch mit Liste` → `expect(leiteUm(mailer, undefined, ['a@example.org'])).toBe(mailer)`.
- [ ] **Step 3:** `npm run test:einheit -- src/lib/server/einstellungen.test.ts src/lib/server/login/mail.test.ts` → FAIL.
- [ ] **Step 4: Implement.** `leseEinstellungen`: split an `,`, trim, leere weg, jede Adresse gegen dieselbe Regex wie `MAIL_NUR_AN`, dann `toLowerCase()`. `leiteUm`: Vergleich `erlaubt.includes(an.toLowerCase())`. `baueMailer` und `testdaten.ts` reichen `e.mailErlaubt` bzw. `einstellungen.mailErlaubt` durch. Compose: `MAIL_ERLAUBT: ${MAIL_ERLAUBT:-}` mit Kommentar «Nur Test, nur mit MAIL_NUR_AN: diese Adressen bekommen ihre Mails echt.» `geheim.env.example`: `MAIL_ERLAUBT=` mit demselben Kommentar. Kommentar an `baueMailer` (SI-17) um die Erlaubt-Liste ergänzen.
- [ ] **Step 5:** Tests aus Step 3 → PASS; `npm run test:einheit -- scripts/testdaten.test.ts` → PASS.
- [ ] **Step 6:** Eintrag unter «Unveröffentlicht» in `docs/versionen.md`: «Test kann Mails an eine Liste erlaubter Adressen echt verschicken (`MAIL_ERLAUBT`), für den Probelauf (#40). An der App ändert sich nichts.»
- [ ] **Step 7: Commit** `feat: Erlaubt-Liste MAIL_ERLAUBT für echte Mails auf Test (#40)` mit den geänderten Dateien einzeln.

### Task 2: Test ohne Testdaten (`TESTDATEN=aus`)

**Files:**
- Modify: `scripts/testdaten.ts` (neue Funktion, Aufruf in `ladeTestdaten` vor der Zählung)
- Modify: `betrieb/compose.umgebung.yml`, `betrieb/geheim.env.example`
- Test: `scripts/testdaten.test.ts`

**Interfaces:**
- Produces: `testdatenAuslassen(env: Record<string, string | undefined>): boolean` — `true` genau bei `env.TESTDATEN?.trim() === 'aus'`.

- [ ] **Step 1: Failing tests** in `scripts/testdaten.test.ts`, `describe('Schalter TESTDATEN')`:
  - `aus lässt alles aus` → `testdatenAuslassen({ TESTDATEN: 'aus' })` ist `true`, auch mit `' aus '`.
  - `sonst nicht` → `{}`, `{ TESTDATEN: '' }`, `{ TESTDATEN: 'an' }` ergeben `false`.
- [ ] **Step 2:** `npm run test:einheit -- scripts/testdaten.test.ts` → FAIL.
- [ ] **Step 3: Implement.** In `ladeTestdaten` als erste Prüfung: bei `testdatenAuslassen(env)` `console.log('testdaten: ausgelassen (TESTDATEN=aus)')`, `process.exitCode` bleibt 0, Datenbank schliessen, zurück (kein Zugriff auf Mitglieder, keine Mail). Kopfkommentar der Datei um den Schalter ergänzen. Compose: `TESTDATEN: ${TESTDATEN:-}` mit Kommentar «Nur Test: aus = beim Neuaufsetzen keine erfundenen Mitglieder (Probelauf).» `geheim.env.example`: `TESTDATEN=` mit Kommentar.
- [ ] **Step 4:** `npm run test:einheit -- scripts/testdaten.test.ts` → PASS. `npx vitest run tests/betrieb/ausliefern.test.ts` → PASS (unverändert).
- [ ] **Step 5:** `betrieb/README.md`, Abschnitt zum Neuaufsetzen von Test: ein Satz zu `TESTDATEN=aus` (leer wie Live, erster Admin dann mit `admin-festlegen`). Eintrag unter «Unveröffentlicht» ergänzen: «… und beim Neuaufsetzen leer starten (`TESTDATEN=aus`).»
- [ ] **Step 6: Commit** `feat: Test ohne Testdaten neu aufsetzen (TESTDATEN=aus, #40)`.

### Task 3: Umwandel-Werkzeug Fairgate → Einlese-Vorlage

**Files:**
- Create: `scripts/fairgate-vorlage.ts`
- Test: `scripts/fairgate-vorlage.test.ts`
- Modify: `Makefile` (Ziel `fairgate-vorlage`, in `make help` sichtbar)

**Interfaces:**
- Consumes: `leseCsv(text: string): CsvErgebnis` (`src/lib/server/admin/csv.ts`), `pruefeDatei(text: string, jahr: number): Dateipruefung` (`src/lib/server/admin/einlesen.ts`), `SPALTEN` (`src/lib/verwaltung/einlesen.ts`).
- Produces: `wandleUm(text: string): { ok: true; csv: string; zeilen: number; telefonLeer: number } | { ok: false; fehler: string }` (rein, ohne Dateizugriff); CLI `node scripts/fairgate-vorlage.ts <export.csv> <ziel.csv>` schreibt `ziel.csv` und gibt aus: Zeilen, gültig laut `pruefeDatei`, Telefon leer gelassen, Spaltennamen mit Fehlern.

Fairgate-Spalten (exakt): `Kontakt-ID`, `Vorname`, `Nachname`, `Geschlecht`, `Primäre E-Mail`, `Handy`, `Geburtsdatum`, `Mitgliedschaft`, `PLZ (Rg.)`, `Ort (Rg.)`, `Strasse (Rg.)`, `Lizenzen [2/2]`. Zuordnung und Regeln: Spec, Abschnitt «3 — Umwandel-Werkzeug». Ausgabe: Kopfzeile in der Reihenfolge von `SPALTEN`, Trennzeichen `;`, UTF-8 ohne BOM, `lizenznummer` leer; Felder mit `;` oder `"` in Anführungszeichen.

- [ ] **Step 1: Failing tests** in `scripts/fairgate-vorlage.test.ts` mit erfundenem Export (BOM, `;`, eine Zeile `1234567;Erika;Muster;1;erika@example.org;079 123 45 67;05.03.1980;Aktive;4600;Olten;Erfundenweg 1;Lizenz Aktive`):
  - `wandelt eine Zeile in die Vorlage` → `csv` hat Kopf aus `SPALTEN.map(s => s.spalte).join(';')` und Zeile `1234567;Erika;Muster;Erfundenweg 1;4600;Olten;erika@example.org;079 123 45 67;m;1980;`; `pruefeDatei(r.csv, 2026)` ist `ok` mit 1 gültigen Zeile.
  - `liest CRLF und Export ohne BOM gleich` → gleiches `csv`.
  - `bereinigt das Handy` (nur Ziffern, Leerzeichen und `+` bleiben) → `079/123-45-67` ergibt `0791234567`; `+41 (0)79 123 45 67` ergibt `+41 79 123 45 67`; `12` ergibt leer und `telefonLeer: 1`.
  - `bricht bei anderem Geschlechtscode ab, ohne Wert` → Code `2` ergibt `{ ok: false, fehler: 'Zeile 2: Geschlecht hat einen unbekannten Code' }`; der Text enthält weder `2` als Wert noch den Namen (Assertion: `not.toContain('Erika')`).
  - `bricht bei PLZ ohne 4 Ziffern ab` → `fehler` nennt `Zeile 2` und `PLZ (Rg.)`.
  - `bricht bei Datum in anderer Form ab` → `1980-03-05` → `fehler` nennt `Geburtsdatum`.
  - `bricht bei fehlender Spalte ab` → ohne `Handy`-Spalte → `fehler: 'Spalte fehlt: Handy'`.
- [ ] **Step 2:** `npm run test:einheit -- scripts/fairgate-vorlage.test.ts` → FAIL.
- [ ] **Step 3: Implement `wandleUm`** und die CLI (`import.meta.main`): Datei lesen, `wandleUm`, bei Fehler nur `fehler` auf stderr und Exit 1; sonst Ziel schreiben und die Anzahlen ausgeben. `(0)` vor dem Entfernen der übrigen Zeichen streichen; danach Mehrfach-Leerzeichen zu einem.
- [ ] **Step 4:** Tests → PASS. `npx eslint scripts/fairgate-vorlage.ts scripts/fairgate-vorlage.test.ts` und `npx prettier --check` derselben Dateien → sauber (Importrichtung: `scripts/` darf `src/` lesen).
- [ ] **Step 5:** `Makefile`: `fairgate-vorlage: ## Fairgate-Export in die Einlese-Vorlage umwandeln (EXPORT=… ZIEL=…)` → `node scripts/fairgate-vorlage.ts "$(EXPORT)" "$(ZIEL)"`. `make help` zeigt das Ziel.
- [ ] **Step 6:** Eintrag unter «Unveröffentlicht» ergänzen: «Werkzeug `make fairgate-vorlage` für den Fairgate-Export (#40).»
- [ ] **Step 7: Commit** `feat: Fairgate-Export in die Einlese-Vorlage umwandeln (#40)`.
- [ ] **Step 8 (Hauptsession, nicht der Subagent):** Lauf auf dem echten Export: `make fairgate-vorlage EXPORT=intern/fairgate/<neuester>.csv ZIEL=intern/fairgate/mytco-einlesen-testgruppe.csv` im Hauptordner; erwartet: 5 Zeilen, 5 gültig, keine Werte in der Ausgabe. Danach Kommentar in #46 mit den Spaltennamen des CSV-Exports (nur Namen).

### Task 4: Datenschutz

**Files:**
- Modify: `docs/datenschutz.md` (Abschnitt «Testgruppe», Zeile DS-08 in der Vorgabentabelle, Änderungsliste unten)
- Modify: `docs/testgruppe.md` (Abschnitt «Voraussetzungen»)

- [ ] **Step 1:** Abschnitt «Testgruppe» nach Spec «2 — Datenschutz» neu schreiben (alle Punkte dort, inkl. Sichtbarkeit wie im Betrieb, Datei privat an MV, Löschen, An Claude: Rolle + Kontakt-ID pseudonym, Screenshots ohne Namen, erfundene Konten nur S und Otto, Mails von Otto an die Regie).
- [ ] **Step 2:** DS-08: die bisherige Ausnahme «Die erfundene Persona trägt die echte Mail-Adresse …» ersetzen durch «Ausnahme Probelauf der Testgruppe: echte Angaben der Testpersonen aus Fairgate mit ihrem Einverständnis, gelöscht beim Neuaufsetzen von Test nach dem Lauf (Entscheid Projektleiter, 30.11.2026)».
- [ ] **Step 3:** Änderungsliste: `- 30.11.2026: Probelauf mit echten Daten der Testpersonen statt erfundener Personas; an Claude zusätzlich die Fairgate-Kontakt-ID (Entscheid Projektleiter, #40).`
- [ ] **Step 4:** `testgruppe.md` «Voraussetzungen»: Erlaubt-Liste nennt `MAIL_ERLAUBT`; Punkt «Test neu aufsetzen» mit `TESTDATEN=aus` und erstem Admin per `admin-festlegen`, nach dem Lauf ohne den Schalter neu aufsetzen; «Liste in intern/» mit Kontakt-ID und Einverständnis (liegt vor); neuer Punkt «Fairgate-Export umgewandelt (`make fairgate-vorlage`)».
- [ ] **Step 5:** `make docs` → ok. Keine Personennamen in den geänderten Dateien (Sichtprüfung; die Namen der Testpersonen nie in einen Befehl im Repo schreiben).
- [ ] **Step 6: Commit** `docs: Datenschutz für den Probelauf mit echten Daten (#40)`.

### Task 5: Drehbuch Akt 0–6 und Generator

**Files:**
- Modify: `docs/testgruppe-werkzeug/erzeuge.py`
- Modify: `docs/testgruppe.md` (Abschnitte «Rollen und Personas» bis «Formular»)
- Regenerate: `docs/testgruppe-rollenbuecher.md`, `docs/testgruppe-formular.gs`

**Interfaces:**
- Einsatzliste neu, eine Tabelle pro Akt: `| Nr | Rolle | Zeit | Schritte |`; `Zeit` ∈ {`Akt-Beginn`, `morgens`, `ab 18 Uhr`}, in Akt 0 zusätzlich `nach 0.N`. Rollen-Kürzel: `R`, `MV`, `CM`, `DS`, `P`, `S`, mehrere durch `, ` (`alle` = MV, CM, DS, P, S).
- `erzeuge.py`: `ROLLE = {'MV': 'Mitgliederverwaltung', 'CM': 'CM-Leitung', 'DS': 'Doppel-Sucher', 'P': 'Partner', 'S': 'Spätzünder (Sepp Spät)'}`, `REIHENFOLGE = ['MV', 'CM', 'DS', 'P', 'S']`; keine Personennamen, keine Steckbriefe ausser Sepp und Otto; keine Meldungs- und «ohne»-Spalte mehr.

- [ ] **Step 1:** `erzeuge.py` umbauen: neue Tabellenform lesen; prüfen und mit Exit 1 abbrechen bei: doppelter Nr, unbekannter Rolle, unbekannter `Zeit`, `nach 0.N` ausserhalb Akt 0 oder auf eine spätere Nr, mehr als **10** Schritten pro Rolle und Akt, einem Personennamen ausser «Sepp Spät»/«Otto Ohnehandy» in den Schritten (Liste der früheren Persona-Namen als Sperrliste). Rollenbuch pro Rolle: Kopf mit Rolle und Gerät aus der Besetzungstabelle, pro Akt die Schritte mit Zeit; am Ende jedes Akts «Im Chat: Akt erledigt». Formular-Daten: Rolle statt Persona.
- [ ] **Step 2:** `docs/testgruppe.md`: Einleitung (spielen sich selbst, Daten aus Fairgate), «Rollen und Personas» → «Rollen» mit Besetzungstabelle aus der Spec (Rollen, Geräte, ohne Namen), Steckbriefe nur Sepp und Otto, Kategorien und Prüftabelle aus der Spec, Kalender-Regeln auf Akt 0–6 (Schluss Ende Akt 4, in Akt 5 auf Ende Akt 6 verschieben, nicht über Neujahr), Drehbuch-Regeln (keine Übergaben im Akt; Chat nur «Akt erledigt»), Einsatzliste Akt 0–6 aus Spec-Tabellen ausformuliert, Abdeckung nachgeführt (Mixed/Damen → «Nicht dabei, Checkliste vor dem Release»; Einlesen in Akt 0; Austritt gestrichen), Regeln, Chat-Nachrichten (Begrüssung aus der Spec, «Akt beginnt», «Dank» ohne «Mail-Adressen lösche ich», sondern «Mit dem Neuaufsetzen von Test sind eure Daten gelöscht»), Formular-Abschnitt (Rolle statt Persona, Akt 0–6).
- [ ] **Step 3:** `python3 docs/testgruppe-werkzeug/erzeuge.py .` → Exit 0, schreibt beide Dateien neu.
- [ ] **Step 4:** Gegenprobe: eine Zeile mit `Zeit` = `✅ 2.1` in eine Kopie einfügen → Exit 1 mit Meldung; Kopie verwerfen.
- [ ] **Step 5:** `grep -n -E "Corinne|Markus|Daniela|Zora|Stefan Spät|Olga|Erika" docs/testgruppe.md docs/testgruppe-rollenbuecher.md docs/testgruppe-formular.gs` → keine Treffer. Prüftabelle gegen die Einsatzliste von Hand gegenlesen (FR-06, höchstens 3).
- [ ] **Step 6: Commit** `docs: Drehbuch Akt 0–6 für die echte Testgruppe, Rollenbücher und Formular neu (#40)`.

### Task 6: Abschluss des Branches

- [ ] **Step 1:** `make check` im Hintergrund → grün.
- [ ] **Step 2:** Agent `merge-reviewer` über den Branch; Befunde klären.
- [ ] **Step 3:** Merge nach `dev` nach Skill `tco-branching` Schritt 4 (Code: Eintrag unter «Unveröffentlicht» ist da), Worktree und Branch aufräumen. `in-arbeit` an #40 entfernen, `needs-input` bleibt (Absender, Gerät von P); Kommentar in #40 mit Stand und offenen Punkten.

## Betrieb vor Akt 0 (nach dem Merge, auf Ansage des PL, je mit Bestätigung)

Nicht Teil der Subagenten-Arbeit; die Hauptsession macht es per SSH ([[reference-skript-auf-test]]).

1. Absender eintragen, sobald der PL ihn hat: `MYTCO_SMTP_URL` und `MYTCO_MAIL_ABSENDER` in `/opt/mytco/test/geheim.env`, `MAIL_NUR_AN` auf das Postfach der Regie.
2. `MAIL_ERLAUBT` setzen: ein lokaler Befehl liest die Adressen aus `intern/` und schreibt sie per SSH in `geheim.env`, ohne Ausgabe; danach nur die Anzahl prüfen.
3. `TESTDATEN=aus` in `test/geheim.env`, Zähler `betrieb/test-neu-aufsetzen` hochzählen (eigener kleiner Branch, Merge nach `dev` liefert aus).
4. Interclub-Daten einlesen; Regie mit `scripts/admin-festlegen.ts` anlegen (Werte lokal aus dem Export, ohne Ausgabe).
5. Probemail an die Regie über die Erlaubt-Liste prüfen (Code per Mail anfordern).
6. Nach dem Lauf: `TESTDATEN` entfernen, Mail-Fänger zurück, Zähler hochzählen.
