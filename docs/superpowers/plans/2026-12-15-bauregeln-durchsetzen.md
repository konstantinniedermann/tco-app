# Bauregeln durchsetzen (#118) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Bauregeln zu Uhr, Logs und Datenbank in Schnittstellen-Dateien per ESLint durchsetzen, Werte der Oberfläche vom Server holen, Verschieben im Einzel sperren, Fantasy in der Ansicht nur lesbar machen und drei Fantasy-Ränder beheben.

**Architecture:** Drei neue Syntax-Regeln kommen mit der bestehenden `fetch`-Regel in **gemeinsame** `no-restricted-syntax`-Blöcke von `eslint.config.js` (ein späterer Block mit derselben Regel ersetzt den früheren still). Jede Regel hat einen dauerhaften Probe-Test unter `scripts/`. Die Uhr entsteht nur in `src/lib/server/dienste.ts` und wird überall Pflicht-Parameter. Die übrigen Punkte sind kleine Änderungen an Server und Oberfläche mit vorher rotem Test.

**Tech Stack:** SvelteKit 2 / Svelte 5, TypeScript, Drizzle ORM (PostgreSQL), Vitest (DB-Tests `*.db.test.ts` gegen echte DB), Playwright (E2E nur über `npm run e2e`), ESLint Flat Config.

