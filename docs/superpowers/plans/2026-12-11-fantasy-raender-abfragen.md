# TCO Fantasy – Ränder der Wertung, Kachel und Reiter, weniger Abfragen (#116) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die gültige Aufstellung einer Runde nach einer Regel bestimmen, die Abwesenheit nicht belohnt, und
die Wertung mit einer festen Zahl von Abfragen rechnen; dazu Kachel, Reiter, Auskunft, Schlüssel,
Beitritt und Begegnungsnummer richten.

**Architecture:** Eine reine Funktion entscheidet, welche Aufstellung gilt. Ein Sammellader holt je
Saison alle Aufstellungen mit Plätzen und dem Mitgliederstand in wenigen Abfragen. Wertung,
Festschreiben, Schnittstellen und Auskunft rechnen damit im Speicher. Der stündliche Lauf
schreibt für Runden, an deren Stichtag die Person nicht Mitglied war, eine leere Zeile.

**Tech Stack:** SvelteKit 2/Svelte 5, TypeScript, Drizzle ORM auf Postgres, Vitest (Projekte
`einheit` und `datenbank`), Playwright über `make e2e`.

**Spec:** `docs/superpowers/specs/2026-12-11-fantasy-raender-abfragen-design.md` (immer zuerst lesen).

## Global Constraints

- Regeln aus `CLAUDE.md` gelten: Zeit nur über `jetzt`, Fachfunktionen ohne HTTP, Logs nur feste Texte,
  keine neue Abhängigkeit, kein `<style>` in Bausteinen, keine Migration (das Schema ändert sich nicht).
- Jede Verhaltensänderung beginnt mit einem Test, der vorher rot war; Tests prüfen Verhalten, nie Quelltext.
- Svelte-Code erst nach Abfrage der Doku über den Svelte-MCP-Server; danach `svelte-autofixer`.
- Oberfläche nur aus `docs/ui-leitbild.md`; neue Zeile dort, bevor der Code kommt.
- Einzelne Tests: `npx vitest run --project datenbank <datei>` bzw. `--project einheit <datei>`
  (Datenbank vorher mit `make db`). E2E nur über `make e2e` (im Hintergrund starten).
- Ergebnisse bleiben gleich wie heute, ausser in den Fällen 1 (Lücke) und 2 (Vormerkung): Bestehende
  Wertungs-, Festschreib-, Melde- und Schnittstellen-Tests bleiben grün, ohne geänderte Erwartungen
  (Ausnahme: Tests, die sich auf das Anlegen von Schlüsseln durch GET verlassen, Task 6).
- Commits: Dateien einzeln stagen, Präfix `feat:`/`fix:`/`test:`/`refactor:`/`docs:`; mit Zeilen
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` und
  `Claude-Session: https://claude.ai/code/session_01PepCy89uECQHV6gJHRcTHy`.
- Kein Merge, kein Push nach `dev` durch Implementer.

## Review Focus

1. Person tritt aus, Lauf schreibt leere Zeilen, Person wird wieder aufgenommen, speichert für die
   offene Runde eine eigene: Die nächste Runde danach übernimmt die neue eigene, nicht eine leere
   Zeile und nicht die Aufstellung von vor dem Austritt (Task 1, Fall «Rückfall überspringt leere Zeile»).
2. Austritt rückwirkend (`austrittAm` vor schon festgeschriebenen Runden): Die festgeschriebenen
   Kopien bleiben, der Lauf schreibt keine leere Zeile über eine bestehende Zeile (Task 3).
3. Teilnahme ohne jede Aufstellung (beigetreten, nie aufgestellt, aktiv): Der Lauf schreibt **keine**
   leere Zeile, die Kachel sagt «noch nicht aufgestellt» (Task 3, Task 8).
4. Zwei Teilnahmen desselben Mitglieds in zwei Saisons: Der Sammellader mischt keine Zeilen der
   Vorsaison in die Saison (Task 2).
