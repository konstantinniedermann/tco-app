# CM-Verwaltung «Zu erledigen» und «Nicht mehr dabei» — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Turnierseite der Verwaltung sammelt die offenen Punkte des CM-Admins, und jede Kategorie zeigt, wer nicht mehr dabei ist (#110).

**Architecture:** Teil 1 rechnet die Punkte im Server-Modul `cm` (`pendenzen.ts`). `turnier/turniere.ts` hängt sie an die bestehenden Antworten von Turnierseite (`zuErledigen: Pendenz[] | null`) und Turnierliste (`zuErledigen: number | null`); es gibt keine neue Schnittstelle. Teil 2 bekommt eine eigene lesende Schnittstelle `GET /api/admin/kategorien/[id]/nicht-mehr-dabei` mit einer Fachfunktion in `cm/nicht-mehr-dabei.ts`. Die Oberfläche nutzt nur bestehende Bausteine: Karte, Kachel als Kartenteil, Aufklappbereich, Tabelle, Plakette.

**Tech Stack:** SvelteKit 2 / Svelte 5, TypeScript, Drizzle ORM auf PostgreSQL, Vitest (DB-Tests gegen die echte Test-DB), Playwright (E2E über `make e2e`).

**Spec:** `docs/superpowers/specs/2026-12-09-cm-zu-erledigen-design.md`

## Global Constraints

- Alle Bauregeln aus `CLAUDE.md` gelten, vor allem diese:
  - Vor Svelte-Code die Doku über den Svelte-MCP-Server holen.
  - Eine Route ruft genau eine Schnittstellen-Funktion auf.
  - Rechte nur über `liest`.
  - Fachfunktionen ohne HTTP, Zeit nur über `jetzt(d)` bzw. hineingereichtes `jetzt`.
  - Kein `<style>` in Bausteinen, keine neuen Tokens.
  - `fetch` nur über die Abruf-Module.
