# MyTCO — Projektkontext für Claude Code

> Für alle Aktionen → `make help`. Worum es geht → `README.md`, Etappen → `docs/roadmap.md`.

## Code — Dauerregeln

- Vor Svelte- oder SvelteKit-Code die aktuelle Doku holen: über den Svelte-MCP-Server
  (`.mcp.json`), ohne ihn über svelte.dev/llms.txt; nie aus dem Gedächtnis.
- Unter `src/routes` keine Server-Dateien ausser `+server.ts`; keine Form Actions,
  keine Remote Functions (Bauregel → ADR-002).
- Oberfläche nur aus den Tokens und Bausteinen von `docs/ui-leitbild.md`; was dort fehlt,
  kommt erst ins Leitbild, dann in den Code.

## Server — Bauregeln

- Eine Route (`+server.ts`) ruft genau eine Schnittstellen-Funktion auf und reicht ihr die
  Dienste. Nie Datenbank, Fachlogik oder Rechteprüfung in der Route.
- Rechte prüft nur der Server. Jede Schnittstelle der Verwaltung läuft über `liest` oder
  `schreibt` aus `src/lib/server/admin/rechte.ts` und steht in einer der Schnittstellen-Listen;
  unter `api/admin/` gibt es keine Schnittstelle ausserhalb der Listen. Keine neue Schnittstelle
  prüft Rollen selbst. Typen, die ein anderes Modul braucht, stehen nicht in einer
  Schnittstellen-Datei.
- Fachfunktionen kennen kein HTTP: Sie bekommen Datenbank und Zeit hineingereicht und geben ein
  Ergebnis-Wort zurück. Statuscode und Antwort bauen nur Schnittstellen-Dateien, ihre
  Antwort-Hilfen, die Rechteprüfung und der Riegel der Ansicht, nie eine Fachfunktion. Sie nehmen
  dafür die Bausteine aus `src/lib/server/http.ts` (Antwort, JSON-Prüfung, Körper lesen,
  Standardantworten); kein Themen-Modul baut sie nach. Ausgenommen sind Datei-Antworten wie die
  Kalender-Datei.
- Fehlerantworten haben eine Form, `{ fehler, felder? }`; Zusatzangaben nur, wo
  `src/lib/fehler.ts` sie für ein Wort nennt. Fehlerwörter kommen nur aus dieser Liste, die Server
  und Oberfläche teilen.
- Im Server (unter `src/`, ohne Tests) entstehen Dienste, Mail- und Push-Versender nur in
  `src/lib/server/dienste.ts`; Skripte und Tests bauen ihre eigenen.
- Die Importrichtung zwischen den Server-Modulen setzt ESLint durch; eine Ausnahme in
  `AUSNAHMEN` (`eslint.config.js`) nur mit Entscheid des Projektleiters.
- Die Zeit kommt über die Dienste (`jetzt`), nie direkt aus `new Date()` oder `Date.now`; die Uhr
  entsteht nur in `src/lib/server/dienste.ts`.
- Schnittstellen-Dateien (`*schnittstellen.ts`) fragen die Datenbank nicht selbst ab (kein Import aus
  `db/schema` oder `drizzle-orm`); die Abfrage gehört in ein Fachmodul.
- Schreibende Schnittstellen nehmen nur JSON an.
- Logs enthalten nur feste Texte: nie Fehlermeldungen, Eingaben, Adressen oder Codes. Ausnahmen:
  der Fehlercode in `status.ts` und die Anzahlen des Löschlaufs.
- Migrationen fügen nur hinzu. Eine schon eingespielte Migration wird nie neu erzeugt; eine
  Änderung kommt als neue Migration.

## Oberfläche — Bauregeln

- Seiten sprechen mit dem Server nur über die Abruf-Module ihres Themas (`src/lib/<thema>/`).
  Statuscodes deutet nur der Abruf-Baustein (`src/lib/abruf.ts`); ein einzelner Abruf gibt
  `{ art }` zurück. Abläufe aus mehreren Anfragen (Passkey, Push auf dem Gerät) und Lade-Hilfen
  («Daten oder `null`», Wahrheitswert) dürfen eine andere Form haben.
- Unter `src/` steht kein Aufruf `fetch(…)`: In der Oberfläche holen nur die Abruf-Module Daten,
  mit `holen` über `src/lib/abruf.ts`; der Server bekommt `holen` hineingereicht.
- Fehlende Sitzung, Rolle oder Bestätigung behandelt nur der Wächter
  (`src/lib/login/waechter.ts`), in der Ladefunktion und nach einer Aktion; keine Seite schreibt
  die Umleitung zum Login selbst. Das erste Laden einer Seite steht in `+page.ts`; im Baustein
  nur erneutes Laden nach Eingabe oder Aktion. Ausnahmen: die Seite `willkommen` leitet nach dem
  Gerät zum Login, die zwei Push-Bausteine laden ihren Stand selbst.
