# Essen ja/nein bei Anlässen — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ein Anlass kann «mit Essen» sein; wer dann «Ich komme» wählt, sagt Essen ja/nein; die Verwaltung sieht Antwort und Zahl.

**Architecture:** Zwei neue Spalten (`anlass.mit_essen`, `anlass_anmeldung.essen`) mit einer neuen Migration. Die Fachfunktionen in `src/lib/server/anlass/` prüfen und speichern, die Schnittstellen reichen ein neues Feld `essen` durch, die Seiten zeigen Frage, Spalte und Kennzahl.

**Tech Stack:** SvelteKit 5, Drizzle/Postgres, Vitest (DB-Tests gegen echte DB), Playwright (`make e2e`).

**Spec:** `docs/superpowers/specs/2026-12-06-anlass-essen-design.md`

## Global Constraints

- CLAUDE.md gilt: TDD (Test vorher rot), Fehlerform `{ fehler, felder? }`, Zeit über `jetzt`, Stile nur unter `src/lib/design/`, Svelte-Doku über den Svelte-MCP-Server.
- Migration nur hinzufügend; `npm run db:generate`, nie eine eingespielte Migration neu erzeugen.
- Leitbild vor Code: neue Verwendungen (Häkchen «Mit Essen danach», Spalte, Kennzahl *essen mit*) zuerst in `docs/ui-leitbild.md`.
- Datenschutz vor Code: `docs/datenschutz.md` und `docs/datenschutzerklaerung.md` nennen «Essen ja/nein» zuerst.
- Keine Ernährungs- oder Unverträglichkeitsangaben (Gesundheitsdaten).
- Texte: Frage «Essen danach?», Wahl «Ja» / «Nein», Häkchen «Mit Essen danach», Meldung `'Bitte wähle, ob du zum Essen kommst.'`, Kennzahl «essen mit», Spalte «Essen» mit Werten «ja», «nein», «offen», leer bei *kommt nicht*.

## Review Focus

- Haken nachträglich gesetzt: Mitglied mit «kommt» ohne Essensangabe sieht die Frage wieder und kann sie bis zum Anmeldeschluss nachtragen; Verwaltung zeigt «offen» (Test in Task 2 und Task 4).
- Haken entfernt: alle Essensangaben des Anlasses sind gelöscht, ein späteres Wiedersetzen zeigt «offen» (Task 2).
- Wettlauf: Seite ohne Essensfrage geladen, Admin setzt den Haken, Mitglied sendet «kommt» ohne Essen → 400 `eingabe` mit `felder.essen`; die Seite blendet die Frage ein (Task 3, Task 4).
- `essen` mit falschem Typ (`"ja"`, `1`) → Feldfehler `essen`, nicht stilles Nein (Task 2).
- Wechsel von «kommt» auf «kommt nicht» löscht die Essensangabe (DB-Check und Test, Task 2).

---

### Task 1: Doku vor dem Bau (Abklärungen, Datenschutz, Fachmodell, Rollen, Leitbild)

**Files:**
- Modify: `docs/abklaerungen.md` (K-50.1, K-50.2 unter *Beantwortet*, Rolle statt Name; K-50 im offenen Teil bleibt mit K-50.3/K-50.4)
- Modify: `docs/datenschutz.md:49,73,130`, `docs/datenschutzerklaerung.md:49,92`
- Modify: `docs/fachmodell.md:87,176` (+ neue Regel FR-61), `docs/rollen-und-rechte.md:24-32,127`
- Modify: `docs/anforderungen/anforderungen.md:136-141`, `docs/anforderungen/README.md` (Änderungsprotokoll)
- Modify: `docs/ui-leitbild.md` (Auswahlfläche: Häkchen im Anlassformular; Kennzahl: *essen mit*)
- Modify: Code-Kommentare mit `Annahme K-50` in `src/lib/server/admin/loeschung.ts:29`, `src/lib/verwaltung/Anlassformular.svelte:15`, `tests/e2e/anlass.test.ts:75`

