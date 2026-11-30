# Design: Probelauf mit der echten Testgruppe

Stand 30.11.2026, Brainstorming mit dem Projektleiter (PL), #40. Baut auf
[Probelauf mit Rollen](2026-11-23-probelauf-rollen-design.md) und der dort beschlossenen,
noch nicht umgesetzten Gliederung in Akt 0–6 auf (Artifact «MyTCO Probelauf Rollenplan»).
Ersetzt beide in den Punkten, die hier anders stehen. *(Claude)* = Entscheid von Claude, vom PL
nicht ausdrücklich bestätigt.

## Absicht

Die Testgruppe steht fest, und ihre Daten liegen als Fairgate-Export im gitignorierten Ordner
`intern/fairgate/`. Statt erfundener Personas **spielen die Testpersonen sich selbst**, mit ihren
echten Angaben aus Fairgate und echten Mails. Der Lauf kommt damit näher an den Betrieb: Das
Einlesen wird mit echten Fairgate-Daten geprüft, und die Admin-Rollen spielen die künftigen
Admins selbst (PL: «die Admin-Personas werden auch von künftigen Admins gespielt, deshalb kein
Problem»).

## Besetzung

Im Repo stehen nur Rollen. Wer welche Rolle spielt, steht nur in `intern/testgruppe-liste.md`.

| Kürzel | Rolle | Wer | Geräte |
|---|---|---|---|
| R | Regie, spielt nicht mit; erster MyTCO-Admin, legt nur MV an und beobachtet sonst | Projektleiter, echte Daten | PC |
| MV | Mitglieder-Admin, MyTCO-Admin, Mitglied | Testperson, echte Daten | iPhone, PC |
| CM | CM-Admin, Kontaktperson der Probe-CM, Mitglied | Testperson, echte Daten | Android, PC |
| DS | Mitglied, «Doppel-Sucher» | Testperson, echte Daten | Android |
| P | Mitglied, «Partner» | Testperson, echte Daten | noch offen (Liste) |
| S | Mitglied, «Spätzünder» *Sepp Spät*, erfunden | die Testperson von CM auf ihrem zweiten Handy | älteres iPhone |
| – | *Otto Ohnehandy*, erfunden, ohne Handy | spielt niemand | – |

- Alle Testpersonen sind Herren; ihre Klassierungen liegen zwischen R6 und R9, die genaue
  Verteilung ist unbekannt und wird nicht vorher erfragt. Niemand ist alt genug für eine
  Kategorie 55+.
- *Sepp Spät*: Herr, Jahrgang 1958, R9, erfundene Adresse und Telefonnummer; die Mail geht an
  eine zweite echte Adresse der Testperson von CM. *Otto Ohnehandy*: Herr, Jahrgang 1950,
  Klassierung R8 (trägt CM ein), erfundene Adresse und Mail (wird umgeleitet).
- Weil dieselbe Person CM und S spielt, entscheidet CM nie persönlich über eine Anfrage von S;
  CM wirkt auf S nur über Admin-Schritte an der Kategorie (Schluss verschieben, absagen).
  *(Claude)*
- Wer DS und wer P spielt, legt der PL in der Liste fest. *(Claude)*

## Ziele

- Die Testpersonen erleben MyTCO mit ihren eigenen Daten, Mails und Geräten.
- Das Einlesen (Verwaltung › Einlesen) läuft einmal mit echten Fairgate-Daten.
- Alle Einsätze gehen auf, egal welche Klassierung zwischen R6 und R9 jemand einträgt.
- Gliederung Akt 0–6, ein Tag pro Akt, innerhalb eines Akts wartet niemand (Variante A).

## Nicht-Ziele

- Kein Fairgate-Import für den Betrieb: Das bleibt #46. Das Umwandel-Werkzeug ist nur für
  diesen Lauf.
- Keine Klassierung aus Swiss Tennis: Jede Person trägt sie selbst ein (FR-37). Ein Abruf bei
  Swiss Tennis wäre eine neue Funktion (Issue nur auf Wunsch des PL).
- Kein Test von Mixed, Damen-Kategorien und Damen-Doppel: Es gibt keine Testpersonen dafür.
  Diese Teile kommen auf die Checkliste vor dem Release.
- Austritt und Wiedereintritt bleiben gestrichen (Entscheid 27.11.2026).

## Anti-Ziele

- Echte Namen, Adressen, Mail-Adressen oder Kontakt-IDs im Repo, in Issues, im Formular, im
  Gedächtnis von Claude oder in Screenshots fürs Repo.
