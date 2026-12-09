# TCO Fantasy – Push mit Rundenresultat und Erinnerung: Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Teilnehmende bei TCO Fantasy bekommen nach jeder fertigen Runde einen Push mit eigenen Punkten und Rang und am Vortag des Stichtags um 18 Uhr eine Erinnerung, abstellbar über das neue Thema «Fantasy».

**Architecture:** Eine Fachfunktion `meldeFantasy` im Modul `fantasy` läuft stündlich im bestehenden Fantasy-Takt nach `schreibeFest`. Sie trägt pro Saison, Runde und Art einen Merker in `fantasy_gemeldet` ein (`onConflictDoNothing` + `returning`) und sendet nur bei neuem Merker, nach dem Muster von `src/lib/server/interclub/melden.ts`. Das Thema ist eine neue Spalte `konto.thema_fantasy`, die `machMit` beim ersten Beitritt anschaltet.

**Tech Stack:** SvelteKit 2 / Svelte 5, Drizzle ORM + PostgreSQL, Vitest (Projekte `einheit`, `datenbank`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-fantasy-push-design.md`

## Global Constraints

- Arbeitsordner: `/Users/KN/CAS/projekte/tco-app/.claude/worktrees/issue-108`, Branch `feat/issue-108`. Dateien einzeln stagen, nie `git add -A`/`.`.
- Jede Verhaltensänderung beginnt mit einem roten Test. DB-Tests gegen eigene Datenbank (`legeEigeneDatenbankAn('<name ohne bindestrich>')`), Attrappen nur für Push und Uhr.
- Zeit nie aus `new Date()` in Fachfunktionen, immer `jetzt` hineingereicht.
- Fachfunktionen kennen kein HTTP, werfen nie; Logs nur feste Texte (nie Fehlermeldung, Namen, Endpunkte).
- Push-Text nennt nur eigene Punkte und eigenen Rang (DS-05). Kein E-Mail-Rückfall.
- Migration nur hinzufügen, erzeugt mit `npm run db:generate`; nie eine schon erzeugte Migration neu erzeugen.
- Kein `<style>` in Bausteinen; vor Svelte-Code die Doku über den Svelte-MCP-Server holen.
- Dienste/Push-Versender entstehen nur in `src/lib/server/dienste.ts`.
- Nutzlast wie Interclub: `JSON.stringify({ titel, text, link })`, `link` = Adresse ohne Schrägstrich am Ende + Pfad.
- Texte wörtlich: Titel `TCO Fantasy`; Resultat `Runde 3: 47.0 Punkte, Rang 12`; Erinnerung `Runde 3: Aufstellung bis Fr 13.03., 24 Uhr`; Ziel `/fantasy`.
- Punkte: `zehntel / 10`, formatiert mit `toLocaleString('de-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 })` (gleich wie `punkteText` in `src/lib/fantasy/anzeige.ts`, aber nicht von dort importiert).
- Frische: Resultat nur, solange `jetzt - stichtag(R) <= 21 Tage`. Kein vorläufiger Push: nur `fertig` (`fehlend === 0`).
- Erinnerungsfenster: `[zuerichZuUtc(<Spieltag − 2 Tage>T18:00), stichtag)`; Spieltag = `heuteInZuerich(stichtag)`.
- Nie zwei Prüfläufe (`make check`, `make e2e`, `npm run build`) gleichzeitig. E2E mit `run_in_background`.

## Review Focus

1. **Zwei Runden gleichzeitig fertig** (später Bericht der älteren kommt nach der neueren): nur die neueste wird gesendet, die ältere gilt still als gemeldet → Test in Task 3.
2. **Mehrere Geräte eines Kontos**: jedes Abo bekommt den Push, aber nur ein Merker → Test in Task 3.
3. **Abo ungültig (410)**: `sendePush` löscht das Abo, der Lauf läuft für andere weiter → Test in Task 3.
4. **Sommerzeit-Wechsel beim Erinnerungsfenster** (Runde Ende März): Fenster beginnt 18:00 Zürcher Zeit, nicht 17:00/19:00 → Test in Task 4 mit Spieltag `2027-03-27`.
5. **Mitglied ohne Konto / ausgetreten** in der Rangliste: kein Push, kein Fehler → Test in Task 3.

---

### Task 1: Thema «Fantasy» am Konto und Merker-Tabelle (Server)

**Files:**
- Modify: `src/lib/server/db/schema.ts` (Konto-Spalte, Typ `Thema`, neue Tabelle `fantasyGemeldet` bei den Fantasy-Tabellen)
- Create: `drizzle/0029_*.sql` (+ Snapshot, Journal) via `npm run db:generate`
- Modify: `src/lib/server/mitteilung/themen.ts`
- Modify: `src/lib/server/fantasy/aufstellung.ts` (`machMit`)
- Modify: `src/lib/server/admin/mitglied-einstellungen.ts`, `src/lib/server/admin/auskunft.ts`
- Modify: `src/lib/verwaltung/anzeige.ts` (`THEMA_NAME.fantasy = 'TCO Fantasy'`)
- Test: `src/lib/server/fantasy/aufstellung.db.test.ts`, `src/lib/server/mitteilung/schnittstellen.db.test.ts`, `src/lib/server/admin/mitglied-einstellungen.db.test.ts`, `src/lib/server/admin/auskunft.db.test.ts`

**Interfaces:**
- Produces: `konto.themaFantasy` (`boolean('thema_fantasy').notNull().default(false)`); `export type Thema = 'anlaesse' | 'cm' | 'verein' | 'fantasy'`; `fantasyGemeldet = pgTable('fantasy_gemeldet', { saison: integer, runde: integer, art: text (check `art in ('resultat','erinnerung')`), gemeldetAm: timestamp withTimezone }, PK (saison, runde, art))`; `export type GemeldetArt = 'resultat' | 'erinnerung'` in schema.ts.
- `pruefeThemen` verlangt alle vier Felder als boolean; `ladeEinstellungen`/`setzeThemen` lesen/schreiben `fantasy`.
- `machMit` setzt `konto.themaFantasy = true` für das Konto des Mitglieds nur, wenn das Insert eine Zeile zurückgibt (`.returning()` nach `onConflictDoNothing`).

- [ ] **Step 1: Rote Tests schreiben**
  - `aufstellung.db.test.ts`: `test('Beitritt schaltet das Thema Fantasy an')` – `legeMitgliedAn`, Konto hat `themaFantasy === false`; nach `machMit(...) === 'ok'` ist es `true`.
  - `test('erneuter Beitritt schaltet ein abgestelltes Thema nicht wieder an')` – nach Beitritt `themaFantasy` auf `false` setzen, `machMit` erneut → bleibt `false`.
  - `schnittstellen.db.test.ts`: bestehende Erwartungen um `fantasy` erweitern (Standard `fantasy: false`); POST mit `{ anlaesse: false, cm: true, verein: false, fantasy: true }` speichert und liefert es zurück; die Schleife der abgewiesenen Körper bekommt `{ anlaesse: true, cm: true, verein: true }` (fehlt `fantasy`) → 400 `eingabe`.
  - `mitglied-einstellungen.db.test.ts` / `auskunft.db.test.ts`: Konto mit `themaFantasy: true` → `themen` enthält `'fantasy'` am Schluss (Reihenfolge anlaesse, cm, verein, fantasy).
- [ ] **Step 2: Rot prüfen** – `npx vitest run --project datenbank src/lib/server/fantasy/aufstellung.db.test.ts src/lib/server/mitteilung/schnittstellen.db.test.ts src/lib/server/admin/mitglied-einstellungen.db.test.ts src/lib/server/admin/auskunft.db.test.ts` → FAIL (Spalte/Feld fehlt).
- [ ] **Step 3: Schema ändern, `npm run db:generate`, Code anpassen.** Migration prüfen: nur `ALTER TABLE konto ADD COLUMN thema_fantasy boolean DEFAULT false NOT NULL` und `CREATE TABLE fantasy_gemeldet …`; kein Nachtragen.
- [ ] **Step 4: Grün prüfen** – gleicher Befehl → PASS; dazu `npm run check` (svelte-check/TS) ohne Fehler.
- [ ] **Step 5: Commit** – `feat: Thema Fantasy am Konto, geht beim Beitritt an (#108)`

### Task 2: Schalter «TCO Fantasy» im Profil

**Files:**
- Modify: `src/lib/push/api.ts` (`Thema` um `'fantasy'`)
- Modify: `src/lib/push/Benachrichtigungen.svelte` (Prop `fantasy: boolean`; Eintrag `{ thema: 'fantasy', name: 'TCO Fantasy' }` nur, wenn `fantasy`)
- Modify: `src/routes/profil/+page.ts` (neues Feld `fantasyAn: sitzung.daten.fantasy`), `src/routes/profil/+page.svelte` (`<Benachrichtigungen … fantasy={data.fantasyAn} />`)
- Test: `tests/e2e/benachrichtigungen.test.ts`, ggf. `src/lib/push/api.test.ts`

**Interfaces:**
- Consumes: Task 1 (`/api/benachrichtigungen` verlangt und liefert `fantasy`).
- Unsichtbarer Schalter: `speichereThemen({ ...stand.themen })` schickt den geladenen `fantasy`-Wert unverändert mit (geschieht schon durch das Spread).
- Text unter den Schaltern bleibt; dahinter ein Satz nur mit `fantasy`: «TCO Fantasy nur als Push.»

- [ ] **Step 1: Roter E2E** in `benachrichtigungen.test.ts`:
  - `test('#108: Schalter TCO Fantasy erscheint mit Fantasy und bleibt nach Neuladen')` – anmelden, Benachrichtigungen aufklappen, `getByRole('checkbox', { name: 'TCO Fantasy' })` sichtbar und nicht angehakt (neues Konto ohne Beitritt); mit `schalte(page, 'TCO Fantasy', true)` einschalten, `page.reload()`, wieder aufklappen → angehakt.
  - `test('#108: ohne Fantasy kein Schalter TCO Fantasy')` – Sitzungs-Antwort per `page.route` auf `fantasy: false` umbiegen wie in `tests/e2e/fantasy.test.ts` (Abschnitt um Zeile 520), dann ist `getByRole('checkbox', { name: 'TCO Fantasy' })` nicht vorhanden (`toHaveCount(0)`), `Anlässe` sichtbar.
- [ ] **Step 2: Rot prüfen** – `npm run e2e -- tests/e2e/benachrichtigungen.test.ts` (im Hintergrund) → die zwei neuen Tests FAIL.
- [ ] **Step 3: Umsetzen** (Svelte-Doku über MCP holen; `svelte-autofixer` auf die geänderte Datei).
- [ ] **Step 4: Grün prüfen** – gleicher Befehl → PASS in allen Projekten (desktop, iphone, android).
- [ ] **Step 5: Commit** – `feat: Schalter TCO Fantasy in den Benachrichtigungen (#108)`

### Task 3: Rundenresultat melden

**Files:**
- Create: `src/lib/server/fantasy/melden.ts`
- Test: `src/lib/server/fantasy/melden.db.test.ts`

**Interfaces:**
- Consumes: `fantasyGemeldet`, `konto.themaFantasy` (Task 1); `ladeFantasySaison`, `ladeRunden` (`runde.ts`); `ladeWertung` (`wertung.ts`, `RundeWertung.fertig`, `.rangliste[].mitgliedId/.zehntel/.rang`); `sendePush` (`../mitteilung/versand.ts`).
- Produces:
  ```ts
  export type FantasyMeldeDienste = { db: Db; push: PushSender | null; adresse: string; jetzt: () => Date };
  export async function meldeFantasy(d: FantasyMeldeDienste): Promise<void>; // wirft nie, loggt 'Fantasy-Melden fehlgeschlagen'
  export async function meldeResultat(d: FantasyMeldeDienste, saison: number): Promise<number | null>; // gemeldete Runde oder null
  ```
- Ablauf `meldeResultat`: Kandidaten = Runden aus `ladeWertung(db, saison, jetzt)` mit `fertig` und `jetzt − stichtag ≤ 21 Tage`. Alle Kandidaten in einer Anweisung als `art: 'resultat'` eintragen (`onConflictDoNothing().returning()`); von den neu eingetragenen nur die mit der höchsten Nummer senden. Empfänger = Zeilen ihrer Rangliste → `konto` über `mitgliedId`, Bedingungen `mitglied.status = 'aktiv'`, `konto.gesperrt = false`, `konto.themaFantasy = true`; alle `pushAbo` des Kontos. `push === null`: eintragen, nicht senden.

- [ ] **Step 1: Rote Tests** in `melden.db.test.ts` (Spielplan, Einsätze und `dabei()` wie in `wertung.db.test.ts`; Konto-/Abo-Aufbau wie `neuesKonto` in `interclub/melden.db.test.ts`; Thema per `update(konto).set({ themaFantasy: true })` bzw. über `machMit`):
  - `'fertige Runde: ein Push mit eigenen Punkten und Rang'` – Text `/^Runde 1: \d+\.\d Punkte, Rang 1$/`, Titel `TCO Fantasy`, Link `https://mytco.example/fantasy`; zweite Person bekommt ihren eigenen Rang; kein anderer Name im Text.
  - `'zweiter Lauf: kein zweiter Push'`.
  - `'Runde nicht fertig: nichts, auch nach dem Stichtag der nächsten Runde; sobald fertig: ein Push'`.
  - `'älter als 21 Tage: nichts'` (jetzt = stichtag + 21 Tage + 1 s, Runde fertig) und `'genau 21 Tage: Push'`.
  - `'zwei Runden zugleich fertig: nur die neueste, die ältere gilt als gemeldet'` – danach ein Lauf sendet nichts mehr.
  - `'ohne Thema, ausgetreten, gesperrt, ohne Konto: kein Push'`.
  - `'zwei Geräte: beide bekommen den Push'`; `'ungültiges Abo wird gelöscht, die anderen bekommen ihn'`.
  - `'ohne Push-Versender: eingetragen, nichts gesendet'`.
- [ ] **Step 2: Rot prüfen** – `npx vitest run --project datenbank src/lib/server/fantasy/melden.db.test.ts` → FAIL (Modul fehlt).
- [ ] **Step 3: `meldeResultat` und vorerst `meldeFantasy` (Saison laden, `meldeResultat`, alles in `try/catch` mit festem Log) umsetzen.**
- [ ] **Step 4: Grün prüfen** – gleicher Befehl → PASS; `npx eslint src/lib/server/fantasy/melden.ts` ohne Befund.
- [ ] **Step 5: Commit** – `feat: Fantasy-Push mit Rundenresultat (#108)`

### Task 4: Erinnerung vor dem Stichtag

**Files:**
- Modify: `src/lib/server/fantasy/melden.ts`
- Test: `src/lib/server/fantasy/melden.db.test.ts`

**Interfaces:**
- Consumes: `offeneRunde` (`runde.ts`), `fantasyTeilnahme`, `fantasyAufstellung`, `zuerichZuUtc` (`../../anlass/zeit.ts`), `heuteInZuerich`, `plusTage` (`../datum.ts`).
- Produces: `export async function meldeErinnerung(d: FantasyMeldeDienste, saison: number): Promise<number | null>` (erinnerte Runde oder null); `meldeFantasy` ruft `meldeResultat` und `meldeErinnerung` unabhängig voneinander auf (jede in eigenem `try/catch`).
- Ablauf: `R = offeneRunde(runden, jetzt)`; Spieltag `t = heuteInZuerich(R.stichtag)`; Fenster `[zuerichZuUtc(`${plusTage(t, -2)}T18:00`), R.stichtag)`. Ausserhalb: null. Innerhalb: Merker `art: 'erinnerung'` eintragen; nur bei neuem Merker an Teilnahmen der Saison ohne Zeile in `fantasy_aufstellung` für `R.nummer` senden (Konto-Bedingungen wie Task 3). Text `Runde ${R.nummer}: Aufstellung bis ${Wochentag} ${TT}.${MM}., 24 Uhr` mit dem Tag `plusTage(t, -1)` (Wochentage `So Mo Di Mi Do Fr Sa`).

- [ ] **Step 1: Rote Tests**:
  - `'Vortag 17:59: nichts; 18:00: Erinnerung'` (Spieltag Samstag `2027-05-08` → 18:00 am Do `2027-05-06` = `2027-05-06T16:00:00Z`); Text `Runde 1: Aufstellung bis Fr 07.05., 24 Uhr`.
  - `'Sommerzeit: Spieltag 2027-03-27, Fenster ab Do 25.03. 18:00 MEZ = 17:00Z'`.
  - `'nach dem Stichtag: keine Erinnerung'`.
  - `'nur ohne eigene Aufstellung, auch wenn die Vorrunde übernommen würde'` – A hat Aufstellung für Runde 2 → nichts; B hat nur Runde 1 → Erinnerung; C ohne Aufstellung → Erinnerung.
  - `'höchstens einmal je Runde'` – zweiter Lauf im Fenster sendet nichts.
  - `'ohne Thema: keine Erinnerung'`.
- [ ] **Step 2: Rot prüfen** – `npx vitest run --project datenbank src/lib/server/fantasy/melden.db.test.ts` → neue Tests FAIL.
- [ ] **Step 3: Umsetzen.**
- [ ] **Step 4: Grün prüfen** – gleicher Befehl → PASS.
- [ ] **Step 5: Commit** – `feat: Fantasy-Erinnerung am Vortag des Stichtags (#108)`

### Task 5: Zeitgeber, Dienste, Beispiel-Saison

**Files:**
- Modify: `src/lib/server/dienste.ts` (neu `export function holeFantasyMelder(): FantasyMeldeDienste` mit `holeDb()`, `holePush(e)`, `e.adresse`, `jetzt: () => new Date()`)
- Modify: `src/hooks.server.ts` (Fantasy-Takt: `try { await schreibeFest(…) } finally { await meldeFantasy(holeFantasyMelder()) }`; Kommentar zu `ZEITGEBER=aus` um «Melden» ergänzen)
- Modify: `scripts/beispiel-fantasy.ts` (`loescheSaison` löscht auch `fantasyGemeldet` der Saison)
- Test: bestehender Test des Beispiel-Skripts, falls vorhanden (`grep -rl beispiel-fantasy scripts tests`), sonst ein DB-Test `scripts/beispiel-fantasy.db.test.ts` nur für `--weg`: Merker der Saison weg, Merker anderer Saison bleibt.

- [ ] **Step 1: Roter Test** für das Löschen der Merker.
- [ ] **Step 2: Rot prüfen** – `npx vitest run --project datenbank <testdatei>` → FAIL.
- [ ] **Step 3: Umsetzen** (Skript; Dienste; Hook).
- [ ] **Step 4: Grün prüfen** – Test PASS; `npx eslint src/hooks.server.ts src/lib/server/dienste.ts scripts/beispiel-fantasy.ts`; `npm run check`.
- [ ] **Step 5: Commit** – `feat: Fantasy-Melden im stündlichen Takt (#108)`

### Task 6: Doku, Nachweis, Abschluss

**Files:**
- Modify: `docs/datenschutz.md` (Zeile Konto: «geplant mit #108» → «seit #108»; Abschnitt TCO Fantasy, Punkt Push: «(geplant, #108)» → «(#108)», Text: nach jeder fertigen Runde)
- Modify: `docs/fachmodell.md` (Konto: Thema *Fantasy* «seit #108, geht beim Beitritt an»; neue Fachregel FR-64 – vorher `grep -n "FR-6[4-9]" docs/fachmodell.md` auf `origin/dev` prüfen – mit: nur fertige Runde, höchstens 21 Tage, nur die neueste, Erinnerung Vortag 18 Uhr an alle ohne eigene Aufstellung, Thema beim ersten Beitritt an, Merker je Runde und Art)
- Modify: `docs/versionen.md` (unter «Unveröffentlicht»: «TCO Fantasy: Push nach jeder fertigen Runde mit eigenen Punkten und Rang und eine Erinnerung am Vortag des Stichtags; neues Thema «TCO Fantasy» im Profil (#108)»)
- Modify: Issue #108 Body (DoD «vorläufig/fertig» → «nur fertig»), per `gh issue edit 108 --body-file`

- [ ] **Step 1: Doku ändern**, `make annahmen` (neue Dateien vorher stagen).
- [ ] **Step 2: Push-Nachweis lokal** (nicht im Repo): Build auf `localhost`, Playwright `channel: 'chrome'`, `headless: false`, `permissions: ['notifications']`, `ignoreDefaultArgs: ['--disable-background-networking']`; Konto mit Fantasy-Teilnahme und Thema an, fertige Runde in der lokalen DB, `meldeFantasy` per Skript mit echtem Push-Versender auslösen, Beleg `(await navigator.serviceWorker.ready).getNotifications()` enthält Titel `TCO Fantasy` und Text `Runde …`. Screenshot/Ausgabe im Scratchpad.
- [ ] **Step 3: `make check`** im Hintergrund auf dem committeten Stand → grün.
- [ ] **Step 4: Commit** – `docs: Fantasy-Push in Datenschutz, Fachmodell und Versionen (#108)`
- [ ] **Step 5:** Review (`merge-reviewer`), Merge nach `dev` nach Skill `tco-branching`; nach der Auslieferung auf Test das Thema für die Konten der schon Teilnehmenden einmal von Hand anschalten (Skript per stdin in den App-Container, `reference_skript_auf_test`).