5. Fremde Aufstellung nach dem 31.12. (Rangliste nur Top 10): Die Aufstellungsseite zeigt ohne
   Rangliste weiter genau das, was heute sichtbar ist, und nicht mehr (Task 9).

---

### Task 1: Regel «gültige Aufstellung» als reine Funktion (Entscheide 1 und 2)

**Files:**
- Modify: `src/lib/server/fantasy/aufstellung.ts` (Typen, `waehleGueltige`, `mitgliedAmStichtag`, `ladeGueltigeAufstellung` als Hülle)
- Create: `src/lib/server/fantasy/aufstellung.test.ts` (Projekt `einheit`)
- Modify: `src/lib/server/fantasy/aufstellung.db.test.ts` (Vormerkung)

**Interfaces:**
- Produces:
  - `type PersonStand = { status: string; austrittAm: Date | null; vorgemerktAm: Date | null }`
  - `type AufstellungsZeile = { runde: number; uebernommenAus: number | null; plaetze: Platz[] }`
  - `function mitgliedAmStichtag(p: PersonStand, stichtag: Date): boolean`
  - `function waehleGueltige(zeilen: AufstellungsZeile[], p: PersonStand, runde: Pick<Runde, 'nummer' | 'stichtag'>): GueltigeAufstellung | null`
  - `ladeGueltigeAufstellung(db, teilnahmeId, runde)` unverändert in Signatur und Ergebnis (ausser Fälle unten).

- [ ] **Step 1: Failing unit tests** in `aufstellung.test.ts`, `describe('waehleGueltige')`, je Fall ein `test`:
  - eigene Zeile der Runde → `{ herkunft: 'eigene', runde: n }`
  - Kopie der Runde (`uebernommenAus: 1`) → `{ herkunft: 'vorrunde', runde: 1 }`
  - leere Zeile der Runde (keine Plätze) → `null`, auch wenn eine frühere Zeile mit Plätzen existiert
  - keine Zeile, aktiv, frühere Zeile → `vorrunde` mit deren Runde bzw. deren `uebernommenAus`
  - Rückfall überspringt leere Zeilen: Zeilen R1 (Plätze), R2 (leer), R3 fehlt, aktiv → R3 gilt aus Runde 1
  - Austritt `stichtag − 1 s` → `null`; Austritt genau am Stichtag (status aktiv) → `vorrunde`
  - **Vormerkung** `vorgemerktAm = stichtag + 1 h`, status `vorgemerkt` → `vorrunde` (neu, rot heute)
  - Vormerkung `vorgemerktAm = stichtag − 1 s` → `null`; Vormerkung genau am Stichtag → `vorrunde`
  - status `ausgetreten` ohne `austrittAm` → `null`; status `geloescht` → `null`
  - `mitgliedAmStichtag`: dieselben Grenzfälle direkt.
- [ ] **Step 2:** `npx vitest run --project einheit src/lib/server/fantasy/aufstellung.test.ts` → FAIL (Funktionen fehlen).
- [ ] **Step 3: Implement** `mitgliedAmStichtag` und `waehleGueltige` nach der Fachregel im Spec (Abschnitt «Fachregel»); `ladeGueltigeAufstellung` lädt Zeilen der Teilnahme bis zur Runde und den Stand und ruft `waehleGueltige`.
- [ ] **Step 4: Failing DB test** in `aufstellung.db.test.ts` (`describe('ladeGueltigeAufstellung')`): `'Vormerkung nach dem Stichtag: Übernahme bleibt für diese Runde'` – eigene R1, dann `status: 'vorgemerkt', vorgemerktAm: r2.stichtag + 1 h, statusVorher: 'aktiv'` → `ladeGueltigeAufstellung(r2)?.herkunft === 'vorrunde'`. Der bestehende Test «Status vorgemerkt» (vorgemerktAm = VOR) bleibt unverändert grün; der Test «wieder aufgenommen … Übernahme» bleibt ebenfalls (ohne Lauf gibt es keine leere Zeile).
- [ ] **Step 5:** Beide Testdateien laufen grün, dazu `festschreiben.db.test.ts`, `wertung.db.test.ts`, `schnittstellen.db.test.ts` unverändert grün.
- [ ] **Step 6: Commit** `fix: TCO Fantasy – Regel der gültigen Aufstellung als reine Funktion, Vormerkung wie Austritt (#116)`

