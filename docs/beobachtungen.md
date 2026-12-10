# Beobachtungen

Posteingang für Befunde, die **kein eigener Vorgang** sind: Dinge, die beim
Arbeiten an etwas anderem auffallen, aber weder in den laufenden Scope gehören
noch für sich genommen ein GitHub-Issue rechtfertigen.

**Warum die Datei existiert:** Ohne sie gibt es nur zwei Ablagen — „jetzt erledigen"
oder „Issue anlegen". Alles dazwischen wird zwangsläufig zum Issue, und die
Issue-Liste wächst schneller, als sie abgearbeitet werden kann (Erfahrung aus
früheren Projekten). Diese Datei ist die dritte Ablage.

## Wie sie benutzt wird

**Eintragen** (Claude, ohne Rückfrage): Ein Befund, der Regel 3 der
übergeordneten `CLAUDE.md` nicht erfüllt, kommt hier als kurzer Eintrag rein.
Kein Definition of Done, kein Milestone, keine Labels.

Form eines Eintrags:

```markdown
### JJJJ-MM-TT — Titel, der den Befund in einem Satz sagt

**Thema:** Kurzes Stichwort

**Fundort:** Datei, Symbol, Seite — worauf sich der Befund bezieht.

**Beobachtung:** Was auffiel.

**Ursprung:** Woraus der Befund fiel (Issue, Release, Session).

**Einschätzung:** Erste Bewertung — ausdrücklich vorläufig.
```

**Das Thema wird wiederverwendet, nicht erfunden.** Vor dem Schreiben:

```bash
sed -n '/^## Offen/,$p' docs/beobachtungen.md \
  | grep '^\*\*Thema:\*\*' | sort | uniq -c | sort -rn
```

Gibt es das Stichwort schon, wird genau dieses genommen. Beschreibt ein
bestehender Eintrag denselben Befund aus derselben Ursache, wird **dort
ergänzt** statt neu angelegt. Der Zweck ist nicht Ordnung, sondern Sichtbarkeit:
Häufungen sollen beim Eintragen auffallen und nicht erst bei der Auswertung.

**Auswerten** (gemeinsam, in Ruhe): über den Skill `beobachtungen-auswerten`.
Er verifiziert jeden offenen Eintrag am aktuellen Stand des Repos, bevor
entschieden wird — ein Eintrag ist eine Behauptung, kein Befund. Danach bekommt
jeder Eintrag genau einen von sechs Ausgängen:

| Ausgang | Bedeutung |
|---------|-----------|
| **Verworfen** | Die Behauptung trifft nicht zu. Der **Gegenbeleg** steht in der Commit-Nachricht der Auswertung — er verhindert, dass derselbe Fund wiederkommt |
| **Abhaken** | Trifft zu, wir tun bewusst nichts. Mit Begründung, und wo sinnvoll mit **Reevaluations-Trigger** („kommt zurück, wenn …") |
| **Mitmachen** | Trivial-Fix, sofort erledigt, eigener Commit |
| **Doku / Regel / Memory** | Erkenntnis ohne Vorgang — ADR, arc42, `CLAUDE.md` oder Memory |
| **Vereinsthema** | Braucht eine Entscheidung oder Auskunft des Vereins → offener Punkt für die nächste Sitzung in `docs/abklaerungen.md` |
| **Issue** | Erfüllt Regel 3 der `CLAUDE.md`. Neu, an ein bestehendes angehängt, oder mehrere gebündelt — nur auf ausdrückliche Zustimmung |

**„Abhaken" ist ein vollwertiges Ergebnis und ausdrücklich der Normalfall.** Ein
Eintrag, der monatelang unangetastet bleibt, hat sich damit selbst beantwortet.

**Es gibt keinen automatischen Auslöser.** Wann ausgewertet wird, entscheidet
der Nutzer. Der Skill `session-wrap-up` nennt am Session-Ende nur die Zahl der
offenen Einträge und das Datum der letzten Auswertung — als Information, nicht
als Empfehlung.

### Bleibt ein Eintrag nach einer Auswertung offen

Dann trägt er, was die Verifikation ergeben hat:

```markdown
**Verifiziert:** TT.MM.JJJJ gegen vX.Y.Z-prod — belegt
(`pfad/zur/datei` → `symbol`, kurze Begründung).
Offen ist nur die Entscheidung, ob …
```

Die nächste Auswertung verifiziert einen solchen Eintrag **nicht neu**. Sie
prüft nur, ob sich an den im Beleg genannten Pfaden seither etwas bewegt hat
(`git log --since='<Datum> 00:00' -- <pfade>`); ist dort nichts passiert, gilt
der Beleg weiter.

**Die Uhrzeit gehört zwingend dazu.** `--since=2026-08-30` heisst für git nicht
„seit Mitternacht", sondern „seit dem 30.08. um die jetzige Uhrzeit" — taggleiche
Commits fallen still heraus, und das Ergebnis ist eine leere Ausgabe, die aussieht
wie „nichts hat sich bewegt". Taggleich ist hier der Normalfall, weil Auswertung
und Folgelauf oft am selben Tag liegen. Wo ein Commit-Ref vorliegt, ist
`git log <ref>..HEAD -- <pfade>` die robustere Form.

Drei Bedingungen, ohne die das Feld nicht zählt und die volle Verifikation
wieder greift:

- **Es setzt nur die Auswertung, nie das Eintragen.** Ein frischer Eintrag hat
  kein `Verifiziert`-Feld — er ist unverifiziert, und genau das soll man sehen.
- **Es braucht eine Fundstelle**, auf die `git log` zeigen kann: Datei und
  Symbol, oder ein Kommando mit Ausgabe. Ein Beleg ohne Fundstelle zählt nicht.
- **Einträge vom Typ „Abwägung" bekommen keines.** Wo keine Tatsachenbehauptung
  steht, kann auch nichts veralten — dort ist die offene Entscheidung der ganze
  Inhalt. Hat die Verifikation dort trotzdem **Fakten korrigiert**, steht das als
  Absatz `**Korrektur (TT.MM.JJJJ, Beobachtungs-Auswertung).**` im Eintrag: Er trägt
  dieselbe Belegpflicht wie ein `Verifiziert`-Feld, taugt aber nicht als Abkürzung für
  den nächsten Lauf — die Entscheidung bleibt in jedem Fall zu treffen.

Zwei Regeln, die sich in den Auswertungen als tragend erwiesen haben:

- **„Notieren" ist kein Ausgang.** Es klingt nach Entscheidung, ist aber
  Vertagung, und genau daran wächst die Datei. Wo etwas später wieder relevant
  wird, ist der richtige Ausgang „Abhaken **mit Trigger**".
- **Erledigtes wird gelöscht, nicht archiviert.** Je Eintrag eine Zeile (Titel, Ausgang,
  Verweis), die Bilanz und bei verworfenen Einträgen der Gegenbeleg stehen in der
  Commit-Nachricht der Auswertung, deren Betreff mit `docs: Beobachtungs-Auswertung` beginnt;
  wiederfinden mit `git log --grep='Beobachtungs-Auswertung' -- docs/beobachtungen.md`. Die
  Begründung lebt dort, wo sie hingehört (Issue-Body, Commit, Doku, Memory).

Ausgewertete Einträge bis zum 18.11.2026 stehen im [Archiv](beobachtungen-archiv.md); es wird nicht
mehr fortgeschrieben.

Letzte Auswertung: 24.11.2026

---

## Offen

### 2026-12-10 — Eigene Aufstellung einer Runde: Reiter «Rangliste» aktiv, oben «‹ Aufstellung»

**Thema:** Design

**Fundort:** `src/lib/ui/navigation.ts` (`fantasyReiterVon`: `/fantasy/aufstellung/[teilnahme]/[runde]` → Rangliste) und `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.svelte` (Zurück: eigene → «Aufstellung», fremde → «Rangliste»).

**Beobachtung:** Öffnet man die eigene Aufstellung einer Runde (von der Aufstellung oder vom Gesamt aus), ist unten der Reiter «Rangliste» markiert, oben steht aber «‹ Aufstellung». Bei fremden Aufstellungen passen beide zusammen.

**Ursprung:** #112, Screenshots zur Kopfleiste.

**Einschätzung:** Klein; der Reiter könnte wie der Zurück-Link von «eigene oder fremde» abhängen. Der Reiter kennt heute nur die Route, nicht die Teilnahme.

### 2026-12-10 — Zwei View-Transition-Verwalter, die sich nicht kennen; Tipps während der Bewegung gehen verloren

**Thema:** Code

**Fundort:** `src/routes/+layout.svelte` (`onNavigate`, eigenes `laufend`) und `src/lib/ui/blaettern.ts` (eigenes `laufend`, `html[data-blaettern]`).

**Beobachtung:** Seitenwechsel und Blättern unter der Rundenwahl starten je ihre eigene View Transition und führen getrennt Buch. Startet das eine, während das andere läuft, bricht der Browser das alte ab; ein noch gesetztes `data-blaettern` könnte dann einen Seitenwechsel einmal springen statt schieben lassen (nur optisch). Ausserdem fängt jede laufende View Transition (~250 ms) alle Tipps ab; `pointer-events: none` auf `::view-transition` hilft in Chrome nicht.

**Ursprung:** #112, Review (merge-reviewer) und E2E-Fehlersuche.

**Einschätzung:** Heute harmlos: Blättern lädt vorher und gleitet nur kurz. Ein gemeinsamer kleiner Verwalter für View Transitions wäre sauberer, sobald eine dritte Stelle Bewegung bekommt.

### 2026-12-09 — Der Pfeil «›» gehört zum zugänglichen Namen jeder Klappe

**Thema:** Design

**Fundort:** `src/lib/design/` (Klappe, `summary::after`), sichtbar in den Fantasy-Resultaten

**Beobachtung:** Der Pfeil kommt als CSS-Inhalt; Screenreader und `toHaveAccessibleName` lesen ihn mit («… Total 69.8 ›»). Das war schon vor #111 so.

**Ursprung:** Fix-Welle Schluss-Review #111.

**Einschätzung:** Klein; mit `content: '›' / ''` (Alternativtext leer) fiele er aus dem Namen, sofern WebKit das unterstützt.

### 2026-12-09 — `replaceState` ist in SvelteKit 3.2 veraltet; der Ersatz setzt die Scrollhöhe zurück

**Thema:** Code

**Fundort:** `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.svelte` (Rundenwechsel), `src/routes/+layout.svelte` (`afterNavigate`)

**Beobachtung:** Der Rundenwechsel auf der Aufstellung nutzt `replaceState` (Entscheid E5 aus #111). Kit 3.2 meldet es im Dev-Modus als veraltet; der Ersatz `goto(url, { shallow: true, replace: true })` löst `afterNavigate` aus, und das Wurzel-Layout setzt dort die Scrollhöhe auf 0 und startet den Übergang.

**Ursprung:** #111, Task 10.

**Einschätzung:** Erst nötig, wenn Kit `replaceState` entfernt; dann das Layout flache Navigationen auslassen lassen (`navigation.type`/Ziel gleich Route).

### 2026-12-09 — Aufstellung lädt für die Rundenwahl die Aufstellung jeder vergangenen Runde

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/schnittstellen.ts`, `getFantasyAufstellung` (Liste `runden`)

**Beobachtung:** Für `runden` ruft die Schnittstelle `ladeGueltigeAufstellung` je vergangene Runde auf (eine Abfrage-Reihe pro Runde), obwohl nur «gibt es eine» gefragt ist.

**Ursprung:** Schluss-Review und merge-reviewer zu #111.

**Einschätzung:** Bei höchstens 7 Runden harmlos; eine Existenzprüfung genügte, falls die Seite einmal langsam wird.

### 2026-12-09 — Resultat-Tabelle bei 200 % Schrift: Rechen-Zeilen mit Silbentrennung

**Thema:** Design

**Fundort:** `src/lib/design/fantasy.css` (`.resultat-block p` bei grosser Schrift)

**Beobachtung:** Bei 200 % dürfen die Rechen-Zeilen umbrechen; der Browser trennt dabei («Sät-/ze»), und in «R8 / R6» kann der Schrägstrich allein auf einer Zeile stehen.

**Ursprung:** Fix-Welle Schluss-Review #111 (Bild `fantasy-resultat-gross`).

**Einschätzung:** Lesbar, aber unschön; `hyphens: manual` und ein geschütztes Leerzeichen um « / » wären die kleine Lösung.

### 2026-12-09 — Test-Server ohne Interclub 2024 und 2025: Fantasy-Wahl leer ohne Vorgaben

**Thema:** Daten

**Fundort:** Test-Datenbank (`ic_team`: Saisons 2021–2023 und 2026); `src/lib/server/fantasy/spieler.ts` → `ladeWaehlbareTeams`

**Beobachtung:** Wählbar sind Spieler der Vorsaison, früherer Runden und der Vorgaben. Auf Test fehlt die Saison 2025, darum gäbe es in Runde 1 von 2026 ohne Vorgaben kein wählbares Team. Für die Spielrunde des PL (alle Konten spielen 2026 zufällig mit) wurden darum Vorgaben für alle 10 Teams aus dem Kader 2026 eingetragen. Lokal ist 2025 da, darum fällt die Lücke dort nicht auf.

**Ursprung:** Fantasy auf Test einschalten, Session vom 09.12.2026 (vor #111).

**Einschätzung:** Für eine echte Fantasy-Saison auf Test die Vorsaison mit importieren (`importiereSaison` per stdin wie für 2026), sonst die Handliste nötig. Die Vorgaben 2026 stammen aus dem Spielbetrieb und sind kein echter Stand der Handliste.

### 2026-12-09 — Fantasy-Beitritt: Thema einschalten nicht in derselben Transaktion

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/aufstellung.ts` → `machMit`

**Beobachtung:** Die Teilnahme wird angelegt und das Thema *Fantasy* am Konto danach in einem zweiten Schritt eingeschaltet. Scheitert nur der zweite, bleibt das Thema aus; ein erneuter Beitritt schaltet es absichtlich nicht mehr an. Die Person bekommt keine Fantasy-Pushes, kann das Thema aber im Profil selbst einschalten.

**Ursprung:** Final-Review und `merge-reviewer` zu #108.

**Einschätzung:** Selten und selbst behebbar. Beide Schritte in eine Transaktion legen, mit Test.

### 2026-12-09 — Fantasy-Melden: Abfrage der Aufstellungen ohne Saison

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/melden.ts` → `meldeErinnerung`, Abfrage auf `fantasy_aufstellung`

**Beobachtung:** Wer schon eine eigene Aufstellung hat, wird nur nach Runde gesucht, nicht nach Saison. Das Ergebnis stimmt, weil die Teilnahme die Saison trägt und darüber verbunden wird, aber die Abfrage liest mehr als nötig.

**Ursprung:** Final-Review #108.

**Einschätzung:** Kosmetik; beim nächsten Anfassen der Datei den Saisonfilter ergänzen.

### 2026-12-09 — Tests zu #108: zwei kleine Lücken

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/melden.db.test.ts` (Test mit zwei Geräten), `tests/e2e/benachrichtigungen.test.ts` (Kommentar «alle drei Themen»)

**Beobachtung:** Der Test mit zwei Geräten prüft die Pushes, aber nicht, dass genau ein Merker entsteht. Ein Kommentar im E2E spricht noch von drei Themen; seit #108 sind es vier, wobei *TCO Fantasy* nur mit eingeschaltetem Fantasy erscheint.

**Ursprung:** Final-Review #108.

**Einschätzung:** Kein Fehler im Verhalten; beim nächsten Anfassen mitnehmen.

### 2026-12-09 — iPhone-E2E unter Last: WebKit meldet abgebrochene Ladevorgänge als Konsolenfehler

**Thema:** Code

**Fundort:** `tests/e2e/neue-version.test.ts` («nach einer neuen Auslieferung: zuerst die Rückfrage, goto und Zurück bleiben in der App»), Projekt `iphone`

**Beobachtung:** Einmal rot in `make check` (Load um 7), wegen des Konsolenfehlers «TypeError: Importing a module script failed.»; danach allein 5 von 5 grün. Dasselbe Symptom zeigte ein neuer Test von #108, als er direkt nach dem Login `page.goto('/profil')` aufrief; mit dem Klick in der Hauptnavigation war er stabil.

**Nachtrag:** Im nächsten Lauf war stattdessen `tests/e2e/fantasy.test.ts` («#107: Ist TCO Fantasy aus …», `iphone`) rot: «… /api/benachrichtigungen due to access control checks» und «… /api/interclub/folgen …», also Anfragen des Bereichs «Benachrichtigungen», die beim Verlassen des Profils abbrachen; allein 8 von 8 grün.

**Nachtrag 2:** Im Lauf danach (Load über 10) war `tests/e2e/verwaltung.test.ts` («A-ROLLE-01, RR-07 …», `iphone`) rot: «Clicking the checkbox did not change its state» beim Radio «CM-Admin». Der fünfte Lauf bei Load um 7 war ganz grün.

**Ursprung:** `make check` auf `feat/issue-108`.

**Einschätzung:** Ein `goto` mitten im Laden der Startseite bricht unter WebKit das Laden eines Moduls ab. Beide Tests verlassen eine Seite, deren Anfragen noch laufen. Tritt es wieder auf: vor dem Wechsel warten, bis die Anfragen der Seite fertig sind, oder diese Meldungen in `sammleKonsolenfehler` für Seitenwechsel gezielt dulden.

### 2026-12-09 — Beispiel-Saison im E2E kippt am 1.1.2028 in den Rückblick

**Thema:** Code

**Fundort:** `scripts/beispiel-interclub.ts` (Saison 2026 fest), `tests/e2e/hilfen/fantasy.ts` → `BEISPIEL_SAISON`, `src/lib/server/fantasy/einstieg.ts` (Phase), `src/lib/server/fantasy/schnittstellen.ts` → `istVoll`

**Beobachtung:** Die Beispiel-Saison ist immer die Kopie der Beispieldaten 2026, also 2027. Ab dem 1.1.2028 gilt sie als vergangene Saison: Phase «rueckblick», Rangliste nur Top 10. Die Fantasy-E2E, die eine laufende Saison erwarten, werden dann rot; lokal (`make seed`) zeigt Fantasy nur den Rückblick.

**Ursprung:** #107, Final-Review (Jahreswechsel der Beispiel-Saison)

**Einschätzung:** Vor Ende 2027 die Beispieldaten auf eine jüngere Saison ziehen oder ihr Jahr beim Einlesen mitschieben.

### 2026-12-09 — Beispiel-Saison nach dem echten Spielplan-Import ohne wählbare Teams

**Thema:** Betrieb

**Fundort:** `scripts/beispiel-fantasy.ts` → `legeBeispielFantasyAn`, `src/lib/server/fantasy/spieler.ts` → `ladeWaehlbareTeams`

**Beobachtung:** Ist auf Test der Spielplan der neuen Saison N importiert, aber noch nichts gespielt, kopiert das Skript N als N+1. Die Vorsaison N hat keine Einsätze, Runde 1 der Kopie hat keine wählbaren Teams und keine erfundenen Aufstellungen. Die Kopie hat dann auch keine Spielberichte; `--weg` erkennt sie nicht und ein erneuter Lauf legt eine zweite Kopie N+2 an. Dasselbe gilt für eine halbe Kopie nach einem abgebrochenen Lauf (das Kopieren läuft ohne Transaktion).

**Ursprung:** #107, Final-Review (Jahreswechsel der Beispiel-Saison)

**Einschätzung:** Betrifft nur ein Wiederanlegen zwischen Spielplan-Freigabe und Saisonstart; dann keine Beispiel-Saison anlegen oder als Quelle die letzte gespielte Saison nehmen; das Kopieren in eine Transaktion legen.

### 2026-12-09 — Screenshots kurzer Fantasy-Seiten enden hell statt dunkel

**Thema:** Code

**Fundort:** `tests/e2e/hilfen/seite.ts`, `rolleAus` in `pruefeBildschirm`

**Beobachtung:** Für den Screenshot der ganzen Seite wird der Rollbereich so hoch wie sein Inhalt.
Auf kurzen Seiten im Rahmen «Fantasy» (Saison vorbei, Mitmachen) endet der dunkle Hintergrund dann
unter den Reitern, darunter steht der helle Grund. In der App (Bildschirm-Screenshot) ist alles
dunkel bis unten.

**Ursprung:** #107, Bildvergleich in Task 9

**Einschätzung:** Nur ein Bild-Artefakt, die Prüfungen (axe) stimmen. Wer Fantasy-Screenshots
vergleicht, sollte es wissen; ein Mindestmass auf die Fensterhöhe im Helfer würde es beheben.

### 2026-12-09 — Fantasy ohne Zeitgeber: Startseite sagt «Runde 2», Aufstellung «Runde 1»

**Thema:** Code

**Fundort:** `einstiegStart` (`src/lib/fantasy/anzeige.ts`), `hinweisText` (`src/lib/fantasy/aufstellung.ts`)

**Beobachtung:** Ohne Festschreiben am Stichtag (E2E mit `ZEITGEBER=aus`) übernimmt Runde 3 die
Aufstellung aus Runde 1. Die Kachel der Startseite schreibt immer «sonst gilt Runde n-1», die Seite
«gilt deine Aufstellung aus Runde 1». Mit Zeitgeber steht nach dem Stichtag eine Kopie in Runde 2,
beide sagen dasselbe; bis zum nächsten Lauf des Zeitgebers nach Mitternacht kann es abweichen.

**Ursprung:** #107, E2E in Task 9

**Einschätzung:** Gering; beide Sätze stimmen in der Sache. Prüfen, wie oft der Zeitgeber nach dem
Stichtag läuft.

### 2026-12-09 — Eigene Aufstellung einer Runde: Reiter «Rangliste» aktiv, Zurück «Aufstellung»

**Thema:** Design

**Fundort:** `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.svelte`, `fantasyReiterVon`

**Beobachtung:** Die Detailseite der eigenen Aufstellung führt mit «‹ Aufstellung» zurück, der
aktive Reiter ist aber «Rangliste» (Elternseite in der festen Ordnung).

**Ursprung:** #107, Bildvergleich in Task 9

**Einschätzung:** Folge der Regel R2 im Plan; mit dem PL klären, ob der Reiter der Herkunft folgen
soll.

### 2026-12-07 — Fantasy: Total zählt Runden ohne festgeschriebene Aufstellung

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/wertung.ts` → `ladeWertung` (Auskunft).

**Beobachtung:** Das Total zählt auch Runden, deren Aufstellung noch nicht festgeschrieben ist (bis zum Takt, oder wenn Takt/FANTASY aus ist). Die Runden-Zeilen entstehen nur aus gespeicherten Aufstellungen, das Total hat dann keine passende Zeile. Selten.

**Ursprung:** merge-reviewer #106.

**Einschätzung:** Nur Auskunft betroffen, vorläufig kein Handlungsbedarf.

### 2026-12-07 — Fantasy: Wertung braucht je Anfrage sehr viele Abfragen

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/wertung.ts` → `ladeWertung`, `src/lib/server/fantasy/schnittstellen.ts` (`/aufstellung`, `/spieler`, `ladeEigene`).

**Beobachtung:** `ladeWertung` macht je Teilnahme und Runde 2 bis 4 Abfragen nacheinander (100 Teilnehmende × 7 Runden → rund 1400 bis 2800 je Anfrage). `/aufstellung` und `/spieler` brauchen nur `ladeEinsaetze`, nicht die ganze Wertung. `ladeEigene` läuft doppelt.

**Ursprung:** Final-Review #106.

**Einschätzung:** Vor #107 angehen, weil die Seiten `/rangliste` und `/spieler` laden. Wertung in wenigen Sammelabfragen laden, die beiden Schnittstellen auf `ladeEinsaetze` beschränken.

**Nachtrag 09.12. (Review #108):** Seit #108 ruft auch der stündliche Fantasy-Takt `ladeWertung` auf (`meldeResultat` in `src/lib/server/fantasy/melden.ts`), das ganze Jahr, auch wenn keine Runde in den 21 Tagen nach ihrem Stichtag liegt. Ein früher Ausstieg ohne mögliche Runde spart das.

### 2026-12-07 — Fantasy: Wiedereintritt kopiert nachträglich Runden der Abwesenheit

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/festschreiben.ts` → `schreibeFest`, `src/lib/server/fantasy/aufstellung.ts` → `ladeGueltigeAufstellung`.

**Beobachtung:** Wird ein Mitglied wieder aktiv (Wiedereintritt: `austrittAm` null, Status aktiv) oder eine Löschvormerkung zurückgenommen, kopiert `schreibeFest` beim nächsten Lauf die Runden der Abwesenheit nachträglich. Das Mitglied bekommt Punkte für Runden, in denen es nicht Mitglied war; vergangene Ränge anderer verschieben sich.

**Ursprung:** Final-Review #106.

**Einschätzung:** Selten. Entweder bewusst hinnehmen (abhaken) oder die Kopie nur für Runden zulassen, deren Stichtag nach dem letzten Austritt liegt.

### 2026-12-07 — Fantasy: Löschvormerkung zwischen Stichtag und stündlichem Takt kostet die Runde

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/aufstellung.ts` → `ladeGueltigeAufstellung`, `src/lib/server/fantasy/festschreiben.ts`.

**Beobachtung:** Ist ein Mitglied zwischen Stichtag und dem nächsten stündlichen Lauf `vorgemerkt` (Löschvormerkung), liefert `ladeGueltigeAufstellung` null, und die Runde wird nie kopiert. Die Punkte fehlen, obwohl das Mitglied am Stichtag aktiv war. Das Fenster beträgt höchstens eine Stunde, bei ausgeschaltetem Takt länger.

**Ursprung:** Final-Review #106.

**Einschätzung:** Fix analog zu `ausgetreten`: eine Vormerkung gilt für Stichtage bis zur Vormerkung weiter. Klein, aber braucht einen Test und eine Entscheidung zum Datum der Vormerkung.

### 2026-12-07 — Bei 18 Begegnungen ohne Aufgabe passt der Endstand gespiegelt zu den Partien

**Thema:** Daten

**Fundort:** `ic_begegnung`/`ic_entscheid` (`heim_punkte`, `gast_punkte`) gegen `ic_bericht.tco_heim` und die Partien, lokal 2021–2026

**Beobachtung:** Zählt man die gewonnenen Partien des TCO, passt der Endstand aus dem Spielplan bei 287 von 312 Begegnungen. Von den 25 übrigen haben 18 weder Aufgabe noch w.o.; meist ist der Endstand genau gespiegelt (z. B. Spielplan 9:0, Partien 0:9 für den TCO). Vermutlich ist das Heimrecht im Spielplan und im Bericht verschieden (getauschtes Heimrecht), und die Seite einer Begegnung rechnet den Endstand dann aus Sicht der falschen Seite.

**Ursprung:** Prüfung des w.o.-Vermerks für #106 (`fix/wo-richtung`).

**Einschätzung:** Vor der Live-Auslieferung von #81 prüfen, ob die Interclub-Seite bei diesen Begegnungen Sieg und Niederlage richtig zeigt; TCO Fantasy rechnet aus den Partien und ist nicht betroffen.

### 2026-12-07 — Baustein «Benachrichtigen» trägt jetzt auch «Für Fairgate vormerken»

**Thema:** Code

**Fundort:** `src/lib/verwaltung/Benachrichtigen.svelte`, Mitglied-Seite der Verwaltung

**Beobachtung:** Das Häkchen «Für Fairgate vormerken» nutzt den Baustein `Benachrichtigen` mit anderem `text`. Es funktioniert, aber der Name sagt nur noch die Hälfte.

**Ursprung:** Review von `feat/probelauf-befunde`.

**Einschätzung:** Umbenennen (z. B. `Haekchen`), wenn ein drittes Häkchen dazukommt oder die Seite ohnehin umgebaut wird; allein lohnt der Umbau kaum.

### 2026-12-07 — Rollenbuch Akt 2: «Für Fairgate» ist zu dem Zeitpunkt zwingend leer

**Thema:** Testgruppe

**Fundort:** `docs/testgruppe-rollenbuecher.md` und `docs/testgruppe.md` (2.1), Mitgliederverwaltung Akt 2, Schritt 4

**Beobachtung:** Die Mitgliederverwaltung soll in Akt 2 «die selbst geänderten Angaben abhaken». Bis dahin ändert aber kein Mitglied E-Mail, Telefon oder Adresse selbst (Lizenznummer und Rufname zählen nicht); der Partner trägt seine Nummer erst in Akt 3 wieder ein. Im Probelauf blieb die Liste darum leer, und es kam als Fehler zurück.

**Ursprung:** Rückmeldung aus dem Probelauf (07.12.2026), Branch `feat/probelauf-befunde`.

**Einschätzung:** Für den nächsten Lauf den Schritt nach Akt 4 verschieben oder in Akt 2 die eigene Änderung beim Partner mit dem neuen Häkchen «Für Fairgate vormerken» speichern lassen; der Hinweis «deine Änderung beim Partner nicht» stimmt dann nicht mehr. Ebenso: die Kategorie-Liste nennt «bis 1971» für 55+, das Formular schlägt als Beispiel «bis 1972» vor (Stichjahr 2027) — angleichen.

Nachtrag 07.12.2026: Für den laufenden Lauf nachgeholt in Akt 4 der Mitgliederverwaltung (Liste öffnen und abhaken, dazu «Für Fairgate vormerken» bei Otto); Rollenbuch neu verschickt. Das Google-Formular der Woche kennt die drei Schritte nicht. Offen bleibt der Text von Akt 2 für den nächsten Lauf.

### 2026-12-06 — Fantasy setzt voraus, dass Gruppen- und Entscheidungsspiele verschiedene Nummern haben

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/spieler.ts` (Rundennummer eines Einsatzes über `ic_begegnung` oder `ic_entscheid` derselben Begegnungsnummer)

**Beobachtung:** Die Runde eines Einsatzes wird über die Begegnungsnummer gesucht, zuerst in den Gruppenspielen, dann in den Auf- und Abstiegsspielen. Hätten beide dieselbe Nummer, nähme der Code still die Gruppenrunde. Der Import prüft die Eindeutigkeit nur innerhalb jeder Liste. In den lokalen Daten 2021–2026 gibt es keine Überschneidung (Gruppe ab 240 774, Entscheide 35 900–46 930).

**Ursprung:** Task-Review #105

**Einschätzung:** Folge wäre ein Spieler, der für ein Team eine Runde zu früh oder zu spät wählbar ist. Klein; eine Prüfung im Import oder ein Test mit gleicher Nummer würde es absichern.

### 2026-12-06 — Lesen der Fantasy-Spielerliste schreibt Spieler-Schlüssel

**Thema:** Code

**Fundort:** `src/lib/server/fantasy/spieler.ts` (`schluesselFuer`, aufgerufen von `GET /api/fantasy`)

**Beobachtung:** Jeder Aufruf von `GET /api/fantasy` legt fehlende Spieler-Schlüssel mit `on conflict do nothing` an. Postgres verbraucht dabei auch bei vorhandenen Schlüsseln Werte der laufenden Nummer; die Schlüssel bekommen Lücken. Ein Lesen mit Schreibwirkung ist im Projekt sonst unüblich.

**Ursprung:** merge-reviewer #105

**Einschätzung:** Harmlos (Lücken stören nicht). Spätestens wenn #107 viele Abrufe bringt, prüfen, ob die Schlüssel besser beim Interclub-Import oder einmal je Saison entstehen.

### 2026-12-06 — Fantasy-Abschnitt der Auskunft im Browser nur mit «unbekannter Spieler» belegt

**Thema:** Code

**Fundort:** `tests/e2e/mitgliedschaft.test.ts` (Auskunft), `src/routes/verwaltung/mitglieder/[id]/auskunft/+page.svelte`

**Beobachtung:** Das E2E prüft die gefüllte Tabelle «TCO Fantasy» nur mit dem Ersatztext «unbekannter Spieler», weil echte `ic_*`-Zeilen im E2E die Interclub-Ansicht aller anderen Tests umschalten würden. Team- und Spielernamen belegt nur der Datenbanktest; ein Bildschirmfoto der gefüllten Tabelle (Handy, Druck) fehlt.

**Ursprung:** Gesamtreview #105

**Einschätzung:** Mit der Beispiel-Saison aus #107 lässt sich die Tabelle mit Namen im Browser zeigen; dann nachholen.

### 2026-12-06 — Datenbank-Tests kippen, wenn zwei Sessions gleichzeitig prüfen

**Thema:** Code

**Fundort:** Pre-Push-Prüfung (`make check`), Projekt `datenbank`: `src/lib/server/interclub/abruf.db.test.ts`,
`import.db.test.ts`, `import-bericht.db.test.ts`, `tests/scripts/beispiel-turnier.db.test.ts`

**Beobachtung:** Beim Push von `docs/issue-103` (nur Doku und ein Einheitstest) waren 15 Datenbank-Tests
rot, während die Session an #52 gleichzeitig prüfte (Last bis 25). Neben Zeitgrenzen (5 s, 20 s) auch
falsche Inhalte: leere Listen statt erwarteter Saisons, eine Anmeldung zu viel, «Key is still referenced
from table partner_anfrage» beim Löschen von Mitgliedern per `like`. Mit niedriger Last lief derselbe
Stand ganz grün.

**Ursprung:** #103, drei Push-Versuche.

**Einschätzung:** Die Inhaltsfehler deuten darauf, dass parallele Läufe dieselbe Datenbank teilen oder
gegenseitig Daten mit gleichen Mustern löschen, nicht nur auf Zeitnot. Prüfen, ob jeder Lauf eine
eigene Datenbank bekommt wie das E2E; bis dahin hilft nur Warten auf niedrige Last.

### 2026-12-06 — Essen, das bei offener Anlass-Seite dazukommt, ist nur über die Schnittstelle getestet

**Thema:** Code

**Fundort:** `src/routes/anlass/[id]/+page.svelte` (Fall `eingabe` mit Feld `essen`), FR-61

**Beobachtung:** Setzt der Mitglieder-Admin «Mit Essen danach», während ein Mitglied die Anlass-Seite
offen hat, weist der Server die Zusage ohne Essen ab, und die Seite blendet die Frage ein. Den
Server-Teil prüft `schnittstellen.db.test.ts`; dass die Seite die Frage danach wirklich zeigt, prüft
kein E2E.

**Ursprung:** Review von #52 (Essen ja/nein).

**Einschätzung:** Seltener Zeitpunkt, Folge nur eine Fehlermeldung statt der Frage. Ein E2E mit
Änderung des Anlasses zwischen Laden und Senden wäre klein.

### 2026-12-06 — Fachmodell nennt im Kopf nur die Etappen bis Lizenzanträge

**Thema:** Doku

**Fundort:** `docs/fachmodell.md`, erster Absatz.

**Beobachtung:** Der Kopf sagt «für die Etappen *Mitglieder-Login* bis *Lizenzanträge*». Seit #102 stehen dort auch die Fachregeln FR-57 bis FR-60 von TCO Fantasy, und der Abschnitt Interclub gehört ebenfalls zu einer späteren Etappe.

**Ursprung:** #102, eigene Durchsicht.

**Einschätzung:** Kleinigkeit für den nächsten Doku-Abgleich vor einem Release.

### 2026-12-06 — Nach einem nachträglichen Essen gibt es keine Erinnerung nur an «Essen offen»

**Thema:** Code

**Fundort:** Mitteilungen zu einem Anlass (`src/lib/server/mitteilung/empfaenger.ts`), FR-61

**Beobachtung:** Setzt der Mitglieder-Admin «Mit Essen danach» erst nach den ersten Zusagen, stehen
diese beim Essen auf «offen». Die Kachel fragt nach, eine gezielte Mitteilung nur an Zusagen ohne
Angabe zum Essen gibt es aber nicht; möglich ist nur die Auswahl aller Zusagen.

**Ursprung:** Review von #52 (Essen ja/nein).

**Einschätzung:** Selten (Haken meist von Anfang an); eine Auswahl «Essen offen» wäre klein, wenn
der Vorstand das Essen oft spät beschliesst.

### 2026-12-06 — Echte CM kennt nur Herren-, Damen- und Mixed-Doppel

**Thema:** Testgruppe

**Fundort:** `docs/testgruppe.md`, Abschnitt «Kategorien der Probe-CM»; Kategorie-Geschlecht «offen» (FR-34).

**Beobachtung:** Laut Projektleiter hat die echte Clubmeisterschaft im Doppel nur die drei Kategorien Herren-Doppel, Damen-Doppel und Mixed-Doppel. «Doppel offen» und «Doppel Plausch» der Probe-CM sind reine Test-Kategorien, weil alle Testpersonen Herren sind. Die CM-Leitung hat danach gefragt.

**Ursprung:** Rückfrage der CM-Leitung im Probelauf (Akt 1); Entscheid des Projektleiters: Testablauf bleibt.

**Einschätzung:** Keine Änderung an der App: Das Geschlecht «offen» bleibt als Möglichkeit, weil der CM-Verantwortliche frei bleiben soll. Prüfenswert, ob Seed-Daten, Hilfe-Texte oder die Checkliste vor 1.0.0 die echten drei Doppel abbilden.

### 2026-12-05 — E2E «Zwei schnelle Reiter-Klicks» wackelt auf der iPhone-CI

**Thema:** Code

**Fundort:** `tests/e2e/bewegung.test.ts` («Zwei schnelle Reiter-Klicks hintereinander», Zeile mit
`toHaveURL(/\/$/)`)

**Beobachtung:** Nach dem Merge der Lizenz-Kästchen war `dev` rot: auf iPhone (WebKit, Linux) blieb
die Adresse auf `/profil` statt `/`. Derselbe Stand war auf dem Branch komplett grün; die
Wiederholung des Jobs war grün. Der Test berührt die Lizenznummer nicht.

**Ursprung:** CI-Lauf auf `dev` nach dem Merge von `feat/lizenznummer-kaestchen`.

**Einschätzung:** Wahrscheinlich Zeitbudget/Reihenfolge der zwei Klicks unter Last. Rote CI auf
`dev` stoppt die Auslieferung auf Test still; tritt es wieder auf, Trace holen (Netzwerk) und den
Test robuster machen.

### 2026-12-05 — Lizenznummern in alter Form bleiben bis zur nächsten Eingabe

**Thema:** Daten

**Fundort:** `src/lib/server/admin/angaben.ts` (`lizenznummerBisher`), Tabelle `mitglied`

**Beobachtung:** Seit der Lizenznummer in der Form von Swiss Tennis (123.45.678.9) bleibt eine schon
gespeicherte Nummer in alter Form (z. B. ohne Punkte, oder Beispieldaten mit sechs Ziffern auf Test)
unverändert, bis jemand sie neu eingibt. In der Datenbank stehen also gemischte Formen.

**Ursprung:** Review des Fixes «Lizenznummer mit Punkten».

**Einschätzung:** Heute ohne Folgen (die Nummer wird nur angezeigt). Vor der Liste zum Einfügen in
Advantage (#74) einmal vereinheitlichen oder beim Ausgeben in Form bringen; Altbestand auf Test
vorher zählen (nur Formen, keine Nummern ausgeben).

### 2026-12-05 — Geburtsdatum später im laufenden Jahr wird angenommen

**Thema:** Code

**Fundort:** `src/lib/server/admin/angaben.ts` (`leseDatum`)

**Beobachtung:** Die Prüfung «nicht in der Zukunft» vergleicht nur das Jahr. Am 05.12.2026 geht
z. B. der 24.12.2026 durch. Spec und Plan von #46 sahen «nicht nach heute» vor.

**Ursprung:** Finales Review von #46 (Entscheid in der Umsetzung: Jahr statt eigener Zeit-Option).

**Einschätzung:** Praktisch ohne Folgen (ein Geburtsdatum in den nächsten Wochen kommt in Fairgate
nicht vor). Wäre mit `jetzt` aus den Diensten in wenigen Zeilen genau.

### 2026-12-05 — Excel-Kurzdatum macht beim Einlesen alle Geburtsdaten zu Zeilenfehlern

**Thema:** Code

**Fundort:** `src/routes/verwaltung/einlesen/+page.svelte` (Klappe «Aufbau der Datei»)

**Beobachtung:** Öffnet jemand den Fairgate-Export in Excel und speichert ihn neu, schreibt Excel
das Datum je nach Systemeinstellung zweistellig (01.02.80). Jede Zeile mit Geburtsdatum wird dann
fehlerhaft. Die Seite sagt nicht, dass das Jahr vierstellig sein muss.

**Ursprung:** Finales Review von #46.

**Einschätzung:** Abweisen ist richtig (zweistelliges Jahr ist mehrdeutig). Offen ist nur ein
Hinweis im Aufbau-Text, etwa «Geburtsdatum vierstellig, die Datei nicht in Excel neu speichern».
Erst angehen, wenn es im Probelauf vorkommt.

### 2026-11-30 — Ein Rückfall beim Neuaufsetzen legt trotz TESTDATEN=aus die Testdaten an

**Thema:** Betrieb

**Fundort:** `betrieb/bin/ausliefern` (`rueckfall_test`), `scripts/testdaten.ts`

**Beobachtung:** Scheitert die Auslieferung, die Test leer neu aufsetzen soll, setzt der Rückfall
Test mit dem alten Image neu auf. Kennt dieses den Schalter `TESTDATEN` noch nicht, entstehen doch
die erfundenen Konten samt Erika als MyTCO-Admin.

**Ursprung:** Review des Branches `docs/issue-40` (#40).

**Einschätzung:** Nur beim ersten Neuaufsetzen mit dem Schalter möglich und sofort sichtbar
(Protokollzeile fehlt). Vor Akt 0 das Protokoll prüfen; sonst harmlos.

### 2026-11-30 — Die Person für CM-Leitung und Sepp Spät hat in Akt 1 rund 25 Schritte

**Thema:** Testgruppe

**Fundort:** `docs/testgruppe.md`, Einsatzliste Akt 1 (1.1 und 1.3)

**Beobachtung:** Wer CM-Leitung und Spätzünder spielt, macht in Akt 1 den Einstieg zweimal (zwei
Handys) und richtet die Probe-CM ein, deutlich mehr als die angekündigten 15 Minuten.

**Ursprung:** Review des Branches `docs/issue-40` (#40).

**Einschätzung:** Mit der Person absprechen oder den Einstieg von Sepp auf Akt 2 schieben (Sepp hat
dort nur drei Schritte).

### 2026-11-30 — Ein Zähler-Commit einer anderen Session löscht den laufenden Probelauf

**Thema:** Betrieb

**Fundort:** `betrieb/test-neu-aufsetzen`, `docs/testgruppe.md` (Abschnitt Voraussetzungen, «Während des Laufs»)

**Beobachtung:** Erhöht eine parallele Session während des Probelaufs den Zähler (etwa für die
Checkliste vor dem Release), setzt der nächste Merge nach `dev` Test neu auf und löscht alle Daten
der Testgruppe. Davor schützt nur ein Satz in `docs/testgruppe.md`.

**Ursprung:** Review des Branches `docs/issue-40` (#40).

**Einschätzung:** Hinweis im Skill `tco-branching` oder eine Sperre (z. B. Datei, die `ausliefern`
liest) für die Dauer des Laufs prüfen.

### 2026-11-29 — Favicon und app.html widersprechen sich bei der Freigabe des Wappens

**Thema:** Design

**Fundort:** `static/favicon.svg:2` («Freigabe des Vereins steht aus»), `src/app.html:14` («vom Verein freigegeben (K-13)»)

**Beobachtung:** Die zwei Kommentare sagen Gegensätzliches über die Freigabe des Wappens.

**Ursprung:** Review des Branches `docs/lizenz-mit` (ADR-014).

**Einschätzung:** Mit dem Stand von K-13 in den Abklärungen abgleichen und den veralteten Kommentar
korrigieren.

### 2026-11-24 — `npm ci` kostet jeden CI-Job rund 50 Sekunden

**Thema:** Code

**Fundort:** `.github/workflows/check.yml` (Schritt `npm ci --ignore-scripts` in `pruefen`, `e2e` und weiteren Jobs)

**Beobachtung:** Seit die E2E-Tests in zwölf Teilen laufen, ist der Vorlauf jedes Jobs der grösste Posten bis Test: `npm ci` braucht 45–52 s, obwohl `setup-node` den npm-Cache schon mitbringt (B: Schrittzeiten von Lauf 45491470229). Der längste E2E-Teil und `pruefen` enden etwa gleichzeitig (4:03 bzw. 4:07); ein Aufteilen von `pruefen` brächte darum nur Sekunden.

**Ursprung:** CI-Beschleunigung `chore/ci-shards` (Wartezeit bis Test 11:11 → 5:20).

**Einschätzung:** Ein Zwischenspeicher für `node_modules` (Schlüssel aus `package-lock.json` und Node-Version) könnte jeden Job um rund 40 s kürzen. Vorher klären: Gefahr eines vergifteten Speichers aus einem Branch (GitHub trennt Caches nach Branch, `dev` und `main` lesen nur eigene), Grösse des Speichers, und ob `npm ci` dann noch die Integrität prüft.

### 2026-11-24 — Die Container-Ablage auf GitHub räumt niemand auf

**Thema:** Code

**Fundort:** `.github/workflows/check.yml` (Job `bauen`), `betrieb/bin/ausliefern` (Aufräumen nur auf dem Server)

**Beobachtung:** Jeder Push mit Code auf `dev` legt ein Image `commit-<sha>` in die private Ablage (ghcr.io); seit `bauen` parallel zu den Prüfungen läuft, auch für rote Stände. Gelöscht wird nur auf dem Server, nicht in der Ablage; dort lagen am 24.11.2026 schon 57 Versionen (B: `gh api`, Review des Branches `chore/ci-schneller`).

**Ursprung:** Review von `chore/ci-schneller` (CI schneller bis Test).

**Einschätzung:** Kein Risiko für die Auslieferung (rote Images bekommen kein `code-…` und werden nie ausgeliefert), nur wachsender Bestand. Möglich: ein Schritt nach `freigeben`, der Versionen ohne `code-…` älter als N Tage löscht; vorher prüfen, ob die Ablage für öffentliche Repos ein Speicherlimit hat.

### 2026-12-07 — Umleitung auf Test für Testpersonen unsichtbar: Code fürs «E-Mail ändern» landete bei der Regie

**Thema:** Testgruppe

**Fundort:** `docs/testgruppe.md` (Checkliste «Erlaubt-Liste auf Test»), `src/lib/server/login/mail.ts` (`leiteUm`), Rollenbuch Doppel-Sucher Akt 2

**Beobachtung:** Der Doppel-Sucher bekam beim «E-Mail ändern» keinen Code für die neue Adresse. Die Adresse stand nicht in `MAIL_ERLAUBT`, also ging der Code an das Postfach der Regie (`MAIL_NUR_AN`). Er löste den Wechsel dreimal aus, alle Codes liefen ab. Für die Testperson sieht das aus wie ein Fehler der App. Der offene Punkt «es fehlen noch die zweiten Adressen» in der Checkliste war die Ursache; die zwei Adressen dieser Rolle sind seit 07.12. nachgetragen, die anderen Rollen haben keine.

**Ursprung:** Rückmeldung einer Testperson im Probelauf (Akt 2).

**Einschätzung:** Kein Fehler der App, die Umleitung ist gewollt (SI-17). Möglich: im Rollenbuch vor «E-Mail ändern» den Hinweis «neue Adresse vorher der Regie melden», oder die Checkliste so fassen, dass Akt 2 erst nach den zweiten Adressen startet.

### 2026-12-07 — Logs und Zustand im Speicher gehen bei jedem Neustart der App verloren

**Thema:** Betrieb

**Fundort:** `betrieb/compose.umgebung.yml` (Log-Treiber `json-file`), `betrieb/bin/ausliefern`, `src/lib/server/profil/email-wechsel.ts` (`WechselSpeicher`), `src/lib/server/login/bremse.ts`

**Beobachtung:** Beim Klären der Rückmeldung oben liess sich nicht prüfen, ob die Mails vom Vormittag ohne Fehler hinausgingen: Die Auslieferung um 11:02 hatte den Container neu erzeugt, `docker logs` zeigte nur noch die Zeit danach, der Proxy protokolliert keine Anfragen. Ein Neustart verwirft zudem angefangene Adresswechsel und alle Bremsen (Zähler pro IP, Adresse, Konto).

**Ursprung:** Rückmeldung einer Testperson im Probelauf, Prüfung auf Test.

**Einschätzung:** Für Test während des Probelaufs lästig, für Live wichtiger: Nach einer Auslieferung fehlt jede Spur eines Vorfalls davor, und die Bremsen beginnen bei null. Möglich: Logs des alten Containers vor dem Ersetzen ins Protokoll der Umgebung retten (nur feste Texte, DS-tauglich). Die Bremsen im Speicher sind ein bewusster Entscheid, nicht hier ändern.

### 2026-12-09 — Klappen mit Kurzinfo: Zahl sitzt in der Mitte der Titelzeile

**Thema:** Design

**Fundort:** `src/lib/design/karten.css` → `.klappe-titel` (`display: flex; justify-content: space-between`).

**Beobachtung:** In jeder `.karte.klappe` mit einer Kurzinfo in `.leise` (z. B. Rollen, Mitteilungsformular, Einstellungen, neu «Nicht mehr dabei») steht die Zahl in der Mitte der Titelzeile statt rechts, wie es das UI-Leitbild vorgibt.

**Ursprung:** Review von #110.

**Einschätzung:** Eine CSS-Regel (z. B. `margin-left: auto` auf `.klappe-titel .leise`), vorher alle Klappen durchsehen; das Leitbild bleibt unverändert.

### 2026-12-09 — «Zu erledigen» bleibt bis zum 31.12. des Turnierjahres stehen

**Thema:** Code

**Fundort:** `src/lib/server/cm/pendenzen.ts` → `ladePendenzen` (Regel `kontaktSichtbar`: Turnierjahr ≥ laufendes Jahr).

**Beobachtung:** Nach der CM im Sommer zeigen Karte und Spalte «Zu erledigen» weiter Punkte wie «Klassierung fehlt» oder «sucht Partner», bis das Jahr endet. Dann spielen sie keine Rolle mehr.

**Ursprung:** Schlussreview von #110; Frage an den Projektleiter offen.

**Einschätzung:** Kleine Änderung der Regel (z. B. Karte nur bis Turnierstart oder bis zum Status «abgeschlossen», sobald es ihn gibt, #75). Erst mit dem CM-Betrieb wirklich spürbar.

### 2026-12-09 — Abgemeldete mit offener Partner-Anfrage stehen in zwei Listen

**Thema:** Code

**Fundort:** `src/lib/server/cm/nicht-mehr-dabei.ts` → `ladeNichtMehrDabei`; `stelleAnfrage` (`cm/doppel.ts`) braucht keine Anmeldung.

**Beobachtung:** Wer sich in einer Doppel-Kategorie abmeldet und danach eine Partner-Anfrage stellt, steht unter «Nicht mehr dabei» und zugleich in «Zu erledigen» als «Anfrage an …».

**Ursprung:** Schlussreview von #110.

**Einschätzung:** Entspricht der Regel aus dem Entwurf («keine aktive Anmeldung»). Falls es den CM-Admin verwirrt: eine offene Anfrage als «noch dabei» zählen.

### 2026-12-09 — Turnier laden rechnet die offenen Punkte auch, wo sie keiner braucht

**Thema:** Code

**Fundort:** `src/lib/server/turnier/turniere.ts` → `ladeTurnier`; Aufrufer `postKategorien` (`turnier/schnittstellen.ts`) und die Ladefunktionen der Kategorie-Seiten.

**Beobachtung:** `ladeTurnier` ruft seit #110 immer `ladePendenzen` auf (zwei Abfragen), auch wenn der Aufrufer nur Jahr oder Status braucht.

**Ursprung:** Task- und Merge-Review von #110.

**Einschätzung:** Bei einem Turnier pro Jahr unkritisch. Falls es stört: Pendenzen nur in `getTurnier` laden oder `ladeTurnier` einen Schalter geben.

### 2026-12-09 — Zwei schnelle Reiter-Klicks: Adresse und Reiter auf «Start», Inhalt bleibt «Profil»

**Thema:** Code

**Fundort:** `tests/e2e/bewegung.test.ts` («Zwei schnelle Reiter-Klicks hintereinander»); `src/routes/+layout.svelte` (`onNavigate` mit `startViewTransition`)

**Beobachtung:** Zweites Auftreten auf der iPhone-CI (WebKit, Linux) nach dem Eintrag vom 05.12. Diesmal stimmten Adresse `/` und `aria-current` auf «Start», aber der Inhalt zeigte nach 5 s noch die Überschrift «Profil». Derselbe Stand war auf dem Branch grün. Kein Trace im Artefakt (nur Bild und `error-context.md`).

**Ursprung:** CI-Lauf auf `dev` nach dem Merge von #107.

**Einschätzung:** Eher ein echter Wettlauf zwischen zwei Navigationen samt Übergang als ein Zeitbudget: Ein Mitglied, das zweimal schnell tippt, könnte die falsche Seite unter dem richtigen Reiter sehen. Lokal mit gedrosselter Ladefunktion von `/profil` nachstellen, dann Ursache in `onNavigate` suchen.

### 2026-12-09 — Verwaltungs-E2E SI-08 reisst auf der iPhone-CI die 30 s

**Thema:** Code

**Fundort:** `tests/e2e/verwaltung.test.ts` («SI-08, A-MITGLIED-01 … sieht den Verlauf»)

**Beobachtung:** «Test timeout of 30000ms exceeded» beim Bildschirmfoto gegen Ende des Ablaufs; der Test hat kein `test.setTimeout`, drei andere in der Datei schon. Auf dem Branch grün.

**Ursprung:** CI-Lauf auf `dev` nach dem Merge von #107.

**Einschätzung:** Langer Ablauf, Zeitbudget der WebKit-CI. Tritt es wieder auf: `test.setTimeout(90_000)` wie bei den anderen langen Abläufen.
