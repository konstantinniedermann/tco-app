[← Übersicht](index.md)

# Testgruppe

Die Testgruppe hat vor dem Briefversand an alle Mitglieder die ganze App in einem
**Probelauf auf Test** durchgespielt (5. bis 11.12.2026, [Auswertung](#auswertung)). Seither bleibt
sie als **[ständige Testgruppe](#ständige-testgruppe)** auf Test und probiert neue Funktionen und
Änderungen aus.

Im Probelauf spielte jede Testperson sich selbst, mit ihren Angaben aus Fairgate, in einer Rolle,
und hatte ein [Rollenbuch](testgruppe-rollenbuecher.md) wie im Theater: was sie wann tut. Ein Akt
pro Tag; wer fertig war, schrieb im WhatsApp-Chat «Akt N erledigt». Geprüft wurde, ob alles klappt,
was ein Mitglied tun kann, samt den Schritten der Admins dazu, und wo Erklärungen fehlen. Der
Probelauf ersetzte den früheren Lauf 1 auf Live; was nur auf Live prüfbar ist, steht in der
[Checkliste vor dem Release](testkonzept.md#einmal-vor-100-live). Drehbuch, Einsatzliste und Texte
unten bleiben als Vorlage für den [nächsten Lauf](#später-lauf-zum-cm-betrieb).

Die Testpersonen sucht der Projektleiter selbst. Koordiniert wird über einen WhatsApp-Chat des
Projektleiters; er gehört nicht zu MyTCO. Design und Entscheide:
[Probelauf mit Rollen](superpowers/specs/2026-11-23-probelauf-rollen-design.md) und
[Probelauf mit der echten Testgruppe](superpowers/specs/2026-11-30-probelauf-echte-testgruppe-design.md). Die Etappe dazu
heisst *Pilot* ([Roadmap](roadmap.md)). Datenschutz: [Testgruppe](datenschutz.md#testgruppe).

## Ständige Testgruppe

Die Testpersonen behalten ihren Zugang zu Test (Entscheid Projektleiter, 13.12.2026). Jeder Merge
nach `dev` steht kurz danach auf Test; der Projektleiter schreibt im Chat, was neu ist und was er
geprüft haben möchte. Rückmeldungen kommen in den Chat.

- **Konten:** Die Testpersonen behalten ihr Konto und ihre Admin-Rollen, damit sie auch die
  Verwaltung testen können. *Sepp Spät* und *Otto Ohnehandy* bleiben. Andere erfundene
  Konten gibt es auf Test nicht (`TESTDATEN=aus` bleibt).
- **Mails:** Test versendet weiter über die Adresse bei Infomaniak. Echt zugestellt wird nur an
  Adressen in `MAIL_ERLAUBT`, alles andere geht an das Postfach der Regie (`MAIL_NUR_AN`). Wer seine
  E-Mail-Adresse ändern will, meldet die neue vorher dem Projektleiter; fehlt sie auf der Liste,
  landet der Code bei der Regie. Höchstens 200 Mails pro 24 Stunden.
- **Keine Mails in den Mail-Fänger:** Das Test-Passwort öffnet auch den Mail-Fänger (`/_mail/`). Lägen dort
  Codes, könnten die Testpersonen sich in fremde Konten einloggen, auch in das Prüfkonto mit der Rolle
  Mitglieder-Admin. Darum `make test-pruefung` nicht starten, bis der Mail-Fänger einen
  eigenen Schutz hat ([#39](https://github.com/konstantinniedermann/tco-app/issues/39)).
- **Test nicht neu aufsetzen:** Wer den Zähler `betrieb/test-neu-aufsetzen` erhöht oder einen CI-Lauf
  von vor dem Zähler neu startet, löscht die Konten der Testpersonen; eine Sicherung von Test gibt
  es nicht. Das geht nur mit Zustimmung des Projektleiters und Ansage im Chat. Danach: Regie
  mit `scripts/admin-festlegen.ts` als ersten Admin anlegen, Interclub-Daten neu einlesen, einen
  frischen Fairgate-Export der Testpersonen einlesen, Rollen vergeben, Briefe als PDF verschicken.
- **Aussteigen:** Wer nicht mehr mitmachen will, sagt es dem Projektleiter. Die Mitgliederverwaltung
  wählt «Mitglied löschen»: Das Login ist sofort gesperrt, nach 7 Tagen sind die Angaben gelöscht; nur
  der Name bleibt bei den CM-Anmeldungen und in TCO Fantasy, wie im Betrieb. Die Adresse kommt von
  der Erlaubt-Liste.
- **Auflösen** (Entscheid Projektleiter): Auf dem Server den Mail-Fänger zurückholen (Sicherung
  `test/geheim.env.vor-uebergang`) und `TESTDATEN` entfernen, Test neu aufsetzen (damit ist alles
  gelöscht, auch die Namen), das Gerät und die Adresse bei Infomaniak samt Postfach löschen, die Liste in
  `intern/` löschen.

Datenschutz: [Testgruppe](datenschutz.md#testgruppe).

## Voraussetzungen

So war Test für den Probelauf vorbereitet; für einen neuen Lauf von vorn gilt dieselbe Liste.

- [x] **Echter Mailversand auf Test.** `mytco@tcolten.ch` (K-11) stand nicht bereit; Test versendet
  darum über eine Gratis-Adresse bei Infomaniak (my kSuite, Schweiz, DS-01), die nur für die
  Testgruppe besteht. Sie ist zugleich das Postfach der Regie (`MAIL_NUR_AN`). Zugang im
  Passwortmanager des Projektleiters, auf dem Server als Gerät der Adresse. Eingerichtet und mit
  einer Code-Mail geprüft am 03.12.2026
- [x] **Erlaubt-Liste auf Test** (`MAIL_ERLAUBT`) mit den Adressen der Testpersonen, den zweiten
  Adressen fürs «E-Mail ändern» und der Adresse von Sepp Spät
- [x] **Test leer neu aufgesetzt** wie Live (`TESTDATEN=aus`, 03.12.2026), Interclub-Daten
  eingelesen, Regie mit `scripts/admin-festlegen.ts` als erster Admin angelegt
- [x] **Angaben aus Fairgate eingelesen**, im Probelauf noch als umgewandelte Datei. Seither liest
  MyTCO den Export direkt ein (#46); er braucht die Spalten Strasse (Rg.), PLZ (Rg.) und Ort (Rg.)
- [x] Test-Zugang (Benutzer und Passwort) bei den Testpersonen
- [x] Einverständnis der Testpersonen für ihre Daten auf Test
- [x] Liste in `intern/`: Person → Rolle, Fairgate-Kontakt-ID, Gerät, Softwareversion, Mail-Adresse,
  Altersgruppe grob
- [x] Besetzung bekannt, Einsatzliste und Rollenbücher darauf zugeschnitten, Kalender mit echten
  Daten
- [x] [Formular](#formular) angelegt (03.12.)

**Während eines Laufs:** keine Mitteilungen ausserhalb der Einsätze. Merges nach `dev` liefern weiter
aus (die Daten bleiben), damit Befunde im Lauf behoben werden können.

## Rollen

Jede Testperson spielt sich selbst, mit ihren Angaben aus Fairgate, und übernimmt eine Rolle. Die
Admin-Rollen spielen die künftigen Admins; sie sind zugleich Mitglieder. Wer welche Rolle spielt,
steht nur in der Liste in `intern/` und in der Begrüssung im Chat; hier stehen nur Rollen.

| Kürzel | Rolle | Was sie in MyTCO ist | Gerät nötig |
|---|---|---|---|
| R | **Regie** (Projektleiter) | erster MyTCO-Admin; legt nur die Mitgliederverwaltung an und beobachtet sonst, spielt nicht mit | PC |
| MV | **Mitgliederverwaltung** | Mitglieder-Admin, MyTCO-Admin und Mitglied | Handy + PC |
| CM | **CM-Leitung** | CM-Admin, Kontaktperson der Probe-CM und Mitglied | Handy + PC |
| DS | **Doppel-Sucher** | Mitglied | Handy |
| P | **Partner** | Mitglied | Handy |
| S | **Spätzünder** (*Sepp Spät*, erfunden) | Mitglied; spielt die Testperson der CM-Leitung auf ihrem zweiten Handy | zweites Handy |
| – | *Otto Ohnehandy* (erfunden) | Mitglied ohne Handy, spielt niemand | – |

Alle Testpersonen sind Herren mit Klassierungen zwischen R6 und R9; niemand ist alt genug für eine
Kategorie 55+. Die Kategorien sind so gewählt, dass jede Verteilung aufgeht. Mixed und
Damen-Kategorien prüft der Lauf nicht (keine Spielerinnen); sie stehen auf der
[Checkliste vor 1.0.0](testkonzept.md#einmal-vor-100-live).

Weil dieselbe Person CM-Leitung und Spätzünder spielt, entscheidet die CM-Leitung nie über eine
Anfrage des Spätzünders; sie wirkt auf ihn nur über die Kategorie (Schluss verschieben, absagen).

### Steckbriefe der erfundenen Mitglieder

| Name | Geschlecht | Jahrgang | Klassierung | Adresse, Telefon, Mail |
|---|---|---|---|---|
| Sepp Spät | Herr | 1958 | R9 (trägt er selbst ein) | erfunden; Mail an eine zweite echte Adresse der Testperson der CM-Leitung |
| Otto Ohnehandy | Herr | 1950 | R8 (trägt die CM-Leitung ein) | Adresse und Mail erfunden, kein Telefon; Mail wird umgeleitet |

Beide legt die Mitgliederverwaltung von Hand an. Die Testpersonen tragen ihre echte Klassierung
und Lizenznummer selbst ein (FR-37).

### Kategorien der Probe-CM

Die CM-Leitung legt sie in Akt 1 an. Doppel mit der Mindestsumme 9 (Annahme K-51).

| Kategorie | Art | Geschlecht | Jahrgang | Klassierung / Summe | Zweck |
|---|---|---|---|---|---|
| Herren A | Einzel | Herren | – | R1–R5 | passt niemandem: Wildcard |
| Herren B | Einzel | Herren | – | R6–R9 | passt allen |
| Herren 55+ | Einzel | Herren | bis 1971 | R1–R9 | passt nur Sepp und Otto |
| Herren-Doppel | Doppel | Herren | – | Summe ≥ 9 | anfragen, annehmen |
| Doppel offen | Doppel | offen | – | Summe ≥ 9 | ablehnen, zurückziehen, «sucht Partner», zusammenlegen |
| Doppel Plausch | Doppel | offen | – | Summe ≥ 9 | Anfrage bleibt liegen, Kategorie wird abgesagt |

Zwei Spieler zwischen R6 und R9 ergeben 12 bis 18, also immer mindestens 9.

### Prüftabelle

Aktive Anmeldungen je Rolle am Ende des Akts (FR-06: höchstens 3; Wildcard-Anträge und Doppel
zählen, offene Anfragen nicht).

| Rolle | Akt 2 | Akt 3 | Akt 4 | Akt 5 | Akt 6 |
|---|---|---|---|---|---|
| CM | Herren B (1); Anfrage Doppel offen an DS | 1 | 1 | 1 | 1 |
| MV | 0 | Doppel offen allein (1) | mit DS zusammengelegt (1) | 1 | 1 |
| DS | Herren B (1); Anfrage Herren-Doppel an P | + Herren-Doppel mit P, + Doppel offen allein (3) | Doppel offen mit MV (3) | 3 | 3 |
| P | Wildcard Herren A (1) | + Herren-Doppel mit DS (2) | 2 | 2 | 2 |
| S | Anfrage Doppel Plausch an MV (0) | 0 | 0 | 0 | Herren 55+ an und wieder ab (0) |
| Otto | – | – | – | Herren 55+ von Hand (1) | 1 |

Im Doppel Plausch gibt es bis zur Absage nur die offene Anfrage des Spätzünders (FR-35: Absagen
geht nur ohne aktive Anmeldungen). Annehmen (Akt 3) liegt vor dem ersten Anmeldeschluss (FR-48);
das Zusammenlegen durch die CM-Leitung ginge auch danach (FR-46).

## Kalender

Ein Akt pro Tag, sechs Tage am Stück. Akt 0 braucht zwei Tage und endet am Tag von Akt 1: Am
ersten Tag legt die Regie die Mitgliederverwaltung an, am zweiten legt diese die übrigen Konten an,
und die Testpersonen bekommen ihre Briefe. Die Regie gibt jeden Akt am Morgen im Chat frei («Akt N freigegeben»). Rückmeldung
läuft über den Chat: Was während der Woche nicht geht oder unklar ist, kommt sofort dorthin. Das
Formular nach Akt 6 ist freiwillig (die CM-Leitung zweimal, auch als Sepp Spät). Am Tag von Akt 1 gibt die Regie den Akt erst frei nach
0.3, wenn alle ihren Brief haben.

Daten des Laufs: Akt 0 Sa 5.–So 6.12.2026 · Akt 1 So 6.12. · Akt 2 Mo 7.12. · Akt 3 Di 8.12. · Akt 4 Mi 9.12. · Akt 5 Do 10.12. · Akt 6 Fr 11.12. · Reserve Sa 12.–So 13.12.

| Tag | Datum | Akt | CM-Daten |
|---|---|---|---|
| 0 | Sa 5.12. und So 6.12. | 0 Bühne (Regie, dann Mitgliederverwaltung) | – |
| 1 | So 6.12. | 1 Einstieg | CM angelegt und offen, Anmeldeschluss Mi 9.12.; GV angelegt (Beginn Fr 18.12., Anmeldeschluss Di 15.12.) |
| 2 | Mo 7.12. | 2 Anmelden | – |
| 3 | Di 8.12. | 3 Antworten | – |
| 4 | Mi 9.12. | 4 Letzter Anmeldetag | offen bis und mit 23:59 |
| 5 | Do 10.12. | 5 Nach dem Schluss | Schluss vorbei; am Abend verschiebt die CM-Leitung ihn auf So 13.12. |
| 6 | Fr 11.12. | 6 Abschluss | am Abend schliesst die CM-Leitung die Anmeldung von Hand |
| 7–8 | Sa 12.12. und So 13.12. | Reserve | verschobener Anmeldeschluss So 13.12. |

- **Turnierjahr:** Der Anmeldeschluss muss im Turnierjahr liegen (FR-33). Tag 1 bis Tag 8 liegen
  im selben Kalenderjahr; die Probe-CM trägt dieses Jahr. Der Lauf geht nicht über Neujahr.
- **Verzug:** Verschiebt sich Akt 3, verschiebt die CM-Leitung den ersten Schluss auf Ansage der
  Regie um so viele Tage, damit das Annehmen davor liegt.
- Ein verschobener Schluss öffnet eine wirksam geschlossene Anmeldung wieder, weil der
  gespeicherte Status *offen* bleibt (FR-33). Der Spätzünder sieht am Morgen von Tag 5 darum
  zuerst «geschlossen» und in Akt 6 nach dem Verschieben wieder «offen».

## Drehbuch

Jeder Akt besteht aus nummerierten **Einsätzen** (`3.4`). Ein Einsatz hat eine oder mehrere
Rollen, eine **Zeit** und Schritte. Innerhalb eines Akts wartet niemand auf jemanden; was eine Rolle
auslöst, beantwortet die andere im nächsten Akt. Zeiten:

- **Akt-Beginn:** sobald die Regie den Akt freigegeben hat; diese Einsätze laufen parallel.
- **morgens:** vor dem Mittag, damit ein Einsatz «ab 18 Uhr» danach kommt.
- **ab 18 Uhr:** am Abend, damit die anderen vorher fertig sind.
- **nach 0.N:** nur in Akt 0 (Vorbereitung), sobald der Einsatz 0.N erledigt ist.

Wer mit seinem Akt fertig ist, schreibt im Chat «Akt N erledigt». **Wenn es stockt:** Fehlt am Abend
ein «Akt N erledigt», fragt die Regie nach. Kann die Person nicht, holt sie den Akt am nächsten Tag
nach; die Regie übernimmt ihn nicht selbst.

| Akt | CM-Leitung | Mitgliederverwaltung | Mitglieder |
|---|---|---|---|
| 0 | – | Einstieg, Rollen, Datei einlesen, Sepp anlegen, Briefe | – (Regie legt die Mitgliederverwaltung an) |
| 1 | Einstieg, Probe-CM anlegen und öffnen | Einstieg, GV anlegen, Otto anlegen | Einstieg mit Brief, Passkey, Push, Hilfe, Profil |
| 2 | GV, Herren B, Doppel-Anfrage | Mitteilungen, Telefon ändern, «Für Fairgate» | GV, Klassierung, Einzel, Doppel-Anfrage, Wildcard, E-Mail, Interclub |
| 3 | Wildcard entscheiden | «sucht Partner», GV-Antworten, Erinnerung, GV-Ort | Mitteilungen angekommen, annehmen, ablehnen, zurückziehen, Frage |
| 4 | zusammenlegen, Frage beantworten, Kategorie absagen | – | GV neu bestätigen, Logout, Code per Mail, Push aus/ein |
| 5 | Schluss verschieben, von Hand anmelden | Sitzungen beenden | zu spät, Absage lesen, Antwort lesen |
| 6 | Anmeldung schliessen, Liste | Verlauf | Spätanmeldung, Datenschutz, Passkey entfernen, Gesamturteil |

## Einsatzliste

Die verbindliche Reihenfolge. Aus ihr erzeugt `python3 docs/testgruppe-werkzeug/erzeuge.py .` die
[Rollenbücher](testgruppe-rollenbuecher.md) und das [Formular-Skript](testgruppe-formular.gs) und
prüft Rollen, Zeiten, doppelte Nummern, Schritte pro Rolle und Akt (höchstens 16) und dass die
Namen der früheren Personas nicht mehr in den Schritten stehen. Echte Namen prüft es nicht (sie
dürfen nie ins Repo, auch nicht in eine Sperrliste); sie gehören nie in die Einsatzliste. Nach jeder Änderung hier neu laufen
lassen. Schritte sind durch « · » getrennt und stehen wörtlich so im Rollenbuch und im Formular.
Hinter « → » steht eine kurze Erklärung, nur wo der Schritt sonst unklar wäre; sie erscheint im
Rollenbuch klein unter dem Schritt, nicht im Formular. «Wo» nennt das Gerät des Einsatzes; im
Rollenbuch steht davon nur bei den Admins «Verwaltung am besten am PC»; in gemischten Einsätzen
markiert «PC: » die Schritte der Verwaltung. Nummern stehen nur hier,
nicht im Rollenbuch und nicht im Formular.
`alle` heisst: MV, CM, DS, P und S.

### Akt 0 – Bühne

Vorher, auf Ansage der Regie (Claude per SSH): Test leer neu aufsetzen (`TESTDATEN=aus`),
Interclub-Daten einlesen, die Regie mit `scripts/admin-festlegen.ts` als ersten Admin anlegen.

| Nr | Rolle | Zeit | Wo | Schritte |
|---|---|---|---|---|
| 0.1 | R | Akt-Beginn | PC | Die Verwaltung öffnen und mit dem Code per Mail bestätigen (gilt 30 Tage pro Gerät) · die Mitgliederverwaltung mit den Angaben aus dem Export von Hand anlegen · ihr auf der Seite «Rollen» den MyTCO-Admin geben · ihren Brief als PDF erzeugen · ihr privat schicken: Brief, Rollenbuch, Test-Zugang (Benutzer und Passwort), die umgewandelte Datei (ab dem nächsten Lauf den Fairgate-Export selbst) und die zweite Adresse der CM-Leitung für Sepp Spät |
| 0.2 | MV | nach 0.1 | Handy und PC | Brief am Laptop öffnen und den QR-Code mit dem Handy scannen → Das PDF steht für den Brief, der später per Post kommt · MyTCO auf den Startbildschirm legen · mit dem Code aus dem Brief einloggen · Passkey einrichten → danach Login mit Face ID, Fingerabdruck, PIN oder Muster statt Code, wie beim Entsperren des Handys · PC: am PC die Verwaltung öffnen und mit dem Code per Mail bestätigen → Vorher am PC in MyTCO einloggen (eigener Code per Mail). Die Verwaltung will auf jedem Gerät eine Bestätigung, zum Schutz der Mitgliederdaten; sie gilt 30 Tage · PC: auf der Seite «Rollen» dir selbst den Mitglieder-Admin geben · PC: die Datei der Regie einlesen: Vorschau prüfen (3 neu, 2 vorhanden), dann einlesen → so kommen im Betrieb die Mitglieder aus Fairgate · PC: Sepp Spät von Hand anlegen (Herr, Jahrgang 1958, erfundene Adresse und Telefonnummer, Mail an die zweite Adresse der CM-Leitung, die du von der Regie bekommst) · PC: auf der Seite «Rollen» der CM-Leitung den CM-Admin geben · PC: Briefe von CM-Leitung, Doppel-Sucher, Partner und Sepp Spät als PDF erzeugen und der Regie privat schicken → Das PDF ersetzt den Brief per Post: Später druckst du die Briefe und verschickst sie |
| 0.3 | R | nach 0.2 | Handy | Briefe, Rollenbücher und Test-Zugang (Benutzer und Passwort) privat verteilen (das Brief-PDF simuliert den Brief per Post) · Begrüssung mit den Rollen und den Kalender in den Chat |

### Akt 1 – Einstieg

| Nr | Rolle | Zeit | Wo | Schritte |
|---|---|---|---|---|
| 1.1 | CM, DS, P, S | Akt-Beginn | Handy | Brief am Laptop öffnen und den QR-Code mit dem Handy scannen → Das PDF steht für den Brief, der später per Post kommt · MyTCO auf den Startbildschirm legen · mit dem Code aus dem Brief einloggen · Passkey einrichten → danach Login mit Face ID, Fingerabdruck, PIN oder Muster statt Code, wie beim Entsperren des Handys · Push einschalten · Handy neu starten und MyTCO öffnen: noch angemeldet? → du sollst auch nach einem Neustart angemeldet bleiben · die Hilfe-Seite und den Kontakt für Fragen finden → testen der Funktion · im Profil prüfen, ob deine Angaben stimmen (Sepp: laut Steckbrief) · deine Lizenznummer eintragen (Sepp: keine) · einen Rufnamen setzen → freiwillig, z. B. ein Spitzname; erscheint neben deinem Namen |
| 1.2 | MV | Akt-Beginn | Handy und PC | Push einschalten · im Profil prüfen, ob deine Angaben stimmen · deine Lizenznummer eintragen · einen Rufnamen setzen · PC: die GV als Anlass anlegen (Beginn Fr 18.12., Anmeldeschluss Di 15.12.) · PC: Otto Ohnehandy von Hand anlegen (Herr, Jahrgang 1950, erfundene Adresse und Mail, ohne Telefon) und seinen Brief als PDF ansehen → ein Mitglied ohne Handy, das der Verein von Hand betreut · PC: die Seite «Rollen» ansehen → testen der Funktion |
| 1.3 | CM | Akt-Beginn | PC | Am PC die Verwaltung öffnen und mit dem Code per Mail bestätigen → Vorher am PC in MyTCO einloggen (eigener Code per Mail). Die Verwaltung will auf jedem Gerät eine Bestätigung, zum Schutz der Mitgliederdaten; sie gilt 30 Tage · die Probe-CM mit Anmeldeschluss Mi 9.12. anlegen · die sechs Kategorien aus der Liste anlegen · dich als Kontaktperson eintragen → die Mitglieder sehen dich als Kontaktperson der CM · die Anmeldung öffnen |

Zusatz MV (freiwillig): Mitgliederliste am PC nach Name sortieren und nach Ort filtern · Seiteninfo
der Mitgliederliste lesen.

### Akt 2 – Anmelden

| Nr | Rolle | Zeit | Wo | Schritte |
|---|---|---|---|---|
| 2.1 | MV | Akt-Beginn | Handy und PC | PC: Mitteilung an den Verein «Einladung zur GV» schicken (Push, sonst E-Mail) · PC: Mitteilung an den Verein «Die CM ist offen» schicken · PC: beim Partner die Telefonnummer ändern, mit Meldung an ihn → er findet die Meldung morgen · PC: Liste «Für Fairgate» öffnen und die selbst geänderten Angaben abhaken → hier steht, was Mitglieder selbst an Mail, Telefon oder Adresse ändern; deine Änderung beim Partner nicht · PC: im Verlauf die Änderungen von heute ansehen → testen der Funktion · zur GV zusagen · auf der CM-Seite deine Klassierung eintragen |
| 2.2 | CM | Akt-Beginn | Handy | Zur GV zusagen · auf der CM-Seite deine Klassierung eintragen · dich im Einzel Herren B anmelden und die Bestätigung prüfen · im Doppel offen den Doppel-Sucher als Partner anfragen |
| 2.3 | DS | Akt-Beginn | Handy | Zur GV zusagen und sie «In den Kalender» übernehmen · auf der CM-Seite deine Klassierung eintragen · die passenden Kategorien ansehen → testen der Funktion · dich im Einzel Herren B anmelden und die Bestätigung prüfen · im Herren-Doppel den Partner anfragen · Wenn du eine zweite E-Mail-Adresse hast, kannst du das Ändern der E-Mail-Adresse testen |
| 2.4 | P | Akt-Beginn | Handy | Zur GV zusagen · auf der CM-Seite deine Klassierung eintragen · die passenden Kategorien ansehen → testen der Funktion · für Herren A eine Wildcard mit Begründung beantragen → Antrag für eine zu starke Kategorie; die CM-Leitung entscheidet · im Interclub einem Team folgen → testen der Funktion |
| 2.5 | S | Akt-Beginn | Handy | Zur GV absagen, mit Bemerkung · auf der CM-Seite die Klassierung R9 eintragen · im Doppel Plausch die Mitgliederverwaltung als Partner anfragen |

### Akt 3 – Antworten

| Nr | Rolle | Zeit | Wo | Schritte |
|---|---|---|---|---|
| 3.1 | alle | Akt-Beginn | Handy | Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen |
| 3.2 | CM | Akt-Beginn | PC | In der Verwaltung den Wildcard-Antrag des Partners bestätigen |
| 3.3 | MV | Akt-Beginn | Handy und PC | Dich im Doppel offen allein anmelden, mit «sucht Partner» und einem Kommentar · die Anfrage von Sepp Spät im Doppel Plausch nicht beantworten → sie bleibt absichtlich offen · PC: die Antworten zur GV ansehen → testen der Funktion · PC: Mitteilung zur GV an «noch keine Antwort» schicken (trifft Otto und die Regie) · PC: den Ort der GV ändern → wer schon geantwortet hat, muss morgen neu bestätigen |
| 3.4 | DS | Akt-Beginn | Handy | Die Anfrage der CM-Leitung im Doppel offen finden und ablehnen · im Doppel offen Sepp Spät anfragen und die Anfrage wieder zurückziehen · dich im Doppel offen allein anmelden, mit «sucht Partner» · der Turnierleitung eine Frage schreiben |
| 3.5 | P | Akt-Beginn | Handy | Die Anfrage des Doppel-Suchers im Herren-Doppel annehmen · die Meldung zur geänderten Telefonnummer finden · im Profil wieder deine eigene Nummer eintragen → die Mitgliederverwaltung hat sie gestern zum Test geändert |

### Akt 4 – Letzter Anmeldetag

| Nr | Rolle | Zeit | Wo | Schritte |
|---|---|---|---|---|
| 4.1 | alle | Akt-Beginn | Handy | Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen |
| 4.2 | CM | Akt-Beginn | PC | Doppel-Sucher und Mitgliederverwaltung im Doppel offen zum Paar zusammenlegen · die Frage an die Turnierleitung beantworten und als erledigt markieren · das Doppel Plausch absagen → die offene Anfrage von Sepp verfällt |
| 4.3 | DS | Akt-Beginn | Handy | Ausloggen · einen neuen Code per Mail holen und damit einloggen · ausloggen und mit dem Passkey einloggen |
| 4.4 | P, S | Akt-Beginn | Handy | Push ausschalten und wieder einschalten → testen der Funktion · freiwillig: am PC mit dem Passkey vom Handy einloggen |
| 4.5 | MV | Akt-Beginn | PC | Liste «Für Fairgate» öffnen und abhaken, wer dort steht → seit gestern sollte jemand drauf sein, der seine Telefonnummer im Profil selbst zurückgesetzt hat · bei Otto Ohnehandy den Ort ändern und vor dem Speichern «Für Fairgate vormerken» anhaken → neu: so kommt auch eine Änderung der Verwaltung auf die Liste · Otto in der Liste «Für Fairgate» finden und abhaken |

### Akt 5 – Nach dem Schluss

| Nr | Rolle | Zeit | Wo | Schritte |
|---|---|---|---|---|
| 5.1 | S | morgens | Handy | Die Meldung zum abgesagten Doppel Plausch finden · versuchen, dich im Einzel Herren 55+ anzumelden (die Anmeldung ist geschlossen) → du spielst den, der zu spät kommt: es soll nicht gehen |
| 5.2 | DS | Akt-Beginn | Handy | Die Antwort der Turnierleitung lesen |
| 5.3 | CM | ab 18 Uhr | PC | Den Anmeldeschluss auf Tag 8 (So 13.12.) verschieben → die Anmeldung geht damit wieder auf · Otto Ohnehandy die Klassierung R8 geben · ihn von Hand im Einzel Herren 55+ anmelden |
| 5.4 | MV | ab 18 Uhr | PC | Die Sitzungen von Sepp Spät beenden → wie bei einem verlorenen Handy: Sepp muss sich neu einloggen |

### Akt 6 – Abschluss

| Nr | Rolle | Zeit | Wo | Schritte |
|---|---|---|---|---|
| 6.1 | S | morgens | Handy | MyTCO öffnen und wieder einloggen (die Sitzung wurde beendet) · dich im Einzel Herren 55+ anmelden · dich wieder abmelden |
| 6.2 | MV | Akt-Beginn | PC | Im Verlauf die Änderungen der Woche ansehen → testen der Funktion |
| 6.3 | alle | Akt-Beginn | Handy | Deine Anmeldungen ansehen → testen der Funktion · unten auf «IC» tippen, dann «2L Herren 1», unter «Runde 1» das Spiel antippen, bei «Einzel» die Nr. 3 aufklappen und das solide Ergebnis bestaunen · die Datenschutzerklärung finden → testen der Funktion · den Passkey entfernen → Aufräumen; einloggen geht weiter mit Code |
| 6.4 | CM | ab 18 Uhr | PC | Die Anmeldung schliessen · die Anmeldeliste je Kategorie ansehen → testen der Funktion |
| 6.5 | alle | ab 18 Uhr | Handy oder PC | Freiwillig: das Formular für die ganze Woche ausfüllen (Link von der Regie) |

Zusatz MV (freiwillig, als MyTCO-Admin): «Ansicht als …» Mitglied öffnen und wieder beenden ·
Auskunft für Otto Ohnehandy drucken.

Zusatz CM (freiwillig): bei Otto Ohnehandy die Anmeldung ins Einzel Herren B verschieben und zurück.

## Abdeckung

Alle gebauten Funktionen eines Mitglieds und die Schritte der Admins dazu (Inventar aus
`src/routes` und den Anforderungen mit Status *umgesetzt*).

| Bereich | Mitglied | Admin-Schritt | Einsatz |
|---|---|---|---|
| Einstieg | Brief, QR, Einstiegsseite, Startbildschirm, Code, Rufname | erster Admin, Mitglied anlegen, Datei einlesen, Brief erzeugen | 0.1, 0.2, 1.1, 1.2 |
| Einstieg | Neustart: noch angemeldet | – | 1.1 |
| Passkey | einrichten, anmelden, am PC vom Handy, entfernen | – | 0.2, 1.1, 4.3, 4.4, 6.3 |
| Login | Logout, neuer Code per Mail | Sitzungen beenden | 4.3, 5.4, 6.1 |
| Daten | Angaben aus Fairgate prüfen, Telefon, Lizenznummer, Klassierung | «Für Fairgate» abhaken | 1.1, 1.2, 2.1–2.5, 3.5 |
| Daten | E-Mail ändern (zwei Codes, Hinweis an alte Adresse) | – | 2.3 |
| Daten | Meldung nach Änderung durch die Verwaltung (#94) | Daten ändern, Verlauf | 2.1, 3.5, 6.2 |
| Push | ein, aus, wieder ein | – | 1.1, 1.2, 4.4 |
| Anlass | Startseite, zu-/absagen, Bemerkung, «zu prüfen», Kalender | anlegen, Ort ändern, Antworten ansehen | 1.2, 2.1–2.5, 3.3, 4.1 |
| Mitteilung | empfangen (Push oder Mail) | an den Verein, an «noch keine Antwort» | 2.1, 3.1, 3.3 |
| CM | Kategorien sehen, Einzel anmelden, Bestätigung | Turnier, Kategorien, Kontaktperson, öffnen | 1.3, 2.2–2.4 |
| CM | geschlossen sehen, Spätanmeldung, abmelden | Schluss verschieben | 5.1, 5.3, 6.1 |
| CM | Doppel: anfragen, annehmen, ablehnen, zurückziehen | – | 2.2, 2.3, 3.4, 3.5 |
| CM | allein mit «sucht Partner» | zusammenlegen | 3.3, 3.4, 4.2 |
| CM | Wildcard beantragen | entscheiden | 2.4, 3.2 |
| CM | Turnierleitung schreiben, Antwort lesen | beantworten, erledigt | 3.4, 4.2, 5.2 |
| CM | Meldung zur abgesagten Kategorie, Anfrage verfallen | Kategorie absagen | 4.2, 5.1 |
| CM | – | von Hand anmelden, Klassierung setzen | 5.3 |
| CM | eigene Anmeldungen nach Schluss | schliessen, Anmeldeliste | 6.3, 6.4 |
| Interclub | Team folgen, Einzelpartien | – | 2.4, 6.3 |
| Rollen | Verwaltung erscheint nach der Vergabe | Rollen vergeben, auch sich selbst | 0.1, 0.2 |
| Sonst | Hilfe, Kontakt, Datenschutzerklärung | – | 1.1, 6.3 |
| Zusatz | – | sortieren, filtern, Seiteninfo, verschieben, Auskunft, Ansicht als | Akt 1, 6 |

Nicht dabei: Mixed, Damen-Kategorien und Damen-Doppel (keine Spielerinnen), Austritt und
Wiedereintritt (gestrichen), Lizenzen, Resultate, Junioren, CM-Betrieb (nicht gebaut).

## Rollenbücher verschicken

Pro Person ein [Rollenbuch](testgruppe-rollenbuecher.md) mit nur ihren Schritten, nach Datum; die
CM-Leitung bekommt das von Sepp Spät im selben Dokument. Die PDFs entstehen vor Akt 0: Die
Mitgliederverwaltung bekommt ihres in 0.1 mit dem Formular-Link, die übrigen kommen in 0.3, privat.

```
python3 docs/testgruppe-werkzeug/erzeuge.py . intern/rollenbuecher
node docs/testgruppe-werkzeug/pdf.mjs intern/rollenbuecher
```

Was nur ins Druckbild soll, aber nicht ins Repo (z. B. ein Scherz mit einem echten Namen), steht
im gitignorierten `intern/rollenbuecher/zusatz-druck.txt`, je Zeile `Text im Rollenbuch | Text im Druck`;
im PDF ersetzt der zweite Text den ersten, in jedem Schritt, der ihn enthält. Trifft eine Zeile keinen
Schritt, bricht der Generator ab. In
Rollenbüchern und Formular heisst die Regie Projektleitung; im Druckbild sind andere Rollen und
Personen blau, Namen aus MyTCO fett, die Legende steht in der Fusszeile.

Die PDFs tragen nur die Rolle, keinen Namen der Testpersonen. Den Link zum Formular schickt die Regie mit dem PDF
und im Chat.
Die Ablage liegt unter `intern/` und wird nach dem Lauf gelöscht.

## Regeln

- Zuerst alleine versuchen, mit Rollenbuch und Hilfe in MyTCO. Erst dann im Chat fragen.
- Nur das eigene Konto benutzen (die Testperson der CM-Leitung zusätzlich Sepp Spät).
- Ist der Akt erledigt, im Chat «Akt N erledigt» schreiben.
- Im Chat sagen, bei welchem Schritt es hakt, gern mit Screenshot. Kein Code und keine Adresse
  auf dem Screenshot; sonst privat an den Projektleiter. Im Gruppenchat sehen alle die
  Telefonnummern der anderen.
- Test-Zugang (Benutzer und Passwort), Brief und Rollenbuch kommen privat vom Projektleiter. Die Mails von MyTCO kommen
  echt an die eigene Adresse.
- Der Projektleiter notiert jede Frage als Befund, auch wenn sie sich sofort klären lässt.

## Chat-Nachrichten

**Begrüssung**

```text
Hoi zäme 👋 Willkommen zum Probelauf von MyTCO!
6 Tage, jeden Tag ein Akt, etwa 15 Minuten. Ihr spielt euch selbst, mit euren Daten aus
Fairgate. Was du wann tust, steht in deinem Rollenbuch (kommt privat von mir).
Die Rollen: Mitgliederverwaltung [Name], CM-Leitung [Name], Doppel-Sucher [Name],
Partner [Name], Spätzünder Sepp Spät (spielt [Name] auf dem zweiten Handy).
Ist dein Akt erledigt, schreib hier «Akt N erledigt».
Regel Nr. 1: zuerst alleine probieren, mit Rollenbuch und Hilfe in MyTCO.
Kein Code und keine Adresse in den Chat. Hier sehen alle eure Nummern.
Deine Daten sind wie im echten Betrieb sichtbar: alles für die Admins, Name und Klassierung
für alle in der Partnersuche und den Anmeldelisten, Handy oder Mail für deinen Doppelpartner
und für die, die du anfragst. Deine Daten bleiben auf Test, solange du mitmachst. Willst du
nicht mehr, sag es mir: Dein Login wird gesperrt, und nach 7 Tagen sind deine Daten weg. Nur dein
Name bleibt bei den CM-Anmeldungen und im Fantasy-Spiel, bis wir Test ganz leeren.
Läuft etwas nicht oder ist unklar: gleich hier melden, mit Tag und Schritt aus dem Rollenbuch.
Am Schluss gibt es freiwillig ein Formular ohne Namen; ich sehe aber, welche Rolle geantwortet hat.
```

**Akt freigegeben**

```text
🎬 Akt [N] freigegeben: [Titel]. Schau in dein Rollenbuch, was heute dran ist. Bitte nicht vorarbeiten.
```

**Nachfragen (am Abend kein «Akt N erledigt»)**

```text
[Rolle], kommst du heute noch zu Akt [N]? Sonst holst du ihn morgen nach.
```

**Formular (nach Akt 6)**

```text
Wer mag, kann noch das Formular für die ganze Woche ausfüllen: [Link]. Freiwillig, euer Feedback im Chat reicht. Merci!
```

**Dank und Übergang zur ständigen Testgruppe**

```text
Merci vielmal fürs Mitspielen! 🎾 Eure Rückmeldungen sind eingebaut oder notiert.
Ihr behaltet den Zugang zu Test. Kommt etwas Neues, schreibe ich es hier, und ihr könnt es ausprobieren.
Anders als angekündigt wird Test darum nicht gelöscht: Eure Daten und Rollen bleiben dort,
solange ihr mitmacht, sichtbar wie bisher. Wer nicht mehr will, sagt es mir: Login gesperrt, Daten nach
7 Tagen weg. Nur der Name bleibt bei den CM-Anmeldungen und im Fantasy-Spiel, bis wir Test ganz leeren.
Ist das für dich in Ordnung? Dann bitte kurz 👍.
Wichtig: Wollt ihr auf Test eure E-Mail-Adresse ändern, schreibt mir die neue vorher privat.
Sonst kommt der Code nicht an.
```

**Etwas Neues zum Testen**

```text
Neu auf Test: [was, in einem Satz]. Schaut bitte an: [wo, was genau].
Klappt etwas nicht oder ist unklar: gleich hier melden, gern mit Screenshot (ohne Code und Adresse).
```

## Formular

Ein Google Formular für den ganzen Probelauf, ohne Namen und ohne E-Mail-Adresse, freiwillig am
Schluss auszufüllen (nach Akt 6); der Hauptweg für Rückmeldungen ist der Chat. Es fragt Geräte und Rolle und führt dann durch die Akte dieser
Rolle, je ein Abschnitt «Rolle – Akt N»: pro Schritt ein Raster «Hat es funktioniert?» (ging /
ging mit Mühe / ging nicht / nicht gemacht) und eines «Wie gut gelöst?» (gut gelöst / geht so /
umständlich), dazu «Kam die Mail an?» und ein Freitext. Danach folgt «Gesamt». Die Erklärungen
der Einsatzliste stehen nicht im Formular.

Gebaut wird es vom Skript [`testgruppe-formular.gs`](testgruppe-formular.gs), das die Schritte
wörtlich aus den Rollenbüchern enthält. So legt der Projektleiter es an:

1. [script.google.com](https://script.google.com) öffnen, «Neues Projekt».
2. Den ganzen Inhalt von `testgruppe-formular.gs` einfügen, speichern.
3. Oben die Funktion `erstelleFormular` wählen und «Ausführen»; die Berechtigungen erlauben.
4. Im Ausführungsprotokoll stehen drei Links: Formular (für die Testpersonen), Bearbeiten,
   Antwort-Tabelle.
5. Den Link der Antwort-Tabelle an Claude geben, einmal selbst eine Probe-Antwort abschicken.

Nach der Auswertung Formular und Tabelle löschen.

## Auswertung

Während des Laufs kommen Befunde aus dem Chat, damit Fehler noch im Lauf behoben werden. Nach
Akt 6 liest Claude die Antwort-Tabelle über den Zugang zu Google-Tabellen und wertet sie aus. Pro Rolle, Akt und Schritt die Anzahl je
Antwort; Freitext und Fragen aus dem Chat als Befunde ohne Namen, eingeordnet als *Doku fehlt*,
*App ändern* oder *passt*, mit Ziel (Doku, Issue, [Beobachtungen](beobachtungen.md)).

### Probelauf

Gelaufen vom 5. bis 11.12.2026, Akt 0 bis 6. Die Rückmeldungen kamen im Chat; das freiwillige
Formular hat niemand ausgefüllt (Stand 13.12.2026), darum gibt es keine Auszählung pro Schritt.
Laut Projektleiter lief alles ausser den Punkten unten gut.

| Akt | Rolle | Befund | Einordnung | Ausgang |
|---|---|---|---|---|
| 0 | Mitgliederverwaltung | Einlesen nimmt Geburtsdatum und Geschlecht 1/2 nicht so, wie Fairgate sie liefert | App ändern | gebaut: Der Fairgate-Export geht direkt ([#46](https://github.com/konstantinniedermann/tco-app/issues/46)) |
| 1 | Partner | Passkey schien nicht möglich: Die Texte nannten nur Face ID und Fingerabdruck | App ändern | behoben: Texte nennen auch PIN und Muster |
| 2 | Mitgliederverwaltung | «Für Fairgate» blieb nach einer Änderung der Verwaltung leer | App ändern | gebaut: Häkchen «Für Fairgate vormerken» |
| 2 | Mitgliederverwaltung | Anmeldung bei 55+ möglich, obwohl zu jung | App ändern | Kategorie war mit «von» statt «bis» angelegt; das Formular sagt jetzt beim Tippen, wer passt |
| 2 | Doppel-Sucher | «E-Mail ändern»: kein Code an die neue Adresse | passt | Die Adresse fehlte auf der Erlaubt-Liste von Test, die App war richtig |
| 2 | Verwaltung | Anmeldeliste eines Anlasses zum Ausdrucken gewünscht | App ändern | gebaut ([#109](https://github.com/konstantinniedermann/tco-app/issues/109)) |
| 3 | CM-Leitung | Wildcard-Anträge nur in der Kategorie sichtbar | App ändern | gebaut: «Zu erledigen» ([#110](https://github.com/konstantinniedermann/tco-app/issues/110)) |
| 4 | CM-Leitung | Zwei Suchende liessen sich nicht zusammenlegen | passt | Sie waren in verschiedenen Kategorien; zusammenlegen geht nur in derselben, dafür gibt es «Verschieben» |
| 5 | Spätzünder | Keine Push nach der Absage des Doppel Plausch | Drehbuch | App richtig: Die Anfrage war schon vor der Absage weg, es gab niemanden zu benachrichtigen; Lehre fürs Drehbuch unten |

## Zusammensetzung

Stand 30.11.2026, aus der Liste in `intern/`: 4 Testpersonen, alle Herren, Altersgruppe 25 bis
50, dazu die Regie. Handys: 2 Android, 2 iPhone (eines mit kleinem Bildschirm), eines noch offen;
dazu PCs.
Ein älteres Handy im Sinn des [Testkonzepts](testkonzept.md#testgruppe) (iOS 16 oder 17, Android 9
bis 11) ist nicht dabei; diese Prüfung steht auf der [Checkliste vor 1.0.0](testkonzept.md#einmal-vor-100-live). Keine Namen; wer
welche Rolle spielt, steht nur in `intern/`.

## Später: Lauf zum CM-Betrieb

Sobald Gruppen, Tableaus und Resultate gebaut sind (#75–#77), spielt dieselbe Gruppe einen
zweiten Lauf: Auslosung übernehmen, Resultate melden und bestätigen, Rangliste.

Lehren aus dem Probelauf für Drehbuch und Rollenbücher:

- **Akt 1:** CM-Leitung und Sepp Spät ergaben zusammen 25 Schritte, angekündigt waren 15 Minuten. Der
  Einstieg auf dem zweiten Handy passt besser in Akt 2.
- **«Für Fairgate» (2.1):** Die Liste ist in Akt 2 meist leer, weil bis dahin kein Mitglied E-Mail,
  Telefon oder Adresse geändert hat. Später einplanen (4.5) oder die Verwaltung mit «Für Fairgate
  vormerken» selbst etwas auf die Liste setzen lassen.
- **«E-Mail ändern» (2.3):** Im Rollenbuch verlangen, die neue Adresse vorher der Regie zu melden.
- **Doppel (3.3, 3.4):** Die Kategorien waren leicht zu verwechseln. Pro Schritt die Kategorie
  hervorheben, und die Meldung zur Absage (5.1) nicht von einer Anfrage abhängig machen, die ein
  anderer Einsatz verbrauchen kann.
- **Formular:** weglassen, der Chat reicht.