### Task 2: Sammellader und Wertung mit fester Zahl Abfragen (7)

**Files:**
- Create: `tests/hilfen/zaehlen.ts`
- Modify: `src/lib/server/fantasy/aufstellung.ts` (Sammellader), `src/lib/server/fantasy/wertung.ts`, `src/lib/server/fantasy/einsatz.ts` (`ladeEigene` nur einmal)
- Test: `src/lib/server/fantasy/wertung.db.test.ts`

**Interfaces:**
- Consumes: `waehleGueltige`, `PersonStand`, `AufstellungsZeile` (Task 1)
- Produces:
  - `type TeilnahmeDaten = { teilnahmeId: number; mitgliedId: number; vorname: string; nachname: string; rufname: string | null; stand: PersonStand; zeilen: AufstellungsZeile[] }`
  - `function ladeAufstellungenDerSaison(db: Db, saison: number, teilnahmeId?: number): Promise<TeilnahmeDaten[]>` – höchstens 3 Abfragen; mit `teilnahmeId` nur diese Teilnahme
  - `ladeWertung(db, saison, jetzt)` gleiche Signatur und gleiche Rückgabe wie heute
  - `function zaehlendeDb(db: Db): { db: Db; anzahl: () => number; zuruecksetzen: () => void }` in `tests/hilfen/zaehlen.ts` (neuer Drizzle-Client auf `db.$client` mit `schema` und einem `logger`, der jede Abfrage zählt)

- [ ] **Step 1: Failing DB test** in `wertung.db.test.ts`: `'Abfragen der Wertung hängen nicht von Teilnehmenden ab'` – Saison mit 6 Runden; Wertung mit 10 Teilnahmen zählen, dann auf 100 Teilnahmen (je eigene R1 und R4, sonst Rückfall) erhöhen und nochmals zählen: `expect(bei100).toBe(bei10)` und `expect(bei100).toBeLessThanOrEqual(12)`. Gezählte Zahl vorher/nachher und die Dauer (`performance.now()`) mit `console.info` ausgeben, um sie in den PR zu übernehmen (im Test nicht prüfen).
- [ ] **Step 2:** Test läuft rot (heute wächst die Zahl mit den Teilnahmen).
- [ ] **Step 3: Implement** `ladeAufstellungenDerSaison` (Teilnahmen + `mitglied` mit Join, Aufstellungen der Saison über Join auf `fantasy_teilnahme`, Plätze mit `inArray` auf die Aufstellungs-IDs; nach `runde`, dann `teamId` sortiert) und `ladeWertung` als Schleife über diese Daten mit `waehleGueltige`. `ladeEinsaetze` und `ladeRundenStand` teilen sich ein `ladeEigene` (z. B. ein gemeinsamer Lader, der beides liefert; Form dem Implementer).
- [ ] **Step 4:** Neuer Test grün; `wertung.db.test.ts`, `melden.db.test.ts`, `schnittstellen.db.test.ts`, `einsatz.db.test.ts` ohne geänderte Erwartungen grün.
- [ ] **Step 5: Commit** `fix: TCO Fantasy – Wertung in wenigen Sammelabfragen (#116)`

### Task 3: Festschreiben mit Sammeldaten und leeren Zeilen (Entscheid 1)

**Files:**
- Modify: `src/lib/server/fantasy/festschreiben.ts`
- Test: `src/lib/server/fantasy/festschreiben.db.test.ts`, `src/lib/server/fantasy/wertung.db.test.ts`
- Modify: `docs/fachmodell.md` (FR-58, FR-62, Zeile *Aufstellung (Fantasy)*, Zustände *Aufstellung (Fantasy)*)

