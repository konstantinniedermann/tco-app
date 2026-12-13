# Erster Login: eigene Angaben prüfen, ergänzen und bestätigen (#117)

## Warum

Entscheid des Projektleiters (13.12.2026): «Beim ersten Login soll man alle seine Kontaktdaten sehen,
bestätigen und ergänzen können bzw. müssen.» Heute führt der Login direkt auf die Startseite; fehlt
eine Angabe oder ist sie veraltet, merkt es niemand. Umgesetzt werden A-LOGIN-03 und FR-02.

## Ziele, Nicht-Ziele

- Ziel: Jedes Mitglied hat E-Mail, Adresse und Telefon einmal bestätigt, bevor es die App benutzt.
- Ziel: Wer vollständig ist, braucht einen Tipp.
- Nicht-Ziel: Name, Geburtsdatum, Mitgliedernummer auf dieser Seite. Klassierung, Geschlecht und
  Jahrgang fragt weiterhin die CM-Seite ab (FR-37).
- Nicht-Ziel: wiederkehrende Bestätigung, Erinnerung an die Lizenznummer, Auswertung «wer hat
  bestätigt» in der Verwaltung. Konten von Junioren, die ein Elternteil führt, regelt #45.
- Anti-Ziel: jemanden aussperren, weil etwas nicht stimmt, das er nicht selbst ändern kann, oder
  weil der Server gerade gestört ist.

## Wege (entschieden)

- **Gewählt: A.** Eine Seite mit allen Angaben; nur Fehlendes ist als Feld offen; eine Taste.
- **Verworfen: B.** Drei Schritte wie bisher im UI-Leitbild: mindestens drei Tipps, nie alles
  zusammen sichtbar.
- **Verworfen: C.** Hinweis auf der Startseite: Man kann ihn übergehen, verlangt ist eine Pflicht.

Weitere Entscheide des Projektleiters: Telefon ist Pflicht. Die Lizenznummer bleibt freiwillig
(K-07), mit der Möglichkeit, sie später zu hinterlegen. Alle bestätigen einmal, auch schon
Eingeloggte und Admins. Kein Bereich «Name». Danach lässt sich das Telefon im Profil ändern, aber
nicht leeren.

Entwurf (bedienbar): <https://claude.ai/artifact/83mMNBerjirneDRKCv5V9y>

## Die Seite `/angaben`

Titel «Hoi <Rufname oder Vorname>, stimmen deine Angaben?», darunter «Prüf sie einmal und ergänze,
was fehlt.». Eine Karte mit vier Teilen:

| Teil | gefüllt | leer |
|---|---|---|
| E-Mail | Wert, «zugleich dein Login», «Ändern» führt auf `/profil/email` | kommt nicht vor |
| Adresse | Wert, «Ändern» öffnet Strasse, PLZ, Ort an Ort und Stelle | Felder offen |
| Telefon | Wert, «Ändern» öffnet das Feld | Feld offen |
| Lizenznummer | Wert, «Ändern» öffnet die vier Kästchen | Kästchen offen, darunter die Auswahlfläche «Später im Profil angeben» |

- «Später im Profil angeben» gibt es nur, solange keine Nummer gespeichert ist. Es leert und sperrt die
  Kästchen; abgewählt sind sie wieder frei. Die Wahl wird nicht gespeichert: Im Profil steht danach
  wie heute «nicht angegeben».
- Eine gespeicherte Nummer geht auf dieser Seite nie verloren. Wer sie leert, sieht «Trag die Nummer
  ein. Löschen kannst du sie im Profil.».
- Haupttaste «Stimmt, weiter»: speichert alles auf einmal und bestätigt. Kein einzelnes Speichern.
- Fehler stehen am Feld, der Fokus springt auf das erste: «Trag deine Telefonnummer ein.» bzw. «Trag
  die Nummer ein oder wähl «Später im Profil angeben».»; für die Form gelten die Texte des Profils.
- Hat sich inzwischen etwas geändert (`veraltet`): Meldung wie im Profil, der neue Stand wird geladen.
- Unter der Karte leise: Abmelden · Hilfe · Datenschutz. Keine Reiter.

## Wann sie kommt

- Die Sitzungs-Antwort bekommt `angabenOffen` (wahr, solange das Konto nicht bestätigt hat). In der
  «Ansicht als …» ist es immer falsch.
- Das Wurzel-Layout prüft es beim Öffnen der App, nach jedem Login und, solange die Bestätigung
  fehlt, bei jedem Seitenwechsel. Für Bestätigte kommt keine Anfrage dazu. Meldet sich im selben Tab
  jemand anderes an, gilt dessen Stand, nie der alte (heute lädt das Layout nach An- und Abmelden
  nicht zuverlässig neu; dafür gibt es einen Test). Es leitet über den Wächter
  (`src/lib/login/waechter.ts`, neuer benannter Fall) auf `/angaben`. Das gilt auch für die
  Verwaltung, vor der Code-Bestätigung, und für Links aus Mitteilungen.
- Frei bleiben: `/angaben`, `/profil/email`, `/hilfe`, `/datenschutz`, die Login-Seiten und
  `/willkommen`. Auf Hilfe und Datenschutz fehlen die Reiter bis zur Bestätigung.