- [ ] **Step 1:** `make annahmen K=K-50` — Ausgangsliste (10 Stellen).
- [ ] **Step 2:** Antworten eintragen: K-50.1 «Anmeldung heute per Mail oder Telefon, die Liste führt das Präsidium; der Präsident erhält die Rolle Mitglieder-Admin (Entscheid Projektleiter)», K-50.2 «Ablauf wie in der Demo passt; zusätzlich Essen ja/nein bei Anlässen mit Essen (Begleitperson nicht)». Datum 06.12.2026.
- [ ] **Step 3:** Stellen auflösen: Sichtbarkeit und Löschfrist → `Annahme K-50.3` / `Vorschlag K-50.3`; Anmeldeschluss-Vorschlag und «gilt für alle aktiven Mitglieder» → `(K-50.2)` ohne Stichwort; Anforderungstext entsprechend.
- [ ] **Step 4:** FR-61 in `docs/fachmodell.md`: «Ein Anlass kann *mit Essen* sein (Mitglieder-Admin). Dann gehört zu *kommt* die Angabe Essen ja/nein, Pflicht beim Senden; bei *kommt nicht* gibt es keine. Entfernt der Admin das Essen, sind die Angaben gelöscht; setzt er es später, sind bestehende Zusagen *offen*, bis das Mitglied sie ergänzt.» Entität *Anlass* um «mit Essen», *Anmeldung* um «Essen» ergänzen.
- [ ] **Step 5:** Datenschutz: Zeile 49 «… Antwort *kommt* / *kommt nicht*, bei Anlässen mit Essen Essen ja/nein, freiwillige Bemerkung …»; Erklärung Zeile 49 sinngemäss. Rollen: Besetzung zum Start «Mitglieder-Admin … und der Präsident (führt die Liste der GV, K-50.1)».
- [ ] **Step 6:** Leitbild-Zeilen ergänzen.
- [ ] **Step 7:** `make docs` grün (Annahmen-Prüfung). Neue Dateien vorher stagen (Falle).
- [ ] **Step 8:** Commit `docs: K-50.1 und K-50.2 beantwortet, Essen ja/nein im Konzept (#52)` mit Spec und Plan.

### Task 2: Schema, Migration und Fachlogik

**Files:**
- Modify: `src/lib/server/db/schema.ts:207-245`; Create: `drizzle/0025_*.sql` (über `npm run db:generate`)
- Modify: `src/lib/server/anlass/angaben.ts`, `src/lib/server/anlass/anlaesse.ts`, `src/lib/anlass/antwort.ts`
- Test: `src/lib/server/db/schema.db.test.ts`, `src/lib/server/anlass/angaben.test.ts`, `src/lib/server/anlass/anlaesse.db.test.ts`

**Interfaces:**
- Produces:
  - `anlass.mitEssen: boolean` (`mit_essen`, not null, default false); `anlassAnmeldung.essen: boolean | null`; Check `anlass_anmeldung_essen_check`: `antwort = 'kommt' or essen is null`.
  - `AnlassWerte` bekommt `mitEssen?: boolean` (fehlt = false). `pruefeAnlass` setzt immer `mitEssen: roh.mitEssen === true`.
  - `pruefeAntwort(roh)` → `{ ok: true; antwort; bemerkung; essen: boolean | null } | { ok: false; feld: 'antwort' | 'bemerkung' | 'essen' }`; bei *kommt* `essen` aus `roh.essen` (boolean, oder fehlend/null → null, anderer Typ → Feld `essen`), bei *kommt nicht* immer null.
  - `ANTWORT_MELDUNG.essen = 'Bitte wähle, ob du zum Essen kommst.'`
  - `melde(db, anlassId, mitgliedId, a: { antwort; bemerkung; essen?: boolean | null }, jetzt)` → `'ok' | 'geschlossen' | 'nicht-gefunden' | 'essen-fehlt'`; gespeichert wird `essen` nur bei *kommt* und `mitEssen`, sonst null; *kommt* + `mitEssen` + kein Essen → `'essen-fehlt'` (nichts gespeichert).
  - `aendereAnlass`: Wechsel `mitEssen` true → false setzt in derselben Transaktion `essen = null` für alle Anmeldungen des Anlasses. Kein `terminGeaendertAm`.
  - `AnlassMitglied` + `mitEssen: boolean; essen: boolean | null`.
  - `AnlassAdmin` + `mitEssen: boolean`; `zahlen.essen: number` (kommt und essen = true); `anmeldungen[].essen: boolean | null`.