- Jede Verhaltensänderung beginnt mit einem roten Test. Kein Test liest Quelltext, keine Schnappschüsse.
- Keine neuen Abhängigkeiten, keine Migration (alle Daten sind da).
- Dateien einzeln stagen, Commit-Präfixe `feat:`/`test:`/`docs:`, Endung jeder Nachricht:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01PepCy8L4A9WVcHAVzckbwR`.
- Keine echten Namen: Testdaten erfunden («Muster», «Beispiel», «Probe…»).
- Texte (wörtlich):
  - Kartentitel «Zu erledigen», Plakette «{n} offen», leer «Nichts zu erledigen.»
  - Arten «Wildcard-Antrag», «sucht Partner», «Anfrage an {Name}», «Klassierung fehlt», bei Hinweisen der Text von `mitgliedVermerk`
  - Spalte der Turnierliste «Zu erledigen»
  - Klappe «Nicht mehr dabei», Spalten «Name», «angemeldet am», «zurückgezogen am», Plakette «abgelehnt»
- «Laufendes oder künftiges Turnier» heisst `kontaktSichtbar(turnierjahr, jetzt)` aus `src/lib/server/cm/verwaltung.ts`.
- Svelte-Arbeit im Worktree `/Users/KN/CAS/projekte/tco-app/.claude/worktrees/issue-110`. Nie zwei `make check`/`make e2e`/`npm run build` gleichzeitig; E2E im Hintergrund.

## Review Focus

1. **Doppel-Zusammenlegen und Partnerwechsel.** Wer danach weiterspielt, darf nicht unter «Nicht mehr dabei» stehen. Der Test steht in Task 3.
2. **Wiederanmeldung nach Abmeldung oder Ablehnung.** Die Person ist dabei und erscheint nicht. Eine neue Wildcard nach einer Ablehnung ist ein neuer «Wildcard-Antrag» in der Karte. Test in Task 3 und Task 2.
3. **Vergangenes Turnier.** Die Karte fehlt und die Spalte bleibt leer, auch wenn dort noch eine Anmeldung *beantragt* ist. Test in Task 2.
4. **Kontaktdaten in der neuen Antwort.** `nicht-mehr-dabei` liefert nie `email`, `telefon` oder `kommentar`, auch nicht vor dem 1.1. nach dem Turnierjahr. Test in Task 3.
5. **Sprung landet unter dem klebenden Seitenkopf.** Nach dem Tipp auf eine Kachel ist die Zielzeile sichtbar und nicht verdeckt. Test im E2E von Task 6, auf dem Projekt `desktop`.

---

### Task 1: Datenschutz und Rechte nachführen (Doku zuerst)

**Files:**
- Modify: `docs/datenschutz.md`, Zeile «CM-Admin» der Rollentabelle (~Z. 76) und Änderungsliste (~Z. 290)
- Modify: `docs/rollen-und-rechte.md`, Matrix zu den CM-Anmeldungen (~Z. 106)
- Read: `docs/datenschutzerklaerung.md`

- [ ] **Step 1:** Die Zeile CM-Admin in `docs/datenschutz.md` ergänzen: «zurückgezogene und abgelehnte Anmeldungen der Kategorien (Name, angemeldet am, zurückgezogen am; ohne Kontaktdaten und Kommentar), damit er sieht, wer nicht mehr dabei ist».
- [ ] **Step 2:** Einen Änderungseintrag mit Datum `09.12.2026` oben in die Änderungsliste setzen, mit «Entscheid Projektleiter», «keine neuen Daten, keine längere Aufbewahrung» und `#110`.
- [ ] **Step 3:** `docs/datenschutzerklaerung.md` lesen. Deckt der Zweck «Organisation der Clubmeisterschaft» die Sicht ab, bleibt sie unverändert, und der Änderungseintrag sagt «Datenschutzerklärung bleibt richtig». Sonst den Satz ergänzen und das im Bericht nennen.
- [ ] **Step 4:** In `docs/rollen-und-rechte.md` die Matrix um eine Zeile «Nicht mehr dabei (zurückgezogen, abgelehnt)» ergänzen, im Stil der Wildcard-Zeile. Lesen dürfen CM-Admin und MyTCO-Admin, die übrigen Rollen nichts.
- [ ] **Step 5:** `make annahmen` bzw. den Pre-Commit-Doku-Check laufen lassen, dann committen: `docs: Sicht des CM-Admins auf zurückgezogene Anmeldungen im Datenschutzkonzept (#110)`.

### Task 2: Server — offene Punkte eines Turniers

**Files:**
- Create: `src/lib/server/cm/pendenzen.ts`
- Create: `src/lib/server/cm/pendenzen.db.test.ts`
- Modify: `tests/hilfen/turnierjahre.ts` (Bereich `'src/lib/server/cm/pendenzen.db.test.ts': [9900, 9929]`)
- Modify: `src/lib/server/turnier/turniere.ts` (`TurnierZeile`, `TurnierDetail`, `listeTurniere`, `ladeTurnier`)
- Modify: `src/lib/server/turnier/turniere.db.test.ts` (Feld in Liste und Detail)

**Interfaces:**
- Produces (in `pendenzen.ts`):
  ```ts
  export type PendenzArt = 'wildcard' | 'sucht-partner' | 'anfrage' | 'klassierung-fehlt' | 'mitgliedstatus';
  export type Pendenz = {
    art: PendenzArt;
    kategorieId: number;
    kategorie: string;              // Name der Kategorie
    name: Namensteile;              // betroffener Spieler / Suchender / Anfragender
    an: Namensteile | null;         // nur bei 'anfrage': der Angefragte
    mitgliedStatus: MitgliedStatus; // für die Plakette bei 'mitgliedstatus'
    ziel: string;                   // id der Zeile in der Kategorie: 'anmeldung-{id}' | 'paar-{id}' | 'suchend-{id}' | 'anfrage-von-{id}'
    zaehlt: boolean;                // false nur bei 'mitgliedstatus'
  };
  export async function ladePendenzen(db: DbOderTx, turnierId: number, turnierjahr: number, jetzt: Date): Promise<Pendenz[] | null>; // null = vergangenes Turnier
  ```