- Das Ziel bleibt erhalten (Pfad samt Suchteil). Nach dem Bestätigen geht es dorthin, sonst zur
  Startseite. Angenommen werden nur Pfade der eigenen App, nie eine fremde Adresse. Es steht in der
  Adresse, nicht im Gerätespeicher (DS-03): Startet die App dazwischen neu, geht es zur Startseite.
- Von `/profil/email` geht es bei offener Bestätigung zurück auf `/angaben`, beim Abbrechen wie nach
  dem Wechsel; das ursprüngliche Ziel bleibt erhalten.
- Wer `/angaben` nach dem Bestätigen öffnet, landet auf der Startseite.
- Lässt sich die Sitzung nicht prüfen (Störung, kein Netz), leitet nichts um.

Die Umleitung ist eine Führung, kein Schutz: Hinter ihr liegt nichts, was das Mitglied nicht sehen
darf. Der Server weist darum andere Anfragen vor dem Bestätigen nicht ab. Was er prüft, ist die
Bestätigung selbst.

## Server

- Neue Spalte am Konto: Zeitpunkt der Bestätigung, leer = offen. Die Migration fügt nur hinzu; alle
  bestehenden Konten sind damit offen. Neuer Brief-Code, Abmelden und Wiedereintritt ändern nichts.
- Neue Schnittstelle im Modul `profil` (Liste `PROFIL_SCHNITTSTELLEN`): nimmt die eigenen Angaben,
  den geladenen Stand und «später» entgegen. In einer Transaktion: prüfen, speichern, Zeitpunkt
  setzen.
- Pflicht: Strasse, PLZ, Ort, Telefon; Lizenznummer oder «später». Nummer und «später» zugleich ist
  ein Eingabefehler, ebenso «später» oder leer bei einer gespeicherten Nummer.
- Geprüft werden nur Felder, die das Mitglied selbst ändern kann. Eine unveränderte Lizenznummer in
  alter Form geht durch. Fehler an fremden Feldern (Altdaten) halten die Bestätigung nicht auf.
- Geänderte Felder gehen wie im Profil in den Änderungsverlauf und setzen die Markierung «für
  Fairgate». Die Bestätigung selbst gibt keinen Eintrag.
- Zweites Bestätigen: ok, der erste Zeitpunkt bleibt.
- Profil: Ein leeres Telefon wird abgewiesen, wenn vorher eines da war. Die Mitgliederverwaltung darf
  es weiterhin leer lassen; die Seite kommt deswegen nicht nochmals.

## Datenschutz

- `docs/datenschutz.md`: Telefon bekommt als Zweck auch «Erreichbarkeit für den Verein» und Pflicht
  «ja, ab dem ersten Login»; beim Konto neu der Zeitpunkt der Bestätigung; Eintrag in der
  Änderungsliste.
- `docs/datenschutzerklaerung.md`: Telefon Pflicht und wofür, Zeitpunkt der Bestätigung. Teil der
  nächsten Gesamtfreigabe durch den Vorstand (K-06.2).
- Die Auskunft (DS-07) nennt «Angaben bestätigt am». Mit dem Konto wird der Zeitpunkt gelöscht.
- Wer die Daten sieht, ändert sich nicht.

## Doku

FR-02 und das Konto im Fachmodell, A-LOGIN-03 (Status), Rechte-Matrix, UI-Leitbild (statt der drei
Schritte, vor dem Code), Testkonzept mit Checkliste, `docs/versionen.md`; die Hilfe-Seite nur, falls
sie den ersten Login beschreibt.

## Tests

- Testhilfen und Seed legen Konten bestätigt an; «offen» ist eine ausdrückliche Wahl. Sonst landen
  fast alle E2E zuerst auf der neuen Seite. `make seed` bekommt eine erfundene Person mit offener
  Bestätigung.
- Datenbank-Tests: Pflicht, später, alte Lizenznummer, fremde Altdaten, veraltet, zweimal, Verlauf,
  Fairgate, Ansicht.
- E2E auf allen drei Geräten: fehlende Angaben ergänzen; vollständig mit einem Tipp; Link auf einen
  Anlass führt nach dem Bestätigen dorthin; Admin vor der Verwaltung; E-Mail ändern und zurück.
- Der Prüflauf `scripts/test-pruefung.ts` loggt sich auf Test ein: Sein Server-Teil setzt die
  Prüfkonten auf bestätigt. Gestartet wird er in diesem Vorhaben nicht.
- Die neue Person im Seed kommt nicht in `scripts/erfundene-mitglieder.ts`, und der Zähler
  `betrieb/test-neu-aufsetzen` bleibt: Auf Test liegen echte Konten der Testgruppe.

## Nach dem Merge

Die Testgruppe sieht die Seite beim nächsten Öffnen. Der Projektleiter bekommt dafür einen Text für
den Chat.

## Dem Bau überlassen

Namen von Spalte, Schnittstelle und Wächter-Fall; wie das Ziel gemerkt wird; gemeinsame Bausteine mit
dem Profil.