- [ ] **Step 1: Failing tests**
  - schema: `FR-61: Essensangabe nur bei kommt` — Insert `kommt-nicht` mit `essen: true` → Code `23514`.
  - angaben: `pruefeAntwort({antwort:'kommt', essen:true})` → `essen: true`; `{antwort:'kommt'}` → `essen: null`; `{antwort:'kommt', essen:'ja'}` → `{ok:false, feld:'essen'}`; `{antwort:'kommt-nicht', essen:true}` → `essen: null`. `pruefeAnlass({...gültig, mitEssen:true})` → `werte.mitEssen === true`; ohne Feld → `false`.
  - anlaesse.db: `FR-61: mit Essen verlangt die Essensangabe bei kommt` (`'essen-fehlt'`, keine Zeile); `FR-61: ohne Essen wird eine Essensangabe nicht gespeichert`; `FR-61: Wechsel auf kommt nicht löscht die Essensangabe`; `FR-61: Haken entfernt löscht alle Essensangaben, wieder gesetzt sind sie offen` (`ladeAnlassFuerMitglied(...).essen === null`, `ladeAnlassAdmin(...).anmeldungen[0].essen === null`); `FR-61: Verwaltung zählt essen mit` (zwei kommt/ja, eine kommt/nein, eine kommt-nicht → `zahlen.essen === 2`).
- [ ] **Step 2:** `npx vitest run src/lib/server/anlass src/lib/server/db/schema.db.test.ts` → FAIL.
- [ ] **Step 3:** Schema ändern, `npm run db:generate` (prüfen: nur `ADD COLUMN` und `ADD CONSTRAINT`), Fachlogik nach Interfaces.
- [ ] **Step 4:** Tests → PASS; `npx tsc --noEmit -p .` bzw. `npm run check` grün (Aufrufer von `melde`/`legeAnlassAn` kompilieren weiter dank optionaler Felder).
- [ ] **Step 5:** Commit `feat: Essen ja/nein bei Anlässen in Datenbank und Fachlogik (#52)`.

### Task 3: Schnittstellen und Auskunft

**Files:**
- Modify: `src/lib/server/anlass/schnittstellen.ts` (`postAnmeldung`), `src/lib/server/admin/auskunft.ts:158-169`
- Test: `src/lib/server/anlass/schnittstellen.db.test.ts`, `src/lib/server/anlass/verwaltung-schnittstellen.db.test.ts`, Auskunft-Test daneben

**Interfaces:**
- Consumes: Task 2.
- Produces: `POST /api/anlaesse/[id]/anmeldung` nimmt `essen`; `'essen-fehlt'` → `400 { fehler: 'eingabe', felder: { essen: ANTWORT_MELDUNG.essen } }`; Antwort und `GET` enthalten `mitEssen`, `essen`. `POST /api/admin/anlaesse[/id]` nimmt `mitEssen`; `GET` Detail enthält `mitEssen`, `zahlen.essen`, `anmeldungen[].essen`. Auskunft-Zeile Anlass + `essen`.