- Ein Einsatz, der nur bei einer bestimmten Klassierung aufgeht.
- Ein Werkzeug, das echte Inhalte ausgibt, statt nur Anzahlen.

## Teile und Reihenfolge

1. **Mailversand auf Test** (blockiert den Lauf): Absender klärt der PL (K-11 oder
   Übergangs-Absender in CH/EU, DS-01). Die Erlaubt-Liste baut Claude.
2. **Datenschutz** vor dem ersten echten Datensatz auf Test.
3. **Umwandel-Werkzeug** Fairgate-Export → Einlese-Vorlage.
4. **Ablauf** Akt 0–6, Rollenbücher und Formular neu erzeugen, Test neu aufsetzen.

### 1 — Erlaubt-Liste für Mails auf Test

Heute leitet `MAIL_NUR_AN` jede Mail an genau eine Adresse um (`leiteUm` in `dienste.ts`), und
der einzige Versandweg auf Test ist der Mail-Fänger, aus dem nichts hinausgeht.

**Versandweg im Lauf** *(Claude)*: Für die Dauer des Laufs zeigt `MYTCO_SMTP_URL` auf Test auf
den echten Anbieter, und `MAIL_NUR_AN` auf ein Postfach der Regie. Erlaubte Adressen gehen echt
hinaus; alle anderen (Otto) landen umgeleitet bei der Regie statt im Mail-Fänger. Nach
dem Lauf kommt der Mail-Fänger zurück.

Verworfen:
- *Zwei Versandwege* (erlaubte Adressen über den Anbieter, der Rest in den Mail-Fänger): Das
  bräuchte einen zweiten Versender in `dienste.ts`, Compose und eine Sperre mehr in `ausliefern`.
- *Weiterleitung durch den Mail-Fänger* (Mailpit kann erlaubte Empfänger weiterreichen, ganz ohne
  Code): Dann lägen auch die Login-Codes der Testpersonen im Mail-Fänger. Den öffnet das
  Test-Passwort, und das haben alle Testpersonen. Jede könnte sich als eine andere anmelden,
  auch als MV mit den Daten aller.

- Neue Einstellung `MAIL_ERLAUBT`: Adressen, durch Komma getrennt. Ist `MAIL_NUR_AN` gesetzt,
  gehen Mails an eine Adresse aus `MAIL_ERLAUBT` unverändert hinaus, alle anderen werden wie
  heute umgeleitet. Ohne `MAIL_NUR_AN` ist `MAIL_ERLAUBT` wirkungslos. *(Claude)*
- Vergleich ohne Rücksicht auf Gross-/Kleinschreibung; jede Adresse wird geprüft wie
  `MAIL_NUR_AN`, sonst startet der Server nicht.
- Wie `MAIL_NUR_AN` nur aus `<umgebung>/geheim.env`, in Compose durchgereicht,
  `betrieb/geheim.env.example` nennt sie. Keine eigene Live-Sperre in `ausliefern`: Ohne
  `MAIL_NUR_AN` ist sie wirkungslos, und `MAIL_NUR_AN` sperrt `ausliefern` auf Live schon.
  *(Claude, beim Planen)*
- Logs nennen keine Adresse.
- Auf Test enthält die Liste: die Adressen der Testpersonen, die zweiten Adressen fürs «E-Mail
  ändern» und die Adresse von S. Claude setzt den Wert per SSH, indem ein lokaler Befehl die
  Adressen aus `intern/` liest und direkt in `geheim.env` schreibt, ohne sie auszugeben; danach
  nur die Anzahl prüfen. *(Claude)*

### 2 — Datenschutz

`docs/datenschutz.md`, Abschnitt *Testgruppe* und DS-08, neu:

- **Echte Daten der Testpersonen auf Test**, mit ihrem Einverständnis: Name, Geschlecht,
  Jahrgang, Mail, Handy, Adresse und Kontakt-ID (als Mitgliedernummer) aus dem
  Fairgate-Export; Klassierung und Lizenznummer tragen sie selbst ein. Geburtsdatum,
  Mitgliedschaft und Lizenzart aus dem Export kommen nicht nach MyTCO (MyTCO speichert sie nicht).
- **Wer sie sieht:** wie im Betrieb und die Regie. Alle Daten sehen der Mitglieder-Admin und die
  Regie (MyTCO-Admin und Mitglieder-Admin). Der CM-Admin sieht die Spieler des Turniers. Name und Klassierung sehen alle Mitglieder
  mit Login: in der Partnersuche und in den Listen der Angemeldeten. Telefon oder Mail sehen der
  Doppelpartner und, wer angefragt wird, die Angaben dessen, der anfragt (FR-19). Die Admins
  sind künftige Admins.
