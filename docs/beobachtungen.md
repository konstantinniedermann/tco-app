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

Letzte Auswertung: 10.12.2026

---

## Offen

### 2026-12-10 — Probelauf: Sepps Anfrage im Doppel Plausch war vor der Absage schon weg, darum keine Meldung in Akt 5

**Thema:** Probelauf

**Fundort:** `docs/testgruppe.md` (Einsätze 2.5, 3.3, 3.4, 4.2, 5.1; Prüftabelle Zeile S),
`src/lib/server/cm/anfragen.ts` → `loescheAnfragenDer`, `src/lib/server/turnier/schnittstellen.ts` →
`postKategorieAbsagen`

**Beobachtung:** Der Spätzünder bekam in Akt 5 keine Push zur Absage des Doppel Plausch. Auf Test
steht im Doppel Plausch eine Anmeldung Spätzünder + Doppel-Sucher, bestätigt am 08.12. um 19:23:55
und 8 Sekunden später zurückgezogen. Beim Annehmen löscht `loescheAnfragenDer` alle offenen
Anfragen der beiden in der Kategorie, also auch die Anfrage des Spätzünders. Als die CM-Leitung am
09.12. absagte, gab es keine offene Anfrage mehr; die Absage meldet nur offene Anfragen (FR-46), es
gab also niemanden zu benachrichtigen. Das Drehbuch nahm an, die Anfrage an die
Mitgliederverwaltung bleibe bis zur Absage liegen. Vermutlich hat der Doppel-Sucher in 3.4 im
Doppel Plausch statt im Doppel offen gehandelt (annehmen statt anfragen, abmelden statt
zurückziehen). Der Anfragen-Zähler auf Test steht bei 5, das Drehbuch sieht 4 vor. Nicht mehr
belegbar: Zeitpunkt der Absage und Häkchen «Spieler benachrichtigen» (kein Verlauf, Logs seit
dem Neustart am 10.12. weg). Das Beenden der Sitzungen (5.4) meldet bewusst nichts, und das
Push-Abo endet mit der Sitzung (FR-40).

**Ursprung:** Rückmeldung der CM-Leitung als Spätzünder, Probelauf Akt 5 (10.12.2026)

**Einschätzung:** Kein Fehler im Code, die App hat richtig gehandelt. Für den nächsten Lauf: Im
Drehbuch die beiden Doppel-Einsätze mit dem Spätzünder klarer trennen (andere Kategorie oder
deutlicher Hinweis «nur Doppel offen»), oder die Meldung zur Absage nicht von einer Anfrage
abhängig machen, die ein anderer Einsatz verbrauchen kann.

### 2026-12-11 — Eigene Teilnahme ohne Aufstellung der Runde: Seite zeigt «‹ Rangliste» statt der eigenen Reiter

**Thema:** TCO Fantasy

**Fundort:** `getFantasyAufstellung`, `src/routes/fantasy/aufstellung/[teilnahme]/[runde]/+page.ts`, `src/routes/fantasy/+page.svelte` (~87-91, `eigeneRunden`), `src/routes/fantasy/rangliste/+page.svelte` (~77).

**Beobachtung:** Hat die eigene Teilnahme in einer Runde keine Aufstellung, antwortet `getFantasyAufstellung` «nicht gefunden». Die Seite kennt dann `eigene` nicht und zeigt «‹ Rangliste» und den Reiter *Rangliste*. Erreichbar per Tippen: Nach dem 31.12. verlinkt die Startseite alle Runden (`eigeneRunden`), und unter Gesamt führt die eigene Zeile der Rangliste zur neuesten Runde. Mit den leeren Zeilen (Lücke) kommt das häufiger vor.

**Ursprung:** #116 Gesamtprüfung

**Einschätzung:** Klein. Lösung z. B. `eigene` auch bei «keine Aufstellung» mitliefern (Sichtbarkeit beachten).

### 2026-12-11 — Handliste: neue Spieler erst nach dem nächsten stündlichen Lauf wählbar

**Thema:** TCO Fantasy

**Fundort:** `scripts/fantasy-spieler.ts` (`make fantasy-spieler`), `legeSchluesselAn`.

**Beobachtung:** Das Skript legt keine Spieler-Schlüssel an, das tut nur der stündliche Lauf (`legeSchluesselAn`). Neue Spieler der Handliste sind darum erst nach dem nächsten Lauf wählbar.

**Ursprung:** #116 Gesamtprüfung

**Einschätzung:** Klein: Aufruf von `legeSchluesselAn` am Ende des Skripts, mit Test.

