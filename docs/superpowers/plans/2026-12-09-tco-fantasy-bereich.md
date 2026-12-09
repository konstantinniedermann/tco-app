# TCO Fantasy – Bereich, Einstieg, Beispiel-Saison: Umsetzungsplan (#107)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mitglieder spielen TCO Fantasy in einem eigenen Bereich (Aufstellung, Rangliste, Spieler, Regeln) und finden über Startseite, Interclub-Seite und Profil hinein; Seed, E2E und Test haben eine Beispiel-Saison mit offener Runde.

**Architecture:** Der Server (#105, #106) bekommt zwei Ergänzungen: den Schnitt je Spieler in `GET /api/fantasy` und eine kleine Schnittstelle `GET /api/fantasy/einstieg`; `/api/sitzung` meldet `fantasy: boolean`. Die Seiten liegen unter `src/routes/fantasy/`, das Wurzel-Layout schaltet dort auf Kopfleiste und Reiter des Rahmens «Fantasy» um (Klasse `.fantasy` auf `.app`). Ein Skript kopiert die neueste echte Saison als «Jahr + 1» mit verschobenen Daten.

**Tech Stack:** SvelteKit 2 / Svelte 5 (Runes), TypeScript, Drizzle + PostgreSQL, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-tco-fantasy-bereich-design.md`; Aussehen: `docs/ui-leitbild.md`, Abschnitt «Rahmen «Fantasy»» (Zeilen ab «## Rahmen «Fantasy»»), Bausteine *Blatt von unten* und *Stille Zeile*; Markup-Vorlagen: `intern/entwurf-104/root/project/B-*.dc.html`, `Auf-Tippen`, `Auf-Blatt`, `Auf-Wenige`, `Mitmachen`, `Fest`, `Fremd`, `Zuschauen`, `Einstieg-*.dc.html` (im **Hauptordner**, gitignoriert), Stilvorlage `intern/entwurf-104/root/project/fantasy/fantasy.css`.

## Global Constraints

- Vor Svelte-Code die Doku über den Svelte-MCP-Server holen; nach jedem Baustein `svelte-autofixer`.
- Kein `fetch(…)` unter `src/`; Seiten sprechen nur über `src/lib/fantasy/api.ts` (mit `rufeAb` aus `src/lib/abruf.ts`), einzelne Abrufe geben `{ art }` zurück.
- Kein `<style>` in Bausteinen, kein `style=`; Stile nur unter `src/lib/design/`, `fantasy.css` als **letzte** Datei im Wurzel-Layout; Ball, Blatt, Stille Zeile in `karten.css`. Nur bestehende Tokens.
- Unter `src/routes` keine Server-Dateien ausser `+server.ts`; eine Route ruft genau eine Schnittstellen-Funktion.
- Server-Zeit nur über `jetzt(d)`; Fachfunktionen ohne HTTP; Fehlerwörter nur aus `src/lib/fehler.ts` (`frist-abgelaufen`, `nicht-dabei`, `passt-nicht` stehen schon).
- Erstes Laden in `+page.ts`/`+layout.ts`, Umleitung nur über `leiteUmBeimLaden` (`src/lib/login/waechter.ts`).
- Jede Verhaltensänderung beginnt mit einem roten Test; Tests prüfen Verhalten, keine Quelltext- oder Schnappschuss-Tests; DB-Tests gegen die echte Datenbank (eigene Test-DB, Name ohne Bindestrich).
- E2E nur über `make e2e` / `npm run e2e`, im Hintergrund starten; Elemente über Rolle und Beschriftung; keine festen Wartezeiten; kein Mail-Code (Anmeldung per Brief-Code).
- Nur erfundene Personennamen in Tests, Seed, Screenshots.
- Neue Schnittstelle in `FANTASY_SCHNITTSTELLEN` (die Liste steht schon in `tests/hilfen/mitglieder-listen.ts`).
- Keine neuen Abhängigkeiten. Nie zwei Builds/Prüfläufe gleichzeitig im Worktree.
- Texte knapp, Schweizer Schreibweise (ss statt ß), Daten «Sa 14.03.», Zeit «24 Uhr».
- Arbeit im Worktree `/Users/KN/CAS/projekte/tco-app/.claude/worktrees/issue-107`, Branch `feat/issue-107`; Dateien einzeln stagen.

## Review Focus

1. **`FANTASY=aus` (Live heute):** Startseite, Interclub-Seite und Profil laden ohne Fehler und ohne Fantasy-Anfrage; `/fantasy` direkt aufgerufen führt zur Startseite. → Test in Task 3 (Sitzung) und Task 9 (E2E-Fall).
2. **Stichtag läuft ab, während die Aufstellung offen ist:** Speichern bekommt `frist-abgelaufen`; die Karte zeigt die Meldung, die Seite lädt neu und zeigt die Runde als fest. → E2E in Task 9 mit `page.route` (Antwort 409).
3. **Countdown über Zeitzonen und Mitternacht:** Ein Gerät ausserhalb der Schweiz und die Stunde vor Mitternacht zählen Kalendertage in Zürich. → Einheitstest in Task 3.
4. **Gespeicherte Prio nicht mehr wählbar** (Spieler fehlt in `teams[].spieler` der Runde): Die Platzzeile zeigt den Namen trotzdem (aus der Antwort der Aufstellung), das Blatt zeigt ihn nicht als wählbar; Speichern ohne Änderung an diesem Team schickt ihn mit und der Server antwortet `passt-nicht` → Meldung in der Karte. → Einheitstest in Task 3 (`plaetzeFuerAnzeige`).
5. **«Nein, danke» und neue Saison:** Der Merker gilt je Saison; in der nächsten Saison kommt der Hinweis einmal wieder. → Einheitstest in Task 3.

---

### Task 1: Server – Schnitt je Spieler und Einstieg

**Files:**
- Create: `src/lib/server/fantasy/einstieg.ts`, `src/lib/server/fantasy/einstieg.db.test.ts`, `src/routes/api/fantasy/einstieg/+server.ts`
- Modify: `src/lib/server/fantasy/schnittstellen.ts` (getFantasy, neue `getFantasyEinstieg`, Liste), `src/lib/server/fantasy/schnittstellen.db.test.ts`

**Interfaces:**
- Produces:
  - `GET /api/fantasy`: jedes `teams[].spieler[]` bekommt `schnitt: number | null` (Fantasy-Punkte dieser Saison ÷ Zahl der Runden mit Einsatz, nur Runden mit Stichtag ≤ jetzt, eine Nachkommastelle; `null` ohne Einsatz).
  - `export type FantasyStand = { saison: number; phase: 'vor' | 'laeuft' | 'vorbei' | 'rueckblick'; runden: Runde[]; teilnehmende: number }` und `export async function ladeFantasyStand(db: Db, jetzt: Date): Promise<FantasyStand | null>` in `einstieg.ts`. `null`, wenn keine Saison, keine Runde, oder (phase `vorbei`/`rueckblick` und `teilnehmende === 0`). Phase: `vor` = jetzt < Stichtag Runde 1; `laeuft` = es gibt eine offene Runde; `vorbei` = keine offene Runde und `jahrInZuerich(jetzt) <= saison`; `rueckblick` = `jahrInZuerich(jetzt) > saison`.
  - `GET /api/fantasy/einstieg` (`getFantasyEinstieg`), 404 bei `!d.an` oder `ladeFantasyStand === null`, sonst:
    ```ts
    { saison: number; phase: 'vor'|'laeuft'|'vorbei'|'rueckblick';
      dabei: boolean;
      runde: { nummer: number; stichtag: string } | null;      // offene Runde
      ersteRunde: { stichtag: string };                         // Stichtag Runde 1
      angepasst: boolean;      // dabei und für die offene Runde eine eigene Aufstellung (herkunft 'eigene')
      auszeichnung: { titel: 'Spielerin der Runde' | 'Spieler der Runde'; name: string; runde: number } | null;
      rang: number | null;     // eigener Rang Gesamt, nur dabei und nach dem ersten Stichtag
      teilnehmende: number }
    ```
    `auszeichnung`: neueste Runde mit Punkten (wie `ladeWertung(...).runden`, letzte), von `spielerinDerRunde` und `spielerDerRunde` die Person mit mehr Punkten (Gleichstand zwischen den Listen und in einer Liste: erster Name nach `localeCompare(…, 'de')`), Name «Nachname Vorname» wie in den Einsätzen; `null`, wenn die Runde noch keine Auszeichnung hat.

- [ ] **Step 1: Failing DB-Tests schreiben** in `einstieg.db.test.ts` (Muster und Hilfen wie in `wertung.db.test.ts` / `tests/hilfen/fantasy.ts`):
  - `phase 'vor'` vor dem ersten Stichtag, `'laeuft'` dazwischen, `'vorbei'` nach dem letzten im selben Jahr, `'rueckblick'` im Folgejahr.
  - `null` für eine vorbeie Saison ohne Teilnahme; nicht `null` für eine laufende Saison ohne Teilnahme.
  In `schnittstellen.db.test.ts`:
  - `getFantasy` liefert für einen Spieler mit Einsätzen in Runde 1 (12.0) und 2 (8.0) `schnitt: 10`, für einen ohne Einsatz `null`.
  - `getFantasyEinstieg`: 404 mit `an: false`; `dabei/angepasst` falsch → wahr nach `POST /aufstellung`; `auszeichnung.titel` ist «Spielerin der Runde», wenn sie mehr Punkte hat als der Spieler; `rang` ist `null` vor dem ersten Stichtag.
- [ ] **Step 2: Laufen lassen, rot sehen:** `npx vitest run src/lib/server/fantasy/einstieg.db.test.ts src/lib/server/fantasy/schnittstellen.db.test.ts` → FAIL (Modul/Feld fehlt).
- [ ] **Step 3: Umsetzen:** `ladeFantasyStand` in `einstieg.ts`; `schnitt` in `getFantasy` aus `ladeWertung(d.db, saison, jetzt(d)).einsaetze`; `getFantasyEinstieg` in `schnittstellen.ts` (nutzt `ladeFantasyStand`, `ladeTeilnahme`, `ladeGueltigeAufstellung`, `ladeWertung`, `neuesteEintraege`), in `FANTASY_SCHNITTSTELLEN` eintragen; Route `einstieg/+server.ts` wie `api/fantasy/+server.ts`.
- [ ] **Step 4: Grün:** dieselben Tests plus `npx vitest run src/lib/server/grundpruefung.db.test.ts src/lib/server/routen.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat: Schnitt je Spieler und Einstieg für TCO Fantasy (#107)`.

### Task 2: Beispiel-Saison mit offener Runde (Seed, E2E, Test)

**Files:**
- Create: `scripts/beispiel-fantasy.ts`, `tests/scripts/beispiel-fantasy.db.test.ts`
- Modify: `scripts/seed-lokal.ts` (nach `legeBeispielInterclubAn`), `playwright.config.ts:56` (nach `beispiel-interclub.ts`: `node scripts/beispiel-fantasy.ts`), `Dockerfile` (Skript ins Image, Falle «Skript nicht im Image»), `betrieb/compose.umgebung.yml:37` (Test: `FANTASY` an; Live bleibt `aus` – über die Umgebungsdatei der jeweiligen Umgebung, nicht die Vorgabe), Betriebsdoku (Datei, in der die anderen Betriebsskripte auf Test stehen; `grep -rn "fantasy-spieler\|ic-import" docs/betrieb*.md docs/*.md`)

**Interfaces:**
- Produces: `export async function legeBeispielFantasyAn(db: Db, jetzt: Date, o?: { mitspielende?: boolean }): Promise<{ saison: number }>` und `export async function entferneBeispielFantasy(db: Db, saison: number): Promise<void>`; Aufruf `node scripts/beispiel-fantasy.ts [--weg]`.
  - Quelle: neueste Saison in `ic_team` mit `saison < jahrInZuerich(jetzt) + 1`. Ziel: `jahrInZuerich(jetzt) + 1`. Ein zweiter Lauf entfernt die alte Kopie (Ziel-Saison: `ic_*` und `fantasy_teilnahme` der Saison, kaskadiert) und legt sie neu an.
  - Kopiert je Zeile mit `saison = Quelle` die Tabellen `ic_team`, `ic_begegnung`, `ic_entscheid`, `ic_rang`, `ic_stand`, `ic_bericht`, `ic_partie`, `ic_spieler` (Spalte `saison` ersetzt, `datum` verschoben, laufende `id`-Spalten weggelassen); nicht `ic_folgen`, `ic_gemeldet`, `ic_abruf`.
  - Verschiebung um ganze Wochen (Wochentage bleiben): die kleinste Zahl Wochen, mit der das früheste eigene Spiel von Runde 3 (über `ladeRunden` der Quelle) auf frühestens heute + 2 Tage (Zürich) fällt. Danach prüfen: Stichtag Runde 1 und 2 < jetzt < Stichtag Runde 3, sonst `throw new Error('Beispiel-Saison passt nicht')`.
  - `mitspielende` (Vorgabe wahr): 6 erfundene Mitglieder mit Teilnahme (`seit` vor Stichtag 1) und je einer eigenen Aufstellung für Runde 1 und 2 aus wählbaren Spielern (`ladeWaehlbareTeams`), `gespeichertAm` vor dem jeweiligen Stichtag; Namen aus dem Bestand von `scripts/erfundene-mitglieder.ts`.
  - Logs nur feste Texte.

- [ ] **Step 1: Failing Test** `tests/scripts/beispiel-fantasy.db.test.ts` (eigene DB, `legeBeispielInterclubAn` als Quelle, feste Uhr):
  - Nach dem Lauf ist `ladeFantasySaison(db)` = Jahr + 1; `offeneRunde(...).nummer === 3`; Runde 1 und 2 haben Punkte in `ladeWertung`; Wochentag jedes `datum` gleich wie in der Quelle.
  - `ladeFantasyStand(db, jetzt).teilnehmende === 6`; zweiter Lauf: immer noch 6, gleiche Zahl `ic_team`-Zeilen.
  - `entferneBeispielFantasy` → `ladeFantasySaison(db)` ist wieder die Quelle; keine `fantasy_teilnahme` der Ziel-Saison.
- [ ] **Step 2: Rot:** `npx vitest run tests/scripts/beispiel-fantasy.db.test.ts` → FAIL.
- [ ] **Step 3: Skript umsetzen**, in Seed und Playwright-Start einhängen, Dockerfile ergänzen, Compose/Umgebung für Test, Abschnitt Betriebsdoku: aufsetzen (`node scripts/beispiel-fantasy.ts` im App-Container, Muster `reference_skript_auf_test`), neu aufsetzen nach der letzten Runde, **vor dem echten Import 2027 auf Test** `--weg`.
- [ ] **Step 4: Grün:** Test PASS; `make seed` läuft durch (lokale DB `mytco`); `docker build` nur über `make image`, Start des Skripts im Image belegen: `docker run --rm --entrypoint node mytco:lokal scripts/beispiel-fantasy.ts --hilfe` endet mit Text, nicht mit «Cannot find module».
- [ ] **Step 5: Commit** `feat: Beispiel-Saison für TCO Fantasy in Seed, E2E und auf Test (#107)`.

### Task 3: Oberfläche – Abruf-Modul, Anzeige-Regeln, Sitzung

**Files:**
- Create: `src/lib/fantasy/api.ts`, `src/lib/fantasy/api.test.ts`, `src/lib/fantasy/anzeige.ts`, `src/lib/fantasy/anzeige.test.ts`, `src/lib/fantasy/merker.ts`, `src/lib/fantasy/merker.test.ts`
- Modify: `src/lib/server/sitzung/schnittstellen.ts` (`fantasy`), `src/routes/api/sitzung/+server.ts`, Test der Sitzung (`src/lib/server/sitzung/*.db.test.ts`), `src/lib/login/sitzung.ts` (Typ der Antwort)

**Interfaces:**
- Consumes: Task 1 (Antwortformen).
- Produces:
  - Sitzung: `getSitzung(e, db, jetzt?, fantasyAn = false)` ergänzt `fantasy: boolean` = `fantasyAn && (await ladeFantasyStand(db, jetzt())) !== null`; Route reicht `holeFantasyDienste().an`.
  - `api.ts`: `holeFantasy`, `holeFantasyEinstieg`, `holeFantasyRangliste`, `holeFantasySpieler`, `holeFantasyAufstellung(teilnahme: number, runde: number)` (alle `Ergebnis<T>` mit `ok | abgemeldet | nicht-gefunden | stoerung`, Muster `src/lib/interclub/api.ts`), `machMit(): Promise<{art:'ok'} | {art:'frist-abgelaufen'} | {art:'abgemeldet'} | {art:'stoerung'}>`, `speichereAufstellung(plaetze: PlatzWahl[]): Promise<{art:'ok'; daten: Aufstellung} | {art:'frist-abgelaufen'|'nicht-dabei'|'passt-nicht'|'abgemeldet'|'stoerung'}>`; Typen per `Json<…>` aus den Server-Antworten, `export type PlatzWahl = { teamId: number; prio1: number; prio2: number; captain: boolean }`.
  - `anzeige.ts` (reine Funktionen, Zeitzone `Europe/Zurich`):
    - `tageBis(stichtag: string, jetzt: Date): number` — Kalendertage Zürich von heute bis zum Datum des Stichtags (Stichtag = 0 Uhr am Spieltag).
    - `spieltagText(stichtag: string): string` → «Sa 14.03.»; `aendernBisText(stichtag: string): string` → «Fr 13.03., 24 Uhr» (Vortag).
    - `einstiegStart(e: Einstieg | null, abgelehnt: boolean): { art: 'countdown'; tage: number; spieltag: string } | { art: 'kachel'; text: string } | null` — Tabelle «Einstieg in der offiziellen App», Spalte Startseite.
    - `einstiegInterclub(e: Einstieg | null, abgelehnt: boolean): { art: 'hinweis' } | { art: 'kachel'; text: string } | { art: 'zeile'; text: string; ziel: 'zuschauen' | 'gesamt' } | null` — Spalte Interclub-Seite (Kachel nur `dabei`; Zeile nur nicht dabei und `laeuft`/`vorbei`; `rueckblick` → null).
    - `plaetzeFuerAnzeige(aufstellung, teams)` — Platzzeilen der offenen Runde in Reihenfolge `teams`, Name einer nicht mehr wählbaren Prio aus der Aufstellung.
  - `merker.ts`: `lehneFantasyAb(speicher: Storage, saison: number): void`, `fantasyAbgelehnt(speicher: Storage, saison: number): boolean`; Schlüssel `mytco-fantasy-nein` mit der Saison als Wert (wie der Push-Merker über `holeSpeicher()`).

- [ ] **Step 1: Failing Tests**
  - `anzeige.test.ts`: `tageBis('2027-03-13T23:00:00.000Z', new Date('2027-03-13T22:30:00Z'))` = 1 (Sa 23:30 Zürich, Spieltag So 14.03.); `tageBis(…, new Date('2027-03-12T23:30:00Z'))` = 1 (Sa 00:30 Zürich, UTC noch Freitag); `tageBis(…, new Date('2027-03-11T12:00:00Z'))` = 3; `spieltagText('2027-03-13T23:00:00.000Z')` = «So 14.03.»; `aendernBisText(...)` = «Sa 13.03., 24 Uhr»; `einstiegStart` für `{phase:'vor', dabei:false}` → countdown, nach Ablehnung → null; `{phase:'laeuft', dabei:true, angepasst:false, runde:{nummer:2}}` → Text «Runde 2: noch nicht angepasst, sonst gilt Runde 1 · bis <aendernBis>»; `angepasst:true` → null; `einstiegInterclub` nicht dabei, `laeuft`, abgelehnt → Zeile «Spieler der Runde: Muster Max»; ohne Auszeichnung «Runde 2 läuft»; `vorbei` → «Endrangliste», Ziel `gesamt`; dabei `vorbei` → Kachel «Endrangliste · Rang 4»; `rueckblick` → null; `plaetzeFuerAnzeige` mit Prio, die in `teams` fehlt → Name aus der Aufstellung.
  - `merker.test.ts`: abgelehnt für 2027 → `fantasyAbgelehnt(s, 2027)` wahr, `(s, 2028)` falsch.
  - `api.test.ts`: `speichereAufstellung` deutet 409 `{fehler:'frist-abgelaufen'}` als `{art:'frist-abgelaufen'}` (Muster der bestehenden `api.test.ts`).
  - Sitzungstest: `fantasy` falsch mit `fantasyAn=false`, wahr mit laufender Saison, falsch mit vorbeier Saison ohne Teilnahme.
- [ ] **Step 2: Rot:** `npx vitest run src/lib/fantasy src/lib/server/sitzung` → FAIL.
- [ ] **Step 3: Umsetzen** (Signaturen oben).
- [ ] **Step 4: Grün:** dieselben Tests PASS; `npm run check` ohne Fehler.
- [ ] **Step 5: Commit** `feat: Abruf und Anzeige-Regeln für TCO Fantasy (#107)`.

### Task 4: Rahmen – Layout, Kopfleiste, Reiter, Stile, Navigation

**Files:**
- Create: `src/lib/design/fantasy.css` (aus der Vorlage: nur Rahmen B, also `.fantasy`-Regeln aus `.fantasy` und `.fantasy-dunkel`; `.fantasy-hell`, `.countdown*` und alles zu Rahmen A weg; Ball, Blatt, Stille Zeile nach `karten.css`), `src/lib/fantasy/FantasyKopf.svelte`, `src/lib/fantasy/FantasyReiter.svelte`, `src/lib/fantasy/Ball.svelte`, `src/routes/fantasy/+layout.ts`, `src/routes/fantasy/+layout.svelte`, Platzhalter-Seiten `src/routes/fantasy/{+page,rangliste/+page,spieler/+page,regeln/+page}.svelte`
- Modify: `src/routes/+layout.svelte` (Import `fantasy.css` zuletzt; `fantasy`-Fall wie `verwaltung`: Klasse `fantasy` auf `.app`, `FantasyKopf` statt Kopfleiste, `FantasyReiter` statt `Reiter`, Rollbereich, Rückfrage und Übergänge bleiben), `src/lib/design/karten.css`, `src/lib/ui/navigation.ts` + `navigation.test.ts`, `docs/ui-leitbild.md` (Zeile 37 und Bausteine: «geplant, #107» → umgesetzt)

**Interfaces:**
- Consumes: Sitzung `fantasy` (Task 3).
- Produces:
  - Routen: `/fantasy` (Aufstellung), `/fantasy/mitmachen`, `/fantasy/rangliste`, `/fantasy/spieler`, `/fantasy/regeln`, `/fantasy/aufstellung/[teilnahme]/[runde]`.
  - `navigation.ts`: `export function istFantasy(routeId: string | null): boolean`; `uebergang`: in den Bereich und hinaus `'blende'`, zwischen den vier Reitern `'blende'`, `/fantasy/aufstellung/[teilnahme]/[runde]` und `/fantasy/mitmachen` eine Stufe tiefer (`'tiefer'`/`'zurueck'`); `zeigtReiter` für Fantasy-Routen falsch (der Bereich hat eigene Reiter); `elternVon('/fantasy/aufstellung/[teilnahme]/[runde]')` → `{ route: '/fantasy/rangliste', text: 'Rangliste' }` (eigene: Seite setzt «Aufstellung»), `'/fantasy/mitmachen'` → `{ route: '/fantasy', text: 'Aufstellung' }`.
  - `+layout.ts`: `ladeSitzung`, `leiteUmBeimLaden(r, 'mitglied')`; `fantasy === false` → `redirect(307, '/')`.
  - `FantasyKopf`: Link `.kopf-zurueck` mit zugänglichem Namen «Zurück zu MyTCO» nach `/`; «TCO Fantasy» mit Ball; bei grosser Schrift nach Leitbild.
  - `FantasyReiter`: `<nav aria-label="TCO Fantasy">` mit Links Aufstellung · Rangliste · Spieler · Regeln (`aria-current`, Trennstellen `&shy;`, Symbole Klemmbrett, Pokal, zwei Personen, Buch; Verhalten wie `Reiter.svelte`).

- [ ] **Step 1: Failing Tests** in `navigation.test.ts`: `uebergang('/interclub', '/fantasy', 'link') === 'blende'`; `uebergang('/fantasy/rangliste', '/fantasy/aufstellung/[teilnahme]/[runde]', 'link') === 'tiefer'`; `uebergang('/fantasy', '/fantasy/spieler', 'link') === 'blende'`; `zeigtReiter('/fantasy', true) === false`; `istFantasy('/fantasy/regeln')`.
- [ ] **Step 2: Rot:** `npx vitest run src/lib/ui/navigation.test.ts` → FAIL.
- [ ] **Step 3: Umsetzen** (Svelte-Doku über MCP; Platzhalter-Seiten mit `<h1>` je Reiter).
- [ ] **Step 4: Grün + Sichtprüfung:** Test PASS; `make seed`, `make dev`, als Kurt `/fantasy` öffnen, Screenshot Handy (390 px) und 200 % Schrift mit Playwright `channel: 'chrome'` gegen das Board `B-Aufstellung` (Kopf, Reiter, Farben) legen; «‹ MyTCO» führt zur Startseite.
- [ ] **Step 5: Commit** `feat: Rahmen «Fantasy» mit Kopfleiste und Reitern (#107)`.

### Task 5: Aufstellung, Blatt von unten, Mitmachen, Zuschauen

**Files:**
- Create: `src/routes/fantasy/+page.ts`, `+page.svelte`, `src/routes/fantasy/mitmachen/+page.ts`, `+page.svelte`, `src/lib/fantasy/Platzzeile.svelte`, `src/lib/fantasy/SpielerBlatt.svelte`, `src/lib/fantasy/Punktestand.svelte`, `src/lib/fantasy/aufstellung.ts`, `src/lib/fantasy/aufstellung.test.ts`
- Modify: `src/lib/design/fantasy.css`, `src/lib/design/karten.css` (`dialog.blatt`)

**Interfaces:**
- Consumes: `holeFantasy`, `machMit`, `speichereAufstellung`, `holeFantasyAufstellung`, `plaetzeFuerAnzeige`, `aendernBisText`.
- Produces:
  - `aufstellung.ts` (Zustand der Seite, rein): `waehleSpieler(plaetze: PlatzWahl[], teamId: number, prio: 1 | 2, schluessel: number): PlatzWahl[]` (eine Prio gehört genau einem Spieler des Teams; derselbe Spieler kann nicht Prio 1 und 2 sein), `setzeCaptain(plaetze, teamId): PlatzWahl[]` (genau ein Captain), `nimmTeamRaus(plaetze, teamId)`, `fehlt(plaetze, teamIds): number` (Teams ohne zwei Spieler), `geaendert(a, b): boolean`, `MAX_TEAMS = 6`.
  - Seite `/fantasy` zeigt je nach `holeFantasy`: nicht dabei und eine Runde offen → *Zuschauen* (Leitbild; vor Runde 1 ohne die Karte der letzten Runde; Nebentaste «Mitmachen» → `/fantasy/mitmachen`, damit «Gut zu wissen» vor dem Beitritt steht); dabei und eine Runde offen → *Aufstellung (vor dem Stichtag)*; keine offene Runde → *Saison vorbei* (Spec, «Zustände ohne Entwurf»). Formular trägt `data-ungespeichert`, solange `geaendert`.
  - `SpielerBlatt`: `dialog.blatt` (modal, `showModal`), Titel Team, leise «Prio 1 spielt, Prio 2 springt ein. Daneben: Punkte bisher im Schnitt.» (in Runde 1 nur der erste Satz), je Spieler Name, Klassierung, «Ø 10.0» bzw. «Ø –» (in Runde 1 nichts), Prio-Tasten `aria-pressed` mit Namen «Prio 1: <Name>», Auswahlfläche «Captain», «Abbrechen · Übernehmen», Link «Team aus der Aufstellung nehmen»; Esc/Schleier = Abbrechen; Fokus zurück zur Platzzeile.
  - Speichern: `frist-abgelaufen` → Meldung `MELDUNG`-artig in der Karte über den Teams («Der Stichtag ist vorbei. Diese Runde lässt sich nicht mehr ändern.»), dann `invalidateAll()`; `passt-nicht` → «Ein Spieler passt nicht mehr. Wähle das Team neu.»; `nicht-dabei` → neu laden.
  - Mitmachen: Haupttaste «Mitmachen» → `machMit()`, dann `goto('/fantasy')`; `frist-abgelaufen` → Meldung.

- [ ] **Step 1: Failing Tests** `aufstellung.test.ts`: Prio 1 an B nimmt sie A; derselbe Spieler als Prio 2 entfernt seine Prio 1; `setzeCaptain` auf Team 2 entfernt Captain bei Team 1; `fehlt` zählt Teams mit weniger als zwei Spielern; `geaendert` erkennt Captain-Wechsel.
- [ ] **Step 2: Rot:** `npx vitest run src/lib/fantasy/aufstellung.test.ts` → FAIL.
- [ ] **Step 3: Umsetzen** (Markup nach `Auf-Tippen`, `Auf-Blatt`, `Auf-Wenige`, `Mitmachen`, `Zuschauen`, `Fest`; Texte aus dem Leitbild, Abschnitt «Seiten des Bereichs»).
- [ ] **Step 4: Grün + Sichtprüfung:** Test PASS; `svelte-autofixer` sauber; im Dev-Server als Kurt: mitmachen, Team antippen, Prio wählen, übernehmen, speichern → Plakette «gespeichert»; Screenshots gegen `Auf-Tippen`, `Auf-Blatt`, `Zuschauen`.
- [ ] **Step 5: Commit** `feat: Aufstellung wählen und speichern in TCO Fantasy (#107)`.

### Task 6: Rangliste, Rundenwahl, fremde Aufstellung

**Files:**
- Create: `src/routes/fantasy/rangliste/+page.ts`, `+page.svelte`, `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.ts`, `+page.svelte`, `src/lib/fantasy/Rundenwahl.svelte`, `src/lib/fantasy/rundenwahl.ts`, `src/lib/fantasy/rundenwahl.test.ts`, `src/lib/fantasy/RangMarke.svelte`
- Modify: `src/lib/design/fantasy.css`

**Interfaces:**
- Consumes: `holeFantasyRangliste`, `holeFantasyAufstellung`, `Platzzeile` (nach dem Stichtag), `Punktestand`.
- Produces: `rundenwahl.ts`: `type Wahl = { art: 'runde'; nummer: number } | { art: 'gesamt' }`, `startWahl(rundenMitPunkten: number[]): Wahl | null` (neueste), `zurueck(w, runden): Wahl | null`, `vor(w, runden): Wahl | null` (null = Pfeil unsichtbar, Platz bleibt). Ohne Runden: Karte «Die Rangliste beginnt nach dem Stichtag von Runde 1 (<spieltagText>).» ohne Rundenwahl. Namen-Link nur, wenn `voll`; unter *Gesamt* zur neuesten Runde.

- [ ] **Step 1: Failing Tests** `rundenwahl.test.ts`: Start bei Runde 3 von [1,2,3]; `vor` von Runde 3 ist null; `zurueck` von Runde 1 ist null; `vor` von Runde 2 → Runde 3.
- [ ] **Step 2: Rot:** `npx vitest run src/lib/fantasy/rundenwahl.test.ts` → FAIL.
- [ ] **Step 3: Umsetzen** (Markup `B-Rangliste`, `Fremd`, `Fest`).
- [ ] **Step 4: Grün + Sichtprüfung** gegen `B-Rangliste` und `Fremd`.
- [ ] **Step 5: Commit** `feat: Rangliste und fremde Aufstellung in TCO Fantasy (#107)`.

### Task 7: Spieler und Regeln

**Files:**
- Create: `src/routes/fantasy/spieler/+page.ts`, `+page.svelte`, `src/routes/fantasy/regeln/+page.svelte`, `src/lib/fantasy/Auszeichnung.svelte`
- Modify: `src/lib/design/fantasy.css`

**Interfaces:**
- Consumes: `holeFantasySpieler`, `Rundenwahl`, `startWahl`.
- Produces: *Spieler*: Auszeichnungen der Runde (nicht unter *Gesamt*), je Team ein `<details>` mit Tabelle *Kl. · Spieler · Punkte* (erstes offen, «nicht gespielt» und «–»). *Regeln*: fünf `<details>` (Aufstellen, Stichtag, So gibt es Punkte, Rangliste, Wer sieht was), Texte aus dem Board `B-Regeln`, abgeglichen mit FR-57–FR-62 in `docs/fachmodell.md` und `docs/datenschutz.md#tco-fantasy`.

- [ ] **Step 1:** Kein Einheitstest (nur Anzeige); Verhalten prüft Task 9 (E2E: Spieler der Runde sichtbar, Regeln aufklappbar).
- [ ] **Step 2: Umsetzen.**
- [ ] **Step 3: Sichtprüfung** gegen `B-Spieler`, `B-Regeln`; `npm run check`.
- [ ] **Step 4: Commit** `feat: Spieler und Regeln in TCO Fantasy (#107)`.

### Task 8: Einstieg auf Startseite, Interclub-Seite und im Profil

**Files:**
- Create: `src/lib/fantasy/FantasyHinweis.svelte`, `src/lib/fantasy/FantasyKachel.svelte`, `src/lib/fantasy/StilleZeile.svelte`
- Modify: `src/routes/+page.ts`, `src/routes/+page.svelte`, `src/lib/push/PushHinweis.svelte` (meldet Sichtbarkeit über `$bindable` `sichtbar`), `src/routes/interclub/+page.ts`, `src/routes/interclub/+page.svelte`, `src/routes/profil/+page.ts`, `src/routes/profil/+page.svelte`, `docs/datenschutz.md` (Zusage Rückblick, Erklärung, Protokoll), `src/lib/datenschutz/*` (Erklärung, falls sie es nennt; `erklaerung.test.ts` mitziehen)

**Interfaces:**
- Consumes: Sitzung `fantasy`, `holeFantasyEinstieg`, `einstiegStart`, `einstiegInterclub`, `fantasyAbgelehnt`, `lehneFantasyAb`.
- Produces:
  - `+page.ts` (Start, IC, Profil): `holeFantasyEinstieg` nur, wenn `fantasy === true`; Fehler → `null` (Seite bleibt nutzbar).
  - Startseite: Countdown-Hinweis nach Passkey und Push (nur eines zugleich: `!passkeySichtbar && !pushSichtbar && data.ansicht === null`), Text aus dem Leitbild («**Noch <n> Tage: TCO Fantasy startet.** … Runde 1 am <spieltag>.», «Noch 1 Tag»), «Ansehen» → `/fantasy/mitmachen`, «Nein, danke» → Merker; Kachel *TCO Fantasy* mit Ball unter «Jetzt aktuell» für Mitspielende ohne Anpassung → `/fantasy`. In der «Ansicht als …» kein Hinweis.
  - Interclub-Seite: oben der Hinweis «**Neu: TCO Fantasy.** …» (nicht dabei, nicht abgelehnt), Kachel unter dem Stand (dabei), ganz unten `a.stille-zeile` (Ziel *Zuschauen* `/fantasy` bzw. *Gesamt* `/fantasy/rangliste?wahl=gesamt`).
  - Profil: Kachel «TCO Fantasy <Jahr>» bei `phase === 'rueckblick'` und `dabei` → `/fantasy/rangliste?wahl=gesamt`.
  - `datenschutz.md`: Zeile «Mitglied» (Zeile 72): «die eigenen Aufstellungen und Punkte der letzten Saison mit dem eigenen Rang in der App, aller Saisons über die Auskunft (DS-07)»; Protokoll-Eintrag 09.12.2026 (Entscheid PL, #107).

- [ ] **Step 1: Failing Test** für die Erklärung, falls sie «aller Saisons» nennt (`erklaerung.test.ts`): neuer Wortlaut erwartet. Sonst nur die Anzeige-Regeln aus Task 3 (schon grün) und E2E in Task 9.
- [ ] **Step 2: Rot** (falls Step 1 einen Test hat): `npx vitest run src/lib/datenschutz`.
- [ ] **Step 3: Umsetzen** (Markup `Einstieg-Countdown-Hinweis`, `Einstieg-Angebot`, `Einstieg-Dabei`, `Einstieg-Start`, `Einstieg-Zeile`).
- [ ] **Step 4: Grün + Sichtprüfung** gegen die Einstieg-Boards; `npm run check`; Seiteninfo-Hook betrifft nur die Verwaltung (hier nicht).
- [ ] **Step 5: Commit** `feat: Einstieg in TCO Fantasy auf Startseite, Interclub und Profil (#107)` und getrennt `docs: Zusage zum Rückblick in TCO Fantasy präzisiert (#107)`.

### Task 9: E2E, Screenshots, Barrierefreiheit, Abschluss

**Files:**
- Create: `tests/e2e/fantasy.test.ts`
- Modify: `tests/e2e/hilfen/fantasy.ts` (Teilnahme mit Aufstellungen der Beispiel-Saison für ein Konto), `tests/e2e/interclub.test.ts` (Saison = Jahr + 1, Daten der Kopie; Stand und Tabellen bleiben), andere rote E2E nach `make e2e` (Hinweis «Neu: TCO Fantasy» auf der Interclub-Seite, neue Links mit gleichem Namensanfang: `exact: true`), `docs/versionen.md` («Unveröffentlicht»), `docs/fachmodell.md` (FR-62 Status), `docs/datenschutz.md` («Seiten geplant mit #107» → umgesetzt)

**Interfaces:**
- Consumes: alles Vorige; Login per Brief-Code (`legeKontoMitBriefCodeAn`), `startetVomSymbol` auf dem Handy, `pruefeBildschirm`, `sammleKonsolenfehler`.

- [ ] **Step 1: E2E schreiben** (iPhone und Desktop, `test.setTimeout(90_000)` für lange Abläufe):
  1. *Beitreten und aufstellen:* neues Konto → Interclub-Seite zeigt «Neu: TCO Fantasy» → «Ansehen» → «Mitmachen» → Reiter Aufstellung: «Runde 3 · ändern bis …» → Team antippen → Blatt (`getByRole('dialog')`) → «Prio 1: …» und «Prio 2: …» drücken → «Übernehmen» → alle Teams → «Aufstellung speichern» → Plakette «gespeichert»; Neuladen behält sie.
  2. *Nach dem Stichtag gesperrt:* Konto mit Aufstellung Runde 1 (Hilfe) → Rangliste → eigener Name → Aufstellung Runde 1 mit «fest» und Punkten, keine Prio-Tasten; Speichern mit `page.route('**/api/fantasy/aufstellung', …409 {fehler:'frist-abgelaufen'})` zeigt die Meldung und danach die feste Runde (Review Focus 2).
  3. *Rangliste und Spieler:* Rundenwahl «‹» blättert zu Runde 1, «Gesamt» zeigt sechs Mitspielende; Spieler zeigt «Spieler der Runde» bzw. «Spielerin der Runde».
  4. *Zurück:* «Zurück zu MyTCO» von Spieler → Startseite («Hoi …»).
  5. *Tastatur:* Reiter per Tab erreichbar, aktiver mit `aria-current="page"`; im Blatt Tab bis «Übernehmen», Esc schliesst und Fokus steht wieder auf der Platzzeile.
  6. *Stille Zeile:* Konto mit «Nein, danke» → Interclub-Seite ohne Hinweis, ganz unten Link «TCO Fantasy · …» → `/fantasy` (Zuschauen).
  Screenshots mit `pruefeBildschirm` (Handy und PC) an den Stellen der Boards.
- [ ] **Step 2: Lauf im Hintergrund:** `caffeinate -u -d npm run e2e` (run_in_background) → zuerst rot, wo die Seiten noch abweichen; beheben bis grün. Andere rote Tests einzeln ansehen und anpassen.
- [ ] **Step 3: Bildvergleich:** Screenshots Handy/PC neben die Boards (Render im Hauptordner: `OUT=<scratchpad>/ node intern/entwurf-104/render-lokal.mjs B-Aufstellung` usw.), Abweichungen beheben oder begründen; nur erfundene Namen.
- [ ] **Step 4: Doku:** Eintrag «Unveröffentlicht» (z. B. «TCO Fantasy: eigener Bereich mit Aufstellung, Rangliste, Spieler und Regeln, Einstieg über Startseite, Interclub und Profil (#107)»), FR-62 umgesetzt, Leitbild und Datenschutz «geplant» entfernen, `docs/beobachtungen.md` für Befunde ausserhalb.
- [ ] **Step 5: `make check`** (im Hintergrund, zuletzt auf dem committeten Stand) → grün; CI auf dem Branch (`gh workflow run check.yml --ref feat/issue-107`), weil neue E2E mit Navigation und Fokus.
- [ ] **Step 6: Commit(s)** `test: E2E für TCO Fantasy (#107)`, `docs: TCO Fantasy umgesetzt (#107)`.