- **Die umgewandelte Datei** geht vom PL privat an die Testperson von MV (nicht in den
  Gruppenchat). MV löscht sie nach dem Einlesen, der PL Export und Datei nach dem Lauf.
- **Gelöscht** wird alles mit dem Neuaufsetzen von Test nach dem Lauf.
- **An Claude** gehen Rolle, Fairgate-Kontakt-ID (pseudonym: führt in Fairgate zur Person),
  Gerät, Softwareversion und Altersgruppe; keine Namen, Adressen und Mail-Adressen. Werkzeuge,
  die Claude laufen lässt, geben nur Anzahlen und Feldnamen aus (Entscheid PL 30.11.2026).
- **Brief-PDF** enthält jetzt echte Daten: nur an die betroffene Person, privat.
- **Formular** bleibt ohne Name und Mail, gefragt wird die Rolle.
- **Screenshots** aus dem Chat zeigen jetzt echte Namen: ins Repo und in Issues nur ohne Namen.
- **Erfundene Konten:** nur S und Otto, keine Testdaten-Konten. Mails an Otto gehen umgeleitet an
  ein Postfach der Regie. S ist erfunden, ihre Mail geht aber an eine echte Adresse
  (Erlaubt-Liste).
- Die Datenschutzerklärung bleibt unverändert (Test, nicht Betrieb).

Dazu in `docs/testgruppe.md` die Begrüssung (Text unten) und in `intern/testgruppe-liste.md`
die Spalte «Einverständnis» für die Daten auf Test, nicht nur die Mail.

### 3 — Umwandel-Werkzeug

`scripts/fairgate-vorlage.ts` *(Claude)*, ohne neue Abhängigkeit, mit Test auf erfundenen Daten.

- Liest den Fairgate-Export (CSV, `;`, UTF-8 mit BOM) und schreibt eine Datei in der
  Einlese-Vorlage (`SPALTEN` in `src/lib/verwaltung/einlesen.ts`) nach `intern/fairgate/`.
- Zuordnung: Kontakt-ID → `mitgliedernummer`, Vorname, Nachname, `Strasse (Rg.)`,
  `PLZ (Rg.)`, `Ort (Rg.)`, `Primäre E-Mail` → `email`, `Handy` → `telefon`,
  Geschlecht `1` → `m`, Geburtsdatum `TT.MM.JJJJ` → `jahrgang`. Lizenzen und Mitgliedschaft
  fallen weg; `lizenznummer` bleibt leer.
- Telefon: alles ausser Ziffern, Leerzeichen und `+` wird entfernt, «(0)» mit. Passt der Rest
  nicht zur Vorlage (6–20 Zeichen), bleibt das Feld leer, und die Ausgabe zählt solche Felder.
  Telefon ist freiwillig. *(Claude)*
- Eine PLZ, die nicht aus 4 Ziffern besteht, führt zum Abbruch, denn sie ist ein Pflichtfeld.
  *(Claude)*
- Bricht ab bei einem anderen Geschlechtscode als `1` (Bedeutung nur für `1` bestätigt), bei
  fehlenden Spalten und bei einem Datum in anderer Form; die Meldung nennt Zeile und Spalte,
  nie den Wert.
- Prüft die fertige Datei mit `pruefeDatei` aus `src/lib/server/admin/einlesen.ts` und gibt
  nur aus: Anzahl Zeilen, Anzahl gültig, Spaltennamen mit Fehlern.
- Die Spaltennamen des CSV-Exports (mit `(Rg.)`) kommen als Kommentar in #46.

### 4 — Ablauf Akt 0–6

**Kategorien der Probe-CM** (CM legt sie in Akt 1 an). Die Grenzen sind so gewählt, dass jede
Klassierung von R6 bis R9 aufgeht *(Claude)*:

| Kategorie | Art | Geschlecht | Jahrgang | Klassierung / Summe | Zweck |
|---|---|---|---|---|---|
| Herren A | Einzel | Herren | – | R1–R5 | passt niemandem: Wildcard |
| Herren B | Einzel | Herren | – | R6–R9 | passt allen |
| Herren 55+ | Einzel | Herren | bis 1971 | R1–R9 | passt nur S und Otto |
| Herren-Doppel | Doppel | Herren | – | Summe ≥ 9 | anfragen, annehmen |
| Doppel offen | Doppel | offen | – | Summe ≥ 9 | ablehnen, zurückziehen, «sucht Partner», zusammenlegen |
| Doppel Plausch | Doppel | offen | – | Summe ≥ 9 | Anfrage bleibt liegen, Kategorie wird abgesagt |

