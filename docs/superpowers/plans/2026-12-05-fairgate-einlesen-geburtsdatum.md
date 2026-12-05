# Fairgate-Export direkt einlesen, Geburtsdatum speichern — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Das Einlesen nimmt den Fairgate-Export unverändert an, und MyTCO speichert das volle Geburtsdatum.

**Architecture:** `geburtsdatum` wird ein normales Feld der Angaben (`FELDER`, `Angaben`, Spalte
`mitglied.geburtsdatum` als `date` im Modus `string`, ISO `JJJJ-MM-TT`). `pruefeAngaben` prüft es,
setzt den Jahrgang daraus oder meldet einen Widerspruch; damit erben Formular, Verlauf, Meldung,
Detail und Einlesen das Feld. Das Einlesen bildet die Fairgate-Kopfzeile auf die Feldnamen ab,
bevor die Zeilen gelesen werden, und formt Geschlecht und Handy um.

**Tech Stack:** SvelteKit, TypeScript, Drizzle/Postgres, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-fairgate-einlesen-geburtsdatum-design.md`

## Global Constraints

- Migrationen nur hinzufügen (`npm run db:generate`); vor dem Merge `git log HEAD..origin/dev -- drizzle/` prüfen.
- Kein Geburtsdatum und kein Zellwert in Fehlertexten, Logs, Meldungen (FR-56 nennt nur «Geburtsdatum»).
- Jede Verhaltensänderung beginnt mit einem roten Test; Tests ohne Quelltext-Lesen, Testdaten erfunden.
- Stile nur unter `src/lib/design/`; Svelte-Doku über den Svelte-MCP holen.
- Fairgate-Spalten wörtlich: `Kontakt-ID`, `Vorname`, `Nachname`, `Strasse (Rg.)`, `PLZ (Rg.)`, `Ort (Rg.)`, `Primäre E-Mail` (Pflicht); `Handy`, `Geschlecht`, `Geburtsdatum` (freiwillig). Vergleich ohne Gross-/Kleinschreibung (csv.ts liefert den Kopf klein).
- Geschlecht: `1` → `m`, `2` → `w`, `3`/leer → leer, sonst Zeilenfehler «1, 2, 3 oder leer».
- Datum: `T.M.JJJJ`, `TT.MM.JJJJ` oder ISO `JJJJ-MM-TT`; echtes Datum, ab 1900, nicht nach heute (Zürich).

## Review Focus

- Excel hat die Datei gespeichert: Datum als `1.2.1980` → muss gelten (Test in Task 2).
- 29.02. in einem Nicht-Schaltjahr, 31.04. → Zeilenfehler, ohne den Wert (Task 2).
- Kopfzeile mit Leerzeichen/anderer Schreibung (`kontakt-id`, `PRIMÄRE E-MAIL`) → erkannt (Task 4).
- Profil speichert Telefon, Mitglied hat ein Geburtsdatum → kein Fehler, Datum bleibt (Task 2, ISO-Rundlauf über `pruefeAngaben`).
- Handy `+41 (0)79 …` → bereinigt übernommen; `abc` → leer und in der Vorschau genannt (Task 4).

---

### Task 1: Datenschutz und Doku zuerst

**Files:** `docs/datenschutz.md`, `docs/datenschutzerklaerung.md`, `src/lib/datenschutz/erklaerung.test.ts`, `docs/abklaerungen.md` (K-07, K-45), `docs/testgruppe.md`

- [ ] Test in `erklaerung.test.ts`: Die Erklärung nennt «Geburtsdatum» unter «Welche Daten» und dass es nur das Mitglied, der Mitglieder-Admin und lesend der MyTCO-Admin sehen. Rot laufen lassen (`npx vitest run src/lib/datenschutz`).
- [ ] Erklärung ergänzen, Test grün.
- [ ] `datenschutz.md`: Zeile Geburtsdatum in «Welche Daten» (Zweck, freiwillig, wer sieht), Satz «volles Geburtsdatum nur, falls …» ersetzen; Rollentabelle (Mitglieder-Admin, MyTCO-Admin lesend; CM-Admin nur Jahrgang); Einlesen: übersprungene Spalten nur im Arbeitsspeicher; «Testgruppe»: Geburtsdatum mit Einverständnis (PL, 05.12.2026), rohe Datei statt umgewandelter für spätere Läufe; Änderungsliste unten.
- [ ] K-07 Nachtrag, K-45 (CSV, Code 2 = w, 3 → leer); `testgruppe.md` Voraussetzung und Schritt 0.1 für spätere Läufe.
- [ ] `make docs` grün, Commit `docs: Geburtsdatum in Datenschutz und Erklärung (#46)`.

### Task 2: Geburtsdatum als Feld der Angaben

**Files:** `src/lib/server/db/schema.ts`, neue Migration unter `drizzle/`, `src/lib/server/admin/angaben.ts`, `src/lib/server/admin/mitglieder.ts` (`angabenAusZeile`), `src/lib/feld-namen.ts`, `src/lib/server/admin/angaben.test.ts`, betroffene Test-Hilfen/Fixtures (vom Typprüfer gemeldet)

**Interfaces:**
- Produces: `FELDER` enthält `'geburtsdatum'` (nach `'geschlecht'`, vor `'jahrgang'`); `Angaben.geburtsdatum: string | null` (ISO); `FELD_NAMEN.geburtsdatum = 'Geburtsdatum'`; `leseDatum(text: string, heute: string): string | null | 'ungueltig'` exportiert aus `angaben.ts`; `pruefeAngaben` Option `heute: string` (ISO, Zürich) zusätzlich zu `jahr`.

- [ ] Tests in `angaben.test.ts`: `'01.02.1980'`, `'1.2.1980'`, `'1980-02-01'` → `geburtsdatum: '1980-02-01'`, `jahrgang: 1980`; Jahrgang leer → aus Datum; Jahrgang `1981` mit Datum 1980 → `fehler.jahrgang = 'passt nicht zum Geburtsdatum'`; `'29.02.2023'`, `'31.04.1990'`, `'01.01.1899'`, morgen, `'1980'` → `fehler.geburtsdatum = 'TT.MM.JJJJ, ein echtes Datum ab 1900'`, Fehlertext enthält den Wert nicht; leer → `null`. `leseStand` nimmt `geburtsdatum` `string|null`.
- [ ] Rot laufen lassen.
- [ ] Spalte `geburtsdatum: date('geburtsdatum', { mode: 'string' })`, `npm run db:generate`, Migration ansehen (nur `ADD COLUMN`).
- [ ] `angaben.ts`, `angabenAusZeile`, `FELD_NAMEN` anpassen; alle Aufrufer von `pruefeAngaben` reichen `heute` (aus `jetzt`, Zürich; Hilfe in `../datum.ts` nutzen oder ergänzen).
- [ ] `npx vitest run src/lib/server/admin` und `npm run check` grün; DB-Test: Profil ändert Telefon bei gesetztem Geburtsdatum → ok, Datum bleibt (`src/lib/server/profil/*.db.test.ts`).
- [ ] Commit `feat: Geburtsdatum als Angabe des Mitglieds (#46)`.

### Task 3: Formular, Auskunft, Profil

**Files:** `src/lib/verwaltung/Angabenformular.svelte`, `src/lib/verwaltung/anzeige.ts` (+ Test), `src/routes/verwaltung/mitglieder/[id]/auskunft/+page.svelte`, `src/routes/profil/+page.svelte`, E2E in `tests/e2e/verwaltung.test.ts`

**Interfaces:**
- Produces: `datumText(iso: string | null): string` in `src/lib/datum-text.ts` oder `anzeige.ts` (`'1980-02-01'` → `'01.02.1980'`, `null` → `''`).

- [ ] Unit-Test `datumText`, rot, umsetzen, grün.
- [ ] Formular: Feld «Geburtsdatum (freiwillig)» zwischen Geschlecht und Jahrgang, `inputmode: 'numeric'`, Platzhalter-frei, Hilfetext `TT.MM.JJJJ`; `werteAus` nutzt `datumText`.
- [ ] Auskunft: eigene Zeile «Geburtsdatum». Profil: in der Zeile hinter dem Namen `Geboren 01.02.1980` statt `Jahrgang 1980`, wenn ein Datum da ist; Satz «Name, Geburtsdatum, Jahrgang und Nummer ändert die Mitgliederverwaltung».
- [ ] E2E (bestehende Datei, Muster der Nachbartests): Mitglieder-Admin trägt `1.2.1980` ein, speichert, Detail zeigt `01.02.1980`, Jahrgang `1980`.
- [ ] `npm run check`, betroffene E2E (`make e2e` im Hintergrund, gefiltert), Commit `feat: Geburtsdatum in Formular, Auskunft und Profil (#46)`.

### Task 4: Einlesen nimmt den Fairgate-Export

**Files:** `src/lib/verwaltung/einlesen.ts` (+ Test), `src/lib/server/admin/einlesen.ts`, `einlesen.test.ts`, `einlesen.db.test.ts`, `src/lib/verwaltung/api.ts`/`mitglieder-api.ts` (Vorschau-Typ, falls dort), `src/routes/verwaltung/einlesen/+page.svelte`, `tests/e2e/einlesen.test.ts`; entfernen: `static/mytco-einlesen-vorlage.csv`, `scripts/fairgate-vorlage.ts`, `scripts/fairgate-vorlage.test.ts`, Make-Ziel `fairgate-vorlage` (+ `.PHONY`)

**Interfaces:**
- Produces in `verwaltung/einlesen.ts`: `SPALTEN: readonly { spalte: string; feld: Feld; pflicht: boolean; form: string }[]` (Fairgate-Name → Feld, Reihenfolge wie Export); `PFLICHT_SPALTEN: readonly string[]` (Fairgate-Namen); `VORLAGE` entfällt.
- `Dateipruefung` ok-Zweig und `Vorschau` bekommen `uebersprungen: string[]` (Fairgate-Namen wie in der Datei, gekürzt wie heute), `ohne: string[]` (fehlende freiwillige Spalten, Fairgate-Namen), `handyLeer: { zeile: number; name: string }[]`.
- `DateiFehler` `spalten`: `unbekannt` entfällt; `fehlend` und `doppelt` in Fairgate-Namen.

- [ ] Tests `einlesen.test.ts` (erfundene Daten, Kopf exakt wie Export inkl. `Mitgliedschaft`, `Lizenzen [2/2]`, BOM, `;`): gültige Zeile → Angaben mit `mitgliedernummer` aus Kontakt-ID, `geschlecht` `m`/`w`/leer für 1/2/3, `geburtsdatum` + `jahrgang`; `uebersprungen = ['Mitgliedschaft','Lizenzen [2/2]']`; Kopf ohne Adressspalten → `{grund:'spalten', fehlend:['Strasse (Rg.)','PLZ (Rg.)','Ort (Rg.)']}`; ohne `Geburtsdatum` → ok, `ohne: ['Geburtsdatum']`; Geschlecht `4` → Zeilenfehler `geschlecht: '1, 2, 3 oder leer'`; Handy `+41 (0)79 123 45 67` → `+41 79 123 45 67`; Handy `abc` → Zeile gültig, `telefon: null`, in `handyLeer`; doppelte Kontakt-ID / E-Mail weiter `MEHRFACH`; alte MyTCO-Kopfzeile → Spaltenfehler. Test `verwaltung/einlesen.test.ts` für `dateiFehlerText` (neuer Satz unten).
- [ ] Rot laufen lassen.
- [ ] Umsetzen: Kopf abbilden, bevor `roh` entsteht; Geschlecht und Handy vor `pruefeAngaben` umformen (Handy-Bereinigung aus `fairgate-vorlage.ts` übernehmen); `liesEin` speichert `geburtsdatum` mit.
- [ ] Texte: Spaltenfehler `Im Fairgate-Export fehlen Spalten: {fehlend}. In Fairgate die Spalten in der Kontakttabelle einblenden und neu exportieren.` (doppelt: `… kommt mehrfach vor`); Seiteninfo und «Aufbau der Datei» auf den Fairgate-Export («Aktualisierungsexport Privatpersonen» als CSV), Tabelle Fairgate-Spalte/Pflicht/Form, kein Vorlage-Link; Vorschau: Hinweise «Nicht übernommen: …», «Fehlt in der Datei, wird nicht übernommen: …», «Handy nicht übernommen» je Zeile.
- [ ] DB-Test: Einlesen speichert `geburtsdatum` und `jahrgang`. E2E `einlesen.test.ts` auf Fairgate-Datei umstellen.
- [ ] Skript, Test, Make-Ziel, Vorlage entfernen; `grep -rn "fairgate-vorlage\|mytco-einlesen-vorlage"` leer ausser Geschichte (`versionen.md`, `superpowers/`).
- [ ] `npm run check`, Vitest, E2E im Hintergrund; Commit `feat: Einlesen nimmt den Fairgate-Export (#46)`.

### Task 5: Nachweis und Abschluss

- [ ] Echten Export `intern/fairgate/…2026-11-30….csv` lokal durch `pruefeDatei` schicken (Wegwerf-Skript im Scratchpad), nur Anzahlen ausgeben.
- [ ] Screenshot Einlese-Seite mit Vorschau (E2E mit `SCREENSHOTS`), Seiteninfo-Text dem PL zeigen.
- [ ] `docs/versionen.md` «Unveröffentlicht»; Kommentar in #46; `make check` auf dem committeten Stand; `merge-reviewer`; Merge nach `dev` nach tco-branching.
