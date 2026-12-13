[← Übersicht](index.md)

# Testkonzept

Wie MyTCO getestet wird. Gearbeitet wird testgetrieben: erst der Test, dann der Code. Ein
Fehler wird zuerst mit einem Test nachgestellt, dann behoben. Fertig ist eine Änderung erst,
wenn die CI grün ist und, bei Änderungen an der Oberfläche, Screenshots sie zeigen.

Technik nach [ADR-002](adr/adr-002-sveltekit-postgresql.md). Wie die CI aufgebaut ist und
wann ausgeliefert wird, regelt [CI/CD und Release](ci-cd-und-release.md).

## Testebenen

| Ebene | Was | Werkzeug | Läuft |
|-------|-----|----------|-------|
| Fachlogik | Fachregeln `FR-NN` aus dem [Fachmodell](fachmodell.md): Fristen, Grenzen, Zustände, Berechnungen | Vitest | `make check`, CI |
| Schnittstellen und Rechte | Jede Schnittstelle (`+server.ts`) gegen eine echte PostgreSQL; für jede Rolle, ob sie zugreifen darf ([Rollen und Rechte](rollen-und-rechte.md), `RR-NN`) | Vitest, PostgreSQL im Container | `make check`, CI |
| Ende-zu-Ende | Wichtige Abläufe durch die Oberfläche, mit Barrierefreiheits-Prüfung (N-BARRIEREFREI-01) | Playwright, axe | `make check`, CI |
| Skripte und Migrationen | Beispielskripte (`tests/scripts/`), Migrationen und Schema (`src/lib/server/db/*.db.test.ts`, `scripts/migrate.test.ts`), Prüfskripte (`scripts/**/*.test.ts`; was sie prüfen: [CI/CD](ci-cd-und-release.md)) | Vitest, PostgreSQL im Container | `make check`, CI |
| Betrieb | Einrichtungs- und Auslieferungsskripte (`betrieb/bin`) mit Ersatz-docker; Gesamtnachweis auf Docker Desktop | Vitest (`tests/betrieb`), `make betrieb-nachweis` | `make check` (Vitest-Teil), Nachweis von Hand |
| Echte Geräte | Installation, Push, E-Mail auf echten Handys | von Hand, [Checkliste](#checkliste-vor-dem-release) | vor jedem Release, sobald Test läuft |

**Fachlogik** liegt in Server-Modulen (Bauregel in ADR-002). Die Fachfunktionen bekommen
Datenbank und Zeit hineingereicht und laufen im Test gegen die echte Datenbank
(`*.db.test.ts`); Attrappen gibt es nur für Mail, Push, Uhr und Abruf. Reine Regeln ohne
Datenbank (Fristen, Berechnungen) haben daneben eigene Einheitstests.

**Oberfläche:** Keine eigenen Tests für einzelne Bausteine der Oberfläche; sie enthält keine
Fachlogik und wird über die Ende-zu-Ende-Tests und das Review geprüft. Reine Logik der Oberfläche
(z. B. `src/lib/ui/navigation.ts`, `src/lib/verwaltung/zeilenaktionen.ts`) darf Einheitstests haben.
Das gilt auch für die Bausteine, die ohne Browser laufen: der Abruf-Baustein (`src/lib/abruf.ts`),
der Wächter (`src/lib/login/waechter.ts`) und der Ablauf einer Aktion (`src/lib/cm/ablauf.ts`) haben
je Einheitstests neben der Datei. Die Ladefunktionen (`+page.ts`, `+layout.ts`) prüft
`tests/oberflaeche/ladefunktionen.test.ts` mit gestellten Antworten: wohin sie bei fehlender
Anmeldung, Rolle oder Bestätigung führen und was sie bei einer Störung zurückgeben. Er deckt das
Wurzel-Layout, die Startseite, Profil, Interclub und die Verwaltung samt Layout; nicht darin stehen
die Seiten der Clubmeisterschaft, `anlass/[id]` und die Seiten ohne Anmeldung (`datenschutz`, `hilfe`,
`willkommen`), die über die Ende-zu-Ende-Tests laufen. Die Tests der Abruf-Module stellen
`holen` über `tests/hilfen/abruf.ts` (`holer` und gestellte Antworten, deren Körper zur gemeinsamen
Liste der Fehlerwörter in `src/lib/fehler.ts` passen müssen); der Ladefunktions-Test baut seine
Antworten selbst.

**Rechte:** Die Berechtigung prüft immer der Server (ADR-001), also wird sie dort getestet.
Pro Schnittstelle gibt es einen Test, der jede Rolle durchspielt, auch ohne Login und mit
dem Konto eines anderen Mitglieds (RR-06: *eigene* und *beteiligt*): erlaubte Rollen erhalten
die Daten, alle anderen nicht. Das gesperrte Konto (RR-08) wird nicht pro Schnittstelle
geprüft, sondern einmal zentral: Die Sitzungsprüfung behandelt es wie «nicht angemeldet»
(Tests in `sitzung.db.test.ts`), und jede Schnittstelle geht über sie.

**Vertragstests der Schnittstellen:** Sie halten fest, was für alle Schnittstellen gleich gilt,
und werden rot, sobald eine Route oder ein Zusammenbau davon abweicht.

- `src/lib/server/grundpruefung.db.test.ts` (Grundprüfung): Ohne Sitzung antwortet jede
  Schnittstelle der Mitglieder 401; jede schreibende Schnittstelle weist eine Anfrage ohne JSON
  mit 415 ab; jede Schnittstelle der Verwaltung antwortet ohne Sitzung 401, ohne Rolle 403
  `kein-admin` und unbestätigt 403 `unbestaetigt`. Abweichungen stehen als benannte Ausnahmen im Test.
- `src/lib/server/routen.test.ts` (Routen-Test): Jede `+server.ts` unter `src/routes/` steht in
  einer Tabelle, und jede Methode ruft genau ihre Schnittstellen-Funktion mit den Diensten ihres
  Einstiegs auf; Routen der Verwaltung rufen nur Einträge der Listen der Verwaltung, die übrigen nur
  Listen der Mitglieder, dazu die fünf Schnittstellen von Login und Sitzung ohne Liste (`getSitzung`
  und vier des Logins); der Name der Funktion beginnt mit der Methode (`get…` zu GET, `post…` zu
  POST). Zwei Routen sind benannte Ausnahmen mit eigenem Test: `/api/kontakt` und `/api/status`.
- `src/routes/api/bremsen.db.test.ts` (Bremsen-Test): Die Grenzen je Adresse und je IP zählen über
  alle Einstiege der Dienste zusammen (SI-04, SI-09).
- `src/routes/api/mail-nur-an.db.test.ts`: Mit gesetztem `MAIL_NUR_AN` geht jede Mail über jeden
  Einstieg nur an diese Adresse, und der Betreff nennt den ursprünglichen Empfänger (SI-17).

Die Listen, über die diese Tests laufen, stehen an je einer Stelle: `tests/hilfen/verwaltungs-listen.ts`
(Verwaltung) und `tests/hilfen/mitglieder-listen.ts` (Mitglieder). Eine neue Liste kommt dort hinein,
sonst wird der Routen-Test rot, sobald eine Route ihre Funktionen ruft; für die Verwaltung gehört sie
auch in die Bauregel (`scripts/pruefungen/bauregel.ts`).

**Rechte-Matrix der Admin-Rollen:** `src/lib/server/admin/rechte-matrix.db.test.ts` ruft jede
schreibende Schnittstelle der Verwaltung als MyTCO-Admin auf und erwartet überall ausser bei
den Rollen eine Absage, ohne dass sich in der Datenbank etwas ändert; dazu Lesen je Bereich und
die fremden Bereiche der anderen Rollen. Eine neue schreibende Schnittstelle fällt dort
automatisch hinein. Den Riegel von *Ansicht als …* (SI-20) prüfen
`src/lib/server/ansicht-riegel.test.ts` und `src/lib/server/admin/ansicht.db.test.ts`.

**Ende-zu-Ende** in drei Umgebungen:

| Umgebung | Steht für |
|----------|-----------|
| Safari-Engine (WebKit), Handygrösse | iPhone, gut die Hälfte der Mitglieder (ADR-001) |
| Chrome, Handygrösse | Android |
| Chrome, Desktop | Verwaltung am PC |

**Passkey:** Die Ende-zu-Ende-Tests nutzen einen virtuellen Authenticator (Chrome DevTools
Protocol) und laufen darum nur in Chrome. WebKit bietet das nicht, die Safari-Engine prüft
den Passkey-Ablauf also nicht. Wie sich ein echter Authenticator auf iPhone und Android
verhält, zeigt allein die [Checkliste](#checkliste-vor-dem-release).

Die Ende-zu-Ende-Tests decken die Abläufe einer Etappe ab, nicht jede Einzelheit. Heute
(`tests/e2e/`): Login per Einmal-Code und eingeloggt bleiben, Passkey, Startseite, Hilfe und
Datenschutzerklärung ohne Login, Profil mit E-Mail-Wechsel und Rufname, Benachrichtigungen, Anlässe,
Mitteilungen, Verwaltung mit Rollen, Einlesen einer Datei, Briefe einzeln und als Serie mit Druckansicht, Austritt,
Löschen und Auskunft, Turnier und Kategorien,
CM-Anmeldung mit Wildcard-Antrag und Anmeldungen verwalten, Doppel mit Partner-Anfragen und Doppel-Verwaltung durch den CM-Admin, Kontaktdaten in den Anmeldelisten, Gespräch mit der Turnierleitung, Seite einer Kategorie, Interclub-Resultate, Navigation und Tiefe der Seiten, Titel in der Kopfleiste, Verwaltung am PC (klebender Seitenkopf, einzeilige Tabellen mit «Ändern»), Sortieren, Filtern und Spaltenbreite in den Listen der Verwaltung, Neuladen nach einer neuen Auslieferung, dazu Bedienung (Wappen,
Statusleiste, Fusszeile, Fokusrahmen). Drei Dateien halten das Verhalten der gemeinsamen Bausteine der
Oberfläche fest: `waechter.test.ts` (wohin jede Adresse ohne Anmeldung, ohne Rolle oder ohne Bestätigung führt,
auch nach abgelaufener Anmeldung mitten in einer Aktion; bei den vier Listen der Verwaltung bleibt eine
Störung beim ersten Laden eine Meldung in der Seite, und die Mitgliederliste fragt beim Öffnen genau einmal), `cm-ablauf.test.ts` (Satz, Neuladen und Fokus nach jeder Aktion auf der CM-Seite
der Mitglieder) und `anmeldungsliste-ablauf.test.ts` (die Rückfragen der Anmeldelisten der Verwaltung:
Warnungen, «Trotzdem», Fehler, Folge-Satz). `erster-login.test.ts` hält den ersten Login fest (FR-02): Fehlendes
ergänzen, Vollständiges mit einem Tipp bestätigen, danach weiter zum gewünschten Ziel. Alle anderen
Testkonten gelten als bestätigt (`legeMitgliedAn`); «offen» ist mit `angabenOffen` eine ausdrückliche Wahl.

**Hilfen der Ende-zu-Ende-Tests** (`tests/e2e/hilfen/`): `login.ts` legt Konten, Mitglieder und
Brief-Codes an, `turnier.ts` Turniere, Anmeldungen und Nachrichten, `anlass.ts` Anlässe, `mail.ts`
liest Codes aus Mailpit, `seite.ts` bündelt die Prüfungen der Seite (Konsole, Barrierefreiheit,
Warten aufs Vorladen, Pfad, Aktion wählen, Aufklappbereich), `geraet.ts` stellt Start vom Symbol und Install-Angebot nach, `passkey.ts`
schaltet den virtuellen Authenticator ein; `verbindung.ts` hält Datenbank und Login-Dienst je
Testprozess, `umgebung.ts` die Werte, die auch der Server bekommt. Brief-Codes, Rollen, Turniere,
Kategorien, Anlässe, Anmeldungen und Nachrichten legen sie über die Fachlogik des Servers an;
Mitglied und Konto sowie Telefon, Austritt, Fristen und die Bestätigung der Verwaltung setzen sie
direkt in der Datenbank; sie schicken nie eine Mail. Die Hilfen der Einheits- und
Datenbanktests liegen unter `tests/hilfen/`: `mitglieder.ts` (Mitglied anlegen),
`anfrage.ts` (Ereignis einer Route), `eigene-datenbank.ts` (eigene Datenbank einer Testdatei),
`turnierjahre.ts` (Turnierjahr je Testdatei), `interclub.ts`, `passkey-pruefer.ts`, `abruf.ts` und die
zwei Listen oben.

**Grenzen pro IP:** Alle Browser eines Laufs kommen von 127.0.0.1 an denselben Server; die
Grenze von 10 Code-Anfragen pro IP und Stunde (SI-04) gilt für den ganzen Lauf, Login-Codes
und E-Mail-Wechsel zusammen. Jeder Test braucht darum nur die nötigen Anfragen; den Login mit
der neuen Adresse nach einem E-Mail-Wechsel prüft nur das iPhone.

**Einstiegsseite im Handy-Browser:** Ohne Sitzung führt `/` auf den Projekten `iphone` und
`android` nach `/willkommen`, nicht nach `/login`. Ein E2E, der ohne Sitzung `/` aufruft oder
nach dem Abmelden die Login-Seite erwartet, ruft vorher `startetVomSymbol(page)` aus
`tests/e2e/hilfen/geraet.ts` auf, auch in einem zweiten `browser.newContext()`.

**Mails lokal:** Mailpit lauscht auf `127.0.0.1:51025`. Eine ältere eigene `.env` kann noch
`smtp://localhost:51025` enthalten; ob das ankommt, hängt am DNS des Netzes. Kommen bei
`make dev` keine Mails an, dort `127.0.0.1` setzen. Die E2E setzen die Adresse selbst.

## Abdeckung

Die CI misst, welcher Code durch Tests läuft. **Mindestens 90 %** gilt für Fachlogik und
Rechte-Prüfung (`src/lib/server/`, dazu die Fachlogik, die auch im Browser läuft: `src/lib/turnier/`,
`src/lib/anlass/stand.ts` und `zeit.ts`, der Abruf-Baustein `src/lib/abruf.ts` und die Ablauf-Funktion `src/lib/cm/ablauf.ts`); darunter schlägt die CI an. Für die Oberfläche gibt es keine Zahl; dort
zählen die Ende-zu-Ende-Tests und das Review.

## Anforderung → Testfall

Jeder Test, der eine Fachregel, einen Grundsatz oder eine Anforderung prüft, nennt im Namen die ID, z. B.
`FR-24: Einmal-Code gilt nur einmal` oder `RR-04: Datenbank enthält den Brief-Code nicht im Klartext`.
Ein Test darf mehrere IDs nennen.

Die CI prüft, dass jede dieser IDs mindestens einen Test hat (sie sucht die ID irgendwo in
einer Testdatei; dass sie im Namen des richtigen Tests steht, sichert das Review):

- jede Fachregel `FR-NN` aus dem Fachmodell,
- jeder Grundsatz `RR-NN` aus Rollen und Rechte,
- jede funktionale Anforderung (`A-…`) mit Status `umgesetzt` in den
  [Anforderungen](anforderungen/anforderungen.md); ist sie nur von Hand prüfbar (z. B.
  A-LOGIN-01, Brief per Post), zählt ihr Punkt in der
  [Checkliste vor dem Release](#checkliste-vor-dem-release) als Test.

Als Test zählt nur eine Datei, die Vitest oder Playwright auch ausführt; eine Testdatei
ausserhalb ihrer Muster (`scripts/pruefungen/testmuster.ts`) ist ein Fehler.

Fachregeln und Grundsätze von Etappen, die noch nicht gebaut sind, nimmt die Prüfung aus.
Massgebend ist die Spalte *Status*: Die CI verlangt einen Test nur für `umgesetzt`.
Nicht-funktionale Anforderungen (`N-…`), Datenschutz-Vorgaben (`DS-NN`) und
Sicherheits-Vorgaben (`SI-NN`, [Sicherheitskonzept](sicherheitskonzept.md)) erhalten
Tests, wo sie prüfbar sind (z. B. DS-06: keine Einmal-Codes im Log), ohne Pflicht.

## Testdaten

Nur erfundene Personendaten (DS-08); öffentliche Daten ohne Personennamen, etwa die Interclub-Resultate der Teams von Swiss Tennis, dürfen 1:1 verwendet werden. Nie echte Mitgliederdaten, auch nicht zur Fehlersuche und nie
eine Kopie der Datenbank vom Server. Die Regeln unten gelten für Daten im Repo.

- Wenige erfundene Personen, von Hand geschrieben und fest im Repo, ohne Generator für Namen
  oder Adressen. Seed-Daten und Testdaten der Test-Umgebung
  (beide aus `scripts/erfundene-mitglieder.ts`; Mona, Theo und Nils, der seine Angaben noch nicht bestätigt hat (FR-02), nur lokal aus `scripts/seed-lokal.ts`); der Musterbrief nimmt dieselbe erste Person, aber mit eigener Adresse.
  Die Beispiel-GV (`scripts/beispiel-anlass.ts`) legt für `make seed` fünf weitere erfundene
  Mitglieder an, das Beispielturnier (`scripts/beispiel-turnier.ts`) sechs weitere erfundene
  Spieler mit Login (ohne Brief-Code), mit Einzel- und Doppel-Anmeldungen, einem Wildcard-Antrag, Spielern, die einen Partner suchen, und einer offenen Partner-Anfrage; Kontaktperson ist Hanna Muster (CM-Admin). `make seed` legt dazu
  drei Beispielgespräche an und spielt, wie jeder E2E-Lauf, die Interclub-Beispieldaten der
  Saison 2026 ein (`scripts/beispiel-interclub.ts`, `scripts/beispiel-interclub/`): Resultate
  der Teams wie bei Swiss Tennis, Namen und Personennummern der Einzelpartien erfunden (DS-08).
- Ausnahme für die lokale Datenbank: Der Testbestand von `make seed`
  (`scripts/beispiel-mitglieder.ts`) kombiniert feste Vornamen mit erkennbar erfundenen
  Nachnamen zu 185 Mitgliedern (zusammen mit den Personas rund 200), ohne Zufall und ohne
  Bibliothek; dazu ein zweiter Anlass mit gemischten Antworten. Er ist bei jedem Lauf gleich und
  legt nichts doppelt an. Nach derselben Regel füllt `scripts/beispiel-turnier-fuellung.ts` das
  Beispielturnier mit 80 weiteren erfundenen Spielern (Login ohne Brief-Code) auf 10 Kategorien zu
  je 10–16 Anmeldungen auf.
- Jeder E2E-Lauf (`npm run e2e`, also auch `make e2e`, `make check`, der Pre-Push-Hook und die
  CI) läuft über `scripts/e2e.ts` auf einer eigenen, frisch angelegten Datenbank
  (`mytco_e2e_<Zeit>_<Zufall>`) und löscht sie danach; Reste abgebrochener Läufe, die älter als
  ein Tag sind, räumt der nächste Lauf weg. Die lokale Datenbank `mytco` gehört so nur
  `make seed`, `make dev` und `make dev-handy` und wächst nicht mit den Testkonten der Läufe.
  Ebenso baut jeder Lauf in einen eigenen Ordner (`.e2e-build/<Name der Datenbank>/`, über
  `MYTCO_E2E_BUILD` in `vite.config.ts`) und löscht ihn danach: Ein anderer Build im selben Ordner
  gäbe dem laufenden Server sonst eine neue `version.json`, und SvelteKit lüde Fehlerseiten endlos
  neu.
- Datenbanktests, die auf der gemeinsamen Test-Datenbank ein Turnier anlegen, nehmen ihr Turnierjahr
  aus `tests/hilfen/turnierjahre.ts`: Jede Testdatei hat dort ihren eigenen Bereich von Jahren, kein
  Jahr gehört zwei Dateien. So trifft kein Test das Jahr eines anderen, auch nicht parallel; eine
  neue Datei bekommt einen freien Bereich (`turnierjahre.test.ts` prüft, dass sich keine zwei
  überlappen). Dateien mit eigener Datenbank (`tests/hilfen/eigene-datenbank.ts`) können feste
  Jahre setzen.
- Tests, die ein Mitglied anlegen, geben ihm eine eindeutige Adresse
  (`test-<UUID>@example.org`), damit parallele Tests einander nicht stören.
- E-Mail-Adressen nur `@example.org` (für Beispiele reserviert). Telefonnummern mit der Vorwahl
  00, die es nicht gibt: `+41 00 …`, national `000 …`. Strassen erfunden.
- Die CI meldet in Testdaten (auch denen der Test-Umgebung), Seed-Daten, Beispieldaten (auch in
  Ordnern `beispiel-…`) und Musterbrief jede andere Mail-Domain und jede Schweizer Telefonnummer
  mit einer anderen Vorwahl (`scripts/pruefungen/testdaten.ts`).
- Einmal-Codes und Sitzungen in Tests sind erzeugt, nie fest eingetragen.

## Screenshots als Nachweis

Playwright macht bei jedem Ende-zu-Ende-Test Screenshots in Handy- und Desktop-Grösse. Die
CI legt sie als Anhang des Laufs ab (höchstens 30 Tage); der PR verlinkt den Lauf. Ein
Pixelvergleich findet nicht statt: Screenshots belegen, dass etwas so aussieht, sie
blockieren keine gewollte Design-Änderung.

## Checkliste vor dem Release

Jeder Punkt hat eine Art, wie er geprüft wird: **automatisch (CI)**, **Prüflauf Test**
(`make test-pruefung`) oder **von Hand** in einer Runde pro Gerät. Wo ein Punkt in zwei Teilen
steht, prüft jeder Teil etwas anderes (z. B. Hilfe: CI das Verhalten, der Prüflauf die echte
Auslieferung, die Handrunde den Inhalt des Kontakts). Jeder Punkt nennt die IDs, die
er prüft. Das Ergebnis jedes Releases steht im Release-PR (Vorlage `.github/release-pr.md`,
Ablauf [CI/CD und Release](ci-cd-und-release.md#ablauf)).

Geprüft wird auf der [Test-Umgebung](ci-cd-und-release.md#umgebungen) `test.my.tcolten.ch` (bis
K-10.2 unter der Übergangsadresse), auf dem Image mit der neuen Nummer. Test behält seine Daten
über Auslieferungen hinweg. Was eine frühere Runde geändert hat (E-Mail-Adresse, Passkey,
Push-Abos), bleibt stehen.

**Solange die [ständige Testgruppe](testgruppe.md#ständige-testgruppe) auf Test ist**, gilt: Die
erfundenen Mitglieder (Erika Beispiel, Kurt Erfunden, Hanna Muster) gibt es dort nicht; wo ein Punkt
unten Erika oder ihren Brief-Code nennt, nimmt der Projektleiter ein erfundenes Mitglied, das er
selbst anlegt, mit Brief aus der Verwaltung. Neu aufgesetzt wird Test nicht für eine Runde, weil das
die Konten der Testpersonen löscht. Mails gehen an die Adressen in `MAIL_ERLAUBT` echt, alle übrigen
an das Postfach der Regie; der Mail-Fänger bekommt keine. Darum `make test-pruefung`
nicht starten: Es legt zwei Prüfkonten an und findet dann keine Codes. Das ist vor dem nächsten
Release zu lösen (#39). Mitteilungen aus einer Handrunde gehen an echte Testpersonen: vorher im Chat
ansagen oder nur an eine Auswahl schicken.

**Ohne Testgruppe:** Die erfundenen Mitglieder (alle `@example.org`) entstehen neu, wenn Test neu
aufgesetzt wird (Zähler `betrieb/test-neu-aufsetzen`,
[Test neu aufsetzen](../betrieb/README.md#test-neu-aufsetzen)), und dann kommt ein Brief-Code für
Erika Beispiel per E-Mail. Alle Mails gehen über die Umleitung (`MAIL_NUR_AN`) in den Mail-Fänger
unter `/_mail/`; der Betreff nennt den ursprünglichen Empfänger.

Test läuft seit 18.11.2026 auf dem Server
([#39](https://github.com/konstantinniedermann/tco-app/issues/39)).

### Automatisch (CI)

Beleg ist der grüne CI-Lauf auf dem Commit des Doku-Abgleichs (E2E auf iPhone, Android und
Desktop, nachgestellt). Was nur ein echtes Gerät zeigt, steht zusätzlich in einer Handrunde.

- Hilfe ohne Login über die Fusszeile, der Kontakt steht da (A-HILFE-01): `tests/e2e/hilfe.test.ts`
- Erster Login: Seite «Stimmen deine Angaben?», Pflichtangaben, Ziel danach, Admin vor der Verwaltung
  (A-LOGIN-03, FR-02): `tests/e2e/erster-login.test.ts`
- Selbständerung erscheint in der Verwaltung unter *Für Fairgate* und verschwindet nach dem
  Abhaken; eine Änderung der Verwaltung mit «Für Fairgate vormerken» erscheint ebenso
  (A-KONTO-02): `tests/e2e/verwaltung.test.ts`
- Wappen führt zur Startseite, mit offener Tastatur schliesst es nur die Tastatur, Rückfrage
  «Nicht gespeichert – trotzdem verlassen?» mit *Abbrechen* und *Verlassen* (Leitbild
  «Ungespeicherte Änderungen»): `tests/e2e/wappen.test.ts`
- Rollen: Rolle CM-Admin vergeben, *Ansicht als CM-Admin* mit Band, ohne Speicher-Tasten,
  *Beenden*, Rolle entziehen (A-ROLLE-01, A-ROLLE-09): `tests/e2e/verwaltung.test.ts`; Riegel für
  eine schon offene Seite (SI-20): `src/lib/server/ansicht-riegel.test.ts`,
  `src/lib/server/admin/ansicht.db.test.ts`; Rechte je Rolle: `rechte-matrix.db.test.ts`

### Prüflauf Test

`make test-pruefung` vom Mac des Projektleiters, nach dem Merge des Abgleichs, sobald Test die
neue Nummer zeigt. Er nutzt eigene erfundene Prüfkonten (Paul und Pia Prüflauf) und legt sie an,
falls sie fehlen; die Personas fasst er nicht an. Ergebnis: Tabelle «ok / rot» und Screenshots
unter `test-results/test-server/`.

- Fusszeile zeigt die Nummer von `dev` und den Commit seines Code-Stands
- Login mit Einmal-Code per E-Mail (A-LOGIN-10)
- Verwaltung öffnet mit Code per Mail (SI-08, A-ROLLE-02)
- Hilfe ohne Login über die Fusszeile (A-HILFE-01)
- Zeitgeber läuft: Löschfristen (FR-26, K-50.3, K-38) und Interclub-Abruf; die laufende Saison hat
  einen Abruf in den letzten 26 Stunden (#81)
- Ein MyTCO-Admin ist festgelegt (`admin-festlegen`)

### Von Hand

**Welche Runden:** Bei jedem Release die *Grundrunde*, dazu die Punkte der übrigen Runden, die
das Release seit dem letzten Release berührt; Claude wählt sie anhand von
[Versionen](versionen.md) und den geänderten Pfaden aus und begründet die Auswahl im PR. Die
*volle Runde* (alle Punkte unten) ist fällig vor dem Einschalten von Live und wenn ein Release
Login, Passkey, Push, Startbildschirm oder Briefe ändert. Solange Live aus ist, darf die
Android-Runde mit Grund ausgesetzt werden («Android: ausgesetzt, Grund …» im PR); vor dem
Einschalten von Live wird sie nachgeholt, danach ist sie Pflicht. Ein iPhone hat der
Projektleiter; Android prüft eine externe Person, am einfachsten jemand mit Android aus der [ständigen Testgruppe](testgruppe.md#ständige-testgruppe).

#### Grundrunde (je Gerät etwa 5 Minuten)

- [ ] iPhone **und** Android: MyTCO lässt sich auf den Startbildschirm legen und startet von dort
- [ ] Login mit Einmal-Code klappt; nach Neustart des Handys weiterhin eingeloggt (A-LOGIN-08, A-LOGIN-09)
- [ ] Push in der App vom Startbildschirm: Push einschalten, als Mitglieder-Admin eine Mitteilung
  zu einem Anlass schicken → sie kommt an, ein Tipp darauf öffnet den Anlass; nach dem Abmelden
  kommt keine mehr an (FR-40, FR-44)

#### iPhone-Runde (Safari, App vom Startbildschirm)

- [ ] Code per E-Mail anfordern, App ganz schliessen, wieder öffnen → das Feld «Code aus der Mail»
  steht da (A-LOGIN-10)
- [ ] Passkey: nach einem Code-Login einrichten (die Abfrage erscheint beim ersten Tippen),
  abmelden, mit Passkey anmelden; die Abfrage darf sich nicht wiederholen oder hängen (A-LOGIN-07,
  [ADR-005](adr/adr-005-passkey-simplewebauthn.md), Restrisiken)
- [ ] QR-Code scannen → Einstiegsseite mit Anleitung; Schritte und Beschriftungen stimmen mit
  Safari überein; nach dem Ablegen startet MyTCO vom Symbol direkt mit dem Login (A-HILFE-02)
- [ ] Anlass «In den Kalender»: der Termin landet mit Datum, Zeit und Ort im Kalender (A-ANLASS-01,
  SI-19); vorher als Erika in der Verwaltung einen Anlass anlegen (frisch aufgesetzt hat Test
  keinen)
- [ ] Erster Login mit einem neuen Konto: «Stimmen deine Angaben?» kommt einmal, Telefon wird verlangt,
  «Später im Profil angeben» geht, nach «Stimmt, weiter» kommt sie nicht wieder (A-LOGIN-03, FR-02)
- [ ] Telefon und Adresse im Profil ändern; E-Mail ändern, in die Mail-App wechseln und zurück →
  Schritt 2 mit den zwei Code-Feldern steht da, beide Mails kommen an (über die Umleitung), danach
  Login mit der neuen Adresse (A-KONTO-01, A-KONTO-02, SI-09)
- [ ] Bewegung: Reiterwechsel blendet über, Hilfe schiebt sich herein und mit «‹ Start» hinaus,
  Aufklappbereich öffnet weich, der Seitentitel blendet beim Scrollen in die Kopfleiste über, auch
  in der Verwaltung; kein grauer Tipp-Blitz, kein Link-Menü beim langen Drücken; mit «Bewegung
  reduzieren» alles ohne Bewegung (UI-09, #54)
- [ ] Kopfleiste und Reiter bleiben beim Scrollen stehen, auch in der Verwaltung, ohne hellen
  Schleier über Uhr und Akku (Leitbild «Statusleisten-Band»); Tipp auf einen Reiter wirkt auch,
  während der Inhalt nachläuft; mit offener Tastatur sind die Reiter weg, die Kopfleiste bleibt,
  nichts springt, «Weiter» führt ins nächste Feld (Leitbild «Eingabe mit Tastatur», #54)
- [ ] Tipp aufs Wappen in der App vom Startbildschirm führt zur Startseite; mit offener Tastatur
  schliesst er nur die Tastatur (Leitbild «Ungespeicherte Änderungen»)

#### Android-Runde (Chrome)

Für eine externe Person ohne Repo und GitHub geschrieben. Sie bekommt dazu getrennt: Adresse und
Passwort von Test und ein erfundenes Mitglied (wer zur Testgruppe gehört, nimmt das eigene Konto), und meldet pro Punkt «klappt» oder was sie sieht.

- [ ] Taste «MyTCO installieren» öffnet den Dialog von Android; die Anleitung über das Menü stimmt
  mit Chrome überein; im Samsung-Browser beobachten, ob die Anleitung passt (A-HILFE-02)
- [ ] Passkey: einrichten und anmelden (A-LOGIN-07)
- [ ] Anlass «In den Kalender»: der Termin landet mit Datum, Zeit und Ort im Kalender (A-ANLASS-01, SI-19)
- [ ] Bewegung wie in der iPhone-Runde: Reiterwechsel, Hilfe, Aufklappbereich, Seitentitel, kein
  Tipp-Blitz, «Bewegung reduzieren» (UI-09, #54)
- [ ] Kopfleiste, Reiter und Tastatur wie in der iPhone-Runde (Leitbild «Statusleisten-Band»,
  «Eingabe mit Tastatur», #54)
- [ ] Tipp aufs Wappen in der App vom Startbildschirm führt zur Startseite; mit offener Tastatur
  schliesst er nur die Tastatur (Leitbild «Ungespeicherte Änderungen»)

#### PC- und Papier-Runde (Projektleiter)

- [ ] QR-Code aus einem Testbrief öffnet MyTCO; im Brief für Live steht `my.tcolten.ch` (A-LOGIN-01, A-LOGIN-04)
- [ ] Brief aus der Druckansicht der Verwaltung in Chrome und in Safari auf Papier drucken
  (Massstab 100 %): Adresse liegt im Fenster des Kuverts C5/6, eine Seite je Brief (A-LOGIN-01)
- [ ] Anmeldung am PC mit dem Passkey vom Handy per QR-Code (A-LOGIN-07)
- [ ] Verwaltung am PC: die geänderten Funktionen des Releases einmal durchgehen
- [ ] Seite Hilfe: der Kontakt stimmt inhaltlich (A-HILFE-01)

#### Saisonal

- [ ] Interclub: Team folgen, nach neuem Endstand mit Spielbericht kommt ein Push (ab Saisonstart
  Mai 2027, #81)

#### Einmal vor 1.0.0 (Live)

Was der [Probelauf der Testgruppe](testgruppe.md) auf Test nicht prüfen konnte:

- [ ] Live läuft unter der endgültigen Adresse `my.tcolten.ch` (K-10)
- [ ] Ein neuer Code per Mail kommt auf Live bei verbreiteten Anbietern (Bluewin, Gmail, GMX,
  iCloud) an und landet nicht im Spam (A-LOGIN-10)
- [ ] Die Datenschutzerklärung ist auf Live erreichbar (DS-09)
- [ ] Mixed, Damen-Kategorien und Damen-Doppel: anmelden, Doppel anfragen und annehmen,
  Zulassung nach Geschlecht (der Probelauf hatte keine Spielerinnen)
- [ ] Ein älteres Handy (iOS 16 oder 17, Android 9 bis 11): Einstieg mit Brief, Code, Push
  (im Probelauf war keines dabei)

Nach dem Release einmal `my.tcolten.ch` öffnen: Die Fusszeile zeigt die neue Version.

## Testgruppe

Eine Testgruppe des Projektleiters hat im Dezember 2026 die ganze App in einem Probelauf auf Test
durchgespielt (Etappe *Pilot*): Die Testpersonen spielten sich selbst mit ihren Angaben aus
Fairgate, in Rollen, nach einem Drehbuch mit einem Rollenbuch pro Person
([Auswertung](testgruppe.md#auswertung), [Datenschutz](datenschutz.md#testgruppe)). Sie bleibt als
ständige Testgruppe auf Test und probiert Neues aus. Was nur auf
Live prüfbar ist, steht oben unter [Einmal vor 1.0.0](#einmal-vor-100-live).

**Älteres Handy:** ein iPhone mit iOS 16 oder 17 oder ein Android-Handy mit Android 9 bis 11
(darunter gibt es keine Passkeys). Eine Untergrenze für MyTCO ist damit nicht festgelegt;
die Testgruppe liefert Erfahrungswerte. Faktisch zielt der Build auf die Vorgabe von Vite
(Safari und iOS 16.4, Chrome 111; kein `build.target`, keine `browserslist`), und Push braucht
auf dem iPhone ohnehin iOS 16.4 (ADR-001). `Object.hasOwn` (ab iOS 15.4) liegt darunter und
setzt die Grenze nicht. Ältere Geräte sind nicht ausgeschlossen, aber nicht geprüft.

Rollen, Drehbuch, Texte und Auswertung → [Testgruppe](testgruppe.md), Rollenbücher →
[Rollenbücher](testgruppe-rollenbuecher.md).

## Werkzeuge

Vitest (mit Abdeckungsmessung), Playwright und axe für Playwright. Mails fängt
Mailpit ab (lokal und in der CI); die Ende-zu-Ende-Tests lesen Codes über seine Schnittstelle.