**Spec:** `docs/superpowers/specs/2026-12-15-bauregeln-durchsetzen-design.md` (dazu Issue #118: `gh issue view 118 -R konstantinniedermann/tco-app`)

## Global Constraints

- Worktree: `/Users/KN/CAS/projekte/tco-app/.claude/worktrees/issue-118`, Branch `refactor/issue-118`. Alle Befehle dort (`cd` in den Worktree, absolute Pfade). Kein `git -C`, keine Schleifen/Heredocs mit `git`; Commit-Texte per Datei (`git commit -F <datei>`), Datei im Scratchpad.
- Dateien einzeln stagen, nie `git add -A`/`git add .`. Commit-Präfixe `feat:`/`fix:`/`refactor:`/`test:`/`docs:`; Ende jeder Commit-Nachricht:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01PepCy7ba2qmtcX7vFW8H1K`.
- Der Pre-Commit-Hook führt `make check-schnell` über den ganzen Worktree aus: Ein roter Test muss **im selben Commit** wie die Änderung landen, die ihn grün macht (rot nur lokal belegen, nicht rot committen).
- Keine neuen Dependencies. Keine Migration. Keine echten Personendaten (Testdaten erfunden).
- Bauregeln der `CLAUDE.md` gelten (Route → genau eine Schnittstellen-Funktion; Fachfunktionen ohne HTTP; Fehlerwörter nur aus `src/lib/fehler.ts`; Logs nur feste Texte; Stile nur unter `src/lib/design/`; kein `fetch(…)` unter `src/`).
- Vor Svelte-Code die Doku über den Svelte-MCP-Server holen (nicht aus dem Gedächtnis).
- Einzeltests: `npx vitest run <datei>` (DB-Tests brauchen `make db`). Lint: `npx eslint <dateien>`. Nie zwei Builds/Prüfläufe (`make check`, `make e2e`, `npm run build`) gleichzeitig im Worktree. E2E und `make check` immer im Hintergrund starten (`run_in_background`).
- Last: Bei Load > 10 (`uptime`) reissen Zeitgrenzen; Fehlerart prüfen, warten, nie am Hook vorbei.
- Texte in der Oberfläche: Deutsch (Schweiz, «ss»), knapp; neuer Satz für Punkt 6: «Für Runde N hast du keine Aufstellung.»

## Review Focus

1. **Ein Test baut Dienste ohne Uhr** → nach Task 3 muss `svelte-check`/`tsc` rot werden, nicht der Test still gegen die echte Zeit laufen. Abgedeckt durch Pflicht-Typ `jetzt` (Task 3, Schritt «Typen»).
2. **Verwaltung in der «Ansicht als …» auf `/fantasy` tippt eine Team-Zeile** → nichts öffnet sich, kein «nicht gespeichert», keine Rückfrage beim Verlassen (E2E in Task 7).
3. **Fremde Teilnahme ohne Aufstellung einer Runde** → weiter `nicht-gefunden`, keine Auskunft, ob es sie gibt (Test in Task 8).
4. **Mitglied nach Anmeldeschluss mit eigener Wildcard-Anmeldung** → sieht sie weiter; ohne eigene Anmeldung keine Wildcard-Kategorie und keine Namen (Test in Task 5).
5. **Eine spätere Regel überschreibt die `fetch`-Regel** → Probe-Test prüft in jeder Dateigruppe (Server, Schnittstelle, `dienste.ts`, Oberfläche, Test), dass `fetch(…)` weiter rot ist (Task 1).

---

### Task 1: Log-Regel, Löschlauf loggt Anzahl, gemeinsamer Syntax-Block

**Files:**
- Modify: `eslint.config.js` (Abschnitt `FETCH_REGEL` → Fabrik für gemeinsame Blöcke)
- Modify: `src/lib/server/admin/loeschung.ts:~233-236`, `src/lib/server/admin/loeschung.db.test.ts` (drei Erwartungen der IDs)
- Modify: `src/lib/server/zeitgeber.ts` (Log mit Literal), Aufrufer in `src/hooks.server.ts`
- Create: `scripts/log-regel.test.ts`
- Modify: `scripts/fetch-regel.test.ts` (nur falls Meldungsfilter wegen mehrerer Regeln angepasst werden muss)

**Interfaces:**
- Produces: in `eslint.config.js` eine Funktion `baueSyntaxRegeln(): import('eslint').Linter.Config[]`, die für jede Dateigruppe **einen** Block mit der Vereinigung aller passenden Selektoren liefert. Gruppen (Reihenfolge = Vorrang, spätere erben alle Selektoren der früheren, die für sie gelten): (a) alles unter `src/**` inkl. Tests: `fetch`; (b) `src/**` ohne `**/*.test.ts`: + `log`; (c) `src/lib/server/**` und `src/hooks.server.ts` ohne Tests und ohne `src/lib/server/dienste.ts`: + `uhr` (Task 3 füllt sie); (d) `src/lib/server/**/*schnittstellen.ts` ohne Tests: + `db` (Task 2 füllt sie); (e) `src/lib/server/status.ts` und `src/lib/server/admin/loeschung.ts`: wie ihre Gruppe, aber `log` durch die enge Ausnahme ersetzt. Konstanten `LOG_MELDUNG`, `UHR_MELDUNG`, `DB_MELDUNG` neben `FETCH_MELDUNG`. In Task 1 dürfen `uhr`/`db` leere Selektorlisten sein.
- Log-Selektor (Verstoss): `CallExpression[callee.object.name='console']` ausser genau ein Argument, das ein String-`Literal` oder ein `TemplateLiteral` ohne Ausdrücke ist. Enge Ausnahmen: `status.ts` genau die heutige Form `console.error(code ? \`…(${code})\` : '…')`; `loeschung.ts` genau `console.info('Löschlauf', { … })` mit einem `ObjectExpression` aus Kurzschreib-Eigenschaften.

- [ ] **Step 1: Probe-Test schreiben** `scripts/log-regel.test.ts` nach Vorbild `scripts/fetch-regel.test.ts` (`new ESLint()`, `lintText` mit `filePath`, Filter `ruleId === 'no-restricted-syntax'` **und** Meldung = `LOG_MELDUNG`). Fälle:
  - rot (je 1 Meldung): `console.error(fehler)` in `src/lib/server/anlass/neu.ts`; `console.info('x', id)`; `` console.log(`x ${id}`) ``; `console.error('a' + b)`; `console.warn()`; in `src/lib/server/status.ts` ein zusätzliches `console.error(e.message)`; in `src/lib/server/admin/loeschung.ts` `console.error(fehler)` und `console.info('Löschlauf', ids)`; in `src/lib/anlass/Neu.svelte` `console.log(x)`; in `src/hooks.server.ts` `console.error(e)`.
  - grün: `console.error('Feste Meldung')`, `` console.error(`fest`) ``, die heutige Zeile aus `status.ts` in `status.ts`, `console.info('Löschlauf', { konten, verlauf })` in `loeschung.ts`, `console.log(x)` in `src/lib/x.test.ts`.
  - Zusammenspiel: In `src/lib/server/anlass/neu.ts`, `src/lib/server/anlass/schnittstellen.ts`, `src/lib/server/dienste.ts`, `src/lib/anlass/api.ts`, `src/lib/anlass/api.test.ts` meldet `fetch('/x')` weiter die `FETCH_MELDUNG`.
  - Ganze Repo-Prüfung: `new ESLint({ allowInlineConfig: false })` über `src/**` → keine `LOG_MELDUNG` (wie der Repo-Fall in `fetch-regel.test.ts:~112`).
- [ ] **Step 2: rot belegen** `npx vitest run scripts/log-regel.test.ts` → FAIL (Regel fehlt).
- [ ] **Step 3: DB-Test Löschlauf** in `admin/loeschung.db.test.ts`: die drei Stellen, die heute `konten: [ids…]` im Log erwarten, erwarten `konten: <Anzahl>` (Zahl). `npx vitest run src/lib/server/admin/loeschung.db.test.ts` → FAIL.
- [ ] **Step 4: umsetzen** `baueSyntaxRegeln()` (ersetzt `FETCH_REGEL` im Export), `loeschung.ts` loggt `konten: ergebnis.konten.length` (Rückgabe `ergebnis.konten` bleibt die ID-Liste, falls Aufrufer sie brauchen — nur das Log ändert sich; Kommentar zu SI-05 nachführen). `zeitgeber.ts`: Statt `console.error(art.fehler)` bekommt `starteZeitgeber` im dritten Argument eine Funktion `melde: () => void`, die mit Literal loggt (Aufrufer in `hooks.server.ts` übergeben z. B. `() => console.error('Interclub-Abruf fehlgeschlagen')`); Vorgabe im Zeitgeber ebenfalls Literal. Kommentar über dem Block in `eslint.config.js` nennt die Gruppen und dass alle `no-restricted-syntax`-Selektoren nur hier stehen dürfen.
- [ ] **Step 5: grün** `npx vitest run scripts/log-regel.test.ts scripts/fetch-regel.test.ts src/lib/server/admin/loeschung.db.test.ts src/lib/server/zeitgeber*.test.ts` und `npx eslint .` → PASS, keine Meldung.
- [ ] **Step 6: Mutation von Hand** in `src/lib/server/cm/verwaltung.ts` eine Zeile `console.error(String(1));` einfügen → `npx eslint src/lib/server/cm/verwaltung.ts` meldet `LOG_MELDUNG`; Zeile wieder entfernen.
- [ ] **Step 7: Commit** `refactor: Log-Regel per ESLint, Löschlauf loggt nur Anzahlen (#118)`

### Task 2: Keine Datenbank in Schnittstellen-Dateien

**Files:**
- Modify: `src/lib/server/admin/schnittstellen.ts:~299-301` (Status eines Mitglieds) → Funktion in ein Fachmodul von `admin/` (z. B. `admin/mitglieder.ts`: `ladeMitgliedStatus(db: Db, id: number): Promise<MitgliedStatus | null>`)
- Modify: `src/lib/server/profil/schnittstellen.ts:~33-35, ~133-135` → Fachmodul in `profil/` (z. B. `ladeKlassierungUndRufname(db, mitgliedId)`, `ladeRufname(db, mitgliedId)`; bestehende Profil-Datei wählen)
- Modify: `eslint.config.js` (Gruppe (d): Selektor `ImportDeclaration[source.value=/(^|\/)db\/schema(\.ts)?$|^drizzle-orm(\/|$)/]`, auch `import type`)
- Create: `scripts/schnittstellen-db-regel.test.ts`

**Interfaces:**
- Consumes: `baueSyntaxRegeln()` aus Task 1.
- Produces: `DB_MELDUNG` = «Schnittstellen-Dateien fragen die Datenbank nicht selbst ab: kein Import aus db/schema oder drizzle-orm. Die Abfrage gehört in ein Fachmodul des Themas.»

- [ ] **Step 1: Probe-Test** `scripts/schnittstellen-db-regel.test.ts`: rot in `src/lib/server/anlass/schnittstellen.ts` und `src/lib/server/cm/verwaltung-schnittstellen.ts` für `import { eq } from 'drizzle-orm';`, `import { mitglied } from '../db/schema.ts';`, `import type { mitglied } from '../db/schema';`, `import { sql } from 'drizzle-orm/sql';`; grün für dieselben Importe in `src/lib/server/anlass/anlaesse.ts` und `src/lib/server/anlass/schnittstellen.test.ts`, und für `import type { Db } from '../db/index.ts';` in einer Schnittstellen-Datei. Zusammenspiel: In der Schnittstellen-Datei melden `console.error(x)` und `fetch('/x')` weiter ihre Meldungen (das Zusammenspiel mit der Uhr-Regel prüft Task 3b). Repo-Fall ohne Inline-Config: keine `DB_MELDUNG`.
- [ ] **Step 2: rot** `npx vitest run scripts/schnittstellen-db-regel.test.ts` → FAIL (Regel und Repo-Fall).
- [ ] **Step 3: Abfragen verschieben**, Regel eintragen. Bestehende Schnittstellen-Tests der betroffenen Endpunkte bleiben unverändert grün (Verhalten gleich).
- [ ] **Step 4: grün** `npx vitest run scripts/schnittstellen-db-regel.test.ts src/lib/server/admin src/lib/server/profil` und `npx eslint .` → PASS.
- [ ] **Step 5: Mutation von Hand** `import { sql } from 'drizzle-orm';` in `src/lib/server/fantasy/schnittstellen.ts` → `npx eslint` meldet `DB_MELDUNG`; zurücknehmen.
- [ ] **Step 6: Commit** `refactor: Datenbankabfragen aus Schnittstellen-Dateien, ESLint-Regel (#118)`

### Task 3: Eine Uhr aus `dienste.ts` (in zwei grünen Commits: 3a, 3b)

**3a** = Steps 3, 4, 6 (dienste.ts reicht die Uhr überall hinein, `holeSitzungDienste`, Hook, `erstelltAm`; Rückfälle dürfen noch stehen) → Commit `refactor: dienste.ts reicht die eine Uhr überall hinein (#118)`. **3b** = Steps 1, 2, 5, 7, 8 (`jetzt` Pflicht, Rückfälle weg, Regel und Probe-Test inkl. Zusammenspiel mit Schnittstellen-Dateien aus Task 2) → Commit wie Step 9. Aufrufer ausserhalb `src/` suchen: `grep -rn "erstelleBremsen\|erstelle[A-Za-z]*Dienst\|ChallengeSpeicher\|raeumeAuf\|schreibeFest\|getSitzung" scripts tests src` — Skripte bauen eigene Dienste, `npm run check` prüft sie evtl. nicht; mit `npx tsc --noEmit -p .` bzw. den Skript-Tests absichern. Prüfen, ob ein Test die Export-Liste von `dienste.ts` festhält («elf Einstiege»), und mitziehen.

**Files:**
- Modify: `src/lib/server/dienste.ts` (private `uhr`, alle Einstiege, neuer Einstieg `holeSitzungDienste`, exportierte Zeit für den Hook)
- Modify: Typen mit `jetzt?:` → Pflicht: `profil/typen.ts`, `interclub/typen.ts`, `mitteilung/typen.ts`, `admin/rechte.ts` (`AdminDienste`), `anlass/typen.ts`, `cm/typen.ts`, `fantasy/typen.ts`, `admin/zugang.ts`, `login/passkey.ts`, `login/dienst.ts`, `profil/email-wechsel.ts`
- Modify: `src/lib/server/login/bremse.ts` (`jetzt: () => number` Pflicht; `erstelleBremsen(jetzt: () => number)`), `src/lib/server/login/challenge.ts` (`constructor(opt: { jetzt: () => number })`)
- Modify: `src/lib/server/http.ts:74` (`jetzt(d: { jetzt: () => Date })` ohne Rückfall, oder entfernen und `d.jetzt()` direkt — Wahl beim Bau)
- Modify: `src/lib/server/sitzung/schnittstellen.ts` → `getSitzung(e: Ereignis, d: SitzungDienste)` mit `type SitzungDienste = { db: Db; jetzt: () => Date; fantasyAn: boolean }` (Typ in `sitzung/typen.ts`, nicht in der Schnittstellen-Datei); `src/routes/api/sitzung/+server.ts` → `getSitzung(e, holeSitzungDienste())`
- Modify: `src/lib/server/routen.test.ts` (`EINSTIEGE`: `sitzung: holeSitzungDienste`; `db` bleibt nur, wenn noch eine Route ihn nutzt — `/api/status` ist `EIGEN`; sonst `db` entfernen), Kopfkommentar `dienste.ts` («elf Einstiege» → neue Zahl)
- Modify: `src/hooks.server.ts` (`raeumeAuf(holeDb(), …)`, `schreibeFest(holeDb(), …)` bekommen die Zeit aus `dienste.ts`)
- Modify: `src/lib/server/anlass/anlaesse.ts:~59` (`erstelltAm: jetzt`), `src/lib/server/turnier/turniere.ts:~186` (`erstelltAm: jetzt`) samt Aufrufer, die `jetzt` schon haben
- Modify: `eslint.config.js` Gruppe (c), Create: `scripts/uhr-regel.test.ts`
- Modify: alle Tests, die Dienste/Fabriken ohne `jetzt` bauen (Compiler zeigt sie)

**Interfaces:**
- Produces (`dienste.ts`): `export function holeSitzungDienste(): SitzungDienste`; `export const jetzt: () => Date` **oder** `export function holeUhr(): () => Date` (eine davon, für den Hook); jedes `hole…Dienste()`-Objekt hat `jetzt` gesetzt; Fabriken bekommen `jetzt: () => Date`, Bremsen/Challenges `() => number` (= `() => uhr().getTime()`).
- Uhr-Selektoren (Verstoss, Gruppe (c)): `NewExpression[callee.name='Date'][arguments.length=0]`; `MemberExpression[object.name='Date'][property.name='now']`. `UHR_MELDUNG` = «Die Zeit kommt über die Dienste (jetzt), nie direkt aus new Date() oder Date.now. Die Uhr entsteht nur in src/lib/server/dienste.ts.»

- [ ] **Step 1: Probe-Test** `scripts/uhr-regel.test.ts`: rot in `src/lib/server/cm/verwaltung.ts`, `src/lib/server/http.ts`, `src/lib/server/login/bremse.ts`, `src/hooks.server.ts` für `new Date()`, `new Date`, `Date.now()`, `const f = Date.now;`, `x ?? (() => new Date())`; grün für `new Date(iso)`, `new Date(0)` in denselben Dateien, für `new Date()` in `src/lib/server/dienste.ts`, in `src/lib/server/cm/verwaltung.db.test.ts`, in `src/lib/fantasy/anzeige.ts`, in `src/routes/fantasy/+page.svelte`. Zusammenspiel: `console.error(x)` und `fetch('/x')` melden in Server-Dateien weiter; in `src/lib/server/anlass/schnittstellen.ts` melden `new Date()` (Uhr) und `import { eq } from 'drizzle-orm'` (DB) beide. Repo-Fall ohne Inline-Config: keine `UHR_MELDUNG`.
- [ ] **Step 2: rot** `npx vitest run scripts/uhr-regel.test.ts` → FAIL (Regel und Repo-Fall: die zehn Stellen aus dem Issue).
- [ ] **Step 3: Test für die Sitzung** in einem Test neben `sitzung/schnittstellen.ts` (bestehender Test, falls vorhanden): `getSitzung(e, { db, jetzt: () => new Date('2026-05-01T10:00:00Z'), fantasyAn: true })` nutzt die gereichte Zeit (z. B. Fantasy-Stand oder `nachrichtenOffen` hängt am Datum). Rot, solange die Signatur alt ist (Typfehler zählt).
- [ ] **Step 4: Test `erstelltAm`** je ein DB-Test in `anlass/` und `turnier/`: Anlegen mit `jetzt = 2026-03-01T08:00:00Z` → Spalte `erstelltAm` gleich diesem Zeitpunkt. Rot.
- [ ] **Step 5: Typen** `jetzt` überall Pflicht, Rückfälle entfernen. `npx svelte-check` (bzw. `npm run check`) zeigt die Aufrufer; alle Tests reichen eine Uhr (Tests nehmen feste Zeitpunkte, wo sie heute auf die echte Zeit angewiesen waren, sonst `() => new Date()` im Test — Tests sind von der Regel ausgenommen).
- [ ] **Step 6: `dienste.ts`, Hook, Route, `erstelltAm`, Regel** umsetzen.
- [ ] **Step 7: grün** `npx vitest run scripts/uhr-regel.test.ts src/lib/server/sitzung src/lib/server/anlass src/lib/server/turnier src/lib/server/login src/lib/server/routen.test.ts`, `npx eslint .`, `npm run check` → PASS.
- [ ] **Step 8: Mutation von Hand** `const t = new Date();` in `src/lib/server/fantasy/wertung.ts` → `npx eslint` meldet `UHR_MELDUNG`; zurücknehmen.
- [ ] **Step 9: Commit** `refactor: eine Uhr aus dienste.ts, ESLint-Regel gegen weitere (#118)`

### Task 4: Verschieben im Einzel nur für aktive Spieler — Verhalten

**Files:**
- Modify: `src/lib/server/cm/verwaltung.ts:~285-310` (`verschiebe`: `mitglied.status !== 'aktiv'` → `'nicht-gefunden'`, wie `verschiebeDoppel` in `cm/verwaltung-doppel.ts`)
- Modify: `src/lib/server/cm/verwaltung.db.test.ts` (neuer Test; FR-04-Test)
- Modify: `src/lib/cm/Anmeldungsliste.svelte` (Sperre wie `verschiebenGesperrt` in `DoppelListe.svelte`, gleiche Erklärung; die Zeile kennt `mitgliedStatus`)
- Modify: `docs/fachmodell.md` (bzw. die Datei mit FR-46): Regel für Einzel und Doppel

- [ ] **Step 1: DB-Test** «Verschieben im Einzel: nicht aktiver Spieler → nicht-gefunden, Anmeldung bleibt in der Kategorie» (Status `ausgetreten` und `geloescht` je einmal). FR-04-Test «CM-Aktionen an einer Anmeldung eines gelöschten Mitglieds schreiben keinen Verlauf»: für Verschieben `nicht-gefunden` erwarten, kein Verlauf. `npx vitest run src/lib/server/cm/verwaltung.db.test.ts` → FAIL.
- [ ] **Step 2: Server umsetzen** → PASS.
- [ ] **Step 3: Oberfläche (Test Pflicht, vorher rot)** Die Sperre im Doppel ist die reine Funktion `verschiebenGesperrt` in `src/lib/verwaltung/turnier-anzeige.ts` (Test `turnier-anzeige.test.ts:~196`). `Anmeldungsliste.svelte` nutzt dieselbe Funktion mit dem einen Spieler. Nachweis der Oberfläche: E2E in `tests/e2e/cm-verwaltung.test.ts` (analog `tests/e2e/cm-doppel-verwaltung.test.ts`, falls es dort einen Fall der Sperre gibt): Einzel-Anmeldung eines nicht aktiven Spielers → «Verschieben» gesperrt/nicht angeboten, mit Erklärung. Erst rot (im Hintergrund laufen lassen), dann Sperre einbauen → grün.
- [ ] **Step 4: FR-46** nachführen; `npx eslint` und `npm run check` → grün.
- [ ] **Step 5: Commit** `fix: Verschieben im Einzel nur für aktive Spieler (#118)`

### Task 5: CM – Grenze und Wildcard-Filter vom Server

**Files:**
- Modify: `src/routes/clubmeisterschaft/[id]/+page.svelte` (4 feste «3» → `cm.grenze`; `wildcardSichtbar` entfällt, `cm.wildcard` direkt), `src/routes/clubmeisterschaft/[id]/doppel/[kid]/+page.svelte` bzw. die Doppel-Seite mit der festen «3» (1 Stelle)
- Modify: `src/lib/cm/api.ts:~36-50` (Filter nach Anmeldeschluss entfernen, falls er dort doppelt ist)
- Modify: `src/lib/server/cm/…` `ladeCmAnsicht` (Datei per `grep -rn "export async function ladeCmAnsicht" src/lib/server`): ist der Status, den die Ansicht als `turnier.status` ausliefert, **nicht** `'offen'` (genau die heutige Bedingung des Clients: `cm.turnier.status === 'offen'` in `[id]/+page.svelte:53-59` und `kategorieZumAnsehen` in `lib/cm/api.ts:~46`), enthält `wildcard` nur Kategorien mit `anmeldungId !== null`; `fuelleNamen` läuft nur über die gelieferten Kategorien. Die Bedingung bleibt wörtlich dieselbe wie heute im Client (nicht «Anmeldeschluss», sondern Status ≠ offen, also auch Vorbereitung/geschlossen)
- Test: DB-/Schnittstellen-Test von `ladeCmAnsicht`

- [ ] **Step 1: Test** «Status nicht offen (Anmeldeschluss vorbei bzw. geschlossen): die CM-Ansicht liefert nur Wildcard-Kategorien mit eigener Anmeldung, ohne Namen der übrigen» und «Status offen: alle». → FAIL.
- [ ] **Step 2: Server umsetzen** → PASS.
- [ ] **Step 3: Oberfläche** auf `cm.grenze` und ungefilterte `cm.wildcard` umstellen. Bestehende E2E der CM-Seite unverändert (Text mit Grenze bleibt «3» im Seed). `npm run check`, `npx eslint` → grün.
- [ ] **Step 4: Commit** `refactor: CM-Grenze und Wildcard-Filter vom Server (#118)`

### Task 6: Verwaltung – Fristen, Zustand vor der Löschung, Briefe vom Server; Fantasy-Grenzen geteilt

**Files:**
- Modify: `src/lib/server/admin/mitglieder.ts` (Typ `mitgliedschaft` um Felder erweitern) und die Schnittstelle, die das Mitglied-Detail liefert (`admin/auskunft.ts` bzw. `admin/schnittstellen.ts`, Weg über `grep -n "mitgliedschaft" src/lib/server/admin/*.ts`)
- Modify: `src/lib/server/admin/mitgliedschaft.ts` (Vorschau-Funktionen mit `FRIST_AUSTRITT`/`BEDENKZEIT`)
- Modify: `src/lib/verwaltung/anzeige.ts:~225-239` (`wiedereintrittBis`, `loeschungAm`, `verschoben` entfernen, soweit nur dafür), `src/lib/verwaltung/Mitgliedschaft.svelte` (`davor` aus `mg.statusVorher`), `src/routes/verwaltung/mitglieder/[id]/+page.svelte:~145-148` (`adresseFehlt`, `briefMoeglich` aus der Antwort), Typen im Abruf-Modul der Verwaltung
- Create: `src/lib/fantasy/grenzen.ts` (importiert nichts): `export const MAX_TEAMS = 6; export const SPIELER_JE_TEAM = 2; export const CAPTAINS = 1;`
- Modify: `src/lib/fantasy/aufstellung.ts` (`MAX_TEAMS` von dort re-exportieren oder importieren), `src/lib/server/fantasy/aufstellung.ts` (`MAX_PLAETZE` = `MAX_TEAMS`, Captain-Prüfung `!== CAPTAINS`), `src/routes/fantasy/mitmachen/+page.svelte:51`, `src/routes/fantasy/regeln/+page.svelte:72`
- Modify: `eslint.config.js` nur falls die Importrichtung den Import `../../fantasy/grenzen.ts` aus `src/lib/server/` verbietet (dann gezielt diese eine Datei erlauben, wie `src/lib/fehler.ts`)

**Interfaces:**
- Produces (Antwort Mitglied-Detail, Feld `mitgliedschaft`): zusätzlich `statusVorher: 'aktiv' | 'ausgetreten' | null`, `wiedereintrittBis: string` (ISO-Datum: heute + `FRIST_AUSTRITT`, Zürcher Kalendertag), `loeschungBei: string` (ISO-Datum: heute + `BEDENKZEIT`); auf Ebene Detail `brief: { moeglich: boolean; adresseFehlt: boolean }` mit **der Regel, die `admin/briefe.ts` beim Ausstellen anwendet** (Auswahl `~100-122`: `mitglied.status = 'aktiv'`, Konto vorhanden, `konto.gesperrt = false`; `adresseFehlt(z)`): diese Bedingung dort als exportierte Funktion herausziehen und im Detail wiederverwenden, nicht kopieren. Weicht sie von der heutigen Seitenregel (`status === 'aktiv' && login.stand !== 'gesperrt'`) ab (z. B. Mitglied ohne Konto), ist das eine Verhaltensänderung: im Bericht nennen, Server-Regel gilt.
- Feldnamen dürfen beim Bau angepasst werden, dann gleich in Server, Abruf-Typ und Seite.

- [ ] **Step 1: Tests** der Schnittstelle (DB-Test des Mitglied-Details). Die Vorschau rechnet über denselben Weg wie die echte Aktion (`spaeterInZuerich` in `admin/mitgliedschaft.ts`). Fälle: `jetzt = 2026-02-28T23:30:00Z` (Zürich: 1.3.) → `wiedereintrittBis` = `2027-03-01`, `loeschungBei` = `2026-03-08`; `jetzt = 2028-02-29T10:00:00Z` → `wiedereintrittBis` wie `spaeterInZuerich` es für den echten Austritt rechnet (heute rechnet der Client 1.3.2029; weicht der Server ab, gilt der Server, im Bericht nennen); die angezeigte Form (`d.m.yyyy`) bleibt gleich; vorgemerkt nach Austritt → `statusVorher = 'ausgetreten'`, vorgemerkt aus aktiv → `'aktiv'`; Mitglied ohne PLZ → `brief.adresseFehlt = true`; gesperrtes Login → `brief.moeglich = false`. → FAIL.
- [ ] **Step 2: Server umsetzen** → PASS.
- [ ] **Step 3: Oberfläche umstellen**; Rückfrage-Texte zeigen dieselben Daten wie vorher (Formatierung mit vorhandenem `datumText`). Bestehende E2E der Mitgliedsseite (Austritt, Löschen, Brief) unverändert grün.
- [ ] **Step 4: Fantasy-Grenzen**: Test in `src/lib/server/fantasy/aufstellung.test.ts` oder `.db.test.ts` bleibt grün; Einheitstest `src/lib/fantasy/aufstellung.test.ts` grün; Text Mitmachen = `` `${MAX_TEAMS} Teams, je ${SPIELER_JE_TEAM} Spieler · ein Captain zählt doppelt · ändern bis zum Stichtag` `` (Wortlaut gleich).
- [ ] **Step 5: grün** `npm run check`, `npx eslint .`, betroffene Vitest-Dateien → PASS.
- [ ] **Step 6: Commit** (zwei Commits): `refactor: Fristen, Zustand vor der Löschung und Briefe vom Server (#118)` und `refactor: Fantasy-Grenzen aus einer geteilten Datei (#118)`

### Task 7: Fantasy in der «Ansicht als …» nur lesen — Verhalten

**Files:**
- Modify: `src/routes/fantasy/+page.svelte` (Aufstellung der offenen Runde), `src/routes/fantasy/mitmachen/+page.svelte`, ggf. `src/lib/fantasy/Platzzeile.svelte` / `PlatzzeileFest.svelte`, die Seite mit dem Link «Mitmachen» in der Karte «Du spielst nicht mit»
- Create/Modify: E2E unter `tests/e2e/` (bestehende Fantasy-Ansicht-Datei suchen: `grep -rln "Ansicht als" tests/e2e`)

**Interfaces:**
- Consumes: `data.ansicht` aus dem Wurzel-Layout (wie `src/routes/interclub/+page.svelte:86` und `src/routes/profil/+page.svelte:46`: `const nurAnsehen = $derived(data.ansicht !== null)`).

- [ ] **Step 1: E2E** (vorher rot): Verwaltung öffnet «Ansicht als …» für ein Mitglied mit Fantasy-Teilnahme und offener Runde → auf `/fantasy`: keine Schaltfläche «Aufstellung speichern»; Tipp auf eine Team-Zeile öffnet kein Auswahlblatt (Dialog/Blatt per Rolle nicht sichtbar); Wegnavigieren ohne Rückfrage. Für ein Mitglied ohne Teilnahme: kein Link/keine Taste «Mitmachen» auf `/fantasy` und `/fantasy/mitmachen`. Elemente über Rolle und Beschriftung; keine festen Wartezeiten; Start mit `startetVomSymbol(page)`, wo die Einstiegsseite nötig ist. Lauf: `npm run e2e -- <datei>` im Hintergrund → FAIL.
- [ ] **Step 2: umsetzen**: In der Ansicht zeigt `/fantasy` die gespeicherte Aufstellung mit `PlatzzeileFest` (oder Platzzeile ohne Tipp-Ziel), keine Speichern-Taste, kein Merker «nicht gespeichert», keine Rückfrage beim Verlassen; «Mitmachen» ausgeblendet.
- [ ] **Step 3: grün** E2E-Datei im Hintergrund → PASS; `npm run check`, `npx eslint` grün.
- [ ] **Step 4: Commit** `fix: TCO Fantasy in der Ansicht als … nur lesen (#118)`

### Task 8: Fantasy-Ränder — Verhalten

**Files:**
- Modify: `src/lib/server/fantasy/schnittstellen.ts:~315-335` (`getFantasyAufstellung`), `src/lib/fantasy/api.ts` (Typ), `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.ts` und `+page.svelte`
- Modify: `scripts/fantasy-spieler.ts` (am Ende `legeSchluesselAn(db)` nach erfolgreichem Setzen der Vorgabe), Test `scripts/fantasy-spieler*.test.ts` bzw. neuer DB-Test
- Modify: `src/lib/server/fantasy/melden.ts:~179-190` (`mitEigener` nur Zeilen der Runde mit `uebernommenAus IS NULL` und mindestens einem Platz), `src/lib/server/fantasy/melden.db.test.ts`

**Interfaces:**
- Produces: `getFantasyAufstellung` antwortet für die **eigene** Teilnahme ohne gültige Aufstellung der Runde mit `200` und `{ keine: true, runde: number }` (statt `nicht-gefunden`); das Abruf-Modul liefert dafür `{ art: 'ok', daten: { keine: true, … } }` oder eine eigene Variante — Typ in `src/lib/fantasy/api.ts` als Union `AufstellungDetail | { keine: true; runde: number }`. `+page.ts` setzt dann `eigene = true`, `aufstellung = null`, `keine = true`. Fremde Teilnahme: unverändert `nicht-gefunden`. (Form beim Bau anpassbar; Fehlerantwort nur mit Zusatzangabe nach `fehler.ts`.)

- [ ] **Step 1: Schnittstellen-Test** (`fantasy/schnittstellen.db.test.ts`): eigene Teilnahme, Runde ohne gültige Aufstellung (später Beitritt) → 200 mit `keine: true`; fremde Teilnahme, Runde ohne Aufstellung, nach Stichtag, Rangliste voll → `nicht-gefunden`; fremde vor dem Stichtag → `nicht-gefunden`. → FAIL.
- [ ] **Step 2: umsetzen** Server + Abruf-Typ + `+page.ts` + Seite: eigene Reiter, Zurück «‹ Aufstellung», Text «Für Runde N hast du keine Aufstellung.» (Reiter-Regel wie Entscheid 4 in `docs/superpowers/specs/2026-12-11-fantasy-raender-abfragen-design.md`). → PASS. Falls es einen E2E der Aufstellungsseite gibt: einen Fall «eigene Runde ohne Aufstellung» ergänzen.
- [ ] **Step 3: Handliste-Test**: Spieler ohne TCO-Einsatz in Saison und Vorsaison, Skript setzt Vorgabe → danach hat er einen Fantasy-Schlüssel. → FAIL; `legeSchluesselAn(db)` am Ende von `fantasySpieler` (nur im Erfolgsfall) → PASS.
- [ ] **Step 4: Erinnerungs-Test**: offene Runde, Teilnahme A mit leerer Zeile, B mit übernommener Zeile (`uebernommenAus` gesetzt), C mit eigenen Plätzen → Erinnerung an A und B, nicht an C. → FAIL; Abfrage anpassen → PASS.
- [ ] **Step 5: grün** `npx vitest run src/lib/server/fantasy scripts/fantasy-spieler*.test.ts`, `npm run check`, `npx eslint` → PASS.
- [ ] **Step 6: Commits** je Rand: `fix: eigene Fantasy-Runde ohne Aufstellung bleibt bei den eigenen Reitern (#118)`, `fix: Handliste legt Fantasy-Schlüssel gleich an (#118)`, `fix: Fantasy-Erinnerung zählt nur eigene Aufstellungen (#118)`

### Task 9: Doku, Eintrag, Gesamtprüfung

**Files:**
- Modify: `CLAUDE.md` (Server-Bauregeln: Uhr-Satz «Die Zeit kommt über die Dienste (`jetzt`), nie direkt aus `new Date()`; ESLint setzt das unter `src/lib/server/` und im Hook durch, ausser `dienste.ts`»; Log-Satz «Logs enthalten nur feste Texte …; ESLint setzt das durch, Ausnahmen nur `status.ts` (Fehlercode) und Anzahlen im Löschlauf»; Satz «Schnittstellen-Dateien importieren weder `db/schema` noch `drizzle-orm`» — nur wo Wortlaut sich ändert, knapp)
- Modify: `docs/refactoring-analyse.md` (Lesart der Uhr-Regel überholt), `docs/arc42.md:95` (`/api/sitzung` geht jetzt über `dienste.ts`), `docs/versionen.md` (Eintrag unter «Unveröffentlicht»)

- [ ] **Step 1: Doku nachführen.** Eintrag «Unveröffentlicht» (1–3 Zeilen, Sicht der Nutzerin): «Verschieben im Einzel nur noch für aktive Spieler; TCO Fantasy in der Ansicht als … nur zum Lesen; eigene Fantasy-Runde ohne Aufstellung bleibt bei den eigenen Reitern, Erinnerung vor dem Stichtag genauer (#118).»
- [ ] **Step 2: `make docs`** → grün. Commit `docs: Bauregeln und Uhr nachgeführt (#118)`.
- [ ] **Step 3: `make check`** auf dem committeten Stand, im Hintergrund → grün (merkt sich den Stand).
- [ ] **Step 4: `npm run e2e`** im Hintergrund (falls `make check` es nicht schon einschliesst) → grün.
- [ ] **Step 5 (Orchestrator):** CI auf dem Branch (`gh workflow run check.yml --ref refactor/issue-118`, neue E2E zu Navigation), Agent `merge-reviewer`, Seiteninfo der geänderten Verwaltungsseiten prüfen (Mitglied-Detail, CM-Anmeldungsliste) und neuen Text dem PL zeigen, Fantasy-Ankündigung-PDF neu erzeugen (Quelle `intern/fantasy/`).