- Produces (in `turniere.ts`): `TurnierZeile.zuErledigen: number | null` (Zahl der Punkte mit `zaehlt`), `TurnierDetail.zuErledigen: Pendenz[] | null`.

Regeln, die die Tests festhalten (aus der Spec):
- Nur aktive Kategorien.
- Aktiv heisst Anmeldestatus *bestätigt* oder *beantragt* (`istAktiv` aus `anmeldungen.ts`).
- `ziel` je nach Art:
  - Einzel-Anmeldung: `anmeldung-{anmeldungId}`
  - Doppel-Paar: `paar-{id}`
  - Doppel-Suchender: `suchend-{id}`
  - Anfrage: `anfrage-von-{anfrageId}`
- Bei `mitgliedstatus` zählen die Status `ausgetreten`, `vorgemerkt` und `geloescht`.
- Sortierung:
  1. zählende vor nicht zählenden Punkten
  2. nach Art, in der Reihenfolge des Typs
  3. nach Kategorie-Id
  4. nach Nachname, dann Vorname (`Intl.Collator('de-CH')`)

- [ ] **Step 1: Bereich in `tests/hilfen/turnierjahre.ts` eintragen und failing Tests schreiben** in `pendenzen.db.test.ts`. Das Setup übernimmt das Muster von `verwaltung.db.test.ts`: `turnier()` und `spieler()`, `jetztIn(jahr)` = 1. Mai. Tests:
  - `'Wildcard-Antrag: beantragte Einzel-Anmeldung zählt, mit Sprungziel der Zeile'`: nach `beantrageWildcard` ist `[expect.objectContaining({ art: 'wildcard', ziel: \`anmeldung-${id}\`, zaehlt: true, an: null })]`.
  - `'Entschiedene Wildcard verschwindet, eine neue nach Ablehnung erscheint wieder'`: Ablauf mit `entscheide(…, false)`, dann neuer Antrag. Die Liste hat genau eine `wildcard`.
  - `'Doppel: Suchender und offene Anfrage'`: Ein Spieler meldet sich allein an (`meldeAn` in der Doppel-Kategorie, `art: 'doppel'`), ein anderer stellt eine Anfrage (`stelleAnfrage`). Erwartet werden `sucht-partner` mit `suchend-{id}` und `anfrage` mit `anfrage-von-{id}` und `an` = Name des Angefragten.
  - `'Klassierung fehlt in Einzel und Doppel-Paar'`: Spieler mit `klassierung: null`, von Hand angemeldet (`meldeVonHandAn(…, trotzdem: true)` bzw. `meldeDoppelVonHandAn`). Erwartet wird `klassierung-fehlt` mit `anmeldung-{id}` bzw. `paar-{id}`.
  - `'Ausgetreten nach Anmeldeschluss: Hinweis, zählt nicht'`: Anmeldung, danach `mitglied.status = 'ausgetreten'` per Update. Erwartet `{ art: 'mitgliedstatus', zaehlt: false, mitgliedStatus: 'ausgetreten' }`.
  - `'Abgesagte Kategorie zählt nicht'`: Nach `sageKategorieAb` ist die Liste ohne diese Kategorie.
  - `'Vergangenes Turnier: null'`: `ladePendenzen(db, t.id, t.jahr, new Date(\`${t.jahr + 1}-02-01T10:00:00Z\`))` gibt `null`, obwohl ein Antrag *beantragt* ist.
  - `'Reihenfolge: zählende nach Art, Hinweise zuletzt'`: Erwartet die Arten in der Reihenfolge `['wildcard', 'klassierung-fehlt', 'mitgliedstatus']`.