**Akt 0 – Bühne (Regie, dann MV; ein bis zwei Tage vor Akt 1):**

Entscheid PL 30.11.2026: Es gibt keine Testdaten-Konten (Erika Beispiel & Co.). Die Regie ist
selbst der erste MyTCO-Admin, legt nur MV an und beobachtet danach nur. MV liest ein und vergibt
die Rollen.

- Vorbereitung (Claude, auf Ansage der Regie): Test neu aufsetzen, **ohne Testdaten**, also leer
  wie Live. Dafür lässt `scripts/testdaten.ts` bei `TESTDATEN=aus` in `test/geheim.env` alles
  aus und endet ohne Fehler; `ausliefern` bleibt unverändert. *(Claude, beim Planen)*
  Nach dem Lauf wird Test wieder mit Testdaten neu aufgesetzt. *(Claude)* · Interclub-Daten
  einlesen · die Regie mit `scripts/admin-festlegen.ts` als ersten Admin anlegen, wie es auf Live
  vorgesehen ist (MyTCO-Admin und Mitglieder-Admin). Die Werte liest ein lokaler Befehl aus dem
  Export und gibt sie nicht aus. So wird nebenbei der Start von Live geprobt. *(Claude)*
- R: mit einem Code per Mail einloggen · MV von Hand anlegen (Daten aus dem Export) und ihr den
  MyTCO-Admin geben · Brief von MV als PDF · MV privat schicken: Brief-PDF, Rollenbuch,
  Test-Passwort, umgewandelte Datei. Danach nur noch beobachten.
- MV: Brief öffnen, einloggen, Passkey, Verwaltung bestätigen · auf der Seite «Rollen» sich
  selbst den Mitglieder-Admin geben (nur er darf einlesen) · Datei einlesen: Die Vorschau zeigt
  3 neu (CM, DS, P) und 2 vorhanden (R, MV) · S von Hand anlegen (Steckbrief, zweite Adresse der
  Testperson von CM) · CM den CM-Admin geben · Briefe von CM, DS, P und S als PDF der Regie
  schicken.
- R: Briefe, Rollenbücher und Test-Passwort privat verteilen, Kalender in den Chat.

**Akt 1–6** (MV und CM sind zugleich Mitglieder und machen die Schritte «alle» mit):

| Akt | CM | MV | DS | P | S | alle Mitglieder |
|---|---|---|---|---|---|---|
| 1 Einstieg | Probe-CM + 6 Kategorien, Kontaktperson, Anmeldung öffnen | GV anlegen, Otto von Hand anlegen und Brief ansehen, Seite «Rollen» ansehen | – | – | – | Brief, QR, Startbildschirm, Code, Passkey, Push, Neustart, Hilfe; Profil: stimmen die Daten aus Fairgate? Lizenznummer, Rufname |
| 2 Anmelden | GV zusagen, Herren B, im Doppel offen DS anfragen | Mitteilungen «Einladung GV» und «CM offen», Telefon von P ändern (Meldung an P), «Für Fairgate» abhaken | GV zusagen + Kalender, Herren B, im Herren-Doppel P anfragen, E-Mail auf zweite Adresse ändern | GV zusagen, Wildcard für Herren A mit Begründung, Interclub-Team folgen | GV absagen mit Bemerkung, im Doppel Plausch MV anfragen | Klassierung eintragen, wenn die CM-Seite fragt |
| 3 Antworten | Wildcard von P bestätigen | im Doppel offen allein «sucht Partner», Anfrage von S liegen lassen, GV-Antworten, Erinnerung an «noch keine Antwort», GV-Ort ändern | Anfrage von CM ablehnen, im Doppel offen S anfragen und zurückziehen, dann allein «sucht Partner», Frage an die Turnierleitung | Anfrage von DS annehmen, Meldung zur Telefonänderung finden und die eigene Nummer wieder eintragen | – | Mitteilungen angekommen? |
| 4 Letzter Anmeldetag, Schluss 23:59 | DS und MV im Doppel offen zusammenlegen, Frage beantworten, Doppel Plausch absagen | – | Logout, Code per Mail, Passkey-Login | Push aus und ein | Push aus und ein | GV neu bestätigen (Ort geändert) |
| 5 Nach dem Schluss | ab 18 Uhr: Schluss auf Ende Akt 6 verschieben, Otto R8 geben und von Hand in Herren 55+ anmelden | Sitzungen von S beenden | Antwort der Turnierleitung lesen | – | morgens: Meldung zur Absage lesen, Herren 55+ versuchen: geschlossen | – |
| 6 Abschluss | ab 18 Uhr: Anmeldung schliessen, Liste je Kategorie | Verlauf der Woche | – | – | neu einloggen (Sitzung beendet), Herren 55+ an- und abmelden | Anmeldungen, Interclub, Datenschutz, Passkey entfernen, Formular «Gesamt» |

