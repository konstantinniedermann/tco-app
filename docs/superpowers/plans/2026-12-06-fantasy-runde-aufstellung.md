# TCO Fantasy – Runden, Stichtag und Aufstellung (#105) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Server-Kern von TCO Fantasy: offene Runde und Stichtag ableiten, wählbare Teams und Spieler liefern, Teilnahme und Aufstellung speichern, Handliste für neue Teams, Auskunft.

**Architecture:** Neues Server-Modul `src/lib/server/fantasy/` (Thema in der Importrichtung). Alles wird beim Abfragen aus den Interclub-Tabellen abgeleitet (Ansatz A); gespeichert werden nur Teilnahme, Aufstellung, Handliste und Spieler-Schlüssel. Drei Schnittstellen in einer neuen Liste der Mitglieder, hinter dem Schalter `FANTASY=an`.

**Tech Stack:** SvelteKit (`+server.ts`), TypeScript, Drizzle ORM auf PostgreSQL, Vitest (`*.db.test.ts` gegen echte DB).

**Spec:** `docs/superpowers/specs/2026-12-06-fantasy-runde-aufstellung-design.md` (darauf aufbauend `docs/superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md`, FR-57 bis FR-62 in `docs/fachmodell.md`).

## Global Constraints

- Bauregeln aus `CLAUDE.md`: Route ruft genau eine Schnittstellen-Funktion; Fachfunktionen ohne HTTP, bekommen `db` und `jetzt` hinein, geben ein Ergebnis-Wort zurück; Antworten nur mit Bausteinen aus `src/lib/server/http.ts`; Zeit nie aus `new Date()` im Server (nur über `jetzt(d)`); schreibende Schnittstellen nur JSON (`aenderndMitKoerper`); Logs nie mit Werten.
- Fehlerwörter nur aus `src/lib/fehler.ts`. Verwendet werden die vorhandenen: `eingabe` (400, Form falsch), `nicht-gefunden` (404, Schalter aus oder keine Fantasy-Saison), `frist-abgelaufen` (409, keine offene Runde / nach dem Stichtag), `nicht-moeglich` (409, Aufstellung ohne Teilnahme), `unpassend` (409, Team oder Spieler nicht wählbar, falsche Zahl Plätze). Kein neues Wort.
- Die Oberfläche bekommt nie eine Personennummer (`st_id`), nur den Spieler-Schlüssel (`fantasy_spieler.id`).
- Migrationen nur hinzufügen: eine neue über `npm run db:generate`; vor dem Merge `git log HEAD..origin/dev -- drizzle/` prüfen (Falle Migrationsnummer).
- Tests: jede Verhaltensänderung beginnt mit rotem Test; Fachlogik gegen echte DB, je Testdatei `legeEigeneDatenbankAn('<praefix ohne bindestrich>')`; Personen erfunden (DS-08), Personennummern im Test z. B. 910001 ff.
- Methoden: Das Projekt hat nur GET und POST; die Aufstellung wird darum mit `POST /api/fantasy/aufstellung` gespeichert (Spec nennt PUT; Namensregel `post…` in `routen.test.ts`).
- Stufe der Klassierung (für Sortierung, später #106): R9 = 1 … R1 = 9, N4 = 10 … N1 = 13, sonst 0.
- Commits: `feat:`/`test:`/`docs:`; Dateien einzeln stagen; Commit-Texte per Datei (`git commit -F`), Abschluss-Zeilen wie im Repo üblich.

## Review Focus

1. **Spiele anderer Vereine im Gruppen-Spielplan:** `ic_begegnung` enthält die ganze Gruppe; nur eigene Begegnungen zählen für Stichtag und «spielt in Runde». Test in Task 2.
2. **Grenze genau am Stichtag:** `jetzt` = Stichtag ist schon zu (`jetzt >= stichtag` → zu). Test in Task 2 und Task 4.
3. **Derselbe Spieler in zwei Plätzen** (Spieler in zwei Teams) ist erlaubt (PL); nur Prio 1 = Prio 2 im selben Platz ist falsch. Test in Task 4.
4. **Übernommene Aufstellung mit Spielern, die heute nicht mehr in der Liste stehen** (oder Team spielt nicht): Sie bleibt unverändert gültig und bekommt trotzdem Spieler-Schlüssel. Test in Task 5.
5. **Unsinnige Eingaben** (Schlüssel als Text, fehlende Felder, mehr als 6 Plätze, leeres Array, zwei Captains): `eingabe` bzw. `unpassend`, nie 500. Test in Task 5.

---

### Task 1: Tabellen, Migration, Schalter, Modul

**Files:**
- Modify: `src/lib/server/db/schema.ts` (neuer Abschnitt nach `icSpieler`)
- Create: `drizzle/00NN_*.sql` + Snapshot/Journal über `npm run db:generate`
- Modify: `src/lib/server/einstellungen.ts`, `src/lib/server/einstellungen.test.ts`
- Modify: `eslint.config.js` (`'fantasy'` in `THEMEN`, alphabetisch)
- Create: `src/lib/server/fantasy/typen.ts`
- Modify: `src/lib/server/dienste.ts`, `.env.example`, `betrieb/compose.umgebung.yml`
- Test: `src/lib/server/db/schema.db.test.ts` (oder neue `src/lib/server/fantasy/tabellen.db.test.ts`)

**Interfaces:**
- Produces: Tabellen `fantasySpieler` (`id` serial pk, `stId` int not null unique), `fantasyVorgabe` (`saison`, `teamId`, `stId`; pk alle drei), `fantasyTeilnahme` (`id` serial pk, `mitgliedId` → `mitglied.id` cascade, `saison`, `seit` timestamptz; unique (`mitgliedId`, `saison`)), `fantasyAufstellung` (`id` serial pk, `teilnahmeId` → `fantasyTeilnahme.id` cascade, `runde` int, `gespeichertAm` timestamptz; unique (`teilnahmeId`, `runde`)), `fantasyPlatz` (`aufstellungId` → `fantasyAufstellung.id` cascade, `teamId`, `prio1`, `prio2` (st_id), `captain` boolean; pk (`aufstellungId`, `teamId`); check `prio1 <> prio2`).
- Produces: `Einstellungen['fantasy']: boolean` (nur `FANTASY=an` → true).
- Produces: `export type FantasyDienste = { db: Db; jetzt?: () => Date; an: boolean }` in `fantasy/typen.ts`; `holeFantasyDienste(): FantasyDienste` in `dienste.ts` (`an` aus `leseEinstellungen().fantasy`).

- [ ] **Step 1: Failing tests**: `einstellungen.test.ts`: `FANTASY=an` → `fantasy === true`; fehlt oder `aus` → `false`. Tabellen-Test: zweite Teilnahme desselben Mitglieds in derselben Saison wirft; Platz mit `prio1 = prio2` wirft; zweite Aufstellung derselben Teilnahme und Runde wirft.
- [ ] **Step 2: Run** `npx vitest run src/lib/server/einstellungen.test.ts` → FAIL.
- [ ] **Step 3: Implement** Schema, `npm run db:generate`, Einstellung, Typ, `holeFantasyDienste`, `THEMEN`. `.env.example`: `FANTASY=an` mit Kommentar; `betrieb/compose.umgebung.yml`: `FANTASY: ${FANTASY:-aus}` (Test und Live aus, bis #107 die Seiten bringt; Abweichung von der Spec «Test an» bewusst: ohne Oberfläche gibt es auf Test nichts zu sehen).
- [ ] **Step 4: Run** die Tests aus Step 1 und `npx eslint src/lib/server` → PASS.
- [ ] **Step 5: Commit** `feat: TCO Fantasy – Tabellen und Schalter (#105)`.

### Task 2: Testhilfe Interclub-Daten, Saison, Runden und Stichtag

**Files:**
- Create: `tests/hilfen/fantasy.ts`
- Create: `src/lib/server/fantasy/runde.ts`
- Test: `src/lib/server/fantasy/runde.db.test.ts`

**Interfaces:**
- Produces (Testhilfe, knapp, direkte Inserts):
  - `legeTeamAn(db, { saison, teamId, teamName?, wettbewerb?: 'ic'|'jic', liga?, reihenfolge? })`
  - `legeBegegnungAn(db, { saison, teamId, begegnungId, runde, datum: 'YYYY-MM-DD', eigen?: boolean (Vorgabe true; false = heim/gast andere Vereine) })`
  - `legeEntscheidAn(db, { saison, teamId, begegnungId, runde, datum, eigen?: boolean })` (eigen = `heimId` = Team-Nummer)
  - `legeEinsatzAn(db, { saison, teamId, begegnungId, stId, name?, klassierung?, art?: 'einzel'|'doppel', position? })` (legt `ic_bericht` falls fehlend, `ic_partie`, `ic_spieler` Seite `tco` an; Gegner-Zeile nicht nötig)
- Produces (`runde.ts`):
  - `export type Runde = { nummer: number; stichtag: Date; teams: number[] }` (`teams` = Team-Nummern mit eigener Begegnung in dieser Runde, sortiert)
  - `export async function ladeFantasySaison(db: Db): Promise<number | null>` (neueste Saison mit Teams `ic`)
  - `export async function ladeRunden(db: Db, saison: number): Promise<Runde[]>` (nach `nummer` sortiert)
  - `export function offeneRunde(runden: Runde[], jetzt: Date): Runde | null` (kleinste mit `jetzt < stichtag`)

- [ ] **Step 1: Failing tests** (`runde.db.test.ts`, eigene DB `fantasyrunde`):
  - Saison: Teams `ic` 2025 und 2026, `jic` 2027 → `ladeFantasySaison` = 2026; ohne `ic`-Teams → `null`.
  - Wochenende: Runde 1 eigene Spiele Sa 2027-05-08 und So 2027-05-09 → `stichtag` = `2027-05-07T22:00:00.000Z` (Fr 24 Uhr Sommerzeit).
  - 65+ dienstags: Runde 2 eigene Spiele Di 2027-05-11 und Sa 2027-05-15 → Stichtag `2027-05-10T22:00:00.000Z`.
  - Verschobenes Spiel der Runde 1 am 2027-05-23 ändert Stichtag der Runde 1 nicht und nicht den der Runde 2.
  - Fremdes Spiel (`eigen: false`) am 2027-05-04 in Runde 1 ändert den Stichtag nicht und bringt kein Team in `teams`.
  - Auf-/Abstieg: `legeEntscheidAn` Runde 5 für Team A, Gruppenspiel Runde 5 für Team B → eine Runde 5 mit `teams` [A, B].
  - `jic`-Team mit Spiel in Runde 1 erscheint nicht in `teams`.
  - `offeneRunde`: `jetzt` = Stichtag Runde 1 minus 1 ms → Runde 1; `jetzt` = genau Stichtag Runde 1 → Runde 2; nach letztem Stichtag → `null`.
- [ ] **Step 2: Run** `npx vitest run src/lib/server/fantasy/runde.db.test.ts` → FAIL.
- [ ] **Step 3: Implement** `runde.ts`. Eigen wie `src/lib/server/interclub/ansicht.ts`: Gruppe `heim = teamName or gast = teamName`, Entscheid `heimId = teamId or gastId = teamId`; nur `ic_team.wettbewerb = 'ic'`. Stichtag = `beginnDesTagesInZuerich(frühestes Datum)` aus `src/lib/server/datum.ts`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: TCO Fantasy – Runde und Stichtag aus dem Spielplan (#105)`.

### Task 3: Wählbare Teams und Spieler, Spieler-Schlüssel, Handliste lesen

**Files:**
- Create: `src/lib/server/fantasy/spieler.ts`
- Test: `src/lib/server/fantasy/spieler.db.test.ts`

**Interfaces:**
- Consumes: `Runde` (Task 2), Testhilfe (Task 2), Tabellen (Task 1).
- Produces:
  - `export function stufe(klassierung: string | null): number` (Werte siehe Global Constraints)
  - `export type WaehlbarerSpieler = { stId: number; schluessel: number; name: string; klassierung: string }`
  - `export type WaehlbaresTeam = { teamId: number; teamName: string; liga: string; spieler: WaehlbarerSpieler[] }`
  - `export async function ladeWaehlbareTeams(db: Db, saison: number, runde: Runde): Promise<WaehlbaresTeam[]>` — Teams aus `runde.teams` in `ic_team.reihenfolge`; je Team Spieler = Vorsaison (gleiche Team-Nummer, Saison − 1) ∪ Einsätze dieser Saison in Runden < `runde.nummer` (Rundennummer über `ic_begegnung` oder `ic_entscheid` derselben `begegnung_id`) ∪ `fantasy_vorgabe`; Team nur mit ≥ 2 Spielern; Name und Klassierung aus dem neuesten `ic_spieler`-Eintrag der Person (höchste Saison, dann spätestes Datum); Sortierung `stufe` absteigend, dann Name.
  - `export async function schluesselFuer(db: Db, stIds: number[]): Promise<Map<number, number>>` (legt fehlende `fantasy_spieler` an, `onConflictDoNothing`, gibt st_id → Schlüssel)
  - `export async function stIdsFuer(db: Db, schluessel: number[]): Promise<Map<number, number>>` (Schlüssel → st_id, unbekannte fehlen)

- [ ] **Step 1: Failing tests** (`spieler.db.test.ts`, eigene DB `fantasyspieler`), Saison 2027, Vorsaison 2026:
  - Spieler mit Einsatz 2026 für Team 7395 ist 2027 in Runde 1 für 7395 wählbar; ein Spieler aus 2026 Team 7396 nicht für 7395.
  - Neuer Spieler mit erstem Einsatz 2027 Runde 2 ist in Runde 2 nicht, in Runde 3 wählbar; Einsatz in Auf-/Abstieg Runde 5 zählt ab Runde 6.
  - Team ohne Vorsaison mit `fantasy_vorgabe` (2 Spieler) ist in Runde 1 wählbar; ohne Vorgabe nicht (weniger als 2).
  - Team mit genau einem wählbaren Spieler fehlt in der Liste.
  - Klassierung: Spieler 2026 R7, 2027 Runde 1 als R6 → in Runde 2 angezeigt `R6`; Sortierung R5 vor R6 vor R7, bei Gleichstand Name.
  - Schlüssel: zweimal `ladeWaehlbareTeams` → gleicher Schlüssel je Spieler; `stIdsFuer` bildet zurück; `stufe('N1') = 13`, `stufe('R9') = 1`, `stufe(null) = 0`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `spieler.ts`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: TCO Fantasy – wählbare Teams und Spieler (#105)`.

### Task 4: Teilnahme, Aufstellung speichern, gültige Aufstellung

**Files:**
- Create: `src/lib/server/fantasy/aufstellung.ts`
- Test: `src/lib/server/fantasy/aufstellung.db.test.ts`

**Interfaces:**
- Consumes: `ladeFantasySaison`, `ladeRunden`, `offeneRunde` (Task 2); `ladeWaehlbareTeams` (Task 3).
- Produces:
  - `export type Platz = { teamId: number; prio1: number; prio2: number; captain: boolean }` (Prio als st_id)
  - `export async function machMit(db: Db, mitgliedId: number, jetzt: Date): Promise<'ok' | 'keine-saison' | 'geschlossen'>` (ohne offene Runde `geschlossen`; schon dabei → `ok`, `seit` bleibt)
  - `export async function speichereAufstellung(db: Db, mitgliedId: number, plaetze: Platz[], jetzt: Date): Promise<'ok' | 'keine-saison' | 'geschlossen' | 'nicht-dabei' | 'unpassend'>` — ersetzt die Aufstellung der offenen Runde in einer Transaktion. `unpassend`: Zahl Plätze ≠ min(6, Zahl wählbarer Teams), Team doppelt oder nicht wählbar, Prio nicht für dieses Team wählbar, nicht genau ein Captain.
  - `export type GueltigeAufstellung = { herkunft: 'eigene' | 'vorrunde'; runde: number; plaetze: Platz[] }`
  - `export async function ladeGueltigeAufstellung(db: Db, teilnahmeId: number, runde: Runde): Promise<GueltigeAufstellung | null>` — eigene der Runde, sonst jüngste eigene mit kleinerer Runde, sofern `mitglied.austritt_am` leer oder ≥ `runde.stichtag`; `runde` im Ergebnis = Runde, aus der sie stammt. #106 nutzt dieselbe Funktion.
  - `export async function ladeTeilnahme(db: Db, mitgliedId: number, saison: number): Promise<{ id: number; seit: Date } | null>`

- [ ] **Step 1: Failing tests** (eigene DB `fantasyaufstellung`), Spielplan mit 7 Teams, die in Runde 1 spielen, je 2–3 Spieler, und Runde 2 mit nur 4 Teams:
  - Speichern ohne Teilnahme → `nicht-dabei`; nach `machMit` mit 6 gültigen Plätzen → `ok`; erneut speichern ersetzt (ein Platz anders, danach genau die neuen 6).
  - Plätze: 5 statt 6 → `unpassend`; 7 → `unpassend`; in Runde 2 (4 Teams) genau 4 → `ok`.
  - Team doppelt → `unpassend`; Team, das in der Runde nicht spielt → `unpassend`; `jic`-Team → `unpassend`; Spieler eines anderen Teams als Prio → `unpassend`; null oder zwei Captains → `unpassend`.
  - Derselbe Spieler (in zwei Teams wählbar) in zwei Plätzen → `ok` (Review Focus 3).
  - `jetzt` = genau Stichtag Runde 1 → Speichern betrifft Runde 2 (offene Runde); nach letztem Stichtag → `geschlossen`; `machMit` dann → `geschlossen`.
  - Gültige Aufstellung: nur Runde 1 gespeichert → für Runde 2 `{ herkunft: 'vorrunde', runde: 1 }` mit den Plätzen von Runde 1 (auch für Teams, die in Runde 2 nicht spielen); Runde 2 eigene → `eigene`; vor der ersten eigenen → `null`; Mitglied mit `austritt_am` vor dem Stichtag von Runde 2 → `null` für Runde 2, Runde 1 weiter `eigene`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `aufstellung.ts`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: TCO Fantasy – Teilnahme und Aufstellung speichern (#105)`.

### Task 5: Schnittstellen, Routen, Liste der Mitglieder

**Files:**
- Create: `src/lib/server/fantasy/schnittstellen.ts`
- Create: `src/routes/api/fantasy/+server.ts`, `src/routes/api/fantasy/teilnahme/+server.ts`, `src/routes/api/fantasy/aufstellung/+server.ts`
- Modify: `tests/hilfen/mitglieder-listen.ts` (Liste `fantasy`, Dienste `FantasyDienste`), `src/lib/server/grundpruefung.db.test.ts` (Dienste mit `an: true`), `src/lib/server/routen.test.ts` (ROUTEN, EINSTIEGE `fantasy: holeFantasyDienste`)
- Test: `src/lib/server/fantasy/schnittstellen.db.test.ts`

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces: `getFantasy`, `postFantasyTeilnahme`, `postFantasyAufstellung` und `FANTASY_SCHNITTSTELLEN` (wie `INTERCLUB_SCHNITTSTELLEN`, `satisfies Record<…>`).
  - Jede: Reihenfolge der Grundprüfung bleibt (415, dann 401); danach `d.an === false` → `nichtGefunden()`.
  - `GET /api/fantasy` → 200 `{ saison, runde: { nummer, stichtag: ISO } | null, dabei: boolean, aufstellung: { herkunft, runde, plaetze: { teamId, prio1, prio2, captain }[] } | null, teams: { teamId, teamName, liga, spieler: { schluessel, name, klassierung }[] }[] }` (Prio als Schlüssel; `teams` leer ohne offene Runde); keine Fantasy-Saison → 404.
  - `POST /api/fantasy/teilnahme` (Körper `{}`) → 200 `{ dabei: true }`; `geschlossen` → 409 `frist-abgelaufen`; `keine-saison` → 404.
  - `POST /api/fantasy/aufstellung` Körper `{ plaetze: { teamId: number, prio1: number, prio2: number, captain: boolean }[] }` (Prio als Schlüssel) → 200 mit derselben Form wie `aufstellung` aus GET; Form falsch (kein Array, 0 oder > 6 Einträge, Zahl keine Ganzzahl, `captain` kein Boolean) → 400 `eingabe`; unbekannter Schlüssel → 409 `unpassend`; `nicht-dabei` → 409 `nicht-moeglich`; `geschlossen` → 409 `frist-abgelaufen`.

- [ ] **Step 1: Failing tests** (`schnittstellen.db.test.ts`, eigene DB `fantasyschnittstellen`, Konsolen-Spione wie in `interclub/schnittstellen.db.test.ts`):
  - `an: false` → alle drei 404 (mit Sitzung).
  - GET vor Teilnahme: `dabei: false`, Teams mit Schlüsseln; `JSON.stringify(antwort)` enthält keine der Personennummern der Testdaten (z. B. `910001`) (Datenschutz).
  - Ablauf: Teilnahme 200 → Aufstellung 200 → GET zeigt `herkunft: 'eigene'`, Prio als Schlüssel.
  - Übernommene Aufstellung mit einem Spieler, der in der neuen Runde nicht mehr in `teams` steht, liefert trotzdem dessen Schlüssel (Review Focus 4).
  - Eingaben: `{ plaetze: 'x' }`, `{ plaetze: [] }`, 7 Plätze, `prio1: '1'`, fehlendes `captain` → 400 `eingabe`; unbekannter Schlüssel 999999 → 409 `unpassend` (Review Focus 5).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** Schnittstellen, Routen (je eine Zeile wie `src/routes/api/interclub/+server.ts`), Listen, Routen-Tabelle.
- [ ] **Step 4: Run** `npx vitest run src/lib/server/fantasy src/lib/server/routen.test.ts src/lib/server/grundpruefung.db.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat: TCO Fantasy – Schnittstellen für Runde, Teilnahme und Aufstellung (#105)`.

### Task 6: Handliste per Befehl

**Files:**
- Create: `src/lib/server/fantasy/vorgabe.ts`
- Create: `scripts/fantasy-spieler.ts`
- Modify: `Makefile` (Ziel `fantasy-spieler`, in `.PHONY`, Hilfetext), `docs/betrieb-und-uebergabe.md` (ein Absatz: Aufruf auf Test/Live per `docker compose exec app node scripts/fantasy-spieler.ts …`)
- Test: `src/lib/server/fantasy/vorgabe.db.test.ts`, `scripts/fantasy-spieler.db.test.ts` (Muster wie Tests zu `scripts/admin-festlegen.ts`, falls vorhanden; sonst nur Fachfunktionen testen und Skript dünn halten)

**Interfaces:**
- Consumes: `ladeFantasySaison` (Task 2), Tabellen (Task 1).
- Produces:
  - `export async function ladeTeamsOhneVorsaison(db: Db, saison: number): Promise<{ teamId: number; teamName: string; liga: string; vorgabe: number }[]>`
  - `export async function ladeKandidaten(db: Db): Promise<{ stId: number; name: string; klassierung: string; saison: number; teamName: string }[]>` (alle TCO-Spieler mit Einsatz, je Person der neueste)
  - `export async function setzeVorgabe(db: Db, saison: number, teamId: number, stIds: number[]): Promise<'ok' | 'nicht-gefunden' | 'unbekannt'>` (`nicht-gefunden`: Team nicht `ic` in der Saison; `unbekannt`: eine st_id ohne Einsatz in `ic_spieler`; ersetzt die Liste ganz, leere Liste löscht)
  - Skript: `node scripts/fantasy-spieler.ts --liste` (Teams ohne Vorsaison der Fantasy-Saison, dann Kandidaten mit Personennummer, Name, Klassierung, letztem Team) und `--team <nr> --spieler <st_id,st_id,…>` (setzt für die Fantasy-Saison). Ausgabe Ergebnis-Text je Wort; die Liste nennt Namen (Befehl für den PL im Terminal, kein Log).

- [ ] **Step 1: Failing tests**: Team ohne Vorsaison erscheint mit `vorgabe: 0`, nach `setzeVorgabe` mit 2; Team mit Vorsaison erscheint nicht; `setzeVorgabe` mit unbekannter st_id → `unbekannt`, nichts geändert; mit `jic`-Team → `nicht-gefunden`; zweimal setzen ersetzt.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `vorgabe.ts`, Skript, Make-Ziel `fantasy-spieler: voraussetzungen-env db ## …` mit `node --env-file=.env scripts/fantasy-spieler.ts $(ARGS)`.
- [ ] **Step 4: Run** → PASS; `make help | grep fantasy` zeigt das Ziel.
- [ ] **Step 5: Commit** `feat: TCO Fantasy – Handliste für neue Teams per Befehl (#105)`.

### Task 7: Auskunft (DS-07)

**Files:**
- Modify: `src/lib/server/admin/auskunft.ts` (Typ `Auskunft` um `fantasy`), Oberfläche der Auskunft nur, falls sie Felder einzeln rendert (prüfen: `src/routes/verwaltung/**/auskunft*` bzw. die Datei-Ausgabe); sonst nur Server.
- Test: bestehender Auskunft-Test (`src/lib/server/admin/auskunft*.db.test.ts`)

**Interfaces:**
- Produces: `Auskunft['fantasy']: { saison: number; seit: Date; aufstellungen: { runde: number; gespeichertAm: Date; plaetze: { team: string; prio1: string; prio2: string; captain: boolean }[] }[] }[]` (Team als Teamname der Saison, Prio als Spielername; keine Personennummern), Saisons absteigend, Runden aufsteigend; auch die Aufstellung der offenen Runde.

- [ ] **Step 1: Failing test**: Mitglied mit Teilnahme 2027 und Aufstellung Runde 1 → Auskunft enthält Saison, Runde, Teamname, beide Spielernamen, Captain; Mitglied ohne Teilnahme → `fantasy: []`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**; Auskunft-Ansicht/Datei nachziehen, falls sie Abschnitte einzeln aufzählt (Abschnitt «TCO Fantasy»).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Auskunft enthält Teilnahme und Aufstellungen von TCO Fantasy (#105)`.

### Task 8: Doku und Abschluss

**Files:**
- Modify: `docs/fachmodell.md` (Tabellen Teilnahme/Aufstellung/Platz: Status; Zeilen *Spieler-Schlüssel* und *Handliste*; FR-57 um Handliste; FR-57–FR-59 Status «umgesetzt (Server)»), `docs/datenschutz.md` (Abschnitt TCO Fantasy: Handliste, Spieler-Schlüssel), `docs/beobachtungen.md` (Eintrag «Lokale Interclub-Daten 2026»: Entscheid → #107), `docs/versionen.md` («Unveröffentlicht»: «An der App ändert sich nichts Sichtbares: Server-Kern von TCO Fantasy (#105)»), `docs/ci-cd-und-release.md` (Zeile `FANTASY`), `docs/context-scopes.md` (Zeile Fantasy), `docs/arc42.md` nur falls Module dort einzeln stehen.

- [ ] **Step 1:** Doku nachführen.
- [ ] **Step 2: Run** `make check` im Hintergrund → grün.
- [ ] **Step 3: Commit** `docs: TCO Fantasy – Fachmodell, Datenschutz und Betrieb zu #105`.