- [ ] **Step 1: Failing tests:** Anmeldung mit Essen ohne `essen` → 400 mit `felder.essen`; mit `essen: false` → 200, Körper `essen: false`; Admin legt Anlass mit `mitEssen: true` an → Detail `mitEssen: true`; Auskunft enthält `essen`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Umsetzen. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: Schnittstellen und Auskunft mit Essensangabe (#52)`.

### Task 4: Oberfläche Mitglied

**Files:**
- Modify: `src/lib/anlass/api.ts` (`Ergebnis.eingabe.feld` + `'essen'`, `feldAus`, `sendeAntwort` mit `essen: boolean | null`), `src/lib/anlass/stand.ts`, `src/routes/anlass/[id]/+page.svelte`
- Test: `src/lib/anlass/api.test.ts`, `src/lib/anlass/stand.test.ts`

- [ ] **Step 1: Failing tests:** `feldAus` erkennt `{ essen: '…' }` → `{art:'eingabe', feld:'essen'}`; `standText`: kommt + mitEssen + essen null + offen → `'Bitte sag noch, ob du zum Essen kommst'`; kommt + essen true → `'Du kommst, mit Essen'`; essen false → `'Du kommst, ohne Essen'`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Umsetzen:
  - Seite: `essenWahl = $state<boolean | null>(null)`; unter der Auswahl bei `wahl === 'kommt' && anlass.mitEssen` ein `fieldset.auswahl-gruppe` mit `legend` «Essen danach?» und Radios «Ja»/«Nein»; vor dem Senden fehlt die Wahl → Fehler `essen` mit `ANTWORT_MELDUNG.essen`; `geaendert` berücksichtigt `essenWahl`.
  - Formular zeigt sich auch, wenn `offen && mitEssen && antwort === 'kommt' && essen === null` (Wahl vorbelegt mit `kommt`).
  - Server meldet `eingabe`/`essen` → `anlass = { ...anlass, mitEssen: true }` und Fehler am Feld.
  - Karte «Deine Antwort»: nach «Du kommst» bei `mitEssen` «mit Essen» / «ohne Essen».
- [ ] **Step 4:** Run → PASS; Svelte-Autofixer über die Seite.
- [ ] **Step 5:** Commit `feat: Frage zum Essen bei der Anmeldung (#52)`.

### Task 5: Oberfläche Verwaltung, Seed, E2E

**Files:**
- Modify: `src/lib/verwaltung/Anlassformular.svelte` (Formularwerte `AnlassWerte` = Textfelder + `mitEssen: boolean`, Häkchen als `label.auswahl` mit `type="checkbox"` nach dem Anmeldeschluss; `geaendert` berücksichtigt es), `src/routes/verwaltung/anlaesse/[id]/+page.svelte` (Kennzahl «essen mit», Spalte «Essen», beides nur bei `mitEssen`), `src/routes/verwaltung/mitglieder/[id]/auskunft/+page.svelte` (Essen in der Antwortzelle), `scripts/beispiel-anlass.ts` (GV `mitEssen: true`, Antworten mit Essen, eine Zusage ohne)
- Test: `tests/e2e/anlass.test.ts`, `tests/e2e/hilfen/anlass.ts`

- [ ] **Step 1: Failing E2E** `FR-61: Anlass mit Essen — Mitglied sagt zu mit Essen, Verwaltung sieht Spalte und Zahl`: Admin erstellt Anlass mit Häkchen «Mit Essen danach»; Mitglied wählt «Ich komme», sendet ohne Essen → Meldung sichtbar; wählt «Ja», sendet → «Du kommst» und «mit Essen»; Verwaltung zeigt Kennzahl `1` «essen mit» und Zelle «ja». Elemente über Rolle/Beschriftung.
- [ ] **Step 2:** `make e2e` (im Hintergrund) → FAIL an dieser Stelle.
- [ ] **Step 3:** Umsetzen; Seiteninfo der Anlass-Liste prüfen und bei Bedarf Text dem PL zeigen.
- [ ] **Step 4:** `make e2e` → PASS.
- [ ] **Step 5:** Commit `feat: Häkchen «Mit Essen danach» und Essen in der Verwaltung (#52)`.

### Task 6: Abschluss

- [ ] Eintrag unter «Unveröffentlicht» in `docs/versionen.md`: «Anlässe können ein Essen haben: Wer zusagt, sagt Essen ja oder nein; die Verwaltung sieht die Zahl (#52, K-50.2).»
- [ ] `make check` auf dem committeten Stand (Hintergrund), `merge-reviewer`, Merge nach dev nach Skill `tco-branching`.
- [ ] Fragen-Tabelle: K-50.1 und K-50.2 ins Blatt «Beantwortet» verschieben («Ins Repo übertragen am 06.12.2026»), Schutzbereich anpassen.