**Interfaces:**
- Consumes: `ladeAufstellungenDerSaison`, `waehleGueltige`, `mitgliedAmStichtag`
- Produces: `schreibeFest(db, jetzt): Promise<number>` – zählt Kopien **und** leere Zeilen

- [ ] **Step 1: Failing DB tests** in `festschreiben.db.test.ts`:
  - `'ausgetreten vor dem Stichtag: der Lauf schreibt eine leere Zeile'` → Zeile R2 mit `uebernommenAus: null`, 0 Plätze; zweiter Lauf → 0.
  - `'vorgemerkt vor dem Stichtag: leere Zeile; vorgemerkt danach: Kopie'`.
  - `'nie aufgestellt und aktiv: keine Zeile'`.
  - `'bestehende Zeile bleibt, auch nach rückwirkendem Austritt'` (Review Focus 2).
  - Der bestehende Test `'wer vor dem Stichtag der Runde 2 ausgetreten ist, bekommt keine Kopie'` bekommt die präzisierte Erwartung «keine Kopie, aber eine leere Zeile» (einzige geänderte Erwartung, Grund: Entscheid 1).
- [ ] **Step 2: Failing DB test** in `wertung.db.test.ts`: `'Wiedereintritt: die Lücke bleibt ohne Punkte, Runden vor dem Austritt behalten ihre'` – eigene R1, Lauf nach R1, Austritt vor R2, Lauf nach R2 und R3, `erfasseWiedereintritt` (aus `admin/mitgliedschaft.ts`) → Rangliste R2 und R3 ohne die Person, R1 mit ihr, Gesamt = Punkte R1. Dazu derselbe Ablauf mit Vormerkung und `nimmLoeschungZurueck`. Und Review Focus 1: nach Wiedereintritt eigene für die offene Runde R4 speichern, Lauf nach R5 → R5 kommt aus R4.
- [ ] **Step 3:** Rot.
- [ ] **Step 4: Implement** `schreibeFest` mit einem Aufruf `ladeAufstellungenDerSaison` und der Entscheidung im Spec (Abschnitt «Festschreiben»): Kopie bei Rückfall mit Plätzen, leere Zeile bei `!mitgliedAmStichtag`, sonst nichts; jede Runde aufsteigend, die eben geschriebenen Zeilen im Speicher nachführen (Kette R2→R3), `onConflictDoNothing` wie heute.
- [ ] **Step 5:** Grün, dazu alle Fantasy-DB-Tests.
- [ ] **Step 6:** `docs/fachmodell.md` nachführen (Wortlaut im Spec, «Fachmodell»); `make docs`.
- [ ] **Step 7: Commit** `fix: TCO Fantasy – Lücke nach Austritt bleibt ohne Punkte (#116)`

### Task 4: Schnittstellen und Takt laden nur, was sie brauchen (7, 8, 9)

**Files:**
- Modify: `src/lib/server/fantasy/schnittstellen.ts` (`getFantasy`, `getFantasySpieler`, `getFantasyAufstellung`), `src/lib/server/fantasy/wertung.ts` (schlanker Lader), `src/lib/server/fantasy/melden.ts`
- Test: `src/lib/server/fantasy/schnittstellen.db.test.ts`, `src/lib/server/fantasy/melden.db.test.ts`

**Interfaces:**
- Consumes: `ladeAufstellungenDerSaison(db, saison, teilnahmeId)`, `waehleGueltige`, `zaehlendeDb`
- Produces: `function ladeRundenUndEinsaetze(db: Db, saison: number, jetzt: Date): Promise<Pick<Wertung, 'saison' | 'einsaetze'> & { runden: Omit<RundeWertung, 'rangliste'>[] }>` (Runden mit Stand, Spieler/Spielerin der Runde, keine Teilnahmen)