- [ ] **Step 2:** `npx vitest run src/lib/server/cm/pendenzen.db.test.ts` (bzw. der Projekt-Befehl für DB-Tests aus `make help`). Erwartet: FAIL, Modul fehlt.
- [ ] **Step 3: `ladePendenzen` implementieren.** Eine Abfrage für die aktiven Anmeldungen samt Spielern des Turniers, gruppiert nach Anmeldung, wie `ladeDoppel`. Dazu eine Abfrage für die `partnerAnfrage` in den aktiven Doppel-Kategorien. Ohne Kontaktdaten. Am Anfang `if (!kontaktSichtbar(turnierjahr, jetzt)) return null;`.
- [ ] **Step 4:** Test laufen lassen. Erwartet: PASS.
- [ ] **Step 5: In `turniere.db.test.ts` failing Tests ergänzen:**
  - `listeTurniere` liefert für ein Turnier mit einem Antrag und einem ausgetretenen Spieler `zuErledigen: 1`.
  - Ein Turnier ohne Punkte liefert `0`, ein vergangenes `null` (über `jetzt`).
  - `ladeTurnier` liefert `zuErledigen` als Liste.
- [ ] **Step 6:** In `turniere.ts` die Felder ergänzen. `listeTurniere` ruft `ladePendenzen` je Turnier auf, weil es nur ein Turnier pro Jahr gibt. Typen von `TurnierListe` und `TurnierAnsicht` in `src/lib/verwaltung/turnier-api.ts` folgen von selbst über `Json<…>`.
- [ ] **Step 7:** Beide Testdateien und `npx tsc --noEmit -p .` bzw. `npm run check` laufen lassen. Erwartet: PASS. Bestehende Tests, die `TurnierZeile` mit `toEqual` vergleichen, gezielt um das Feld ergänzen.
- [ ] **Step 8:** Commit `feat: offene Punkte der CM-Anmeldung je Turnier für die Verwaltung (#110)`.

### Task 3: Server — «Nicht mehr dabei» einer Kategorie

**Files:**
- Create: `src/lib/server/cm/nicht-mehr-dabei.ts`
- Create: `src/lib/server/cm/nicht-mehr-dabei.db.test.ts`
- Modify: `tests/hilfen/turnierjahre.ts` (`'src/lib/server/cm/nicht-mehr-dabei.db.test.ts': [9930, 9959]`)
- Modify: `src/lib/server/cm/verwaltung-schnittstellen.ts` (`getNichtMehrDabei`, Eintrag in `CM_ADMIN_SCHNITTSTELLEN`)
- Create: `src/routes/api/admin/kategorien/[id]/nicht-mehr-dabei/+server.ts`
- Modify: `src/lib/server/routen.test.ts` (Eintrag `'/api/admin/kategorien/[id]/nicht-mehr-dabei': { GET: [getNichtMehrDabei, 'mitteilungAdmin'] }`)
- Modify: `src/lib/server/admin/rechte-matrix.db.test.ts` (Name in der Liste «Bereich cm», Zahl im Testtitel +1; in «MyTCO-Admin liest» einen Aufruf ergänzen, Länge +1)
- Modify: `src/lib/server/cm/verwaltung-schnittstellen.db.test.ts` (Antwort 200, 404 für unbekannte Kategorie)
- Modify: `src/lib/verwaltung/turnier-api.ts` (`ladeNichtMehrDabei`, Typ `NichtMehrDabei`)

**Interfaces:**
- Produces:
  ```ts
  export type NichtMehrDabeiZeile = {
    mitgliedId: number;
    name: Namensteile;
    mitgliedStatus: MitgliedStatus;
    angemeldetAm: Date;     // früheste geschlossene Anmeldung der Person in der Kategorie
    zurueckgezogenAm: Date; // späteste geschlossene (geaendertAm)
    abgelehnt: boolean;     // späteste geschlossene ist 'abgelehnt'
  };
  export async function ladeNichtMehrDabei(db: DbOderTx, kategorieId: number): Promise<NichtMehrDabeiZeile[] | null>; // null = keine Kategorie
  export function getNichtMehrDabei(d: AdminDienste, e: AdminEreignis): Promise<Response>; // liest(d, e, 'cm', …), 404 nichtGefunden()
  // turnier-api.ts
  export type NichtMehrDabei = Json<NichtMehrDabeiZeile>[];
  export const ladeNichtMehrDabei = (kategorieId: number, holen: Holen = fetch) => lese<NichtMehrDabei>(`${ADMIN}/kategorien/${kategorieId}/nicht-mehr-dabei`, holen);
  ```