### 2026-12-11 — Erinnerung vor dem Stichtag zählt auch eine leere Zeile der offenen Runde

**Thema:** TCO Fantasy

**Fundort:** `src/lib/server/fantasy/melden.ts` (~183-190).

**Beobachtung:** Die Erinnerung zählt jede Zeile der offenen Runde, auch eine leere. Erreichbar nur, wenn eine Runde nach dem Festschreiben wieder aufgeht (Stichtag wandert nach hinten). Folge: höchstens eine fehlende Erinnerung.

**Ursprung:** #116 Gesamtprüfung

**Einschätzung:** Klein: `exists` auf `fantasy_platz` statt Zeile zählen.

### 2026-12-13 — Test neu aufsetzen leert den Mail-Fänger nicht

**Thema:** Betrieb

**Fundort:** `betrieb/bin/ausliefern` (`compose test down --volumes`), `betrieb/compose.umgebung.yml` (Dienst
`mailpit`, `profiles: [mailfaenger]`), `betrieb/README.md` («Mail-Fänger auf Test», «Test neu aufsetzen»).

**Beobachtung:** Laut README leert sich der Mail-Fänger, wenn Test neu aufgesetzt wird. Auf dem Server
ist der Container aber seit dem 18.11. derselbe, obwohl Test am 03.12. neu aufgesetzt wurde (Datenbank
vom 03.12.). Er hält noch 13 Mails aus dem November, alle an erfundene Konten, keine aus dem Probelauf.
Vermutlich fasst `down` ohne das Profil den Dienst nicht an; nicht nachgestellt.

**Ursprung:** #40, lesende Prüfung auf Test (13.12.2026)