- [ ] **Step 1: Failing DB tests** (mit `zaehlendeDb`, 6 Runden): Abfragen von `getFantasy`, `getFantasySpieler`, `getFantasyAufstellung` mit 10 und mit 100 Teilnahmen gleich (`toBe`). In `melden.db.test.ts`: `'ohne Runde in den letzten 21 Tagen liest meldeResultat die Wertung nicht'` (Zahl der Abfragen ≤ 3) und `'Erinnerung zählt nur Aufstellungen der Saison'` (Aufstellung derselben Rundennummer in der Vorsaison darf eine Teilnahme nicht von der Erinnerung ausnehmen).
- [ ] **Step 2:** Rot.
- [ ] **Step 3: Implement:** `getFantasy`/`getFantasySpieler` über `ladeRundenUndEinsaetze`; `getFantasyAufstellung` lädt die eine Teilnahme mit `ladeAufstellungenDerSaison(db, saison, teilnahmeId)` und wendet `waehleGueltige` je vergangener Runde an (Rundenwahl), Einsätze über `ladeRundenUndEinsaetze`; `meldeResultat` steigt vor der Wertung aus, wenn keine Runde mit `jetzt − 21 Tage ≤ stichtag ≤ jetzt` existiert; `meldeErinnerung` filtert `fantasy_aufstellung` über die Teilnahmen der Saison.
- [ ] **Step 4:** Grün; alle bestehenden Schnittstellen- und Melde-Tests unverändert grün.
- [ ] **Step 5: Commit** `fix: TCO Fantasy – Schnittstellen und Takt laden nur das Nötige (#116)`

### Task 5: Auskunft rechnet Runden wie die Wertung (6)

**Files:**
- Modify: `src/lib/server/admin/auskunft.ts` (`ladeFantasy`)
- Test: `src/lib/server/admin/auskunft.db.test.ts` (bestehende Datei; sonst neben der Datei)

**Interfaces:**
- Consumes: `ladeAufstellungenDerSaison`, `waehleGueltige`

- [ ] **Step 1: Failing DB test** `'Fantasy: Runde ohne Festschreiben erscheint als übernommen, Total passt zu den Zeilen'` – eigene R1, Stichtag R2 vorbei, kein Lauf → Auskunft hat Zeilen R1 und R2 (R2 als übernommen aus R1), Summe der Rundenpunkte = Total. Dazu: leere Zeile erscheint nicht als Runde.
- [ ] **Step 2:** Rot.
- [ ] **Step 3: Implement:** Runden-Zeilen je vergangener Runde aus `waehleGueltige`; Form der Antwort bleibt (übernommene Runde wie heute eine Kopie markiert).
- [ ] **Step 4:** Grün; bestehende Auskunft-Tests grün.
- [ ] **Step 5: Commit** `fix: Auskunft – Fantasy-Runden passen zum Total (#116)`

### Task 6: Schlüssel nur im stündlichen Lauf anlegen (10)

**Files:**
- Modify: `src/lib/server/fantasy/spieler.ts` (`schluesselFuer` → nur lesen, neu `legeSchluesselAn`; `ladeWaehlbareTeams` liest nur), `src/lib/server/fantasy/schnittstellen.ts`, `src/hooks.server.ts` (Aufruf vor `schreibeFest`), `src/lib/server/admin/auskunft.ts` falls betroffen
- Modify: Seed und `scripts/beispiel-fantasy.ts` (rufen `legeSchluesselAn`), Test-Setups, die heute auf GET-Schlüssel bauen
- Test: `src/lib/server/fantasy/spieler.db.test.ts`, `src/lib/server/fantasy/schnittstellen.db.test.ts`

**Interfaces:**
- Produces:
  - `function ladeSchluessel(db: Db, stIds: number[]): Promise<Map<number, number>>` (nur `select`)
  - `function legeSchluesselAn(db: Db): Promise<void>` – Fantasy-Saison laden; ein `insert … select … on conflict do nothing` für `st_id` aus `ic_spieler` (Seite `tco`, Saison und Vorsaison, `st_id` nicht null) und `fantasy_vorgabe` der Saison