- Regel: Eine Person steht in der Liste, wenn sie in der Kategorie eine Anmeldung *zurückgezogen* oder *abgelehnt* hat und keine aktive. Sortiert nach `zurueckgezogenAm` absteigend, bei Gleichstand nach Name.

- [ ] **Step 1: Bereich eintragen, failing Tests schreiben** in `nicht-mehr-dabei.db.test.ts`:
  - `'Abgemeldet: Person mit beiden Daten'`: `meldeAn` am 1. Mai, `meldeAb` am 3. Mai. Erwartet `angemeldetAm` = 1. Mai, `zurueckgezogenAm` = 3. Mai, `abgelehnt: false`.
  - `'Abgelehnte Wildcard: abgelehnt true'`.
  - `'Wieder angemeldet: erscheint nicht'`: abmelden, dann erneut `meldeAn`.
  - `'Doppel zusammengelegt: beide spielen, keiner erscheint'`: zwei Suchende, `legeZusammen`.
  - `'Partner geändert: nur der Ersetzte erscheint'`: Paar A/B, `aenderePartner` auf A/C. Erwartet ist nur B.
  - `'Verschoben: erscheint in der alten Kategorie nicht'`: `verschiebe` in eine zweite Kategorie.
  - `'Mehrere Abmeldungen: früheste Anmeldung, späteste Abmeldung'`.
  - `'Keine Kontaktdaten und kein Kommentar'`: `Object.keys(zeile).sort()` ist genau `['abgelehnt', 'angemeldetAm', 'mitgliedId', 'mitgliedStatus', 'name', 'zurueckgezogenAm']`.
  - `'Unbekannte Kategorie: null'`.
- [ ] **Step 2:** Tests laufen lassen. Erwartet: FAIL, Modul fehlt.
- [ ] **Step 3: `ladeNichtMehrDabei` implementieren.** Alle Anmeldungen der Kategorie samt Spielern holen, nach `mitgliedId` gruppieren und Personen mit aktiver Anmeldung verwerfen. Den Namen über `namensSpalten` lesen.
- [ ] **Step 4:** Tests laufen lassen. Erwartet: PASS.
- [ ] **Step 5: Failing Tests für die Schnittstelle schreiben.**
  - In `verwaltung-schnittstellen.db.test.ts`: Der CM-Admin bekommt 200 mit der Liste, eine unbekannte Id gibt 404.
  - In `routen.test.ts`: der Eintrag.
  - In `rechte-matrix.db.test.ts`: Der Mitglieder-Admin bekommt 403 `kein-admin`, der MyTCO-Admin 200.
- [ ] **Step 6:** `getNichtMehrDabei`, die Route (`export const GET: RequestHandler = (e) => getNichtMehrDabei(holeMitteilungAdminDienste(), e);`), den Listeneintrag und den Abruf `ladeNichtMehrDabei` in `turnier-api.ts` anlegen. Dazu einen Unit-Test in `turnier-api.test.ts` im Muster von `ladeDoppel`.
- [ ] **Step 7:** Alle berührten Testdateien und `npm run lint` laufen lassen (die Importrichtung prüft ESLint). Erwartet: PASS.
- [ ] **Step 8:** Commit `feat: Schnittstelle «Nicht mehr dabei» je Kategorie (#110)`.

### Task 4: Oberfläche — Karte «Zu erledigen» und Spalte der Turnierliste

**Files:**
- Modify: `src/lib/verwaltung/turnier-anzeige.ts` (`pendenzText`, `zuErledigenText`)
- Modify: `src/lib/verwaltung/turnier-anzeige.test.ts`
- Modify: `src/routes/verwaltung/turniere/[id]/+page.svelte` (Karte vor «Nachrichten»)
- Modify: `src/routes/verwaltung/turniere/+page.svelte` (Spalte «Zu erledigen»)
- Possibly modify: `src/lib/design/*.css` und `docs/ui-leitbild.md` (nur wenn `scroll-margin-top` für Ziele mit `id` in Tabellen fehlt; erst Leitbild, dann CSS)