- Eine neue Aktion mit Rückfrage nutzt den `Aktionsdialog` (Verwaltung) oder die Ablauf-Funktion
  `src/lib/cm/ablauf.ts` (CM-Seite der Mitglieder); keine neue Sperre und Antwort-Verzweigung
  von Hand. Der Bestand von Hand bleibt, bis eine Seite ohnehin umgebaut wird.
- Ausblenden ist kein Schutz: Was die Oberfläche nicht zeigt, weist der Server trotzdem ab.
- Stile stehen nur unter `src/lib/design/`; kein `<style>` in Bausteinen. Die Dateien importiert
  nur das Wurzel-Layout, in fester Reihenfolge; `brief.css` nur der Briefdruck. Neue Regeln
  kommen in die Datei ihres Bausteins.

## Tests

- Jede Änderung am Verhalten beginnt mit einem Test, der vorher rot war.
- Tests prüfen Verhalten: Kein Test liest Quelltext der App, kein Schnappschuss-Vergleich. Die
  Struktur prüfen nur ESLint und die Prüfskripte unter `scripts/`.
- Fachlogik läuft im Test gegen die echte Datenbank; Attrappen nur für Mail, Push, Uhr und Abruf.
- E2E nur über `make e2e` bzw. `npm run e2e`. Elemente über Rolle und Beschriftung suchen; über
  Element oder CSS-Klasse nur, wo es weder Rolle noch Beschriftung gibt. Keine festen Wartezeiten.
- Eine neue Schnittstelle kommt in die Liste ihres Moduls. Eine neue Liste der Verwaltung kommt
  in `tests/hilfen/verwaltungs-listen.ts` und in die Tabelle der Bauregel; eine neue Liste der
  Mitglieder in `tests/hilfen/mitglieder-listen.ts`.
- Nie zwei Builds oder Prüfläufe (`make check`, `make e2e`, `npm run build`) gleichzeitig im
  selben Ordner.

## Mitgliederdaten — Dauerverbote

- Nie echte Mitgliederdaten (Namen, Adressen, Geburtsdaten, Lizenznummern, Kontaktdaten)
  in Repo, Tests, Fixtures, Seed-Daten, Issues, Logs oder Screenshots. Testdaten zu Personen
  sind erfunden.
- Nie Exporte aus Fairgate, Swiss Tennis oder Vereinslisten ins Repo kopieren. Echte
  Vereinsunterlagen liegen nur im gitignorierten Ordner `intern/`. Ausgenommen sind öffentliche
  Daten ohne Personennamen (z. B. Interclub-Resultate der Teams); sie dürfen 1:1 in Tests und Seed.
- Personen aus dem Verein werden in Doku und Issues mit ihrer Rolle benannt, nicht mit
  Namen. Ausnahmen: das Original-Anforderungsdokument unter `docs/anforderungen/` und der
  Rechteinhaber in `LICENSE.md` (ADR-014).
- Nie eine Funktion planen oder bauen, die Personendaten bearbeitet, ohne sie gegen
  `docs/datenschutz.md` zu prüfen. Was dort nicht steht, wird erst ins Konzept und die
  Datenschutzerklärung aufgenommen, dann gebaut; die Vorgaben `DS-NN` sind verbindlich.

## Branches — Dauerverbote

- **Nie direkt auf `main` pushen.** Der Weg auf `main` ist immer ein PR aus `dev`
  (lokal erzwungen durch `.githooks/pre-push`, aktiviert mit `make hooks`), und nur mit
  ausdrücklicher Freigabe des Projektleiters für genau dieses Release.
- **Nie Squash** beim Merge nach `dev` oder `main` — immer Merge-Commit.
- **Nie `git reset --hard` auf `dev`.**
- **Feature-Branches zweigen ab `origin/dev` ab.**
- **Nie `git add -A` oder `git add .`** — Dateien einzeln stagen.
- **Im Hauptordner nie einen Feature-Branch auschecken.** Er bleibt auf `dev` und dient nur
  Merges und Releases. Jede Session arbeitet an ihrem Issue in einem eigenen Worktree unter
  `.claude/worktrees/` — Ablauf (Start, Merge, Release, Aufräumen) → Skill `tco-branching`.

## Issue-Konventionen

Labels, Milestones und Definition of Done → `docs/issue-konventionen.md`; die Struktur
beim Anlegen gibt `.github/ISSUE_TEMPLATE/` vor.

## Context-Scopes

Welche Pfade bei welcher Aufgabe zu laden sind → `docs/context-scopes.md`.