**Prüftabelle** (FR-06, höchstens 3 aktive Anmeldungen; Wildcard und Doppel zählen, offene
Anfragen nicht), Stand am Ende des Akts:

| Rolle | Akt 2 | Akt 3 | Akt 4 | Akt 5 | Akt 6 |
|---|---|---|---|---|---|
| CM | Herren B (1) | 1 | 1 | 1 | 1 |
| MV | 0 | Doppel offen allein (1) | mit DS (1) | 1 | 1 |
| DS | Herren B (1) | + Herren-Doppel mit P, + Doppel offen allein (3) | Doppel offen mit MV (3) | 3 | 3 |
| P | Wildcard Herren A (1) | + Herren-Doppel mit DS (2) | 2 | 2 | 2 |
| S | 0 | 0 | 0 | 0 | an und ab (0) |
| Otto | – | – | – | Herren 55+ (1) | 1 |

Doppel-Summen: Zwei Spieler zwischen R6 und R9 ergeben 12 bis 18, also immer ≥ 9.

**Was gegenüber dem Rollenplan wegfällt oder wandert:** Mixed, Damen-Kategorien und
Damen-Doppel (keine Spielerinnen); die Meldung «Doppel zurückgezogen» nach einem Austritt
(gestrichen). Das Einlesen ist kein Zusatz mehr, sondern Einsatz in Akt 0.

**Wer wen anfragt:** Rollenbücher und Einsatzliste nennen nur Rollen («im Herren-Doppel den
Partner (P) anfragen»). Wer welche Rolle spielt, schreibt die Regie in der Begrüssung in den Chat.
Dort kennen sich ohnehin alle mit Namen und Nummer. So bleiben die Rollenbücher im Repo ohne
Namen, und es braucht keinen zweiten, privaten Satz Rollenbücher. *(Claude)*

**Begrüssung neu** *(Claude, Wortlaut prüft der PL)*:

```text
Hoi zäme 👋 Willkommen zum Probelauf von MyTCO!
7 Tage, jeden Tag ein Akt, etwa 15 Minuten. Ihr spielt euch selbst, mit euren Daten aus
Fairgate. Was du wann tust, steht in deinem Rollenbuch (kommt privat von mir).
Die Rollen: Mitgliederverwaltung [Name], CM-Leitung [Name], Doppel-Sucher [Name],
Partner [Name], Spätzünder Sepp Spät (spielt [Name] auf dem zweiten Handy).
Ist dein Akt erledigt, schreib hier «Akt erledigt».
Regel Nr. 1: zuerst alleine probieren, mit Rollenbuch und Hilfe in MyTCO.
Kein Code und keine Adresse in den Chat. Hier sehen alle eure Nummern.
Deine Daten sind wie im echten Betrieb sichtbar: alles für die Admins, Name und Klassierung
für alle in der Partnersuche und den Anmeldelisten, Handy oder Mail für deinen Doppelpartner
und für die, die du anfragst. Nach dem Lauf wird Test neu aufgesetzt, dann ist alles gelöscht.
Das Formular am Abend ist ohne Namen, ich sehe aber, welche Rolle geantwortet hat.
```

## Was dem Bauenden überlassen ist

- Wortlaut der Schritte in der Einsatzliste und Nummern der Einsätze; `erzeuge.py` auf die
  Gliederung Akt 0–6 umstellen (keine Übergaben innerhalb eines Akts, Akt 0 als Folge Regie →
  MV → Regie zulassen) und Rollenbücher und Formular neu erzeugen.
- Die Abdeckungstabelle in `docs/testgruppe.md` nachführen.
- Kalender mit echten Daten setzt der PL, sobald der Absender steht.

## Offen beim PL

- Absender für die Mails auf Test.
- Gerät und Softwareversion der Testperson von P in `intern/testgruppe-liste.md`.
Das Einverständnis der Testpersonen für die Daten auf Test liegt vor (PL, 30.11.2026).