- [ ] **Step 1: Failing DB tests:** `'GET legt keine Spieler-Schlüssel an'` – Zeilen in `fantasy_spieler` vor/nach `getFantasy`, `getFantasySpieler`, `getFantasyAufstellung` gleich; `'legeSchluesselAn: Saison, Vorsaison und Vorgaben, zweiter Lauf ändert nichts'`; `'Spieler ohne Schlüssel fehlt in der Antwort, statt zu scheitern'` (wählbare Teams und Spielerliste).
- [ ] **Step 2:** Rot.
- [ ] **Step 3: Implement**; Aufruf im Fantasy-Zeitgeber in `src/hooks.server.ts` vor `schreibeFest` (eigener `try`, festes Log «Fantasy-Schlüssel fehlgeschlagen»). Alle Tests, Seed und Skript, die Schlüssel brauchen, rufen `legeSchluesselAn` in ihrem Aufbau.
- [ ] **Step 4:** Alle Fantasy-DB-Tests grün; `make seed` lokal und `node scripts/beispiel-fantasy.ts` gegen die lokale Datenbank laufen ohne Fehler.
- [ ] **Step 5: Commit** `fix: TCO Fantasy – Lesen legt keine Spieler-Schlüssel mehr an (#116)`

### Task 7: Beitritt in einer Transaktion, Begegnungsnummer einheitlich (11, 12)

**Files:**
- Modify: `src/lib/server/fantasy/aufstellung.ts` (`machMit`), `src/lib/server/fantasy/einsatz.ts` (`ladeEigene`) bzw. `spieler.ts` (`rundeVon`, `datumVon`)
- Test: `src/lib/server/fantasy/aufstellung.db.test.ts`, `src/lib/server/fantasy/einsatz.db.test.ts`

- [ ] **Step 1: Failing DB tests:** `'Beitritt: scheitert das Thema, entsteht keine Teilnahme'` (z. B. Konto-Update über einen Trigger oder eine Testverbindung zum Scheitern bringen; Weg dem Implementer, ohne Quelltext zu lesen); `'gleiche Begegnungsnummer in Gruppe und Auf-/Abstieg: Runde der Spielerliste = Runde des Einsatzes'` (beide nehmen die Gruppe).
- [ ] **Step 2:** Rot.
- [ ] **Step 3: Implement:** `machMit` in `db.transaction`; `ladeEigene` nimmt bei doppelter Nummer die Gruppe (wie `coalesce(Gruppe, Entscheid)`).
- [ ] **Step 4:** Grün; Fantasy- und Interclub-DB-Tests grün.
- [ ] **Step 5: Commit** `fix: TCO Fantasy – Beitritt in einem Schritt, Begegnungsnummer einheitlich (#116)`

### Task 8: Kachel der Startseite nennt die richtige Runde (3, 4)

**Files:**
- Modify: `src/lib/server/fantasy/schnittstellen.ts` (`getFantasyEinstieg`: Feld `gilt`), `src/lib/fantasy/api.ts` (Typ `Einstieg`), `src/lib/fantasy/anzeige.ts` (`einstiegStart`)
- Test: `src/lib/fantasy/anzeige.test.ts`, `src/lib/server/fantasy/schnittstellen.db.test.ts`, E2E unter `tests/e2e/` (Datei der Fantasy-Startseite)

**Interfaces:**
- Produces: `Einstieg.gilt: number | null` – Runde, aus der die geltende Aufstellung der offenen Runde stammt (`herkunft === 'vorrunde' ? runde : null`)

- [ ] **Step 1: Failing unit tests** in `anzeige.test.ts`: `gilt: 1, runde 3` → `'Runde 3: noch nicht angepasst, sonst gilt Runde 1 · bis …'`; `gilt: null, runde 3` → `'Runde 3: noch nicht aufgestellt · bis …'`. DB test: `getFantasyEinstieg` liefert `gilt: 1` bei Kette (Muster aus `festschreiben.db.test.ts` «Kette») und `gilt: null` ohne Aufstellung.
- [ ] **Step 2:** Rot.
- [ ] **Step 3: Implement.** Texte exakt wie in Step 1.
- [ ] **Step 4: E2E** (iPhone und Desktop): Startseite zeigt bei übernommener Aufstellung aus Runde 1 in Runde 3 den Text mit «sonst gilt Runde 1». `make e2e` im Hintergrund.
- [ ] **Step 5: Commit** `fix: TCO Fantasy – Kachel nennt die Runde, deren Aufstellung gilt (#116)`

