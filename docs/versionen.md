[← Übersicht](index.md)

# Versionen

Versionshistorie von MyTCO, neueste zuerst. Merges nach `dev` sammeln ihre Einträge unter
«Unveröffentlicht»; eine Nummer entsteht erst beim Release `dev` → `main`, dann wird aus
«Unveröffentlicht» der Abschnitt dieser Nummer
([ADR-012](adr/adr-012-version-beim-release.md)). Die Abschnitte zwischen 0.20.5 und dem
ersten Release nach ADR-012 stammen aus der früheren Regel: eine Nummer je Merge mit Code.
Versionsschema und Ablauf: [CI/CD und Release](ci-cd-und-release.md#versionen).

## Unveröffentlicht

- Erster Login: Jedes Mitglied prüft einmal seine Angaben, ergänzt, was fehlt, und bestätigt mit «Stimmt,
  weiter», bevor es weitergeht, auch wer schon eingeloggt ist. Adresse, E-Mail und Telefon sind Pflicht,
  die Lizenznummer geht auch später. Im Profil lässt sich das Telefon ändern, aber nicht mehr leeren (#117).
- Clubmeisterschaft: E-Mail und Telefon des Doppelpartners und offene Partner-Anfragen sind nur noch
  bis Ende des Turnierjahres sichtbar, danach bleibt der Name. Meldet sich jemand ab, der einen
  Partner sucht, oder löscht der CM-Admin seine Anmeldung, verfallen auch seine offenen Anfragen;
  die anderen bekommen eine Meldung (#39).
- Die Testgruppe bleibt nach dem Probelauf auf Test; der Zähler, der Test leert, warnt jetzt davor (#40).
  An der App ändert sich nichts.
- TCO Fantasy: Wer austritt und wieder eintritt, bekommt für die Runden dazwischen keine Punkte; die Kachel der Startseite nennt die richtige Runde; Ranglisten laden schneller; eine Löschvormerkung zählt wie ein Austritt (die Aufstellung gilt bis zum Datum der Vormerkung); die eigene Aufstellung einer Runde öffnet sich unter dem Reiter «Aufstellung» mit Zurück «‹ Aufstellung»; die Auskunft zeigt dieselben Punkte wie das Total (#116).
- Kleinigkeiten aus der Beobachtungs-Auswertung: Die Kurzinfo einer Klappe (z. B. «Nicht mehr
  dabei 1», Rollen, Einlesen) steht rechts beim Pfeil statt in der Mitte; in den Resultaten von
  TCO Fantasy trennt grosse Schrift keine Wörter mehr, und « / » zwischen zwei Gegnern steht nie
  allein auf einer Zeile.
- TCO Fantasy: Die Kopfleiste sagt beim Scrollen, was die Seite gerade zeigt («Resultate Runde 2»,
  «Rangliste gesamt», auf den Regeln den Abschnitt); die Regeln erklären das Spiel für Neue in
  ganzen Sätzen, «Wer zählt» und die Punkte stehen in einem Block, der Faktor mit Tabelle (#112).
- TCO Fantasy: Der Faktor für die Klassierung multipliziert sich je Stufe (2 Stufen stärker × 1.32
  statt × 1.30, 2 Stufen schwächer × 0.72 statt × 0.70); bisherige Punkte ändern sich leicht (#112).
- TCO Fantasy: Beim Scrollen steht der Seitentitel unter «TCO Fantasy» in der Kopfleiste; beim
  Blättern zwischen den Runden gleitet der Inhalt in Wischrichtung; die Regeln beginnen mit «Was ist
  TCO Fantasy» und sind nach Themen getrennt; «Spieler der Runde» steht lesbar untereinander (#112).
- TCO Fantasy: Nach dem Stichtag zeigt die Aufstellung pro Team, wer gezählt hat und wie die Punkte
  zustande kommen; Runden wechseln per Wischen; die Regeln stehen in Tabellen. Teams erscheinen in
  Fantasy und Interclub überall in derselben Reihenfolge (#111).
- TCO Fantasy: Push nach jeder fertigen Runde mit eigenen Punkten und Rang und eine Erinnerung am
  Vortag des Stichtags; neues Thema «TCO Fantasy» im Profil, an beim Beitritt (#108).
- TCO Fantasy: eigener Bereich mit Aufstellung, Rangliste, Spieler und Regeln; Einstieg über
  Startseite, Interclub-Seite und Profil. Seed und E2E haben eine Beispiel-Saison mit offener
  Runde (#107).
- Datenschutzerklärung: nennt den weggeklickten Hinweis auf TCO Fantasy, den nur das Gerät speichert
  (#104).
- Verwaltung: Die Turnierseite zeigt, was in der CM-Anmeldung zu erledigen ist; die Turnierliste nennt
  die Zahl, und jede Kategorie zeigt, wer nicht mehr dabei ist (#110).
- Verwaltung: Die Antworten zu einem Anlass lassen sich als Liste drucken oder als PDF speichern,
  getrennt nach «kommen» und «kommen nicht» (#109).
- TCO Fantasy: Der Server rechnet Punkte, Ranglisten und Spieler/Spielerin der Runde, noch ohne
  Seiten; die Auskunft zeigt Punkte und Rang (#106).
- Interclub: Bei einer Aufgabe oder einem w.o. zeigte die Begegnung den falschen Sieger und «TCO
  hat aufgegeben» statt «Gegner hat aufgegeben» (und umgekehrt). Korrigiert, auch für die schon
  gespeicherten Partien.
- Verwaltung: Beim Ändern eines Mitglieds gibt es neu das Häkchen «Für Fairgate vormerken».
  Damit kommen geänderte E-Mail, Telefon oder Adresse auch auf die Liste «Für Fairgate», nicht
  nur Änderungen der Mitglieder selbst (Rückmeldung aus dem Probelauf).
- Kategorie anlegen: Unter «Jahrgang von/bis» steht beim Tippen, wer passt, z. B. «Passt für
  Jahrgang 1971 und älter»; dazu ein Beispiel für Senioren 55+.
- TCO Fantasy: Server-Kern für Runden, Stichtag und Aufstellung, noch ohne Seiten; an der App ändert
  sich nichts Sichtbares. Die Auskunft der Verwaltung zeigt neu Teilnahme und Aufstellungen von
  TCO Fantasy (#105).
- Der Hinweis «bitte keine Angaben zur Gesundheit» steht nicht mehr bei Bemerkung, Kommentar,
  Wildcard-Antrag, Nachricht an die Turnierleitung und Ablehnungsgrund, auch nicht in der
  Datenschutzerklärung.
- Das Bildschirmfoto im E2E bricht bei sehr langen Seiten (Datenschutzerklärung auf dem iPhone) in
  der CI nicht mehr ab, es zeigt dann den obersten Teil. An der App ändert sich nichts.
- Anlässe können ein Essen haben: Wer zusagt, sagt auch Essen ja oder nein; die Verwaltung sieht
  pro Person die Angabe und die Zahl, wer mitisst (#52, K-50.2).
- Datenschutzerklärung: neuer Teil zu TCO Fantasy, dem geplanten Spiel zur Interclub-Saison. Er
  sagt, wer Ranglisten und Aufstellungen sieht, wie lange sie bleiben, und dass man als
  Interclub-Spieler wählbar ist (#103).
- Passkey: Die Texte nennen neben Face ID und Fingerabdruck auch PIN und Muster, damit klar ist,
  dass jede Bildschirmsperre reicht.
- Ein E2E-Test der Spielersuche scheitert nicht mehr zufällig an Testnamen anderer Tests. An der
  App ändert sich nichts.
- Lizenznummer in vier Kästchen (3, 2, 3 und 1 Ziffer) mit den Punkten schon dazwischen, im Profil
  und in der Verwaltung: Man tippt nur Ziffern, der Cursor springt von selbst weiter; eine
  eingefügte Nummer verteilt sich auf alle vier.
- Lizenznummer wie bei Swiss Tennis: neun Ziffern, mit oder ohne Punkte eingetippt, gespeichert als
  123.45.678.9; auf dem Handy mit Zifferntastatur. Eine schon gespeicherte Nummer in alter Form
  bleibt, bis sie jemand ändert, und sperrt das Speichern anderer Angaben nicht.
- Einlesen nimmt den Fairgate-Export («Aktualisierungsexport Privatpersonen», CSV) direkt, ohne
  Umbau von Hand; Geschlecht 1/2, Handy und Geburtsdatum werden übernommen, weitere Spalten nennt
  die Vorschau. Neues Feld Geburtsdatum (Verwaltung, Auskunft, Profil); der Jahrgang folgt daraus.
  Die MyTCO-Vorlage und `make fairgate-vorlage` fallen weg (#46).
- Rollenbücher mit Hinweis am Ende jedes Akts, Hervorhebungen und Legende, «Testen der Funktion» bei
  Schritten ohne erkennbaren Zweck (#40). An der App ändert sich nichts.
- Rollenbücher ohne Nummern und Gerät; Hinweis «nicht vorarbeiten», bei den Admins «Verwaltung am
  besten am PC» (#40). An der App ändert sich nichts.
- Rollenbücher der Testgruppe übersichtlicher: Regeln im Kasten, ein Rahmen pro Tag, Gerät pro
  Block, kurze Erklärungen wo nötig; das Formular füllt jede Person einmal am Schluss aus (#40).
  An der App ändert sich nichts.
- Rollenbücher der Testgruppe kurz, eines pro Person nach Datum, mit PDF zum Versand; E-Mail
  ändern in Akt 2 nur mit zweiter Adresse (#40). An der App ändert sich nichts.
- Test einmal leer neu aufgesetzt für den Probelauf der Testgruppe; das Werkzeug für die
  Rollenbücher setzt die Daten des Laufs ein (#40). An der App ändert sich nichts.
- Test kann für den Probelauf Mails an eine Liste erlaubter Adressen echt verschicken
  (`MAIL_ERLAUBT`) und beim Neuaufsetzen leer starten (`TESTDATEN=aus`, #40). Neu ist das Werkzeug
  `make fairgate-vorlage` für den Fairgate-Export. Für Mitglieder ändert sich nichts; ein
  ungültiger Eintrag in `MAIL_ERLAUBT` verhindert den Start des Servers.
- Das Vereinslogo ist für MyTCO freigegeben, das Farbkonzept der Demo entschieden (K-13). An der
  App ändert sich nichts.
- Verwaltung: Der CM-Admin schickt auf der Seite des Turniers Mitteilungen an Angemeldete,
  Spielberechtigte oder Spieler, die einen Partner suchen, auch nur für eine Kategorie.
  Vereinsmitteilungen gehen auch an alle mit einer Rolle (#97, #95).
- Verwaltung: Bei Änderungen an Angaben, Rollen, Mitgliedschaft und CM-Anmeldungen wählt sie mit
  «Mitglied benachrichtigen», ob das Mitglied eine Meldung bekommt (#94).
- Werkzeug: `make test-pruefung` prüft vor dem Release den echten Test-Server (Fusszeile, Login,
  Verwaltung, Zeitgeber, Interclub-Abruf); die Checkliste vor dem Release ist nach Prüfart und
  Gerät geordnet. An der App ändert sich nichts.
- Verwaltung: Nach «Angaben speichern» eines Anlasses nennen die Vorlagen der Mitteilungen gleich
  den neuen Titel und die neuen Daten. «Spielberechtigt» erreicht bei einem Turnier ohne aktive
  Kategorie niemanden mehr. Die Auskunft nennt bei gefolgten Interclub-Teams «seit wann». Briefe
  und Einlesen sagen «Brief-Code» statt «Anmeldecode». Datenschutzerklärung zu Interclub und
  Browser präzisiert (Beobachtungs-Auswertung vom 24.11.2026).
- Werkzeug: `make seed` legt die Beispiel-GV im passenden Jahr an; `make seed`, `make admin` und
  `make e2e` brechen bei falscher Node-Version ab.
- Werkzeug: Die CI teilt die E2E-Tests auf zwölf Läufe und baut das Image parallel zu den
  Prüfungen; ein Merge kommt mehr als doppelt so schnell auf Test. An der App ändert sich nichts.
- Clubmeisterschaft: Verschieben im Einzel geht wie im Doppel nur noch für aktive Spieler. TCO Fantasy: In der «Ansicht als …» nur zum Lesen; die eigene Runde ohne Aufstellung bleibt bei den eigenen Reitern («Für Runde N hast du keine Aufstellung.»); die Erinnerung vor dem Stichtag zählt eine leere oder übernommene Aufstellung nicht mehr als eigene (#118).

## 0.24.0 — Interclub mit Push, Tabellen am PC, Rollen auf einer Seite

- Verwaltung: Die Erklärung oben auf den Seiten bleibt bei grosser Schrift auch auf schmalen Handys
  im Fenster; lange Wörter brechen um, statt über den Rand zu ragen.
- Verwaltung: Rollen vergibt und entzieht der MyTCO-Admin nur noch auf der Seite «Rollen», je Rolle
  mit Suche und Rückfrage, auch bei Ausgetretenen. Die Seite eines Mitglieds zeigt seine Rollen nur
  noch an (#96).
- Werkzeug: `make db`, `make check` und alles andere, was Docker braucht, starten Docker Desktop auf
  dem Mac selbst, wenn es aus ist. An der App ändert sich nichts.
- Verwaltung: In den Listen Mitglieder, Briefe und Änderungsverlauf sortiert und filtert man am PC
  direkt im Spaltentitel, und die Spaltenbreite lässt sich ziehen. Briefe zeigen den Jahrgang; der
  Verlauf sucht mit Filter im ganzen Verlauf (#92).
- Verwaltung: Die Seiten der Mitgliederverwaltung und «Rollen» erklären unter dem Titel kurz, wozu
  sie da sind. Bei «Briefe» steht, dass verlorene Zugänge nicht über einen neuen Brief laufen, sondern über «Code per E-Mail» (#93).
- Interclub: Mitglieder folgen Teams auf deren Seite und bekommen nach jedem neuen Endstand einen
  Push. Die gefolgten Teams stehen in Profil › Benachrichtigungen (#81).
- Verwaltung: Der Code per Mail ist nur noch alle 30 Tage fällig statt täglich. In langen
  Tabellen bleiben am PC die Spaltentitel beim Scrollen stehen, die Linien der Tabelle scheinen
  nicht mehr durch den Seitentitel. Klarere Texte bei Mitteilungen und auf der eigenen Seite
  (Austritt erfasst ein anderer Mitglieder-Admin).
- Verwaltung: Auf der Seite eines Mitglieds zeigt die neue Karte «Einstellungen», welche Mitteilungen es bekommt, auf welchen Geräten es angemeldet ist, wo Push an ist und welche Passkeys es hat. Hilft bei Problemen mit Push und Login.
- Abhängigkeiten aktualisiert (nodemailer 10.6, Playwright 1.65.1, ESLint 10.15). An der App ändert sich nichts.
- Abhängigkeiten aktualisiert (Caddy-Image des Servers, neuer Stand). An der App ändert sich nichts.
- Abhängigkeiten aktualisiert (Node-Basisimage 26-alpine, neuer Stand). An der App ändert sich nichts.
- Interclub: Die Resultate aktualisieren sich von selbst, in Spielwochen stündlich; ältere
  Saisons ab 2021 kommen nach. Die Übersicht zeigt «Resultat folgt», die Begegnung sagt, wenn
  Swiss Tennis keine Einzelpartien hat (#81).
- Nachbesserungen aus dem Review der Beobachtungs-Auswertung: `make seed` füllt das
  Beispielturnier im Folgejahr auch auf einer bestehenden Datenbank auf; `make betrieb-nachweis`
  prüft, dass die Test-Sperre das Passwort nicht weiterreicht. An der App ändert sich nichts.

- Test-Sperre: Caddy reicht Benutzer und Passwort der Sperre nicht mehr an App und Mail-Fänger
  weiter. Beobachtungs-Auswertung, zweiter Lauf: `make seed` legt das Beispielturnier im
  nächsten Jahr mit offener Anmeldung an statt fest 2027; Telefonnummern in Tests nur noch mit
  der Vorwahl 00, und die Prüfung der Testdaten meldet andere. An der App ändert sich nichts.

- Beobachtungs-Auswertung: Die Meldung beim Start mit unsicherer SMTP-Adresse nennt auch die
  abgeschaltete Zertifikatsprüfung; die Lint-Meldung zu `fetch` und ein Datenbanktest sind
  berichtigt. An der App ändert sich nichts.
- `make seed`: Auf die Beispiel-GV antworten auch die 80 Spieler des Beispielturniers, gemischt
  wie der übrige Testbestand. An der App ändert sich nichts.
- `make seed` füllt das Beispielturnier 2027 auf: 10 Kategorien (neu «Damen R1–R3» und
  «Seniorinnen 40+») mit je 10–16 Anmeldungen, 80 weitere erfundene Spieler mit Login, Paare über
  Anfrage und Annahme wie in der App. An der App ändert sich nichts.
- Test fragt das Test-Passwort in einem Formular statt im Fenster des Browsers ab, einmal je
  Gerät; danach merkt sich ein Cookie den Zugang für ein Jahr. So läuft Test auch als App auf dem
  iPhone-Startbildschirm, und Manifest und Service Worker laden ohne Passwort (#39). An der App
  ändert sich nichts.
- Test behält seine Daten bei einer neuen Fassung, wie Live. Neu aufgesetzt wird Test nur noch,
  wenn ein Branch den Zähler `betrieb/test-neu-aufsetzen` erhöht (#39). An der App ändert sich
  nichts.
- Auf der Test-Umgebung zeigt die Fusszeile hinter der Versionsnummer die Kurzform des Commits
  (#39). Auf Live ändert sich nichts.
- Nach einer neuen Fassung lädt die offene App beim nächsten angetippten Link ganz neu und zeigt
  so gleich die neue Fassung (#39).
- Test hat einen Mail-Fänger: Alle Mails von Test landen in einem Postfach auf dem Server hinter
  dem Test-Passwort und gehen nicht hinaus (#39). An der App ändert sich nichts.
- Vorbereitung des Servers (#39): Der Mailversand gibt nach festen Zeitlimits auf, statt
  minutenlang zu warten, und eine SMTP-Adresse, die die Zertifikatsprüfung abschaltet, wird
  abgewiesen. Test fällt nach einer gescheiterten Auslieferung auf die vorige Fassung zurück;
  Einrichtung des Servers als Skript; Image mit allen Modulen für die Testdaten.
- Antworten des Vorstands übertragen: Kostenrahmen, Adresse `my.tcolten.ch`, Absender
  `mytco@tcolten.ch`, Umzug der Website. An der App ändert sich nichts.
- Doku-Abgleich vor dem Release: Doku an den laufenden Stand von Test, Rollen und Interclub angeglichen. An der App ändert sich nichts.

## 0.23.0 — Refactoring abgeschlossen, erstes Release mit Nummer nur beim Release

- Die Datenschutzerklärung zeigt in der App keine Sternchen mehr: «Klassierung fehlt»,
  «Angaben fehlen» und «sucht Partner» stehen in Anführungszeichen (Doku-Abgleich vor diesem
  Release).
- Kommentar der Release-Prüfung an das gemessene Verhalten beim ersten Release angeglichen. An
  der App ändert sich nichts.
- Abhängigkeiten aktualisiert (Dependabot #82): neueres Abbild von Caddy (`caddy:2-alpine`)
  für den Webserver (Proxy) unter `betrieb/`; ausgeliefert wird es erst mit dem Server.
- Abhängigkeiten aktualisiert (Dependabot #86): SvelteKit 3.2.0, adapter-node 6.0.2,
  SimpleWebAuthn-Server 14.1.0, nodemailer 10.5.0, vite 8.3.8, Playwright 1.65.0, Prettier
  3.10.1, typescript-eslint 8.72.2, eslint-plugin-svelte 3.24.1.
- Die Projektregeln für Claude gelten nach dem Refactoring auf Dauer: Die Übergangsregeln
  sind aufgelöst, der Feature-Stopp endet; README und Doku werden vor einem Release
  nachgeführt, nicht nach jedem Issue (Refactoring Schritt 24). An der App ändert sich nichts.
- Das Refactoring ist abgeschlossen: Offene Befunde stehen in den Beobachtungen, die Analyse ist
  als Geschichte gekennzeichnet, die Agenten des Refactorings sind entfernt; die Architektur
  danach ist in ADR-013 festgehalten (Refactoring Schritt 25). An der App ändert sich nichts.

## 0.22.11 — Versionsnummer nur noch beim Release (ADR-012)

- Doku an den Code angeglichen: Bausteinsicht, Testkonzept, CI/CD, README und Übersicht nennen
  Abruf-Baustein, Wächter, Dienste, Vertragstests und Test-Hilfen (Refactoring Schritt 21).
  An der App ändert sich nichts.
- Context-Scopes nennen Ordner statt ihrer Dateien; Pläne und Specs unter `docs/superpowers/`
  sind als Geschichte gekennzeichnet und kein Lesestoff mehr (Refactoring Schritt 22). An der App
  ändert sich nichts.
- Eine Versionsnummer entsteht nur noch beim Release `dev` → `main`: Merges nach `dev` schreiben
  einen Eintrag unter «Unveröffentlicht», der Pre-Push-Hook verlangt ihn bei Code; die Nummer
  setzt der Doku-Abgleich vor dem Release (ADR-012, Refactoring Schritt 23). An der App ändert
  sich nichts.

## 0.22.10 — Die zwei Struktur-Prüfungen geschärft (Nachtrag zur Etappe 3)

- Die Lint-Regel zu `fetch` fängt auch `window.fetch`, `globalThis.fetch` und `self.fetch`; ihre
  Meldung passt für Oberfläche und Server. Die Prüfung der Design-Dateien liest auch `import()` im
  Markup der Bausteine. An der App ändert sich nichts (E-67).

## 0.22.9 — Zwei Struktur-Prüfungen: kein eigenes fetch, Reihenfolge der Design-Dateien (Refactoring Schritt 20a)

- ESLint meldet jeden Aufruf von `fetch`
  unter `src/`, Daten holen nur die Abruf-Module; ein Test prüft, dass die Design-Dateien nur im
  Wurzel-Layout stehen, vollständig und in fester Reihenfolge, `brief.css` nur im Briefdruck.
  An der App ändert sich nichts.

## 0.22.8 — Altlasten in Code und Tests aufgeräumt, Spur per Handstart (Refactoring Schritt 20)

- Aufräumen: drei ungenutzte Namen und 25 unnötige `export`
  entfernt, eine Funktion umbenannt, die E2E-Hilfen nach Themen geteilt, kopierte Test-Hilfen
  zusammengeführt. An der App ändert sich nichts.
- Testlogik: Die Listen der Mitglieder stehen für die Tests an
  einer Stelle (`tests/hilfen/mitglieder-listen.ts`); der Routen-Test prüft, dass der Name einer
  Schnittstelle zur Methode passt (`get…` zu GET, `post…` zu POST). Ein Lauf der CI von Hand kann
  mit Schalter `spur` für jeden E2E-Test eine Spur aufzeichnen (E-63); Läufe bei Push und PR
  bleiben, wie sie sind. An der App ändert sich nichts.

## 0.22.7 — Eigenbau «Mindestversion» entfernt (Refactoring Schritt 19)

- `/api/status` nennt nur noch
  `status` und `version`. Niemand las die Mindestversion; an der App ändert sich nichts. Die Doku
  sagt jetzt, was bei einer neuen Auslieferung gilt: neue Version beim nächsten Start, eine offene
  App lädt nur neu, wenn ein Seitenwechsel scheitert (Bordmittel von SvelteKit, E-61, Antwort A).

## 0.22.6 — Fokus-Prüfung der CM-Seite gelockert, UI-Leitbild zur Rückfrage (Nachtrag zur Etappe 2)

- Der E2E-Test der CM-Seite prüft nach einer hinfälligen Anfrage nur noch, dass der Fokus nicht
  im Seitenkörper verloren ist; welches Element ihn hat, hängt vom Browser ab und wackelte auf der
  iPhone-CI (E-55). An der App ändert sich nichts.
- Das UI-Leitbild beschreibt die Rückfrage, wie der Code sie baut: zweite Entscheid-Taste, Warnung
  als Liste mit «Trotzdem …», Rückfrage mit Textfeld (E-58).

## 0.22.5 — Stylesheet in zehn Dateien (Refactoring Schritt 18)

- `basis.css` ist in zehn Dateien unter `src/lib/design/` geschnitten, in der bisherigen
  Reihenfolge; keine Regel ist verschoben oder geändert. Das gebaute Stylesheet ist Zeichen für
  Zeichen gleich, am Aussehen ändert sich nichts.

## 0.22.4 — Rückfragen der Einzel-Anmeldungsliste im gemeinsamen Dialog (Refactoring Schritt 17)

- Die Einzel-Anmeldungsliste der Verwaltung nutzt für ihre fünf
  Rückfragen den gemeinsamen Baustein `Aktionsdialog` wie die Doppel-Liste; er kann dafür eine
  zweite Entscheid-Taste («Ablehnen» beim Wildcard-Antrag) und einen Dialog nur mit «Abbrechen».
  Warnungen stehen jetzt als Liste statt als ein Satz (E-52).

## 0.22.3 — Wacklige Fokus-Prüfung aus dem CM-Ablauftest (Nachtrag zu Schritt 16)

- Der E2E-Test der CM-Seite prüft nicht mehr, dass der Fokus nach einer gesperrten Taste im
  Seitenkörper liegt: Das hing vom Browser ab und wackelte auf der iPhone-CI (E-54). Satz,
  Neuladen und der Fokus auf benannten Tasten bleiben geprüft. An der App ändert sich nichts.

## 0.22.2 — Ein Ablauf für die Aktionen der CM-Seite (Refactoring Schritt 16)

- Sieben der acht Aktionen der Clubmeisterschafts-Seite laufen über eine gemeinsame
  Ablauf-Funktion (`src/lib/cm/ablauf.ts`); die zwei Text-Dialoge («Wildcard», «Kommentar ändern»)
  sind ein Baustein (`src/lib/cm/Textdialog.svelte`). Sätze, Reihenfolge und Fokus bleiben, wie sie
  waren.
- Die Doppel-Seite behält ihre Aktionen von Hand (E-51).

## 0.22.1 — Ein Anmelde-Wächter für alle Seiten (Refactoring Schritt 15)

- Fehlende Sitzung, Rolle oder Bestätigung behandelt eine gemeinsame Wächter-Funktion
  (`src/lib/login/waechter.ts`), in allen 30 Ladefunktionen und nach einer Aktion; die Sitzung
  kommt über `ladeSitzung`. Die Ziele bleiben, wie sie waren; die drei Interclub-Seiten (#81) sind
  aufgenommen.
- Die vier Listen der Verwaltung (Turniere, Anlässe, Mitglieder, Verlauf) laden vor dem Anzeigen:
  Sie erscheinen einen Augenblick später und gleich gefüllt (E-48).

## 0.22.0 — Interclub-Einzelpartien (Teil 2)

- Interclub, Teil 2: Jede gespielte Begegnung eines TCO-Teams hat eine eigene Seite mit den
  Einzelpartien (Umschalter «Einzel · Doppel»), Sätzen aus Sicht des TCO und aufklappbar den Gegnern;
  Spieler beider Teams mit Name und Klassierung wie bei Swiss Tennis. `make ic-import` holt die
  Spielberichte mit; Datenschutzkonzept und -erklärung nachgeführt (#81).

## 0.21.0 — Interclub-Resultate der TCO-Teams (Teil 1)

- Neuer Reiter «IC» mit den Interclub-Resultaten aller 17 TCO-Teams von Swiss Tennis: Übersicht mit
  Umschalter «Resultate · Teams» (letzte und nächste 7 Tage, Schlussrang je Team) und Seite eines
  Teams mit «Spiele · Tabelle» (Begegnungen je Runde, Rangliste mit Partien und Sätzen, Auf- und
  Abstiegsspiele). Der Reiter erscheint nur, wenn Interclub-Daten vorhanden sind (#81).
- Die Daten holt der Server per Befehl `make ic-import JAHR=…` von Swiss Tennis, prüft die Form und
  speichert sie je Saison und Wettbewerb ganz oder gar nicht; der regelmässige Abruf folgt in Teil 3.
  Keine Personendaten. Begründung der Schnittstelle: ADR-011.
- Ausnahme vom Feature-Stopp des Refactorings (E-47); DS-08 präzisiert (öffentliche Daten ohne
  Personennamen dürfen in Tests und Seed).

## 0.20.21 — Abruf-Funktionen der Verwaltung nach Bereichen (Refactoring Schritt 14)

- Die 56 Abruf-Funktionen der Verwaltung liegen unverändert in fünf Dateien nach Bereich (Zugang,
  Anlass, Gespräch, Mitglieder, Turnier) statt in einer grossen; der gemeinsame Kern bleibt an einer
  Stelle. In den Seiten ändern sich nur Importe, am Verhalten nichts (#80).

## 0.20.20 — Ein Abruf-Baustein für die Oberfläche (Refactoring Schritt 13)

- Alle Abruf-Module der Oberfläche sprechen über einen gemeinsamen Baustein (`src/lib/abruf.ts`) mit
  dem Server; nur er deutet Statuscodes und Fehlerwörter. Das Ergebnis eines Abrufs heisst überall
  `art`. Für Mitglieder und Verwaltung ändert sich nichts (#80).
- Neue Tests halten das bisherige Verhalten der Abruf-Module an ihren Rändern fest. Die
  Ablehnungsgründe der Clubmeisterschaft und die Sätze zur Antwort auf einen Anlass stehen je an
  einem Ort, den Server und Oberfläche teilen.

## 0.20.19 — Reste der Bauregel geschlossen (Refactoring Schritt 12a)

- Die Bauregel prüft Importpfade am aufgelösten Ziel, lässt sich von `//` in Pfaden und Texten nicht
  mehr täuschen, erkennt `export { x as 'actions' }`, meldet nicht prüfbares Laden
  (`import.meta.glob`, `require`, berechnetes `import()`) und verbietet das Weiterreichen der
  Rechteprüfungen. Nur das Prüfskript ist geändert, am Verhalten ändert sich nichts (#80).
- Projektregeln (`CLAUDE.md`) an vier Stellen im Wortlaut berichtigt.

## 0.20.18 — Importregeln ohne Ausnahme (Refactoring Schritt 12)

- Die Importregel zwischen den Server-Modulen gilt ohne Ausnahme; ein Test hält fest, dass die Liste
  der Ausnahmen leer bleibt. Am Verhalten ändert sich nichts (#80).
- Die Bauregel lässt die Rechteprüfungen der Verwaltung (`liest`, `schreibt`, `mitKonto`) nur in den
  Verwaltungs-Dateien zu.

## 0.20.17 — Verwaltung von CM, Gespräch und Mitteilungen beim eigenen Thema (Refactoring Schritt 11)

- Die Verwaltungs-Schnittstellen der Clubmeisterschaft, des Gesprächs und der Mitteilungen liegen
  unverändert in je einer eigenen Datei ihres Themas (`verwaltung-schnittstellen.ts`); beim Turnier
  bleiben neun. Am Verhalten ändert sich nichts (#80).
- Die Bauregel schützt alle Verwaltungs-Dateien einheitlich über den Pfad, die Sperrliste nach Namen
  entfällt; die Importregel zwischen den Server-Modulen hat keine Ausnahme mehr.
- Die Datenbanktests legen Turniere mit eindeutigen Jahren je Testdatei an; der Test, der dadurch
  gelegentlich scheiterte, ist stabil.

## 0.20.16 — Sitzungs-Antwort in eigenem Modul (Refactoring Schritt 10)

- `getSitzung` liegt unverändert in `src/lib/server/sitzung/schnittstellen.ts`; `login` hängt nicht
  mehr von `admin` und `gespraech` ab. In der Importregel bleibt eine Ausnahme statt vier. Am
  Verhalten ändert sich nichts (#80).

## 0.20.15 — Antworten des Vorstands vom 11.11. übertragen

- Die vier Admin-Rollen und ihre Besetzung zum Start gelten (K-18.4); Annahmen in Doku und
  Code-Kommentaren aufgelöst, am Verhalten ändert sich nichts.
- Junioren ohne Altersgrenze: Ein Elternteil führt das Konto des Kindes nur, solange es keine
  eigene Adresse hat (Vorschlag K-08, Bestätigung ausstehend). Code der Website liegt auf GitLab
  (K-44); die Fragen zu Metanet gehen an den Präsidenten.

## 0.20.14 — Verwaltung der Anlässe beim Thema Anlass (Refactoring Schritt 09)

- Die fünf Verwaltungs-Schnittstellen der Anlässe liegen unverändert in
  `src/lib/server/anlass/verwaltung-schnittstellen.ts` mit eigener Liste; Routen ausserhalb der
  Verwaltung sind für die Datei gesperrt. Am Verhalten ändert sich nichts (#80).
- Die Bauregel erkennt Importe mit Namen in Anführungszeichen und prüft jedes `import` und `export`
  für sich; die Listen der Verwaltung stehen für die Tests an einer Stelle, und eine Schleife prüft
  die Rechte über alle 62 Verwaltungs-Schnittstellen.

## 0.20.13 — Eine Fehlerform und eine Liste der Fehlerwörter (Refactoring Schritt 08)

- Server und Oberfläche teilen eine Liste der Fehlerwörter (`src/lib/fehler.ts`); eine falsche
  Fehlerantwort fällt schon bei der Typprüfung auf.
- Intern vereinheitlicht: Ohne Anmeldung antworten Passkey und Sitzung mit dem Wort `abgemeldet`
  statt mit leerem Körper; Eingabefehler bei Anlass und Mitteilungen kommen als `felder`. Für
  Mitglieder und Verwaltung ändert sich nichts (#80).

## 0.20.12 — Ein Zusammenbau der Dienste (Refactoring Schritt 07)

- Die Dienste des Servers entstehen an einer Stelle, `src/lib/server/dienste.ts`, statt in sechs
  `index.ts`: zwei Mail-Versender statt fünf, ein Push-Versender statt zwei, die Bremsen wie bisher
  einmal. Am Verhalten ändert sich nichts (#80).
- Die Bauregel lässt Routen ausserhalb der Verwaltung aus `dienste.ts` nur die sechs Einstiege der
  Mitglieder holen; ein neuer Test hält fest, dass mit `MAIL_NUR_AN` jede Mail über jeden Weg
  umgeleitet wird.

## 0.20.11 — Rechteprüfung der Verwaltung in eigener Datei (Refactoring Schritt 06a)

- Die Rechteprüfung der Verwaltung (`liest`, `schreibt`) steht unverändert in
  `src/lib/server/admin/rechte.ts` statt in der Schnittstellen-Datei; Dienst-Typen, die andere
  Module brauchen, stehen in eigenen Typ-Dateien. Reines Verschieben, am Verhalten ändert sich
  nichts (#80).

## 0.20.10 — Grundbausteine der Schnittstellen an einem Ort (Refactoring Schritt 06)

- Antwort bauen, JSON prüfen, Körper lesen, die Standardantworten, «mit Sitzung», «ändernd» und die
  Uhr stehen jetzt einmal in `src/lib/server/http.ts` statt in bis zu neun Modulen. Am Verhalten
  der Schnittstellen ändert sich nichts; ein neuer Test hält fest, dass das Format vor der
  Anmeldung geprüft wird (#80).

## 0.20.9 — Lint-Regeln für die Importrichtung im Server (Refactoring Schritt 05)

- ESLint hält die Richtung der Abhängigkeiten zwischen den Server-Modulen fest: Datenbank zuunterst,
  darüber das Login, darüber die Themen; kein Thema importiert die Schnittstellen eines anderen. Die
  19 heutigen Abweichungen stehen als benannte Ausnahmen in `eslint.config.js` und werden in den
  folgenden Schritten abgebaut. Ein Prüfwerkzeug, ohne Wirkung auf die App (#80).

## 0.20.8 — Hilfsmittel für den Umbau der Oberfläche (Refactoring Schritt 04)

- Neuer Hilfsbefehl `make css-vergleich`: vergleicht die gebauten Stylesheets zweier Builds Byte für
  Byte. Er dient als Beweis, wenn das Stylesheet später in mehrere Dateien geteilt wird. Ein
  Werkzeug auf Abruf, ohne Wirkung auf die App (#80).
- Prüfliste der Stellen, an denen E2E-Tests an CSS-Klassen, SvelteKit-Interna und Antworten der
  Schnittstellen hängen (`docs/refactoring-analyse.md`).

## 0.20.7 — Vertragstests der Schnittstellen (Refactoring Schritt 03)

- Neue Tests halten das heutige Verhalten der Schnittstellen fest, bevor der Server umgebaut wird:
  ohne Anmeldung wird abgewiesen, schreibende Anfragen ohne JSON ebenso; jede Route ruft die
  vorgesehene Funktion mit den vorgesehenen Diensten; die Bremsen gegen Durchprobieren zählen
  über alle Wege zusammen (#80).
- Die Schnittstellen der Mitglieder stehen je Modul in einer Liste, wie bisher die der Verwaltung.
  Am Verhalten der App ändert sich nichts.

## 0.20.6 — E2E-Tests verlässlicher (Refactoring Schritt 02)

- Jeder E2E-Lauf baut in einen eigenen Ordner (`.e2e-build/`) und räumt ihn danach weg. Ein Build
  oder zweiter Prüflauf im selben Ordner bringt den laufenden Testserver nicht mehr durcheinander;
  das war die Ursache der zwei Fehlerseiten-Flakes in der Verwaltung.
- E2E-Tests warten auf die geladene Mitgliederliste und auf das Ende des Speicherns, bevor sie die
  Seite wechseln; vier feste Wartezeiten sind ersetzt (#80).

## 0.20.5 — Doku-Abgleich vor dem Release

- Datenschutzerklärung zum Gespräch mit der Turnierleitung präzisiert: die Nachrichten stehen unter
  *Welche Daten*, nur CM- und MyTCO-Admins lesen sie, Auskunft dazu geben die CM-Admins.
- Datenschutzkonzept, Rollen und Rechte, Fachmodell, Glossar, Testkonzept und `make seed` an das
  Gespräch mit der Turnierleitung angeglichen (#71).

## 0.20.4 — E2E-Tests vergeben freie Turnierjahre selbst

- E2E-Tests vergeben ihre Turnierjahre nicht mehr von Hand: Die Hilfe sucht sich ein freies Jahr
  zwischen 3000 und 9999. Parallel laufende Testdateien können sich so kein Turnier mehr
  wegnehmen, und neue Tests brauchen kein freies Jahr (Beobachtung «kein freies Turnierjahr mehr»).

## 0.20.3 — Kontaktdaten für den CM-Admin nach Aufgabe

- Der CM-Admin sieht in den Anmeldelisten E-Mail und Telefon der Spieler (Anmeldungen und offene
  Partner-Anfragen), bis zum 1.1. nach dem Turnierjahr. Datenschutz: Kontaktdaten für CM- und
  Lizenz-Admin nach Aufgabe statt von allen (K-42 eingegrenzt).

## 0.20.2 — Beobachtungs-Auswertung: Tests verlässlicher, Doku an den Code angeglichen

- Meldungen an die CM-Admins gehen nur an gültige CM-Admins (aktiv, Konto nicht gesperrt).
- Änderungsverlauf eines Mitglieds: Der Pfad steht sofort da, ohne zweiten Abruf.
- Eine Überschrift zuoberst in einer Karte hat oben keinen zusätzlichen Abstand mehr.
- Tests: E2E-Mails über 127.0.0.1, eigene Turnierjahre je Datei, Login-Tests warten auf das
  Vorladen, längere Zeitgrenze für DB-Tests mit eigener Datenbank.
- Doku: neue Fachregel FR-55 (gültige Kontaktperson); Zusagen zur Auskunft im Verlauf und zum
  Rufnamen der Kontaktperson präzisiert; gebaute Anforderungen auf «umgesetzt».

## 0.20.1 — Zeitgrenze für einen langen E2E-Test

- E2E: Der Ablauf Austritt, Wiedereintritt und Auskunft (FR-04) hat unter WebKit in der CI mehr Zeit.

## 0.20.0 — Gespräch mit der Turnierleitung

- Mitglieder schreiben der Turnierleitung aus der CM-Seite; alle CM-Admins sehen die Gespräche im Posteingang (#71).

## 0.19.1 — Löschung leert die Kontaktperson, Doku-Abgleich vor dem Release

- Wird ein Mitglied gelöscht, ist es nicht mehr Kontaktperson eines Turniers; die Verwaltung
  zeigt den Namen danach nicht mehr an. Doku-Abgleich vor dem Release (Datenschutz, Fachmodell,
  Testkonzept, Leitbild, CI).

## 0.19.0 — Feinschliff am PC, Seitentitel in der Kopfleiste

- Feinschliff am Computer: Die Kopfleiste zeigt beim Scrollen den Titel der Seite, am Handy wie
  am PC. Am PC stehen die Reiter mit Symbol mittig in der Kopfleiste. In der Verwaltung bleiben
  Seitenleiste, Pfad und Titel beim Scrollen stehen. Die Tabellen der Verwaltung sind einzeilig
  und passen ohne seitliches Scrollen; lange Namen und Kommentare enden mit «…», ab drei Aktionen
  liegen sie hinter «Ändern». Die Spielersuche im Dialog «Von Hand anmelden» springt nicht mehr und nennt
  den Hinweis «Ab 2 Buchstaben.».

## 0.18.0 — CM-Übersicht übersichtlicher, Kontaktperson pro Turnier

- Clubmeisterschaft übersichtlicher: kein Zähler «1 von 3 Anmeldungen» mehr; wo man dabei ist,
  steht als Plakette («angemeldet», «sucht Partner», «Wildcard beantragt») neben dem
  Kategorienamen. Die Namen der Angemeldeten stehen auf einer eigenen Seite der Kategorie
  («12 angemeldet ›»), die Suchenden im Doppel sind zugeklappt.
- Kontaktperson pro Turnier: Der CM-Admin wählt im Turnier eine Person mit der Rolle CM-Admin;
  Mitglieder sehen am Ende der Seite «Bei Fragen oder Problemen melde dich bei … (CM-Admin).»
  (Name ohne Kontaktdaten). Der Hinweis «Zu starke Paare meldet die Turnierleitung an» fällt weg.

## 0.17.2 — Testdaten: Suchende im Doppel anfragbar

- Testdaten (`make seed`): Die Beispielspieler der Clubmeisterschaft haben ein Konto mit Login.
  Wer im Doppel allein sucht, lässt sich jetzt finden und anfragen; die Beispiel-Anfrage im
  Herren Doppel wird angezeigt.

## 0.17.1 — Abhängigkeiten aktualisiert

- Abhängigkeiten aktualisiert (Dependabot #68, nur Entwicklungswerkzeuge): vitest und
  @vitest/coverage-v8 5.1.0, vite 8.3.6, svelte-check 4.7.8, eslint-plugin-svelte 3.24.0.

## 0.17.0 — Doppel in der Verwaltung

- Doppel in der Verwaltung (#59, Etappe 2): Der CM-Admin sieht Paare, Suchende und offene
  Anfragen einer Doppel-Kategorie. Er meldet von Hand an, ändert Partner, legt Suchende zusammen,
  meldet offene Anfragen als Paar an oder löscht sie, verschiebt, löscht und korrigiert
  Klassierungen; die Spieler bekommen eine Meldung.
- Doppel: Jedes Mitglied hat höchstens eine offene Anfrage je Kategorie.
- Doppel: Ist der Partner ausgetreten oder zum Löschen vorgemerkt, sind seine Kontaktdaten
  ausgeblendet.
- Doppel: Anfragen von Mitgliedern ohne Login (gesperrt oder Brief-Code nie eingelöst) erscheinen
  nicht mehr.
- Doppel: Nach dem Anmeldeschluss lassen sich Anfragen nicht mehr ablehnen oder zurückziehen.
- Doppel: Sagt der CM-Admin eine Doppel-Kategorie ab oder macht er sie zum Einzel, erfährt der
  Anfragende, dass seine offene Anfrage hinfällig ist.

## 0.16.0 — Übersichtliche Navigation mit Reiter CM

- Übersichtliche Navigation (#69): Die Reiter Start · CM · Profil stehen nach dem Login auf jeder
  Seite, der neue Reiter CM führt zur laufenden Clubmeisterschaft. Zurück-Links nennen ihr Ziel
  («‹ Profil», «‹ Clubmeisterschaft 2027»), die Verwaltung zeigt über dem Titel den Pfad.

## 0.15.1 — E2E auf eigener Datenbank, Testbestand für make seed

- E2E auf eigener Datenbank: Jeder E2E-Lauf (`make e2e`, `make check`, Pre-Push-Hook, CI) legt
  über `scripts/e2e.ts` eine frische Datenbank an und löscht sie danach. Die lokale Datenbank
  `mytco` wuchs vorher mit jedem Lauf (zuletzt über 11'000 Test-Mitglieder), Listen über alle
  Mitglieder liefen in Timeouts und der Pre-Push-Hook wurde rot ohne Fehler im Code.
- `make seed` legt einen Testbestand an: rund 200 erfundene Mitglieder mit gemischten Angaben,
  dazu ein zweiter Anlass (Clubabend) und gemischte Antworten auf beide Anlässe.
- Profil: Ein leeres Feld heisst überall «nicht angegeben» (vorher bei Telefon und Lizenznummer
  «nicht erfasst»).
- CI: Der Download von gitleaks und osv-scanner wiederholt sich bei kurzen Störungen von GitHub.

## 0.15.0 — Doppel mit Partner-Anfrage

- Doppel zur Clubmeisterschaft (#59, Etappe 1): Mitglieder suchen in einer Doppel-Kategorie einen
  Partner und fragen ihn an; er nimmt an oder lehnt ab, erst dann sind beide angemeldet und sehen
  gegenseitig E-Mail und Telefon. Wer noch keinen Partner hat, meldet sich allein an und steht mit
  freiwilligem Kommentar unter «sucht Partner». Meldet sich einer ab, ist das Paar zurückgezogen,
  der andere bekommt eine Meldung. Doppel in der Verwaltung folgt mit Etappe 2.
- Doppel-Kategorien haben keinen Jahrgang mehr. Ob eine Kategorie Einzel oder Doppel ist, lässt
  sich nur ändern, solange niemand angemeldet ist.
- Austritt und Löschen: Anmeldungen zur CM, auch im Einzel, werden bis und mit dem Tag des
  Anmeldeschlusses zurückgezogen, auch wenn die Anmeldung vorher von Hand geschlossen wurde; im
  Doppel bekommt der Partner eine Meldung.
- UI-Leitbild: neue Bausteine «Trefferliste» (Ergebnisse einer Suche) und «Kartenteil» (Abschnitt
  innerhalb einer Karte).

## 0.14.0 — Mitgliederliste einlesen

- Einlesen (#43, Etappe 2b): Der Mitglieder-Admin liest eine CSV-Datei im MyTCO-Schema ein
  (Vorlage auf der Seite). Die Vorschau zeigt neue, fehlerhafte und schon vorhandene Zeilen; nach
  der Rückfrage legt MyTCO alle neuen Mitglieder auf einmal an, ohne Brief-Code. Die Datei wird
  nicht aufbewahrt; Verlaufseintrag «angelegt (Einlesen)».

## 0.13.0 — Login-Briefe aus der Verwaltung

- Briefe (#43, Etappe 2a): Der Mitglieder-Admin stellt einen neuen Brief-Code einzeln aus oder
  erzeugt Briefe für alle, die MyTCO noch nie geöffnet haben, und druckt sie aus einer Druckansicht
  des Browsers. Der Code erscheint nur dort; Verlaufseintrag «Brief-Code ausgestellt».
- Mitgliedschaft (#43): Den eigenen Austritt und das eigene Löschen erfasst ein anderer
  Mitglieder-Admin (RR-10). Kommen beim Wiedereintritt oder «Löschung rückgängig» gespeicherte
  Admin-Rollen zurück, fragt die Verwaltung vorher nach. Jahr und Zeitpunkte der Verwaltung in
  Schweizer Zeit, auch auf einem Server in UTC.

## 0.12.0 — Rufname

- Rufname (#67): Wer will, trägt im Profil unter «Meine Angaben» einen Rufnamen ein (höchstens 10 Zeichen).
  Die Startseite grüsst damit («Hoi Hannes»), und die anderen im Club sehen ihn mit dem amtlichen Namen
  dahinter; Mitgliederverwaltung, Auskunft und Brief bleiben beim amtlichen Namen. Datenschutz, Fachmodell
  und UI-Leitbild beschreiben ihn.

## 0.11.2 — Auswahlfelder am iPhone, Auskunft vollständiger, Beobachtungs-Auswertung

- Auswahlfelder (z. B. Geschlecht, Klassierung) sind auf allen Geräten so hoch wie die Textfelder;
  auf dem iPhone waren sie halb so hoch (UI-03).
- Auskunft: nennt je Gerät, wann ein Admin die Verwaltung bestätigt hat, und eine laufende
  «Ansicht als …»; die Datenschutzerklärung nennt diese Daten und dass Änderungen bei anderen
  Mitgliedern nicht in der Auskunft stehen.
- Prüfungen: Service Worker wird typgeprüft; Abdeckung misst auch die Fachlogik in
  `src/lib/turnier` und `src/lib/anlass`; zwei wacklige E2E-Tests (Install-Angebot, Vorladen)
  warten jetzt auf die App.
- Doku aus der Beobachtungs-Auswertung: ADR-009 (Grüner Stand), ADR-010 (öffentliches Repo),
  Glossar, eigene Datenbank für E2E bei parallelen Sessions.

## 0.11.1 — Auskunft ohne Wildcard-Anträge, Doku-Abgleich

- Auskunft: Von der Clubmeisterschaft zeigt sie nur noch bestätigte Anmeldungen, ohne Status und
  Wildcard-Kommentar, weil der Mitglieder-Admin Wildcard-Anträge nicht sieht; die übrigen gibt auf
  Wunsch der CM-Admin bekannt. Doku-Abgleich vor dem Release: Datenschutz, README, arc42,
  Fachmodell, Glossar, Testkonzept, Betrieb (Löschlauf, `ZEITGEBER` nur lokal und im E2E).

## 0.11.0 — Austritt, Löschen und Auskunft

- Austritt, Löschen, Auskunft und Löschfristen (#43, Etappe 3): Der Mitglieder-Admin erfasst Austritt
  und Wiedereintritt, merkt ein Mitglied zum Löschen vor (7 Tage Bedenkzeit, Anzeige «wird gelöscht»,
  rückgängig machbar) und druckt die Auskunft mit allen gespeicherten Daten (steht im Änderungsverlauf).
  Austritt und Vormerken sperren das Login und ziehen offene Anmeldungen zurück. Ein täglicher
  Zeitgeber der App löscht ausgetretene Mitglieder nach einem Jahr (nur der Name bleibt), den
  Änderungsverlauf nach 12 Monaten und Antworten zu Anlässen ein Jahr nach Beginn des Anlasses; Verweise auf
  Gelöschte erscheinen als «gelöschtes Konto». Der letzte MyTCO-Admin kann weder austreten noch
  vorgemerkt werden (RR-03). Die Anmeldeliste der Clubmeisterschaft zeigt ausgetretene und
  vorgemerkte Mitglieder; Aktionen der CM-Verantwortlichen schreiben bei Gelöschten keinen Verlauf mehr.

## 0.10.0 — Anmeldungen verwalten und Wildcard-Anträge

- Clubmeisterschaft: Anmeldungen verwalten und Wildcard-Anträge (#60, nur Einzel). Der
  CM-Admin sieht auf der Seite einer Kategorie alle Anmeldungen, meldet Mitglieder von Hand an,
  verschiebt sie in eine andere Kategorie, löscht Anmeldungen und korrigiert die Klassierung;
  passt etwas nicht zu den Regeln, warnt MyTCO, und er bestätigt mit «Trotzdem …». Mitglieder
  beantragen für eine stärkere Kategorie eine Wildcard mit Kommentar; der CM-Admin bestätigt
  oder lehnt ab, wahlweise mit Grund. Spieler und CM-Admins bekommen eine Meldung (Push, sonst
  E-Mail). Der MyTCO-Admin sieht die Liste nur lesend.

## 0.9.1 — Testserver mit festem Namen je Rolle

- Testserver im WLAN: `make dev-handy` meldet je Rolle einen festen Namen an —
  `mytco-mitglied.local` (Kurt), `mytco-mytcoadmin.local` (Theo), `mytco-mitgliederadmin.local`
  (Mona) und neu `mytco-cmadmin.local` (Hanna, CM-Admin) — und gibt je Persona einen Link auf ihre
  Mails in Mailpit aus. `mytco-admin.local` (Erika) entfällt; Erika bleibt nur im Seed.

## 0.9.0 — Mitteilungen per Push und E-Mail

- Mitteilungen per Push und E-Mail (#63): Im Profil unter *Benachrichtigungen* schaltet ein
  Mitglied Push für sein Gerät ein (auf dem iPhone nur vom Startbildschirm) und wählt die
  Themen *Anlässe*, *Clubmeisterschaft* und *Verein*; sie gelten für Push und E-Mail. Auf
  Handys, die Push können (Android, iPhone vom Startbildschirm), fragt die Startseite einmal
  «Mitteilungen aufs Handy?» (Einschalten · Nein, danke). Ein Tipp auf die Mitteilung öffnet
  den Anlass. Der Mitglieder-Admin schickt Mitteilungen von der Seite eines Anlasses (Vorlagen
  *Erinnerung*, *Änderung*, *Neuer Anlass*; an alle oder nur an die, die noch nicht
  geantwortet haben, kommen, nicht kommen oder deren Antwort nach einer Terminänderung zu
  prüfen ist) oder unter *Mitteilungen* an den ganzen Verein. Er wählt den Weg (nur Push, Push
  sonst E-Mail, Push und E-Mail), sieht vorher, wie viele Mitglieder sie wie erreicht, und
  bestätigt das Senden. Der Verlauf zeigt jede Mitteilung mit Zahlen, ohne Namen der
  Empfänger, ein Jahr lang. Neues Paket `web-push` verschickt die Pushes. Neu die
  Einstellungen `MYTCO_VAPID_OEFFENTLICH` und `MYTCO_VAPID_PRIVAT` je Umgebung; ohne sie ist
  Push aus und Mitteilungen gehen per E-Mail. Mitteilungen zur Clubmeisterschaft folgen.

## 0.8.0 — Clubmeisterschaft: Einzel-Anmeldung der Mitglieder

- Clubmeisterschaft: Mitglieder melden sich selbst an (#58). Sie tragen fehlende Klassierung,
  Geschlecht und Jahrgang einmal nach, sehen nur passende Einzel-Kategorien, haben höchstens
  3 Anmeldungen, melden sich bis zum Anmeldeschluss selbst ab und bekommen jedes Mal eine
  Bestätigung per Mail. Kachel auf der Startseite, Klassierung im Profil.
- Verwaltung: Warnung, wenn eine geänderte Kategorie Anmeldungen unpassend macht; eine
  Kategorie mit aktiven Anmeldungen lässt sich nicht absagen; Spalte *Anmeldungen*.
- Korrektur: Nach dem Speichern einer Kategorie zeigte die Turnierseite manchmal noch den alten
  Stand, wenn ihr Link vorher schon berührt worden war.

## 0.7.2 — E2E-Tests im Playwright-Container

- CI: Die E2E-Jobs laufen im offiziellen Playwright-Image, Browser und Systempakete sind
  schon drin. Die Installation über apt fällt weg; sie hing immer wieder am langsamen
  Ubuntu-Spiegel. Die Image-Version folgt Playwright aus `package-lock.json`.

## 0.7.1 — Kein alter Stand nach dem Speichern

- Korrektur: Nach dem Speichern zeigte die nächste Seite manchmal noch den alten Stand, etwa
  eine eben abgesagte Kategorie als offen. Die App lud Seiten schon beim Überfahren eines
  Links mit der Maus vor; jetzt erst beim Antippen bzw. Klicken, und die Rücksprünge nach dem
  Speichern laden immer frisch.

## 0.7.0 — Rollen schärfen

- Rollen geschärft (#43): Statt «Admin» gibt es vier Admin-Rollen, einzeln vergeben:
  MyTCO-Admin (vergibt Rollen, sieht alle Bereiche, ändert nichts), Mitglieder-Admin,
  CM-Admin und Lizenz-Admin. Übergang: Bisherige Admins sind MyTCO- und Mitglieder-Admin.
  Neu die Seite *Rollen* und *Ansicht als …*: Der MyTCO-Admin sieht MyTCO wie eine gewählte
  Rolle, nur lesend, auf dem Server durchgesetzt. Ändert die Verwaltung eine E-Mail-Adresse,
  erhält die alte einen Hinweis. «Rollen speichern» meldet, wenn jemand die Rollen inzwischen
  geändert hat, statt sie zu überschreiben. Rollen und Rechte, Anforderungen, Datenschutz und
  Sicherheitskonzept nachgeführt.

## 0.6.1 — Wappen führt zum Start

- Wappen führt zum Start: Ein Tipp aufs Wappen in der Kopfleiste führt zur Startseite, in der
  Verwaltung zu deren erster Seite; bei offener Tastatur schliesst er nur die Tastatur. Wer
  ein Formular geändert und nicht gespeichert hat, wird vor dem Verlassen über einen Link der
  App gefragt: «Nicht gespeichert – trotzdem verlassen?» (Abbrechen · Verlassen). Die
  Zurück-Taste oder -Geste und das Schliessen der App fragen nicht. UI-Leitbild nachgeführt.

## 0.6.0 — Clubmeisterschaft: Turnier anlegen

- Clubmeisterschaft: Der CM-Verantwortliche (Rolle `cm`) öffnet die Verwaltung und sieht dort
  nur den Bereich *Clubmeisterschaft*; er legt das Turnier mit Turniernummern und Kategorien
  an (Einzel mit Klassierungsbereich, Doppel mit Mindestsumme), öffnet die Anmeldung von Hand
  und schliesst sie früher oder lässt sie am Anmeldeschluss von selbst schliessen. `make seed`
  legt ein erfundenes Turnier 2027 und eine CM-Persona an (#57). Mitglieder sehen das Turnier
  noch nicht; die Anmeldung selbst kommt mit Teil 2 (#58). Fachmodell und Rollen
  nachgeführt: FR-33 bis FR-35, Turniernummern freiwillig, Doppel nach Mindestsumme.
- Repo öffentlich gemacht (Actions-Minuten gratis); `main` auf GitHub geschützt: nur über
  PR mit Merge-Commit, Prüfungen grün, kein Force-Push. Workflows aus Forks laufen erst nach
  Freigabe; Secret-Scanning von GitHub mit Sperre beim Push an. Doku zu CI/CD, Sicherheit
  und Kosten nachgeführt.
- Entwurf «Rollen schärfen»: Statt eines «Admin» vier Admin-Rollen (MyTCO-, Mitglieder-, CM-,
  Lizenz-Admin), einzeln vergeben; der MyTCO-Admin sieht alles, ändert nichts und kann MyTCO
  «als» eine Rolle ansehen (#43). Neue Fragen an den Verein: K-18.4 (Besetzung der Rollen),
  K-50.1 bis K-50.4 (GV-Anmeldung, frühestens zur GV 2028, #52); K-13.2 als
  Vorschlag nach dem gebauten Stand; Briefe löst der Mitglieder-Admin als Serie für nicht
  aktivierte Konten aus, Druck und Versand vertagt (K-16.1); K-06.3 selbst beantwortet.

## 0.5.3 — Schnellere Merges

- Schnellere Merges: Die E2E-Tests laufen in der CI als drei parallele Jobs (iPhone, Android,
  Desktop) statt nacheinander. Lokal merkt sich ein grünes `make check` den geprüften Stand;
  der Pre-Push-Hook prüft ihn nicht noch einmal voll, wenn seither nur Doku und die
  Versionsnummer dazukamen (`gruener-stand.ts`).
- Entwurf für die Anmeldung zur Clubmeisterschaft, geschnitten in vier Teile: Turnier anlegen,
  Einzel-Anmeldung, Doppel, Anmeldungen verwalten (#51; Teil-Issues #57 bis #60). Neue Frage
  K-51 an den Verein: Doppel nach Summe der Klassierungen.

## 0.5.2 — arc42, ADRs und Nacharbeit aus der Beobachtungs-Auswertung

- Architektur als arc42 in `docs/arc42.md`: Ziele, Kontext mit Nachbarsystemen, Lösungsstrategie,
  Bausteine, Server, Querschnittskonzepte und Risiken, mit Verweisen auf die Einzeldokumente (#14).
- Warum MyTCO ohne Anbindung an Fairgate läuft, steht jetzt als
  [ADR-006](adr/adr-006-eigenstaendig-ohne-fairgate.md) mit Optionen, Konsequenzen und
  Reevaluations-Triggern (#16).
- Warum jeder Merge nach `dev` mit Code eine eigene Versionsnummer bekommt, steht jetzt als
  [ADR-007](adr/adr-007-version-pro-merge.md).
- Datenschutzerklärung in der Du-Form wie App, Hilfe und Brief; sie nennt jetzt auch die
  Zeitpunkte je angemeldetem Gerät und wer einen Anlass angelegt hat.
- Verwaltung: Namen überall als «Nachname, Vorname», auch in der Antwortliste der Anlässe und
  beim Urheber im Änderungsverlauf.
- CI: Systempakete für die Browser einmal, nur der Browser-Download wird wiederholt; ein
  abgebrochener Versuch sperrte vorher apt für alle weiteren.
- Lokale Datenbank in einem benannten Docker-Speicher; einmal `make seed` nach dem Update.
- Test-IDs der Passkey- und Mitgliedernummer-Tests richtiggestellt, Beispieldaten von
  `make seed` in der Prüfung der Testdaten.

## 0.5.1 — Versionsnummer bei jedem Merge

- Versionsnummern: Jeder Merge nach `dev` mit Code bekommt eine eigene Korrekturnummer, im
  Merge-Commit selbst; grössere Schritte eine Nebenversion, die Hauptversion nur im Auftrag des
  Projektleiters. Das Release erhöht nicht mehr selbst, sein Text auf GitHub fasst alle
  Abschnitte seit dem letzten Release zusammen. Der Pre-Push-Hook weist einen Push auf `dev`
  ohne passende Nummer ab (`version-merge.ts`).

## 0.5.0 — Anlässe, eigene Angaben und ruhiges App-Gefühl, nicht ausgeliefert

Noch kein Server, die Auslieferung ist ausgeschaltet: ohne Tag und ohne Checkliste auf Test
([Versionen](ci-cd-und-release.md#versionen)). Doku-Abgleich vor dem Release: ein Befund auf
hoch behoben (die Datenschutzerklärung, die die App einbaut, zählte in der CI als reine Doku
und wäre bei einer reinen Textänderung nie ausgeliefert worden); die Erklärung präzisiert
(Grenze der Code-Mails, Gerätespeicher beim E-Mail-Wechsel); die Release-Checkliste verlangt
vor dem ersten Live-Release mit Mitgliedern die versprochenen Löschfristen und den Hinweis an
die alte Adresse; Kleinigkeiten behoben, der Rest als Beobachtung eingetragen.

- Anlässe ([#52](https://github.com/konstantinniedermann/tco-app/issues/52), A-ANLASS-01, als
  Vorschlag für den Vorstand, K-50): Der Admin erstellt in der Verwaltung einen Anlass, z. B. die
  Generalversammlung; er erscheint bei allen Mitgliedern unter «Jetzt aktuell». Mitglieder melden
  sich an oder ab (mit freiwilliger Bemerkung), bis zum Anmeldeschluss änderbar, und speichern den
  Termin über «In den Kalender». Ändert der Admin Datum oder Ort, bittet MyTCO um eine Prüfung der
  Antwort (FR-27 bis FR-32). Die Kalenderdatei ist ohne Login über einen nicht erratbaren Link
  abrufbar (SI-19). Datenschutzkonzept, -erklärung, Fachmodell, Rollen und Rechte, Leitbild
  (Auswahlfläche, mehrzeiliges Feld, Kennzahl) nachgeführt; `make seed` legt eine Beispiel-GV an.
- Handy im WLAN: `make dev-handy` startet den Entwicklungsserver für ein Handy im selben WLAN
  (Login per Code, ohne Passkey); ein E2E-Test belegt, dass der Produktions-Build das
  Login-Cookie weiterhin nur über HTTPS schickt (SI-06). Feste Namen `mytco-admin.local` und
  `mytco-mitglied.local` für zwei Verknüpfungen mit getrenntem Login, Links auf die Mails der
  beiden Personas in Mailpit; `make seed` gibt Brief-Codes für Erika (Admin) und Kurt (Mitglied) aus. Datenbank und
  Mailpit lokal nur noch auf dem Laptop erreichbar.
- Datenschutzerklärung in der App (DS-09): Seite «Datenschutz» ohne Login, Link in der Fusszeile,
  Text direkt aus `docs/datenschutzerklaerung.md` (als Entwurf markiert, Freigabe K-06.2 offen).
- Kopfleiste und Reiter reichen auf dem iPhone unter Status- und Home-Balken, die Kopfleiste bleibt
  beim Scrollen oben stehen, seitliche Abstände fürs Querformat. Gegen den Schleier von iOS 26
  oben in der App vom Startbildschirm ein festes, deckendes Statusleisten-Band; ohne
  `black-translucent`, das den Schutz abschaltete. In der App vom Startbildschirm grüner
  Seitenhintergrund, damit beim Scrollen kein heller Schleier bleibt. Am iPhone bestätigt;
  bestehende Verknüpfungen müssen einmal neu auf den Home-Bildschirm.
- Anleitung zum Startbildschirm (iPhone): deutlicher Hinweis für die Safari-Tablayouts «Unten» und
  «Oben» (dort gleich auf «Teilen», weiter bei Schritt 3), im Brief «••• (falls da)». Die
  Animation zeigt weiterhin nur das Vorgabe-Layout «Kompakt» (Entscheid Projektleiter).
- Ruhiges App-Gefühl (#54): Der angetippte Reiter ist sofort aktiv, sein Balken gleitet hinüber,
  der Inhalt blendet über; Unterseiten schieben sich von rechts herein und mit «‹ Zurück»
  wieder hinaus. Kopfleiste und Reiter stehen fest, nur der Inhalt scrollt; ein Tipp auf einen
  Reiter wirkt auch, während der Inhalt nachläuft. Jeder Reiter beginnt oben. Im Profil sind die
  Aufklappbereiche anfangs zu und bleiben offen, was man offen lässt. Mit offener Tastatur sind
  die Reiter weg, die Eingabetaste springt mit «Weiter» ins nächste Feld.
  Aufklappbereiche und Rückfrage öffnen weich. Kein grauer Tipp-Blitz, Gedrückt-Zustände,
  Bedienelemente nicht markierbar, kein Zoom per Doppeltipp, immer hell. Bei «Bewegung
  reduzieren» alles ohne Bewegung (UI-09 erweitert, neue Bewegungs-Tokens). Die Fusszeile steht
  nur noch vor dem Login und auf der Startseite.
- Eigene Angaben ändern (#50, Annahmen K-19.1 und K-19.2): Im Profil unter «Meine Angaben»
  ändert das Mitglied Telefon, Adresse und Lizenznummer selbst; die E-Mail auf einer eigenen
  Seite mit je einem Code an die bisherige und die neue Adresse (SI-09, Grenzen pro Konto,
  Adresse und IP). Neu in der Verwaltung die Liste «Für Fairgate»: selbst geänderte
  Kontaktangaben zum Übertragen nach Fairgate, abhaken mit Eintrag im Änderungsverlauf. Hilfe
  um «Eigene Angaben ändern» ergänzt.

## 0.4.0 — Hilfe beim Start, Mitgliederverwaltung und Passkey, nicht ausgeliefert

Noch kein Server, die Auslieferung ist ausgeschaltet: ohne Tag und ohne Checkliste auf Test
([Versionen](ci-cd-und-release.md#versionen)). Doku-Abgleich vor dem Release: zwei Befunde auf
hoch behoben (Befehl für den ersten Admin auf Live, Türsteher nach einem Umzug des Repos neu
einspielen), Kleinigkeiten behoben, der Rest als Beobachtung eingetragen (u. a. gescheiterte
Migration beim Ausliefern, Ort des Eintrags «Verwaltung»).

- Betrieb und Übergabe (#10): neue Seite [Betrieb und Übergabe](betrieb-und-uebergabe.md) mit
  Konten und Eigentum, Geheimnissen (was ausserhalb des Servers liegen muss), Grundsätzen für
  Sicherung und Überwachung und Übergabe-Checkliste; Sicherungsablage als Vorschlag; neue Frage
  K-49 (Ablage der Geheimnisse). Dazu die [Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)
  (Anbieter und Domain, Statuten) mit Stand-Vermerken in den Abklärungen.
- Hilfe beim Start (#47, A-HILFE-01, -02): im Handy-Browser zeigt eine Einstiegsseite zuerst die
  Anleitung zum Startbildschirm als Animation (iPhone, Android mit Taste «MyTCO installieren»),
  danach den Login; Seite Hilfe ohne Login, Link «Hilfe» in der Fusszeile; Baustein Anleitung
  und Regel UI-09 im UI-Leitbild; Kurzanleitung im Brief auf die aktuellen Beschriftungen von
  iPhone und Android gebracht.
- Testgruppe vorbereitet (#40): neue Seite [Testgruppe](testgruppe.md) mit Ablauf, Aufträgen,
  Texten für Mail und Chat und Formularfragen; neue Etappe *Pilot* mit Vorabversion 0.x auf
  Live vor 1.0.0; neue Anforderungen zur Hilfe beim Start (A-HILFE-01, -02); Datenschutzkonzept
  um die Testgruppe ergänzt; K-20.1 vom Projektleiter beantwortet.
- Mitgliederverwaltung für Admins, Etappe 1 von #43 (A-MITGLIED-01, -02, -06, A-ROLLE-01, -02,
  SI-08): Bestätigung mit Mail-Code (24 Stunden), Mitglieder anlegen, suchen und bearbeiten, Rollen
  vergeben (der letzte Admin bleibt), alle Sitzungen eines Mitglieds beenden, Änderungsverlauf ohne Werte (die letzten 50, auf der Seite
  Änderungsverlauf die letzten 100), erster Admin per Befehl `admin-festlegen`. Der Hinweis an die alte E-Mail-Adresse bei einer Änderung durch den Admin fehlt noch
  (kommt mit FR-25, SI-09). Neuer Brief-Code und Brief-Serie folgen mit
  Etappe 2, Austritt (Login gesperrt), Löschen und Export mit Etappe 3.
- Nacharbeit zu #43 vor Etappe 2: Speichern zweier Admins am selben Mitglied überschreibt nichts
  mehr still (Meldung, «Neuen Stand laden»); Fehlerseite mit Rahmen und Weg zurück, auch in der
  Verwaltung; Mitgliedernummer eindeutig ohne Rücksicht auf Gross-/Kleinschreibung (Migration
  `0005`); unsichtbare Sonderzeichen in Name, Strasse und Ort abgelehnt; Kurzinfo «die letzten
  50 Einträge», wenn der Verlauf gekürzt ist; Bauregel prüft die Admin-Routen genauer.
- CI: Der Browser-Download für die E2E-Tests bricht nach 5 Minuten ab und versucht es bis zu
  dreimal, statt bis zum Job-Limit von 20 Minuten zu hängen.
- Freiwilliger Passkey als zweiter Login-Weg (#44, A-LOGIN-07, [ADR-005](adr/adr-005-passkey-simplewebauthn.md)):
  Hinweis nach dem Code-Login, Login in zwei Karten, neue Seite *Profil* mit den Passkeys,
  Reiter *Start* und *Profil*. Neue Pakete `@simplewebauthn/server` und `/browser`. Nachweis mit
  virtuellem Authenticator in Chrome; Prüfung auf echten Geräten offen bis #39.
- Antworten des Vorstands vom 03.11.2026 übertragen: neue Termine der Etappen, Junioren ab der
  CM 2027, Passkey freiwillig als Komfort ab *Mitglieder-Login*, Einlesen der Mitgliederliste geplant,
  Kosten für 300–500 Mitglieder.
- Vorschläge an den Verein: Eltern führen das Konto ihres Kindes bis zu einer Altersgrenze (K-08),
  ausgetretene Mitglieder bleiben eine Frist lang inaktiv (K-38).

## 0.3.0 — Test-Umgebung und Absicherungen, nicht ausgeliefert

Noch kein Server, die Auslieferung ist ausgeschaltet: ohne Tag und ohne Checkliste auf Test
([Versionen](ci-cd-und-release.md#versionen)). Doku-Abgleich vor dem Release: keine Befunde
auf hoch; Kleinigkeiten behoben, drei Beobachtungen eingetragen (u. a. fehlende Seite
`/datenschutz`, nötig vor dem Versand echter Briefe).

- Test ohne Server (#39, Teil ohne Server, lokal nachgewiesen): `MAIL_NUR_AN` leitet alle Mails
  um (Empfänger im Betreff) und sperrt Auslieferung und Rückfall auf Live; Mail-Versand in
  Produktion nur mit TLS; Testdaten auf Test mit Brief-Code per umgeleiteter Mail; Rate-Limits
  zählen IPv6 je /64; `wiederherstellen` sichert vorher, mit Notschalter `ohne-sicherung`, das
  Protokoll enthält keine Datenbankwerte.
- Doku-Abgleich vor jedem Release dev → main (aus Munica übernommen): Doku-Audit gegen Code
  und Konfiguration, Issue-Nummern gegen die echten Titel, dazu `make release-check` für
  Version, Versionen und Tags in beide Richtungen; Ablauf im Skill `tco-branching`.

## 0.2.0 — Login und Auslieferung, nicht ausgeliefert

Noch kein Server, die Auslieferung ist ausgeschaltet: ohne Tag und ohne Checkliste auf Test
([Versionen](ci-cd-und-release.md#versionen)).

- Login per Einmal-Code (#29, lokal, noch nicht ausgeliefert): Brief-Code und Mail-Code,
  Sitzung ein Jahr gleitend in einer Tabelle, Abmelden und Widerruf, Bremsen gegen
  Durchprobieren; Code-Mails lokal und in der CI über Mailpit. Begründung in ADR-004;
  Fachmodell (FR-24 umgesetzt), Sicherheits- und Datenschutzkonzept nachgeführt.
- Web-App-Manifest, damit MyTCO vom Startbildschirm als eigene App startet (noch ohne
  Service Worker).
- Musterbrief mit QR-Code, Brief-Code und Anleitung als PDF aus erfundenen Daten
  (`make musterbrief`); `make seed` legt erfundene Mitglieder an und gibt einen Brief-Code aus.
- Umgebungen, Auslieferung und Sicherung (#32, lokal nachgewiesen mit `make betrieb-nachweis`):
  Test und Live als getrennte Stapel hinter einem Caddy-Proxy, Auslieferung per SSH über einen
  Türsteher mit Rückfall und Vorab-Sicherung bei Live, Live nur mit dem Image, das auf Test lief,
  verschlüsselte Sicherung mit Wiederherstellung und Probe. CI-Jobs dafür hinter zwei Schaltern
  (ausgeschaltet), Rauchtest des Images und Rechteprüfung der Workflows aktiv. Server und
  Inbetriebnahme: #39.
- UI-Leitbild (`docs/ui-leitbild.md`, #13): Corporate Design mit Design-Tokens, Bausteinen,
  Navigation, Du-Form und Barrierefreiheit `UI-NN`; Prüfungen gegen Abweichung zwischen
  Leitbild und Tokens und gegen Farb- und px-Werte im Code; Kopfleiste mit Wappen und
  App-Symbol (Annahmen K-13, K-13.2); Schrift folgt der Systemeinstellung des Geräts; Mockups.
- Kosten (`docs/kosten.md`, #9): laufend ca. CHF 95–175 pro Jahr (VPS, Sicherungsablage,
  E-Mail über Scaleway), einmalig nur der Druck des Login-Briefs (Porto entfällt, der Brief
  geht mit dem Versand der Vereinsdokumente mit); Szenarien für 100, 200 und 300 Mitglieder,
  Store-App und SMS nur als «falls»; jährliche Überprüfung vor dem Vereinsbudget;
  Freigabe offen (K-03).

## 0.1.0 — Code-Gerüst, nicht ausgeliefert

- SvelteKit 3 mit TypeScript 6, Runes und PostgreSQL (Drizzle, leere Start-Migration);
  Server-Code nur in `+server.ts` und `src/lib/server/`, Bauregel per Prüfskript.
- Tests: Vitest (Einheit und Datenbank, Abdeckung mindestens 90 % auf `src/lib/server`),
  Playwright mit axe; Prüfungen für Test-IDs, Testdaten und übersprungene Tests.
- `make check` und Git-Hooks (`make check-schnell` vor dem Commit, `make check` vor dem Push).
- CI: Doku-Check immer, Code-Jobs nur bei Codeänderungen (Prüfen, Ende-zu-Ende, Image,
  Malware-Prüfung); Dependabot für npm, Docker und Actions.
- Dockerfile und `docker-compose.yml` für die lokale Datenbank; Svelte-MCP-Server in `.mcp.json`.
- CSP nur mit `'self'` (eine Ausnahme für den Screenreader-Hinweis von SvelteKit).

## Doku-Stände vor 0.1.0

Ohne Versionsnummer.

- Repo aufgesetzt: Arbeitsweise, Issue-Konventionen, Roadmap, Doku-Check und Secret-Scan
  in der CI, Anforderungsdokument v1.2 und Recherche zur Systemlandschaft abgelegt.
- Anforderungen mit IDs erfasst (`docs/anforderungen/anforderungen.md`), funktional und
  nicht-funktional, je mit Quelle, Etappe und Status; neue offene Fragen an den Verein.
- Glossar der Fachbegriffe (`docs/glossar.md`) mit Sprachregeln für MyTCO und Belegen aus
  dem Advantage-Handbuch von Swiss Tennis.
- Setup gehärtet nach Review: versionierte Git-Hooks (Secret-Scan bricht ohne gitleaks ab,
  kein direkter Push auf `main`), Secret-Scan auch bei PRs, Zeitlimit für CI-Jobs.
- Parallele Sessions: Hauptordner bleibt auf `dev`, jede Session arbeitet in einem Worktree
  unter `.claude/worktrees/`; Ablauf im Skill `tco-branching`.
- ADR-001: MyTCO startet als installierbare Web-App (PWA) mit Admin-Bereich und Web Push,
  E-Mail als Grundlage; Store-App per Capacitor, sobald ein Reevaluations-Trigger greift.
- Entscheidungsgrundlage für den Vorstand zu den App-Varianten mit Budget über fünf Jahre
  (`docs/recherche/2026-10-29-app-varianten-vorstand.html`).
- Abklärungen beim Verein (`docs/abklaerungen.md`): alle offenen Fragen an Vorstand,
  Website-Betreuer, Hoster und Verantwortliche mit ID und Fälligkeit; Regel dazu in den Issue-Konventionen
  und der Issue-Vorlage.
- Datenschutzkonzept nach nDSG (`docs/datenschutz.md`), bewusst knapp gehalten: welche
  Daten, wer sieht was, Löschen, Junioren, Vorgaben `DS-01` bis `DS-10` für Technik und
  Hosting (Daten in der Schweiz oder EU/EWR); Entwurf der
  Datenschutzerklärung (`docs/datenschutzerklaerung.md`). Jedes Issue prüft im neuen
  Abschnitt *Datenschutz* der Issue-Vorlage, ob das Konzept angepasst werden muss.
- Fachmodell (`docs/fachmodell.md`): Objekte von Mitglied und Konto über Clubmeisterschaft
  (Kategorie, Anmeldung als Einzel oder Doppel, Gruppe, KO-Tableau, Spiel, Resultat Satz für
  Satz) bis Lizenzantrag mit Stichtag; Fachregeln `FR-01` bis `FR-23` mit Anforderungs-IDs,
  Annahmen zu offenen Fragen markiert. Junioren vorerst ausgeklammert, Datenschutzkonzept
  entsprechend angeglichen.
- Rollen und Rechte (`docs/rollen-und-rechte.md`): Mitglied, Admin, CM-Verantwortlicher und
  Lizenzverantwortlicher, kombinierbar; Admin vertritt beide Verantwortlichen. Grundsätze
  `RR-01` bis `RR-08` und Matrix Rolle × Daten bis zur Etappe *Lizenzanträge*. CM-Aufgaben in
  Fachmodell und Anforderungen vom Admin zum CM-Verantwortlichen verschoben; Kontaktdaten
  für die Verantwortlichen im Datenschutzkonzept ergänzt (K-42).
- ADR-002: MyTCO wird in TypeScript mit SvelteKit gebaut, Daten in PostgreSQL (Drizzle,
  pg-boss); Bauregel „Server liefert Daten“ für die spätere Store-App, CI-Vorgaben gegen
  veralteten KI-Code. ADR-003: eigener Server bei Infomaniak in der Schweiz, E-Mail-Versand
  je nach K-11 über Metanet oder Scaleway.
- Abklärungen: Fragen gehen über eine Google-Tabelle an den Verein (ein Blatt pro Adressat,
  Auswahl plus Freitext, Priorität 1–3, Teilfragen `K-NN.x`, Blatt *Beantwortet* als
  Historie); Ablauf in `docs/abklaerungen.md`. Neue Fragen K-43 (bestehende Dienste und
  Kosten), K-44 (Code der Website) und K-45 (Export aus Fairgate); erste Antworten zu K-15, K-16, K-25, K-31, K-42
  in Anforderungen, Datenschutz, Fachmodell und Glossar übernommen. *Fundament* neu bis
  26.11.2026.
- Login ohne Passwort (#29): ein Brief mit QR-Code und Einmal-Code, kein Passwortwechsel,
  eingeloggt bleiben bis ein Jahr ohne Nutzung, neuer Code per E-Mail. Nachgeführt in
  Anforderungen (A-LOGIN-01/02/08, neu 09–11), Glossar, Fachmodell (FR-24), Rollen und
  Rechte, Roadmap, Abklärungen, Datenschutzkonzept und Datenschutzerklärung.
- Testkonzept (`docs/testkonzept.md`, #11): Fachlogik mit Vitest ohne Datenbank, Rechte
  pro Schnittstelle gegen echte PostgreSQL, mindestens 90 % Abdeckung; Ende-zu-Ende mit Playwright in Safari-Engine,
  Chrome und Desktop, mit Barrierefreiheits-Prüfung und Screenshots als Nachweis. Jeder Test
  nennt seine ID, die CI prüft Fachregeln, Grundsätze `RR-NN` und umgesetzte Anforderungen
  auf Tests. Nur erfundene Testdaten (`@example.org`), Checkliste auf echten Handys vor jedem
  Release. Neuer Anforderungs-Status `umgesetzt`.
- CI/CD und Release (`docs/ci-cd-und-release.md`, #12): Test-Umgebung (`test.my.tcolten.ch`,
  nur erfundene Daten) und Live auf demselben Server; Merge nach `dev` liefert auf Test aus,
  Merge nach `main` live, mit Sicherung, Statusprüfung und automatischem Rückfall. Liste der
  CI-Prüfungen für das Code-Gerüst, Versionen ab `1.0.0` mit dem Login-Release, alte
  App-Versionen laden neu, Actions-Minuten im Blick. K-10 um die Testadresse ergänzt.
- CI/CD nachgeschärft: auf GitHub nur noch Merge-Commit; ohne GitHub Pro bleibt die
  Live-Auslieferung automatisch, der Live-Schlüssel nur im Auslieferungs-Job; Server und
  Auslieferung als eigenes Issue (#32).
- Sicherheitskonzept (`docs/sicherheitskonzept.md`, #6): Bedrohungen mit Massnahmen,
  Login-Ablauf mit Werten für Brief- und Mail-Code, Vorgaben `SI-01` bis `SI-16`,
  Restrisiken. Admin-Oberfläche mit frischem Mail-Code statt Zwei-Faktor-App (Vorschlag
  K-12), E-Mail-Adresse je Mitglied eindeutig (FR-25), neuer Änderungsverlauf für Admins
  (FR-26, A-MITGLIED-06); Datenschutzkonzept, -erklärung, Rollen und Rechte, Glossar und
  CI/CD (Restrisiko ohne GitHub Pro angenommen) nachgeführt.
- Änderung der E-Mail-Adresse braucht je einen Code an die alte und die neue Adresse; ist die
  alte nicht erreichbar, ändert der Admin nach Rückfrage (SI-09, FR-25). Kein SMS-Code.
- Abgleich mit dem Anforderungsdokument v1.2: neue Fragen an den Verein zu Junioren an der
  Clubmeisterschaft 2027 (K-46) und zu einer Beispieldatei aus Advantage (K-47).
