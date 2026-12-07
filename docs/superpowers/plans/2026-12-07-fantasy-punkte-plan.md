# TCO Fantasy – Punkte, Ranglisten, Spieler der Runde (#106) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Der Server rechnet die Fantasy-Punkte aus den Einzelpartien, liefert Ranglisten, Spielerpunkte und Auszeichnungen über drei Schnittstellen und schreibt übernommene Aufstellungen am Stichtag fest.

**Architecture:** Gerechnet wird bei jeder Anfrage aus `ic_partie`/`ic_spieler` und den gespeicherten Aufstellungen; nichts an Punkten wird gespeichert. Ein reiner Rechenkern (`partie.ts`, `platz.ts`) ohne Datenbank, darüber Lader mit Datenbank (`einsatz.ts`, `wertung.ts`), ein stündlicher Takt (`festschreiben.ts`) und die Schnittstellen. Punkte laufen intern als ganze **Zehntel**, nach aussen als Zahl mit einer Nachkommastelle (`zehntel / 10`).

**Tech Stack:** TypeScript, SvelteKit (`+server.ts`), Drizzle/Postgres, Vitest (Projekte `einheit` und `datenbank`).

**Spec:** `docs/superpowers/specs/2026-12-07-fantasy-punkte-design.md` (dazu der Gesamtentwurf und der Entwurf von #105 im selben Ordner).

## Global Constraints

- Bauregeln aus `CLAUDE.md`: Fachfunktionen ohne HTTP, Datenbank und `jetzt` hineingereicht; Route ruft genau eine Schnittstellen-Funktion; Antworten über `src/lib/server/http.ts`; Fehlerwörter nur aus `src/lib/fehler.ts`; Zeit nie aus `new Date()` im Server (Ausnahme wie bisher `hooks.server.ts`).
- Keine Personennummer (`st_id`) in einer Antwort; Spieler nur über den Schlüssel (`schluesselFuer`).
- Personen in Tests erfunden (DS-08); Fachlogik gegen die echte Datenbank (`legeEigeneDatenbankAn`), Testhilfen aus `tests/hilfen/fantasy.ts`.
- Migration nur hinzufügen, über `npm run db:generate`.
- Jede Verhaltensänderung beginnt mit einem roten Test.
- Grundpunkte: Sieg +10, gewonnener Satz +3, Game +1; w.o.-Sieg +5 ohne Games und Sätze; Doppel × 0,5; f = 1 + 0,15 × (Stufe Gegner − eigene Stufe), begrenzt 0,4–2,0; Stufe aus `stufe()` in `spieler.ts` (R9 = 1 … N1 = 13, unbekannt 0 → f = 1).
- Match-Tiebreak (eine Seite ≥ 10): +3 für den Satz, keine Games.

## Review Focus

1. **Gleitkomma beim Runden:** 29 × 1,15 = 33,35 muss 333,5 → **334** Zehntel geben, nicht 333. Gerechnet wird ganzzahlig (f in Tausendsteln). Test in Task 1.
2. **Doppel-Durchschnitt mit halben Stufen:** Paar R6+R7 gegen R5+R5 → f = 1 + 0,15 × 1,5 = 1,225. Test in Task 1.
3. **Spieler in zwei Teams derselben Rundennummer (Aktive + Senioren):** Punkte nur im Platz des Teams, für das er gespielt hat; in der Spielerliste die Summe. Test in Task 3.
4. **Übernommene Aufstellung nach Austritt:** Ranglisten früherer Runden bleiben gleich, auch wenn das Mitglied danach `ausgetreten` oder `geloescht` ist. Test in Task 4.
5. **Gleichstand über Punkte und Captain-Punkte:** geteilter Rang (1, 2, 2, 4); nach dem 1.1. stehen alle mit Rang ≤ 10 in der Liste. Tests in Task 5 und Task 6.

---

### Task 0: Datenschutz zuerst (Dauerverbot: erst Konzept und Erklärung, dann Code)

**Files:**
- Modify: `docs/datenschutz.md` — Zeile «TCO Fantasy» in der Datentabelle (Punkte werden gerechnet, nicht gespeichert; übernommene Aufstellung wird am Stichtag als Aufstellung gespeichert); Zeile «Alle Mitglieder» und Abschnitt TCO Fantasy: «Spieler der Runde» → «Spielerin und Spieler der Runde» (beste der Damen- bzw. Herren-Teams, aus der Art des Teams, keine neuen Daten über Personen); Abschnitt Löschen: «Punkte rechnet #106 und speichert sie je Runde» → Aufstellungen am Stichtag festgeschrieben, Punkte daraus gerechnet; Änderungsliste unten: Eintrag 07.12.2026 (Entscheid PL, #106).
- Modify: `docs/datenschutzerklaerung.md` — Satz «speichert MyTCO deine Teilnahme, deine Aufstellungen und deine Punkte» → Teilnahme und Aufstellungen (auch die am Stichtag übernommene der Vorrunde), Punkte daraus gerechnet; bei den Interclub-Spielern: «Spielerin/Spieler der Runde» ist für alle sichtbar.

- [ ] **Step 1:** Beide Dateien anpassen, knapp (Memory: Konzepte minimal).
- [ ] **Step 2:** Doku-Check (`git commit` führt ihn aus) grün.
- [ ] **Step 3: Commit** — `docs: Datenschutz für Fantasy-Punkte und Spielerin der Runde (#106)`

### Task 1: Punkte je Partie (rein, ohne Datenbank)

**Files:**
- Create: `src/lib/server/fantasy/partie.ts`
- Test: `src/lib/server/fantasy/partie.test.ts`

**Interfaces:**
- Consumes: `stufe(klassierung: string | null): number` aus `./spieler.ts`.
- Produces:
  ```ts
  export type PartieDaten = {
  	art: 'einzel' | 'doppel';
  	saetze: string[];                 // TCO-Sicht, «6:3»
  	aufgabe: 'tco' | 'gegner' | null; // wer aufgegeben hat bzw. nicht angetreten ist
  	tco: string[];                    // Klassierungen der TCO-Seite (1 oder 2)
  	gegner: string[];                 // Klassierungen der Gegner (0–2, '' = unbekannt)
  	nla: boolean;                     // Liga des Teams enthält «NLA»
  };
  export function partieZehntel(p: PartieDaten): number; // Punkte der TCO-Seite in Zehnteln, ≥ 0
  ```

- [ ] **Step 1: Write the failing tests** (`describe('FR-60: partieZehntel')`, Hilfe `p(teil)` mit Vorgaben `art: 'einzel', aufgabe: null, tco: ['R6'], gegner: ['R6'], nla: false`):
  - `6:3, 6:4` gleich stark → 10 + 6 + 12 = 28 → `280`
  - Niederlage `3:6, 4:6` → 7 → `70`
  - `6:4, 4:6, 10:8` → Sieg 10 + 2 Sätze 6 + Games 6 + 4 = 26 → `260` (MTB ohne Games)
  - `7:6, 6:7, 8:10` → 3 + 13 = 16 → `160`
  - w.o.-Sieg `saetze: [], aufgabe: 'gegner'` → `50`; w.o.-Niederlage `aufgabe: 'tco'` → `0`
  - Aufgabe des Gegners `6:3, 2:1` → Sieg 10 + 2 Sätze 6 + Games 8 = 24 → `240`
  - Aufgabe des TCO `3:6, 1:2` → Games 4, kein Satz → `40`; Aufgabe des TCO `6:3, 2:4` → Satz 3 + Games 8 = 11 → `110`
  - Aufgabe des Gegners im angefangenen 3. Satz `4:6, 6:4, 2:0` → Sieg 10 + 2 Sätze 6 + Games 10 (der 3. Satz bringt keine Games) → `260`; dasselbe mit `nla: true` → Games 12 → `280`
  - Gewicht: Gegner R4 gegen R6 → f 1,3: `6:3, 6:4` → 28 × 1,3 = 36,4 → `364`; Gegner R9 gegen N1 → f begrenzt 0,4 → `112`; Gegner N1 gegen R9 → f 2,0 → `560`
  - Rundung auf ,5: Sieg `7:5, 6:4` (Grund 29) gegen R5 bei eigener R6 (f 1,15) = 33,35 → **`334`**, nicht 333
  - Doppel: `tco: ['R6','R7'], gegner: ['R5','R5']`, Sieg `6:3, 6:4` → 28 × 1,225 × 0,5 = 17,15 → `172`
  - Fehlende Klassierung: `gegner: ['']` → f 1; Doppel mit nur einem Gegner → f 1
  - nie negativ: jede Niederlage ≥ 0

- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/lib/server/fantasy/partie.test.ts` → FAIL (Modul fehlt).

- [ ] **Step 3: Implement `partieZehntel`** — Ablauf:
  1. Sätze als `[a, b]`; MTB = `max(a,b) >= 10`; fertig = normal `(max==6 && |a−b|>=2) || (max==7 && min in {5,6})`, MTB `max>=10 && |a−b|>=2`.
  2. w.o. (`aufgabe` gesetzt, keine Sätze): Grund 5, wenn `aufgabe === 'gegner'`, sonst 0.
  3. Ohne Aufgabe: Games aller Nicht-MTB-Sätze, +3 je Satz mit `a > b`, +10 wenn mehr Sätze gewonnen als verloren.
  4. Mit Aufgabe: Games aller Nicht-MTB-Sätze, aber ein **nicht fertiger dritter Satz** (Index 2) zählt als MTB, ausser `nla`; +3 je fertigem Satz mit `a > b`. Hat der Gegner aufgegeben: gewonnene Sätze = 2, +10.
  5. Gewicht ganzzahlig in Tausendsteln: Einzel `f = 1000 + 150 × (sG − sT)`, Doppel `f = 1000 + 75 × (ΣG − ΣT)`; `f = 1000`, wenn eine Stufe 0 ist oder weniger Gegner als TCO-Spieler; begrenzt 400–2000.
  6. `Math.round(grund × f × k / 1000)` mit `k = 10` (Einzel) bzw. `5` (Doppel).

- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat: Fantasy-Punkte je Partie nach FR-60 (#106)`

### Task 2: Einsätze einer Saison laden

**Files:**
- Create: `src/lib/server/fantasy/einsatz.ts`
- Test: `src/lib/server/fantasy/einsatz.db.test.ts`
- Modify: `tests/hilfen/fantasy.ts` — `legeEinsatzAn` bekommt optional `saetze`, `aufgabe`, `gegner: string[]` (Klassierungen; legt Gegnerzeilen mit erfundenen Namen an) und `nr` (für den zweiten Doppelspieler; Bericht und Partie dann `onConflictDoNothing` wie heute).

**Interfaces:**
- Consumes: `partieZehntel`, `PartieDaten` (Task 1); `mitBegegnung`-Logik bzw. die Eigen-Regel aus `runde.ts` (Gruppe: `heim`/`gast` = Teamname; Entscheid: `heimId`/`gastId` = Team-Nummer).
- Produces:
  ```ts
  export type Einsatz = {
  	runde: number; teamId: number; stId: number; name: string; klassierung: string;
  	art: 'einzel' | 'doppel'; zehntel: number; damen: boolean; // Liga enthält «Damen»
  };
  export async function ladeEinsaetze(db: Db, saison: number): Promise<Einsatz[]>;
  // Je Runde: eigene Begegnungen und wie viele davon noch keinen Bericht haben.
  export async function ladeRundenStand(db: Db, saison: number): Promise<Map<number, { begegnungen: number; fehlend: number }>>;
  ```
  Ein Doppel ergibt zwei Einsätze (je TCO-Spieler) mit denselben Zehnteln. Nur Teams `wettbewerb = 'ic'`, nur eigene Begegnungen.

- [ ] **Step 1: Failing tests:** Einzel-Sieg ergibt einen Einsatz mit `zehntel: 280` und der Runde der Begegnung; Doppel ergibt zwei Einsätze; Auf-/Abstiegsspiel (`legeEntscheidAn`) liefert seine Runde; Team `jic` liefert nichts; Liga «2L Damen» → `damen: true`; `nla` aus der Liga «35+ NLA Herren» wirkt (Aufgabe im 3. Satz); `ladeRundenStand`: zwei eigene Begegnungen, eine mit Bericht → `{ begegnungen: 2, fehlend: 1 }`, ein Spiel eines fremden Vereins in der Gruppe zählt nicht.
- [ ] **Step 2:** `npx vitest run src/lib/server/fantasy/einsatz.db.test.ts` → FAIL.
- [ ] **Step 3: Implement** — eine Abfrage über `ic_partie` mit `ic_spieler` (Seite `tco` und `gegner` getrennt gesammelt je Partie), `ic_team` (Liga) und Runde aus `ic_begegnung`/`ic_entscheid`; je Partie `partieZehntel`, dann je TCO-Spieler ein Einsatz.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** — `feat: Fantasy-Einsätze je Runde aus den Spielberichten (#106)`

### Task 3: Punkte eines Platzes und einer Aufstellung (rein)

**Files:**
- Create: `src/lib/server/fantasy/platz.ts`
- Test: `src/lib/server/fantasy/platz.test.ts`

**Interfaces:**
- Consumes: `Einsatz` (Task 2), `Platz` aus `./aufstellung.ts`.
- Produces:
  ```ts
  export type PlatzPunkte = {
  	teamId: number; captain: boolean;
  	einzel: 1 | 2 | null; doppel: 1 | 2 | null; // welche Prio zählt; null = keiner hat gespielt
  	zehntel: number;        // inkl. Captain-Verdopplung
  	captainZehntel: number; // Punkte des Captain-Platzes vor dem Verdoppeln, sonst 0
  };
  export function platzPunkte(platz: Platz, einsaetzeDerRunde: Einsatz[]): PlatzPunkte;
  export function aufstellungPunkte(plaetze: Platz[], einsaetzeDerRunde: Einsatz[]): { zehntel: number; captainZehntel: number; plaetze: PlatzPunkte[] };
  ```

- [ ] **Step 1: Failing tests** (Einsätze von Hand gebaut, Team 1): Prio 1 Einzel 280 + Doppel 140 → `einzel: 1, doppel: 1, zehntel: 420`; Prio 1 nur Einzel, Prio 2 Doppel 100 → `doppel: 2`, `380`; Prio 1 nur Doppel → Einzel von Prio 2; Prio 1 gar nicht → alles Prio 2; Prio 1 und 2 im selben Doppel → Doppel einmal; Captain mit Punkten von Prio 2 → `zehntel` doppelt, `captainZehntel` einfach; Team spielt nicht → `0`, `einzel: null`; Spieler mit Einsätzen in Team 1 und Team 2 derselben Runde → Platz Team 1 zählt nur Team 1; zwei Einzel derselben Prio in der Runde (zwei Begegnungen) → Summe.
- [ ] **Step 2:** `npx vitest run src/lib/server/fantasy/platz.test.ts` → FAIL.
- [ ] **Step 3: Implement** `platzPunkte` und `aufstellungPunkte` (Summe der Plätze, `captainZehntel` des Captain-Platzes).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** — `feat: Fantasy-Punkte je Platz nach Prio-Regel und Captain (#106)`

### Task 4: Aufstellung am Stichtag festschreiben

**Files:**
- Modify: `src/lib/server/db/schema.ts` — `fantasyAufstellung` bekommt `uebernommenAus: integer('uebernommen_aus')` (nullbar).
- Create: Migration über `npm run db:generate` (nächste freie Nummer; vor dem Merge `git log HEAD..origin/dev -- drizzle/` prüfen).
- Modify: `src/lib/server/fantasy/aufstellung.ts` — `ladeGueltigeAufstellung`.
- Create: `src/lib/server/fantasy/festschreiben.ts`
- Modify: `src/hooks.server.ts` — Takt.
- Test: `src/lib/server/fantasy/festschreiben.db.test.ts`, Ergänzung in `aufstellung.db.test.ts`.

**Interfaces:**
- Consumes: `ladeFantasySaison`, `ladeRunden` (runde.ts), `ladeGueltigeAufstellung`.
- Produces:
  ```ts
  export async function schreibeFest(db: Db, jetzt: Date): Promise<number>; // Zahl neuer Kopien
  ```
  `ladeGueltigeAufstellung` liefert für eine Zeile mit `uebernommenAus` die Herkunft `'vorrunde'` und `runde: uebernommenAus`; bei der Übernahme aus einer früheren Zeile gilt `runde = zeile.uebernommenAus ?? zeile.runde`.

- [ ] **Step 1: Failing tests:** `speichereAufstellung` auf eine Runde, für die eine Kopie besteht, setzt `uebernommenAus` zurück auf `null` (Herkunft danach *eigene*; Randfall «Runde geht wieder auf» aus #105); vor dem Stichtag kopiert nichts; nach dem Stichtag kopiert die Vorrunde (Zeile mit `uebernommenAus = 1`, gleiche Plätze); eigene Aufstellung der Runde bleibt unberührt; zweiter Lauf kopiert nichts mehr; Kette Runde 1 eigen → Runde 2 und 3 kopiert, `ladeGueltigeAufstellung` für Runde 3 sagt `{ herkunft: 'vorrunde', runde: 1 }`; **nach dem Festschreiben ausgetreten** (`status: 'ausgetreten'`) und **gelöscht** (`status: 'geloescht'`) → `ladeGueltigeAufstellung` für Runde 2 liefert weiter die Kopie; ohne Festschreiben und ausgetreten → `null` (Verhalten wie bisher).
- [ ] **Step 2:** → FAIL.
- [ ] **Step 3: Implement** Schema und Migration (`npm run db:generate`), im Upsert von `speichereAufstellung` `uebernommenAus: null` setzen, `ladeGueltigeAufstellung` anpassen, `schreibeFest`: Saison, Runden mit `stichtag <= jetzt` aufsteigend, je Teilnahme ohne Zeile der Runde die gültige Aufstellung holen und als Zeile mit `uebernommenAus` und Plätzen einfügen (`onConflictDoNothing` auf Teilnahme + Runde). Takt in `hooks.server.ts` nach dem Interclub-Takt, nur wenn `leseEinstellungen().fantasy`: `starteZeitgeber(() => schreibeFest(holeDb(), new Date()), { start: 2 * 60_000, abstand: STUNDE }, { name: 'fantasy', fehler: 'Fantasy-Festschreiben fehlgeschlagen' })`.
- [ ] **Step 4:** `npx vitest run src/lib/server/fantasy` → PASS.
- [ ] **Step 5: Commit** — `feat: Fantasy-Aufstellung am Stichtag festschreiben (#106)`

### Task 5: Wertung – Ranglisten, Stand der Runden, Spieler der Runde

**Files:**
- Create: `src/lib/server/fantasy/wertung.ts`
- Test: `src/lib/server/fantasy/wertung.db.test.ts`

**Interfaces:**
- Consumes: Tasks 2–4, `ladeRunden`, `ladeGueltigeAufstellung`.
- Produces:
  ```ts
  export type Zeile = { teilnahmeId: number; mitgliedId: number; vorname: string; nachname: string; rufname: string | null; zehntel: number; captainZehntel: number; rang: number };
  export type RundeWertung = { nummer: number; stichtag: Date; fertig: boolean; fehlend: number; rangliste: Zeile[]; spielerDerRunde: number[]; spielerinDerRunde: number[] }; // stIds
  export type Wertung = { saison: number; runden: RundeWertung[]; gesamt: Zeile[]; einsaetze: Einsatz[] };
  export async function ladeWertung(db: Db, saison: number, jetzt: Date): Promise<Wertung>;
  export function rangiere<T extends { zehntel: number; captainZehntel: number; nachname: string; vorname: string }>(zeilen: T[]): (T & { rang: number })[];
  ```
  Nur Runden mit `stichtag <= jetzt`. `fertig` = `fehlend === 0`. Rangliste der Runde: Teilnahmen mit gültiger Aufstellung. Gesamt: alle Teilnahmen der Saison, Summe über diese Runden, auch 0. Rang = 1 + Zahl der Zeilen mit mehr Zehnteln oder gleich vielen und mehr Captain-Zehnteln; Reihenfolge danach Nachname, Vorname. Auszeichnung: je Runde Summe der Zehntel je Spieler getrennt nach `damen`; alle mit dem Höchstwert > 0.

- [ ] **Step 1: Failing tests:** Rangliste der Runde absteigend; Gleichstand mit mehr Captain-Punkten vorne; ganz gleich → geteilter Rang `[1, 2, 2, 4]`; ohne Aufstellung nicht in der Runde, aber in Gesamt mit 0; Runde vor dem Stichtag fehlt; fehlender Bericht → `fertig: false, fehlend: 1`, nachgetragener Bericht → Punkte ändern sich und `fertig: true`; spätes Auf-/Abstiegsspiel derselben Runde ohne Bericht → wieder `fertig: false`; Spielerin und Spieler der Runde getrennt nach Damen/Herren über alle Teams, Gleichstand liefert beide; **Austritt nach dem Festschreiben ändert die Rangliste von Runde 2 nicht** (DoD).
- [ ] **Step 2:** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** — `feat: Fantasy-Ranglisten und Spieler der Runde (#106)`

### Task 6: Schnittstellen Rangliste, Spieler, Aufstellung

**Files:**
- Modify: `src/lib/server/fantasy/schnittstellen.ts` — `getFantasyRangliste`, `getFantasySpieler`, `getFantasyAufstellung` in `FANTASY_SCHNITTSTELLEN`.
- Create: `src/routes/api/fantasy/rangliste/+server.ts`, `src/routes/api/fantasy/spieler/+server.ts`, `src/routes/api/fantasy/aufstellung/[teilnahme]/[runde]/+server.ts` (je `GET`, Muster wie `aufstellung/+server.ts`).
- Test: `src/lib/server/fantasy/schnittstellen.db.test.ts`

**Interfaces:**
- Consumes: `ladeWertung`, `rangiere`, `aufstellungPunkte`, `schluesselFuer`, `jahrInZuerich` (`../datum.ts`), `ladeTeilnahme`.
- Produces (Punkte immer als `zehntel / 10`):
  - `GET /api/fantasy/rangliste` → `{ saison, voll: boolean, runden: [{ nummer, stichtag, fertig, fehlend, rangliste: Eintrag[] }], gesamt: Eintrag[], eigene: Eintrag | null }`, `Eintrag = { teilnahme, rang, name, rufname, punkte, captainPunkte, eigene }`, `name` = «Vorname Nachname». `voll` = `jahrInZuerich(jetzt) <= saison`; sonst `runden[].rangliste = []` und `gesamt` nur Zeilen mit `rang <= 10`.
  - `GET /api/fantasy/spieler` → `{ saison, runden: [{ nummer, fertig, spieler: Schluessel[], spielerinnen: Schluessel[] }], spieler: [{ schluessel, name, teams: number[], runden: [{ nummer, klassierung, einzel, doppel, punkte }], total }] }`.
  - `GET /api/fantasy/aufstellung/[teilnahme]/[runde]` → `{ herkunft, runde, punkte: number | null, plaetze: [{ teamId, teamName, captain, prio1: { schluessel, name }, prio2: {…}, einzel, doppel, punkte: number | null }] }`; fremd nur nach dem Stichtag und nur bei `voll`; sonst und bei unbekannter Teilnahme/Runde `nichtGefunden()`; `punkte` null vor dem Stichtag.
  - Alle: `!d.an` oder keine Saison → `nichtGefunden()`; mit Sitzung (`mitSitzung`).

- [ ] **Step 1: Failing tests:** jede Schnittstelle: Schalter aus → 404; Rangliste mit Punkten als Zahl mit Nachkommastelle (`32.2`); nach dem 31.12. nur Rang ≤ 10 mit geteiltem Rang 10 (11 Zeilen) und `eigene` gesetzt, Runden leer; fremde Aufstellung vor dem Stichtag 404, danach mit `einzel`/`doppel`/`punkte`; eigene Aufstellung vor dem Stichtag sichtbar mit `punkte: null`; nach dem 1.1. fremde 404, eigene sichtbar; **in keiner Antwort die Personennummer** (Antworttext enthält die `stId` der Testspieler nicht); ein Spieler mit erstem Einsatz in der Runde (noch nicht wählbar, ohne Zeile in `fantasy_spieler`) erscheint in `/spieler` mit Schlüssel (`schluesselFuer` legt ihn an, wie in #105).
- [ ] **Step 2:** → FAIL.
- [ ] **Step 3: Implement** Schnittstellen und Routen; die Grundprüfung (`grundpruefung.db.test.ts`) läuft über die Liste — Parameter der dritten Route dort mit gültigen Platzhaltern versorgen, falls sie es verlangt.
- [ ] **Step 4:** `npx vitest run src/lib/server/fantasy src/lib/server/grundpruefung.db.test.ts src/lib/server/routen.test.ts` → PASS.
- [ ] **Step 5: Commit** — `feat: Fantasy-Schnittstellen Rangliste, Spieler, Aufstellung (#106)`

### Task 7: Auskunft mit Punkten, Rang und Übernahme

**Files:**
- Modify: `src/lib/server/admin/auskunft.ts` — Typ `Auskunft['fantasy']`: je Aufstellung `uebernommenAus: number | null`, `punkte: number | null`, `rang: number | null`; je Saison `gesamt: { punkte: number; rang: number } | null`.
- Modify: `src/routes/verwaltung/mitglieder/[id]/auskunft/+page.svelte` — Spalten «Punkte» und «Rang», Vermerk «übernommen aus Runde N» in der Spalte Aufstellung, eine Zeile «Total» je Saison.
- Test: `src/lib/server/admin/auskunft.db.test.ts`

- [ ] **Step 1: Failing test:** Mitglied mit Aufstellung Runde 1 und festgeschriebener Kopie Runde 2 → zwei Zeilen, Runde 2 mit `uebernommenAus: 1`, Punkte und Rang je Runde, `gesamt` mit Summe und Rang.
- [ ] **Step 2:** → FAIL.
- [ ] **Step 3: Implement** über `ladeWertung` je Saison der Teilnahmen (Import `admin` → `fantasy/wertung.ts` ist Fachlogik, keine Schnittstellen-Datei). Vor der Svelte-Änderung die Doku über den Svelte-MCP-Server holen; Tabelle nur mit Bausteinen aus `docs/ui-leitbild.md`.
- [ ] **Step 4:** Test → PASS; `npm run check:svelte` → 0 Fehler.
- [ ] **Step 5: Seiteninfo und Nachweis:** Seiteninfo der Auskunft prüfen und den neuen Text (falls nötig) dem PL zeigen; Bildschirmfoto der Auskunft mit Fantasy-Tabelle am PC und auf dem Handy (320 px) über `make seed` + `make dev` bzw. einen bestehenden E2E der Auskunft ergänzen (Rolle/Beschriftung, keine festen Wartezeiten); erfundene Personen.
- [ ] **Step 6: Commit** — `feat: Auskunft zeigt Fantasy-Punkte und Rang (#106)`

### Task 8: Doku und Nachweis

**Files:**
- Modify: `docs/fachmodell.md` — FR-59 Punkte und FR-60 auf «umgesetzt (Server, #106)», FR-60-Text: Match-Tiebreak nur Satz, Aufgabe «ganzer Sieg», angefangener 3. Satz MTB ausser NLA, eine Nachkommastelle, Klassierung zum Zeitpunkt des Spiels; FR-62 Ranglisten und Sichtbarkeit Server umgesetzt; Entität *Punkte (Fantasy)*: beim Anzeigen gerechnet, nicht gespeichert; *Aufstellung (Fantasy)*: «übernommen aus (Runde)», am Stichtag festgeschrieben; Spieler und Spielerin der Runde.
- Modify: `docs/datenschutz.md` — nur noch: Auskunft enthält Punkte und Rang (Rest in Task 0).
- Modify: `docs/superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md` — Punkte (MTB, Aufgabe), Wertung (Spielerin der Runde), Spielerliste (Aktive und Senioren in derselben Rundennummer).
- Modify: `docs/versionen.md` — «Unveröffentlicht»: «TCO Fantasy: Der Server rechnet Punkte, Ranglisten und Spieler/Spielerin der Runde, noch ohne Seiten; die Auskunft zeigt Punkte und Rang (#106).»

- [ ] **Step 1:** Doku anpassen; `make annahmen` bzw. Doku-Check grün.
- [ ] **Step 1a:** Fantasy-Ankündigung `intern/fantasy/ankuendigung.html` (gitignoriert) an die geänderten Regeln anpassen (Match-Tiebreak ohne Games, Aufgabe = ganzer Sieg, eine Nachkommastelle, Spielerin der Runde) und das PDF nach `~/Downloads` neu erzeugen (Regel PL).
- [ ] **Step 1b:** Issue #106: Kommentar mit den Entscheiden (Festschreiben am Stichtag statt Punkte speichern, Spielerin der Runde), damit #107 und #108 sie finden; Haken der DoD setzen.
- [ ] **Step 2:** `make check` im Hintergrund auf dem fertigen, committeten Stand → grün.
- [ ] **Step 3: Commit** — `docs: Fantasy-Punkte in Fachmodell, Datenschutz und Entwurf (#106)`