**Interfaces:**
- Consumes: `TurnierAnsicht['zuErledigen']` (`Json<Pendenz>[] | null`), `TurnierListe[number]['zuErledigen']`.
- Produces (in `turnier-anzeige.ts`):
  ```ts
  export function pendenzText(p: Pick<Json<Pendenz>, 'art' | 'an' | 'mitgliedStatus'>): string; // 'Wildcard-Antrag' | 'sucht Partner' | 'Anfrage an Vorname Nachname' | 'Klassierung fehlt' | Text von mitgliedVermerk
  export function zuErledigenText(n: number): string; // '1 offen' | '3 offen'
  ```

- [ ] **Step 1: Failing Unit-Tests** in `turnier-anzeige.test.ts`, für jede Art von `pendenzText`. Bei `anfrage` steht der Name in der Form `nameText(…, 'vorname-zuerst')`, bei `mitgliedstatus`/`vorgemerkt` der Text «wird gelöscht».
- [ ] **Step 2:** Test laufen lassen (FAIL), dann die Funktionen implementieren und den Test erneut laufen lassen (PASS).
- [ ] **Step 3: Svelte-Doku holen** (MCP `svelte`, Abschnitte zu `{#each}` und `$derived`).
- [ ] **Step 4: Karte bauen.** Sie steht vor `<h2>Nachrichten</h2>` als eigener Abschnitt `<h2>Zu erledigen</h2>` mit `.karte` und erscheint nur, wenn `detail.zuErledigen !== null`.
  - Kopf: `.karte-kopf` mit Plakette `zuErledigenText(n)`, nur wenn n > 0.
  - Je Punkt eine `a.kachel.karte-teil`. Das Ziel ist `resolve('/verwaltung/turniere/[id]/kategorien/[kid]', …)` mit `#${p.ziel}`. Text: `{kategorie} · {Name nachname-zuerst} · {pendenzText}`, bei Hinweisen die Plakette `mitgliedVermerk` statt Text.
  - Gibt es keinen Punkt: `<p>Nichts zu erledigen.</p>`.
  - `svelte-autofixer` laufen lassen.
- [ ] **Step 5: Spalte «Zu erledigen» in die Turnierliste**, nach «Offen». Die Zelle zeigt die Zahl, bei `0` oder `null` bleibt sie leer.
- [ ] **Step 6: Sprungziel prüfen.** Landet eine Zeile mit `id` beim Sprung unter dem klebenden Seitenkopf, fehlt `scroll-margin-top`. Dann zuerst eine Zeile im Leitbild (Abschnitt Tabelle) und danach die Regel in der CSS-Datei des Bausteins `tabelle`. Belegt wird das im E2E von Task 6.
- [ ] **Step 7:** `npm run check` und `npm run lint` laufen lassen. Erwartet: ohne Fehler.
- [ ] **Step 8:** Commit `feat: Karte «Zu erledigen» auf der Turnierseite und Zahl in der Turnierliste (#110)`.

### Task 5: Oberfläche — Klappe «Nicht mehr dabei» in der Kategorie

**Files:**
- Create: `src/lib/verwaltung/NichtMehrDabei.svelte`
- Modify: `src/routes/verwaltung/turniere/[id]/kategorien/[kid]/+page.ts` (lädt `ladeNichtMehrDabei` parallel mit)
- Modify: `src/routes/verwaltung/turniere/[id]/kategorien/[kid]/+page.svelte` (Baustein unter der Liste, für Einzel und Doppel)
- Modify: `src/lib/verwaltung/turnier-anzeige.ts` (+ Test), nur wenn ein Datumsformat fehlt (`datumKurz` wiederverwenden)

**Interfaces:**
- Consumes: `ladeNichtMehrDabei`, `NichtMehrDabei` aus Task 3.
- Produces: `NichtMehrDabei.svelte` mit Prop `zeilen: NichtMehrDabei | null`. Bei `null` oder leer rendert er nichts.