### Task 9: Reiter folgt dem Zurück-Link, Aufstellungsseite ohne Rangliste (5, 7)

**Files:**
- Modify: `docs/ui-leitbild.md` (Tabelle «Feste Ordnung»: Zeile `| Eigene Aufstellung (TCO Fantasy) | Aufstellung | „‹ Aufstellung" |`) – zuerst
- Modify: `src/lib/server/fantasy/schnittstellen.ts` (`getFantasyAufstellung` liefert `person`), `src/lib/fantasy/api.ts`, `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.ts` und `+page.svelte`, `src/lib/ui/navigation.ts` (`fantasyReiterVon`), `src/lib/fantasy/FantasyReiter.svelte`
- Test: `src/lib/ui/navigation.test.ts` (bestehend), `schnittstellen.db.test.ts`, E2E

**Interfaces:**
- Produces:
  - `getFantasyAufstellung` Antwort zusätzlich `person: { eigene: boolean; name: string; rang: number | null }` und `rundeStand: { stichtag: string; fertig: boolean; fehlend: number } | null` – genau die Angaben, die die Seite heute aus der Rangliste nimmt; Sichtbarkeit nach FR-62 (Rang nur, wo die Rangliste ihn heute zeigt).
  - `fantasyReiterVon(routeId: string | null, eigene?: boolean): FantasyReiter | null` – Aufstellungsroute: `eigene ? '/fantasy' : '/fantasy/rangliste'`.

- [ ] **Step 1: Failing tests:** Einheit `fantasyReiterVon('/fantasy/aufstellung/[teilnahme]/[runde]', true) === '/fantasy'`, mit `false` → `'/fantasy/rangliste'`. DB: `person` und `rundeStand` für eigene, fremde (vor und nach dem 31.12., Review Focus 5) gleich den Werten aus `getFantasyRangliste`.
- [ ] **Step 2:** Rot.
- [ ] **Step 3: Implement:** Server liefert `person`/`rundeStand`; `+page.ts` lädt die Rangliste nicht mehr; `+page.svelte` nimmt die Angaben aus der Aufstellung; `FantasyReiter` liest `eigene` aus `page.data`, während der Navigation bleibt der aktuelle Reiter aktiv (kein Aufblitzen).
- [ ] **Step 4: E2E:** eigene Aufstellung einer vergangenen Runde → Reiter *Aufstellung* aktiv (`aria-current="page"`), Zurück «‹ Aufstellung»; fremde → *Rangliste*, «‹ Rangliste»; bestehende E2E der Seite grün. `make e2e` im Hintergrund.
- [ ] **Step 5: Commit** `fix: TCO Fantasy – Reiter der eigenen Aufstellung, Seite ohne zweite Wertung (#116)`

### Task 10: Abschluss

**Files:**
- Modify: `docs/versionen.md` (unter «Unveröffentlicht»), Issue #116 (Haken)

- [ ] **Step 1:** Eintrag unter «Unveröffentlicht»: «TCO Fantasy: Wer austritt und wieder eintritt, bekommt für die Runden dazwischen keine Punkte; die Kachel der Startseite nennt die richtige Runde; Ranglisten laden schneller (#116).»
- [ ] **Step 2:** Zahlen der Abfragen und Ladezeit vorher/nachher (aus Task 2 und 4) für den Bericht notieren.
- [ ] **Step 3:** `make check` im Hintergrund auf dem fertigen, committeten Stand → grün.
- [ ] **Step 4: Commit** `docs: Eintrag #116 in den Versionen`