**Einschätzung:** Klein, heute ohne Folgen (Codes abgelaufen, Konten gelöscht). Mitnehmen, wenn der
Mail-Fänger seinen eigenen Schutz bekommt (#39): `down` mit Profil oder `--remove-orphans` prüfen, oder
README berichtigen.

### 2026-12-13 — Erster Login: Antwortet nur `/api/profil` nicht, bleiben Unbestätigte auf der Fehlerseite

**Thema:** Erster Login

**Fundort:** `src/routes/angaben/+page.ts`, `src/routes/+layout.ts`; für den zweiten Punkt das Wappen
in `src/routes/+layout.svelte`

**Beobachtung:** Lässt sich die Sitzung prüfen, die eigenen Angaben aber nicht laden, zeigt `/angaben`
die Fehlerseite, und jede andere Seite führt wieder dorthin, bis die Störung vorbei ist. Wer über
einen Link zu einem Anlass auf `/angaben` landet und das Wappen antippt, kommt nach dem Bestätigen
zur Startseite statt zum Anlass.

**Ursprung:** Review zu #117 (am Code gelesen, nicht beobachtet)

**Einschätzung:** Beides selten. Eine Störung nur bei `/api/profil` ist unwahrscheinlich, weil beide
Schnittstellen dieselbe Datenbank brauchen. Das Wappen heisst «Zur Startseite», das Ziel zu verlieren
ist darum vertretbar. Vorschlag: abhaken, ausser die Testgruppe stolpert darüber.

### 2026-12-15 — Server-Funktionen greifen ohne mitgegebene Zeit zur eigenen Uhr

**Thema:** Bauregeln

**Fundort:** `src/lib/server/http.ts` → `jetzt`; Ersatz `?? (() => new Date())` in
`profil/email-wechsel.ts`, `admin/zugang.ts`, `login/passkey.ts`, `login/dienst.ts`; Vorgabewert in
`sitzung/schnittstellen.ts`; direkt in `src/hooks.server.ts` (Aufräumen und Festschreiben, dort auch
`holeDb()` an `dienste.ts` vorbei); Datenbank-Uhr `defaultNow()` bei `anlass.erstelltAm` und
`turnier.erstelltAm` (`db/schema.ts`), die `anlass/anlaesse.ts` und `turnier/turniere.ts` nicht setzen
(Spalten werden nirgends gelesen)

**Beobachtung:** Die Bauregel sagt «Die Zeit kommt über die Dienste (`jetzt`), nie direkt aus
`new Date()`». Diese Stellen haben eine eigene Uhr als Ersatz, falls keine Zeit hineingereicht wird,
oder nehmen sie direkt. Keine Lint-Regel und kein Prüfskript fängt das ab.

**Ursprung:** Frage des PL, ob die Trennung Svelte/TypeScript strikt eingehalten ist (Durchsicht ohne
Issue, nur gelesen)

**Einschätzung:** Harmlos im Betrieb: Die Dienste reichen die Zeit immer hinein, der Ersatz greift
nur, wenn ein Aufrufer sie vergisst. Vorschlag: Ersatz entfernen, `jetzt` zur Pflicht machen und eine
Lint-Regel gegen `new Date()` ohne Argument unter `src/lib/server/` (ausser `dienste.ts`) setzen.
Oberfläche (`.svelte`, `src/lib/fantasy/anzeige.ts`) ausgenommen, dort ist die Uhr des Geräts gewollt.

### 2026-12-15 — Verschieben im Einzel prüft nicht, ob der Spieler noch aktiv ist

**Thema:** Bauregeln

**Fundort:** `src/lib/server/cm/verwaltung.ts` → `verschiebe` (lädt `mitglied.status`, prüft ihn nicht);
`src/lib/verwaltung/turnier-anzeige.ts` → `verschiebenGesperrt` (Kommentar «der Server lehnt es sonst ab»)

**Beobachtung:** Die Oberfläche sperrt das Verschieben, wenn ein Spieler nicht mehr aktiv ist. Im Doppel
lehnt auch der Server ab (`verwaltung-doppel.ts` → `verschiebeDoppel`), im Einzel nicht. Wer die
Schnittstelle direkt aufruft, kann eine Einzel-Anmeldung eines nicht aktiven Mitglieds verschieben.
FR-46 sagt nicht, welche Seite recht hat.

**Ursprung:** Prüfung der Trennung Oberfläche/Server über alle Dateien (Agent Verwaltung, nachgelesen)

**Einschätzung:** Nur der CM-Admin kann es, Schaden gering. Entscheid nötig: Server prüft auch im Einzel
(dann Test zuerst), oder die Sperre in der Oberfläche fällt. Verstösst gegen «Ausblenden ist kein Schutz».

**Entscheid PL 15.12.2026:** Der Server prüft auch im Einzel, wie im Doppel. Kommt in den Branch der
Bereinigung (Eintrag «Bereinigung Oberfläche/Server» unten).

### 2026-12-15 — Oberfläche spiegelt Serverregeln, die auseinanderlaufen können

**Thema:** Bauregeln

**Fundort:** `src/lib/verwaltung/anzeige.ts` (Frist 1 Jahr, Bedenkzeit 7 Tage) und
`Mitgliedschaft.svelte` (Zustand vor der Löschung aus `austrittAm` abgeleitet); `src/lib/fantasy/api.ts`
(Antwortformen von Hand, ohne Typ vom Server, anders als `interclub/api.ts`); `src/lib/fantasy/aufstellung.ts`
(`MAX_TEAMS`, ein Captain); `routes/clubmeisterschaft/[id]/+page.svelte` und `doppel/[kid]` («3 Anmeldungen»
als fester Text statt `cm.grenze`); Wildcard-Filter nach Anmeldeschluss nur im Client und doppelt
(`[id]/+page.svelte`, `lib/cm/api.ts`); `mitglieder/[id]/+page.svelte` (`briefMoeglich`)

**Beobachtung:** Der Server setzt jede dieser Regeln selbst durch. Die Oberfläche rechnet sie aber mit
eigenen Werten nach; ändert sich ein Wert nur auf dem Server, zeigt sie stillschweigend Falsches (z. B. ein
falsches Datum in der Rückfrage zur Löschung). Dazu: Fantasy «Speichern» und «Mitmachen» erscheinen in der
«Ansicht als …»; der Server weist ab, die Seite meldet «Das hat nicht geklappt» (Interclub blendet aus).

**Ursprung:** Prüfung der Trennung Oberfläche/Server über alle Dateien (vier Agenten, 15.12.)

**Einschätzung:** Kein Schutzproblem. Billig jetzt: «3» aus `grenze`, Wildcard-Filter auf den Server,
Ansicht in Fantasy. Fristen und Zustand der Mitgliedschaft vom Server mitliefern lassen: wenig Aufwand,
lohnt. Fantasy-Antworttypen vom Server ableiten: grösser, beim nächsten Fantasy-Issue.

### 2026-12-15 — Prüfskripte decken drei Server-Bauregeln nicht ab

**Thema:** Bauregeln

**Fundort:** `scripts/pruefungen/bauregel.ts` (Routen ausserhalb `api/admin`); `admin/schnittstellen.ts` und
`profil/schnittstellen.ts` (einzige Schnittstellen mit `db/schema.ts`/`drizzle-orm`); `admin/loeschung.ts`
(Log mit Mitglied-IDs, laut Kommentar SI-05) und `status.ts` (Log mit Fehlercode)

**Beobachtung:** Ausserhalb `api/admin` merkt keine Prüfung, wenn eine Route die Datenbank direkt holt oder
die Antwort selbst baut (`/api/status`, `/api/kontakt`, `/api/sitzung` tun es, in `docs/arc42.md`
festgehalten). Datenbankabfragen in Schnittstellen-Dateien und Logs mit variablem Inhalt fängt auch nichts
ab. Die Logs der Löschung mit Mitglied-IDs widersprechen «Logs enthalten nur feste Texte» in der CLAUDE.md.

**Ursprung:** Prüfung der Trennung Oberfläche/Server über alle Dateien (Agent Server, nachgelesen)

**Einschätzung:** Entscheid des PL zum Log: nur Anzahl loggen oder Ausnahme in der CLAUDE.md nennen. Die
drei Abfragen aus den Schnittstellen verschieben und danach Lint-Regeln ohne Ausnahme setzen: eine kleine
Runde, sichert die Regeln künftig maschinell. Die drei Routen bleiben dokumentierte Ausnahme, ausser die
Prüfregel soll ohne Ausnahme gelten.

**Entscheid PL 15.12.2026:** Der Löschlauf loggt nur die Anzahl der Konten, keine Mitglied-IDs (Kommentar
in `loeschung.ts` anpassen; SI-05 verlangt keine IDs). Danach gilt die Log-Regel ohne Ausnahme ausser dem
begrenzten Fehlercode in `status.ts`.

### 2026-12-15 — Grosse Dateien und Kopien, für den nächsten Umbau der Seite

**Thema:** Bauregeln

**Fundort:** Oberfläche: `routes/clubmeisterschaft/[id]/+page.svelte` (406 Zeilen Skript),
`routes/profil/+page.svelte` (343, Datumsfunktionen mit Gerätezeitzone), `Anmeldungsliste.svelte` ↔
`DoppelListe.svelte` (Dialoge und Hilfen doppelt), Rückfragen von Hand (Verwaltung: Kategorie, Mitglied,
Anlass, Briefe, Einlesen; CM-Doppel-Seite; Interclub «Folgen»), Abmelde-Ablauf in `angaben` und `profil`
kopiert. Server: `fantasy/schnittstellen.ts` (512 Zeilen, Sichtbarkeitsregel und Punkte in der
Schnittstellen-Datei), `cm/anmeldungen.ts` (774), Push-Versand viermal gebaut (`mitteilung/meldung.ts`,
`fantasy/melden.ts`, `interclub/melden.ts`, `mitteilung/empfaenger.ts`), «eigene Begegnung» fünfmal

**Beobachtung:** Alles regelkonform (Bestand von Hand ist erlaubt), aber schwer zu überblicken oder
mehrfach gepflegt. Eine Regeländerung beim Push-Empfänger muss an vier Stellen nachgezogen werden.

**Ursprung:** Prüfung der Trennung Oberfläche/Server über alle Dateien (vier Agenten, 15.12.)

**Einschätzung:** Kein eigener Umbau. Jeweils mitnehmen, wenn an der Seite oder am Thema ohnehin gearbeitet
wird; Ausnahme Push-Versand: bei der nächsten Änderung an Benachrichtigungen zuerst zusammenführen.

### 2026-12-15 — Bereinigung Oberfläche/Server: in einem Branch, neue Session

**Thema:** Bauregeln

**Fundort:** die vier Einträge vom 15.12.2026 oben (Uhr, Verschieben im Einzel, Spiegel von Serverregeln,
Prüfskripte)

**Beobachtung:** Der PL hat entschieden, die kleinen Punkte gebündelt in einem `refactor/`-Branch zu
bereinigen, in einer frischen Session mit Test zuerst: Ersatz-Uhr entfernen und Lint-Regel; Verschieben im
Einzel prüft den Status; Löschlauf loggt nur die Anzahl; Werte, die die Oberfläche nachrechnet, liefert der
Server (Grenze «3», Wildcard-Filter, Fristen und Zustand der Mitgliedschaft, `briefMoeglich`); Fantasy in
der «Ansicht als …»; Abfragen aus `admin/`- und `profil/schnittstellen.ts` verschieben, dann Prüfregeln.
Nicht dabei: der Eintrag «Grosse Dateien und Kopien» (bleibt beim nächsten Umbau).

**Ursprung:** Entscheid PL nach der Prüfung über alle Dateien

**Einschätzung:** Etwa eine Session. Die Einträge oben werden mit dem Merge des Branches erledigt.