- [ ] **Step 1:** Svelte-Doku holen (MCP: `<details>`, Props mit `$props`).
- [ ] **Step 2: Baustein bauen.** Ein `details.karte.klappe` mit `summary.klappe-titel` «Nicht mehr dabei» und leise der Anzahl rechts. Darin `.tabelle` mit `<th>` «Name», «angemeldet am», «zurückgezogen am». Der Name steht als `<Name … form="nachname-zuerst" />`, dazu `mitgliedVermerk` und die Plakette «abgelehnt» (`plakette-gesperrt`, wie bei «abgesagt»). Gemerkt wird der Zustand nicht, die Klappe startet zugeklappt. `svelte-autofixer` laufen lassen.
- [ ] **Step 3:** In `+page.ts` laden. Lädt die Liste nicht, ist der Wert `null`, und der Baustein bleibt weg (Nachschlagbares, kein Fehlertext). In `+page.svelte` den Baustein unter `Anmeldungsliste` bzw. `DoppelListe` setzen.
- [ ] **Step 4:** `npm run check` und `npm run lint` laufen lassen.
- [ ] **Step 5:** Commit `feat: Klappe «Nicht mehr dabei» in der Kategorie der Verwaltung (#110)`.

### Task 6: E2E, Fachmodell, Leitbild, Versionen

**Files:**
- Modify: `tests/e2e/cm-verwaltung.test.ts` (neuer Test)
- Modify: `docs/fachmodell.md` (neue FR-NN: nächste freie Nummer, vor dem Merge gegen `dev` prüfen)
- Modify: `docs/ui-leitbild.md` (Beispiele bei Kachel/Aufklappbereich ergänzen, falls passend)
- Modify: `docs/versionen.md` (Eintrag unter «Unveröffentlicht»)
- Modify: `docs/superpowers/specs/2026-12-09-cm-zu-erledigen-design.md` (Satz zur Seiteninfo: Die Turnierseiten haben keine; entfällt)

- [ ] **Step 1: Failing E2E** `'#110: Zu erledigen führt zum Wildcard-Antrag, Nicht mehr dabei zeigt die Abmeldung'`, auf `desktop`.
  - **Aufbau:** `legeOffenesTurnierAn(KATEGORIEN)`, ein Mitglied mit `beantrageWildcardDirekt`, ein zweites mit `meldeZurCmAn` und danach abgemeldet. Für das Abmelden fehlt eine Hilfe; `meldeAbDirekt` in `tests/e2e/hilfen/turnier.ts` ergänzen, über `meldeAb` aus `anmeldungen.ts`.
  - **Als CM-Admin** (`legeCmMitBriefCodeAn`):
    1. In der Turnierliste steht in der Zeile des Turniers die Zahl `1` in der Spalte «Zu erledigen».
    2. Auf der Turnierseite nennt die Karte «Zu erledigen» den Antrag. Ein Klick auf den Link landet in der Kategorie, die Zeile des Antragstellers ist im Viewport und nicht vom Seitenkopf verdeckt (Muster aus `'PC: Ein Fokussprung landet nicht unter dem klebenden Seitenkopf'`).
    3. `klappeAuf(page, 'Nicht mehr dabei')` zeigt das abgemeldete Mitglied.
  - `pruefeBildschirm` für Turnierseite und Klappe.
- [ ] **Step 2:** Lauf im Hintergrund: `make e2e` mit Filter auf den Test (Befehl aus `make help`). Erwartet: grün; war er vor Task 4/5 rot, ist das über den Verlauf belegt.
- [ ] **Step 3:** Doku nachführen:
  - Fachmodell: eine FR für beide Teile, mit Verweis auf A-ANMELDUNG-06 und A-ANMELDUNG-10, Status «umgesetzt».
  - Leitbild: Beispiele.
  - Versionen: «Die Turnierseite der Verwaltung zeigt, was in der CM-Anmeldung zu erledigen ist; jede Kategorie zeigt, wer nicht mehr dabei ist (#110).»
  - Spec: Satz zur Seiteninfo korrigieren.
- [ ] **Step 4:** Commit `test: E2E für «Zu erledigen» und «Nicht mehr dabei» (#110)` und `docs: Fachmodell, Leitbild und Versionen zu #110`.
- [ ] **Step 5:** Screenshots der Turnierseite und der Klappe (erfundene Daten) in den Bericht für den Projektleiter.
