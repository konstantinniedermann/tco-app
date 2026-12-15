[← Übersicht](index.md)

# Fachmodell

Welche fachlichen Objekte MyTCO kennt, wie sie zusammenhängen und welche Regeln gelten —
für die Etappen *Mitglieder-Login* bis *TCO Fantasy*. Technikneutral; Grundlage für
Datenbank und Code ([Backend und Hosting](https://github.com/konstantinniedermann/tco-app/issues/8)).
Begriffe stehen im [Glossar](glossar.md), Anforderungs-IDs in den
[Anforderungen](anforderungen/anforderungen.md).

**Namen im Code:** die Objektnamen aus dem Diagramm, deutsch und ohne Umlaute
(`Mitglied`, `Anmeldung`, `KoTableau`). So bleiben Doku, Oberfläche und Code bei einem Wort.

**P** = personenbezogene Attribute des Objekts, geregelt im [Datenschutzkonzept](datenschutz.md).
**Annahme K-NN** = vom Verein noch zu bestätigen, Frage in den [Abklärungen](abklaerungen.md).

**Rollen:** Jede Admin-Rolle ändert nur in ihrem Bereich; der MyTCO-Admin liest alle Bereiche,
ändert aber nichts ausser Rollen ([RR-07](rollen-und-rechte.md#grundsätze)).

**Junioren:** Junioren sind Mitglieder und spielen ab der Clubmeisterschaft 2027 mit; der
CM-Admin kann sie auch anmelden (A-ANMELDUNG-06, K-46). Vorschlag K-08: Jeder Junior hat ein
eigenes Konto. Hat er keine eigene E-Mail-Adresse, führt es ein Elternteil, der Mitglied ist
(*verwaltet von*, ohne eigenes Login; der Elternteil wechselt in seiner App zum Kind); sobald
der Junior eine eigene Adresse hat, meldet er sich selbst an. Sind die Eltern nicht Mitglied,
meldet er sich mit ihrer Adresse selbst an.

## Überblick

```mermaid
classDiagram
    Mitglied "1" -- "1" Konto
    Konto "*" -- "*" Rolle
    Mitglied "1" *-- "*" Aenderung
    Aenderung "*" --> "0..1" Mitglied : von
    Turnier "1" *-- "0..*" Turniernummer
    Turnier "*" --> "0..1" Mitglied : Kontaktperson
    Turnier "1" *-- "*" Kategorie
    Kategorie "1" *-- "*" Anmeldung
    Anmeldung "*" --> "1..2" Mitglied : Spieler
    Kategorie "1" *-- "*" PartnerAnfrage
    PartnerAnfrage "*" --> "1" Mitglied : von
    PartnerAnfrage "*" --> "1" Mitglied : an
    Kategorie "1" *-- "*" Gruppe
    Gruppe "0..1" o-- "*" Anmeldung
    Kategorie "1" *-- "0..1" KoTableau
    Gruppe "*" --> "0..1" Turniernummer
    KoTableau "*" --> "0..1" Turniernummer
    Gruppe "0..1" *-- "*" Spiel
    KoTableau "0..1" *-- "*" Spiel
    Spiel "*" --> "0..2" Anmeldung
    Spiel "*" --> "0..1" Spiel : Folgespiel
    Spiel "1" *-- "0..1" Resultat
    Resultat "1" *-- "0..3" Satz
    Lizenzrunde "1" *-- "*" Lizenzantrag
    Lizenzantrag "*" --> "1" Mitglied
    Anlass "1" *-- "*" AnlassAnmeldung
    AnlassAnmeldung "*" --> "1" Mitglied
    Anlass "*" --> "0..1" Mitglied : erstellt von
    Konto "1" *-- "*" PushAbo
    PushAbo "*" --> "1" Sitzung
    Anlass "0..1" o-- "*" Mitteilung
    Mitteilung "*" --> "0..1" Mitglied : von
    Turnier "1" *-- "*" Gespraech
    Gespraech "*" --> "1" Mitglied
    Gespraech "1" *-- "1..*" Nachricht
    Nachricht "*" --> "0..1" Mitglied : antwortender Admin
    Mitglied "1" -- "*" FantasyTeilnahme
    FantasyTeilnahme "1" *-- "*" FantasyAufstellung
    FantasyAufstellung "1" *-- "1..6" FantasyPlatz
```

`AnlassAnmeldung` ist im Diagramm die *Anmeldung (Anlass)*, zur Unterscheidung von der
Anmeldung zu einem Turnier (im Code `anlassAnmeldung`).

## Objekte

### Mitglieder und Konten

| Objekt | Attribute | P |
|--------|-----------|---|
| **Mitglied** | Mitgliedernummer (aus Fairgate; Pflicht beim Einlesen und beim Befehl *Admin festlegen*, sonst freiwillig, A-MITGLIED-07; eindeutig ohne Rücksicht auf Gross-/Kleinschreibung, gespeichert wie eingegeben), Vorname, Nachname, Rufname (freiwillig, pflegt das Mitglied selbst; höchstens 10 Zeichen, leer = keiner, gleich wie der Vorname gilt in der Anzeige als keiner), Postadresse, E-Mail (eindeutig, FR-25; fehlt bei Junioren, die ein Elternteil führt — geplant mit #45, heute Pflicht), Telefon, Geschlecht, Geburtsdatum (freiwillig, aus Fairgate oder vom Mitglieder-Admin; ist es gesetzt, folgt der Jahrgang daraus, #46), Jahrgang (K-40.2; für Lizenzanträge hängt an K-40.1), Lizenznummer (optional; neun Ziffern wie bei Swiss Tennis, mit oder ohne Punkte eingegeben, gespeichert als 123.45.678.9; eine schon gespeicherte Nummer in alter Form bleibt, bis sie jemand ändert), Klassierung (optional, pflegt das Mitglied selbst — Annahme K-28; Werte N1–N4, R1–R9 oder *keine Lizenz*, Skala: Annahme K-25.1; fehlt sie, ist sie *nicht angegeben*), Status *aktiv / ausgetreten / Löschung vorgemerkt / gelöscht*, Austrittsdatum, *vorgemerkt am* und *Status vor dem Vormerken* (für die Bedenkzeit und die Rücknahme), *verwaltet von* (geplant mit #45; Mitglied, nur bei Junioren ohne eigenes Login, Vorschlag K-08), *für Fairgate offen seit* (Zeitpunkt, gesetzt, wenn das Mitglied Adresse, E-Mail oder Telefon selbst ändert oder der Mitglieder-Admin eine dieser Angaben ändert und dabei «Für Fairgate vormerken» wählt — nur bei aktiven Mitgliedern; gelöscht, wenn der Mitglieder-Admin die Angaben nach Fairgate übertragen hat — Annahme K-19.2, A-KONTO-02) | alle ausser Status |
| **Konto** | Brief-Code und Mail-Code getrennt, je nur als Hash mit Ablauf; beim Brief-Code dazu *benutzt am*, beim Mail-Code die Zahl der Fehlversuche (FR-24). Sitzungsversion, Sitzungen (eine je Gerät, mit *angemeldet am* und *zuletzt genutzt*), *Angaben bestätigt am* (beim ersten Login, leer = noch offen, FR-02), gesperrt ja/nein (Reserve für eine Sperre durch den Admin; heute setzt sie kein Ablauf, gesperrt wird über den Status des Mitglieds, FR-04), Themen *Anlässe* / *Clubmeisterschaft* / *Verein* ja/nein (für neue Konten an, FR-41), Thema *Fantasy* ja/nein (für alle Konten aus, geht beim ersten Beitritt zu TCO Fantasy an, FR-64), Passkeys (je Gerät öffentlicher Schlüssel, Kennung, Zähler, Übertragungswege, Domain, Gerätename, eingerichtet am, zuletzt benutzt; freiwillig, A-LOGIN-07) und die zufällige Passkey-Kennung des Kontos (gesetzt beim ersten Versuch, einen Passkey einzurichten). Je Sitzung ein Merker für den Passkey-Hinweis (gesetzt beim Login per Code) und die Bestätigung der Verwaltung mit Zeitpunkt, Admin-Code als Hash mit Ablauf und Fehlversuchen (SI-08), dazu die Rolle einer laufenden *Ansicht als …* (nur beim MyTCO-Admin, A-ROLLE-09) | alle |
| **Rolle** | Name. Welche Rollen es gibt und was sie dürfen, legt [Rollen und Rechte](rollen-und-rechte.md) fest | — |
| **Aenderung** | Eintrag im Änderungsverlauf: Mitglied, von (Mitglied, das die Änderung ausgelöst hat; leer bei automatisch, dann *MyTCO*; ist das auslösende Konto gelöscht, *gelöschtes Konto*), Feld oder Aktion, Zeitpunkt; ohne alte und neue Werte (FR-26) | Mitglied, von |

### Anlässe

| Objekt | Attribute | Personendaten |
|--------|-----------|---|
| **Anlass** | Titel, Beginn, Ort, Einladung (Text), Anmeldeschluss, Kalender-Kennung (zufällig, für den Link ohne Login), Termin geändert am, erstellt von (Mitglieder-Admin), erstellt am, mit Essen (ja/nein, FR-61). Gilt für alle aktiven Mitglieder (K-50.2) | erstellt von |
| **Anmeldung (Anlass)** | Anlass, Mitglied, Antwort *kommt* / *kommt nicht*, Essen ja/nein (nur bei *kommt* und einem Anlass mit Essen, FR-61), Bemerkung (optional, nur bei *kommt nicht*), geändert am. Auch die Abmeldung heisst *Anmeldung* (Glossar) | Antwort, Essen, Bemerkung |

### Mitteilungen

| Objekt | Attribute | P |
|--------|-----------|---|
| **Push-Abo** | Konto, Sitzung, Adresse beim Push-Dienst, zwei Schlüssel, eingerichtet am. Gehört zur Sitzung und endet mit ihr (FR-40) | Konto |
| **Mitteilung** | Bezug (Anlass, Verein oder Turnier), Anlass (bei Bezug Anlass), Turnier (bei Bezug Turnier), Kategorie (nur beim Turnier: Name zum Sendezeitpunkt, freiwillig), Absender (Mitglied), Zeit, Titel, Text, Auswahl der Empfänger (beim Verein auch je Rolle), Weg, Zahlen (Push zugestellt, E-Mails verschickt, ersatzweise per E-Mail, nicht erreichbar). Keine Empfängernamen (FR-45) | Absender |

### Clubmeisterschaft

| Objekt | Attribute | P |
|--------|-----------|---|
| **Turnier** | Jahr (eindeutig), Name, Anmeldeschluss (Datum), Status, erstellt am, Kontaktperson (freiwillig, ein gültiger CM-Admin nach FR-55; Mitglieder sehen sie nur, solange sie gültig ist; wählbar nach dem Anlegen); *Anmeldung offen* gilt nur bis zum Anmeldeschluss (FR-33, siehe [Lebenszyklen](#lebenszyklen)) | Kontaktperson |
| **Turniernummer** | Nummer bei Swiss Tennis, Bezeichnung (z. B. Gruppenphase, Finalwochenende — Annahme K-25.4), Reihenfolge. Freiwillig, 0 bis n je Turnier: Swiss Tennis vergibt sie oft erst später | — |
| **Kategorie** | Name, Geschlecht (Herren / Damen / Mixed nur im Doppel / offen), Jahrgang von–bis (Alterskategorie, nur im Einzel, je Ende optional), Einzel mit Klassierung von–bis (Klassierungsbereich) **oder** Doppel mit Mindestsumme (vorbelegt 9, Annahme K-51), Status *aktiv* / *abgesagt* | — |
| **Anmeldung** | Kategorie, Spieler (1 im Einzel, 1–2 im Doppel), Kommentar (nur beim Wildcard-Antrag: kein eigenes Feld, sondern eine Anmeldung mit Kommentar, die als *beantragt* beginnt; höchstens 300 Zeichen), Kommentar *sucht Partner* (nur im Doppel, wenn ein Spieler allein angemeldet ist, 0–120 Zeichen), Status *bestätigt* / *beantragt* / *abgelehnt* / *zurückgezogen*, angemeldet am; geplant: Gruppe (nach Auslosung, #75), Rang-Korrektur (optional, #77) | Spieler, Kommentar, Kommentar *sucht Partner* |
| **Partner-Anfrage** | Kategorie, von (Mitglied), an (Mitglied), gestellt am; höchstens eine offene Anfrage je Anfragendem und Kategorie, nicht an sich selbst. Erledigte Anfragen werden gelöscht (FR-48) | von, an |
| **Gespräch** | Turnier, Mitglied, Zustand *offen* / *erledigt*, zuletzt geöffnet vom Mitglied, Zeit der letzten Nachricht; höchstens eines je Mitglied und Turnier (FR-50) | Turnier, Mitglied |
| **Nachricht** | Gespräch, von (Mitglied oder Turnierleitung), bei der Turnierleitung der antwortende CM-Admin, Text (1–1000 Zeichen), gesendet am; nicht änderbar (FR-50) | Text, antwortender Admin |
| **Gruppe** *(geplant, #75)* | Kategorie, Name, Turniernummer. Die Rangliste wird aus den Resultaten berechnet, nicht gespeichert | — |
| **KoTableau** *(geplant, #75)* | Kategorie, Grösse (Anzahl Positionen), Turniernummer. Kommt aus Advantage | — |
| **Spiel** *(geplant, #75)* | Gruppe *oder* KoTableau mit Runde (z. B. Viertelfinal) und Position, Anmeldung A und B (im KO leer, bis bekannt), Folgespiel (nur KO) | — (über die Anmeldung) |
| **Resultat** *(geplant, #77)* | Spiel, Sätze, Sonderfall (keiner / w.o. / Aufgabe), Sieger, gemeldet von, gemeldet am, Status, bestätigt von | Sätze, gemeldet von, bestätigt von |
| **Satz** *(geplant, #77)* | Games A, Games B, Tiebreak-Punkte (optional). Höchstens 3 Sätze, der dritte evtl. als Match-Tiebreak (Annahme K-41) | — |

### Interclub

Kopie der Antworten von Swiss Tennis ([ADR-011](adr/adr-011-interclub-schnittstelle-swiss-tennis.md)); die Spieler der Einzelpartien sind Personendaten ([Datenschutz](datenschutz.md)). Alte Saisons bleiben stehen.

| Objekt | Attribute | P |
|--------|-----------|---|
| **Team (Interclub)** | Saison, Team-Nummer bei Swiss Tennis, Wettbewerb (*ic* Aktive und Senioren, *jic* Junioren), Teamname, Liga, Gruppe, Reihenfolge | — |
| **Begegnung** | Saison, Team, Runde, Datum, Heim- und Gastteam, Endstand (Partien) sobald gespielt | — |
| **Rangliste** | Saison, Team, Rang je Team der Gruppe mit Punkten, Partien und Sätzen | — |
| **Auf-/Abstiegsspiel** | Saison, Team, Art (Aufstieg / Abstieg), Gegner und Resultat | — |
| **Spielbericht** | Saison, Team, Begegnung (auch Auf-/Abstiegsspiel), Sätze und Games aus Sicht des TCO, ob der TCO Heimteam ist; fehlt, solange Swiss Tennis keine Einzelpartien hat | — |
| **Einzelpartie** | Spielbericht, Einzel oder Doppel, Position, gespielte Sätze aus Sicht des TCO, Aufgabe (TCO oder Gegner hat aufgegeben bzw. w.o.); vorher entschiedene, nicht gespielte Partien fehlen | — |
| **Spieler (Interclub)** | Einzelpartie, Seite (TCO / Gegner), Nummer (1, im Doppel 2), Name «Nachname Vorname» wie bei Swiss Tennis, Klassierung; nur bei TCO-Spielern die Personen- und die Rangliste-Nummer von Swiss Tennis | Name, Klassierung, Nummern |
| **Stand je Saison und Wettbewerb** | Zeitpunkt des letzten erfolgreichen Abrufs; die Anzeige nennt ihn als «Stand» | — |
| **Abruf-Versuch (Interclub)** | Saison, Wettbewerb, versucht am, Ergebnis *ok* / *keine Teams* / *Form unerwartet* / *Störung*; je Saison und Wettbewerb nur der letzte | — |
| **Folgen (Interclub)** | Konto, Team-Nummer bei Swiss Tennis (ohne Saison: sie bleibt über die Saisons gleich, das Team einer neuen Saison gilt also weiter als gefolgt), seit. Je Konto und Team höchstens einmal; nur mit Push-Abo, entfolgen auch ohne; entfällt mit dem Konto (A-INTERCLUB-02) | Konto, Team |
| **Gemeldet (Interclub)** | Saison, Begegnung (auch Auf-/Abstiegsspiel), gemeldet am. Jede Begegnung, deren Endstand mit Spielbericht der Push schon gemeldet hat, steht hier genau einmal, auch wenn ihr niemand folgt oder zwei TCO-Teams gegeneinander spielen; sie wird nie ein zweites Mal gemeldet | — |

### TCO Fantasy

Server gebaut mit #105 (Teilnahme, Aufstellung, Spielerliste, Handliste) und #106 (Punkte, Ranglisten), Seiten mit #107 ([Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md), FR-57 bis FR-62). Gewählt werden *Spieler (Interclub)* über ihre Personennummer bei Swiss Tennis; über sie entstehen keine neuen Daten ([Datenschutz](datenschutz.md#tco-fantasy)).

| Objekt | Attribute | P |
|--------|-----------|---|
| **Teilnahme (Fantasy)** | Mitglied, Saison, seit. Je Mitglied und Saison höchstens eine; kein Teamname, kein Aussteigen (FR-62). Bleibt über die Saisons, bei der Löschung mit dem Namen | Mitglied |
| **Aufstellung (Fantasy)** | Teilnahme, Runde (Rundennummer von Swiss Tennis), gespeichert am, *übernommen aus (Runde)* (leer = selbst gespeichert oder leere Zeile); fest ab dem Stichtag. Fehlt sie, gilt die der Vorrunde (FR-58), solange die Person am Stichtag Mitglied war: Ein stündlicher Lauf speichert sie nach dem Stichtag als Kopie, auch bei einem Austritt am oder nach dem Stichtag. War die Person am Stichtag nicht Mitglied, speichert er eine *leere Zeile* (ohne Plätze, «keine Aufstellung»), die auch nach einem Wiedereintritt gilt | Teilnahme |
| **Platz (Fantasy)** | Aufstellung, Team (Team-Nummer bei Swiss Tennis), Prio 1 und Prio 2 (Personennummer bei Swiss Tennis), Captain ja/nein. Je Aufstellung höchstens 6 Plätze mit verschiedenen Teams, genau ein Captain (FR-59) | Prio 1, Prio 2 (Personennummern) |
| **Spieler-Schlüssel (Fantasy)** | Laufende Nummer, je Personennummer bei Swiss Tennis genau eine, über die Saisons stabil. Die Oberfläche bekommt nur den Schlüssel, nie die Personennummer | Personennummer |
| **Handliste (Fantasy)** | Saison, Team (Team-Nummer), Spieler (Personennummer). Setzt der Projektleiter per Befehl (`make fantasy-spieler`) für ein neues Team ohne Vorsaison; sie ergänzt die Spielerliste des Teams (FR-57) | Spieler (Personennummer) |
| **Push gemeldet (Fantasy)** | Saison, Runde, Art (*Resultat* / *Erinnerung*), gemeldet am. Je Saison, Runde und Art höchstens einer; ohne Konto und ohne Namen (FR-64) | — |
| **Punkte (Fantasy)** | Je Teilnahme und Runde Punkte und Captain-Punkte, je Spieler und Runde die Fantasy-Punkte, *vorläufig* / *fertig*; beim Anzeigen aus den Einzelpartien und der festgeschriebenen Aufstellung gerechnet, nicht gespeichert (FR-59, FR-60); die Aufstellung nach dem Stichtag zeigt dazu je Partie die *Rechnung* (Klassierungen, Sätze, Games, Faktor, Punkte), vom Server geliefert, ohne Personennummer. Dazu je Runde *Spielerin der Runde* (Teams, deren Liga «Damen» enthält) und *Spieler der Runde*, vereinsweit, bei Gleichstand alle | Teilnahme, Punkte je Spieler |

### Lizenzen

Geplant mit #53; noch nicht gebaut.

| Objekt | Attribute | P |
|--------|-----------|---|
| **Lizenzrunde** | Jahr, Stichtag (setzt der Lizenz-Admin) | — |
| **Lizenzantrag** | Mitglied, Art (Bestellung / Aktualisierung / Storno), Status, beantragt am, exportiert am, Lizenzrunde | Mitglied, Art |

## Fachregeln

**Status:** `geplant` · `umgesetzt` (mit Test, siehe [Testkonzept](testkonzept.md#anforderung--testfall)) · `gestrichen` (Nummer bleibt belegt)

| ID | Regel | Anforderung | Status |
|----|-------|-------------|--------|
| FR-01 | Ein Mitglied hat genau ein Konto. Der Mitglieder-Admin legt beides zusammen an; der Brief-Code entsteht beim Erzeugen der Briefe, ausser bei Junioren, die ein Elternteil führt (Vorschlag K-08) | A-MITGLIED-01, A-LOGIN-01 | umgesetzt |
| FR-02 | Beim ersten Login prüft das Mitglied seine Angaben, ergänzt, was fehlt, und bestätigt sie einmal, bevor die App weitergeht (auch Admins und schon Eingeloggte). Pflicht sind Adresse, E-Mail und Telefon; die Lizenznummer ist freiwillig und lässt sich später im Profil angeben, eine gespeicherte geht dabei nie verloren. Danach kann das Mitglied das Telefon ändern, aber nicht leeren; die Mitgliederverwaltung darf es leeren, die Seite kommt deswegen nicht nochmals. Fehler in Feldern, die es nicht selbst ändern kann, halten es nicht auf. Die Seite führt, sie schützt nichts: Der Server weist andere Anfragen vorher nicht ab. In der «Ansicht als …» kommt sie nie. Die Klassierung fragt die CM-Seite ab (FR-37) | A-LOGIN-03 | umgesetzt |
| FR-03 | Ein Konto hat mindestens die Rolle *Mitglied*; der MyTCO-Admin vergibt weitere | A-ROLLE-01 | umgesetzt |
| FR-04 | Austritt: Der Mitglieder-Admin erfasst ihn; Status *ausgetreten* (inaktiv), Login sofort gesperrt, Sitzungen und Push-Abos weg; Passkeys und Rollen bleiben und wirken nach einem Wiedereintritt wieder. Einzel- und Doppel-Anmeldungen zur CM (auch Wildcard-Anträge) werden bis zum Datum des Anmeldeschlusses zurückgezogen, auch wenn der CM-Admin die Anmeldung vorher von Hand geschlossen hat (Doppel: die ganze Anmeldung wird zurückgezogen, der Partner bekommt eine Meldung ohne Grund); danach bleiben sie stehen. Offene Partner-Anfragen verfallen (und werden gelöscht), Antworten zu kommenden Anlässen werden gelöscht, die Markierung *für Fairgate offen* entfällt. Tritt das Mitglied innert der Frist wieder ein, wird es wieder *aktiv*. Nach der Frist (Austritt plus 1 Jahr, Vorschlag K-38) löscht ein täglicher Zeitgeber der App das Mitglied: Es bleibt nur Vor- und Nachname (Status *gelöscht*), damit vergangene Resultate lesbar bleiben; Konto mit Sitzungen, Passkeys, Rollen und Push-Abos, das eigene Verlauf-Einträge und die Antworten zu Anlässen entfallen. Anmeldungen zur CM behalten den Namen (die Anmeldeliste der Verwaltung zeigt neben dem Namen «ausgetreten», «wird gelöscht» oder «gelöscht»; CM-Änderungen an der Anmeldung eines gelöschten Mitglieds schreiben keinen Verlauf), der Wildcard-Kommentar von Einzel-Anmeldungen und der Kommentar *sucht Partner* von Doppel-Anmeldungen werden geleert, offene Partner-Anfragen verfallen; Verweise als *erstellt von*, Urheber oder Absender werden leer und erscheinen als *gelöschtes Konto*. Löschen durch den Mitglieder-Admin: Status *Löschung vorgemerkt* (Anzeige «wird gelöscht»), Login sofort gesperrt, eine Woche rückgängig machbar (zurück in den Zustand davor), danach wie nach der Frist. Die Frist nach dem Austritt und die Bedenkzeit rechnen nach Schweizer Kalenderzeit; gelöscht wird nie vor dem angezeigten Datum | [Datenschutz](datenschutz.md#löschen) | umgesetzt |
| FR-05 | Anmelden geht nur, solange das Turnier den Status *Anmeldung offen* hat (bis Anmeldeschluss) | A-ANMELDUNG-07 | umgesetzt |
| FR-06 | Ein Spieler hat je Turnier höchstens 3 Anmeldungen, die nicht *abgelehnt* oder *zurückgezogen* sind. Wildcard-Anträge zählen mit; ein Doppel zählt für beide Partner; offene Anfragen zählen nicht | A-ANMELDUNG-02 | umgesetzt |
| FR-07 | MyTCO schlägt nur Kategorien vor, die nach Geschlecht, Jahrgang und Klassierung passen; im Doppel nach Geschlecht beider Spieler (Mixed: eine Frau, ein Mann) und der Mindestsumme der Klassierungen, ohne Jahrgang (Skala wie oben, Annahme K-51) | A-ANMELDUNG-03 | umgesetzt |
| FR-08 | Nur im Einzel, nur für eine stärkere Kategorie, die allein wegen der Klassierung nicht passt, meldet man sich mit Wildcard-Antrag und Pflichtkommentar an. Die Anmeldung bleibt *beantragt*, bis der CM-Admin sie bestätigt oder ablehnt. Kommentar und Wildcard sehen nur der Spieler, der CM-Admin und, nur lesend, der MyTCO-Admin. Bei der Ablehnung kann der CM-Admin einen kurzen Grund mitgeben (freiwillig); er steht nur in der Meldung an den Spieler und wird nicht gespeichert. Nach einer Ablehnung ist ein neuer Antrag möglich | A-ANMELDUNG-10 | umgesetzt |
| FR-09 | Ein Doppelpartner wird angefragt und nimmt an oder lehnt ab (Entscheid Projektleiter). Jedes Mitglied steht je Kategorie in höchstens einer Anmeldung | A-ANMELDUNG-04 | umgesetzt |
| FR-10 | Bis zum Anmeldeschluss kann ein Spieler seine Anmeldung selbst zurückziehen (Annahme K-29); danach nur der CM-Admin; im Doppel zieht Abmelden das Paar zurück, der Partner bekommt eine Meldung; meldet sich ein Suchender ab, verfallen seine offenen Anfragen in der Kategorie (FR-48) | A-ANMELDUNG-06 | umgesetzt |
| FR-11 | Gestrichen: Die Eingabemaske weist nicht mehr auf Gesundheitsangaben hin; der Grundsatz «keine Gesundheitsdaten» steht im Datenschutzkonzept | [Datenschutz](datenschutz.md#welche-daten) | gestrichen |
| FR-12 | Gruppen und KO-Tableaus entstehen in Advantage und werden übernommen; MyTCO lost nicht selbst aus | A-ADVANTAGE-02, A-ADVANTAGE-03 | geplant |
| FR-13 | Eine Kategorie spielt Gruppen, KO oder zuerst Gruppen und dann KO. Ein Spiel gehört entweder zu einer Gruppe oder zu einem KoTableau | A-ADVANTAGE-03 | geplant |
| FR-14 | Im KO rückt der Sieger eines bestätigten Resultats ins Folgespiel; so sieht jeder, gegen wen er in der nächsten Runde spielen würde | A-RESULTAT-01 | geplant |
| FR-15 | Rangliste je Gruppe nach gewonnenen Spielen; bei Gleichstand 1. Direktbegegnung, 2. Satzdifferenz, 3. Gamedifferenz; danach Korrektur durch den CM-Admin | A-RESULTAT-06, [Glossar](glossar.md#clubmeisterschaft-und-turnier) | geplant |
| FR-16 | Ein Spieler des Spiels meldet das Resultat, der Gegner bestätigt oder bestreitet es. Ohne Reaktion gilt es nach 3 Tagen als bestätigt; bei Streit entscheidet der CM-Admin (Annahme K-32) | A-RESULTAT-03, A-RESULTAT-04 | geplant |
| FR-17 | Erfasst der CM-Admin ein Resultat, ist es sofort bestätigt | A-RESULTAT-07 | geplant |
| FR-18 | Die Rangliste einer Gruppe rechnet schon mit gemeldeten Resultaten; bis zur Bestätigung tragen sie die Plakette «unbestätigt». Folgespiele im KO entstehen nur aus bestätigten Resultaten (#66) | A-RESULTAT-06 | geplant |
| FR-19 | Gegner und Doppelpartner sehen E-Mail und Telefon bis zum 1.1. nach dem Turnierjahr (Zürich), danach nur noch den Namen; der Doppelpartner erst nach dem Annehmen der Anfrage; ist der Partner ausgetreten oder zum Löschen vorgemerkt, sieht der andere nur noch den Namen. Vorher sieht nur der Angefragte Name, Klassierung und Telefon (sonst E-Mail) des Anfragenden, der sie mit der Anfrage freigibt; offene Anfragen zeigt und behält MyTCO nur bis zum selben 1.1. | N-DATENSCHUTZ-02, K-31 | umgesetzt (Doppelpartner) |
| FR-20 | Ein Mitglied hat je Lizenzrunde höchstens einen offenen Lizenzantrag. Zurückziehen geht, solange er *beantragt* ist | A-LIZENZ-01, A-LIZENZ-02 | geplant |
| FR-21 | Ein Antrag gehört zur nächsten Lizenzrunde, deren Stichtag noch nicht vorbei ist. Storno entspricht der Sistierung bei Swiss Tennis (Annahme K-34) | A-LIZENZ-03 | geplant |
| FR-22 | Der Export einer Lizenzrunde setzt alle ihre beantragten Anträge auf *exportiert*; der Lizenz-Admin hakt sie nach dem Eintragen bei Swiss Tennis als *erledigt* ab | A-LIZENZ-04 | geplant |
| FR-23 | Exporte an Swiss Tennis enthalten nur die Felder, die Swiss Tennis braucht (vor allem Lizenznummern) | A-ADVANTAGE-01, A-ADVANTAGE-04, A-LIZENZ-04, DS-04 | geplant |
| FR-24 | Ein Einmal-Code gilt nur einmal. Ein neuer Code ersetzt nur den alten derselben Art (Brief-Code oder Mail-Code); ein Login mit einem der beiden macht beide ungültig, der Brief-Code gilt dann als benutzt. Danach bleibt das Gerät eingeloggt, bis die Sitzung ein Jahr nicht genutzt wurde. Erhöht der Mitglieder-Admin die Sitzungsversion, enden alle Sitzungen des Kontos (in der Verwaltung, #43) | A-LOGIN-08, A-LOGIN-09 | umgesetzt |
| FR-25 | Eine E-Mail-Adresse gehört zu höchstens einem Mitglied. Ändert das Mitglied sie, gilt die neue erst nach Eingabe je eines Codes von der alten und von der neuen Adresse. Ist die alte nicht erreichbar, ändert der Mitglieder-Admin sie nach Rückfrage; die alte erhält dann einen Hinweis | A-LOGIN-10, A-KONTO-01, [SI-09](sicherheitskonzept.md#vorgaben) | umgesetzt (Selbständerung mit zwei Codes [#50](https://github.com/konstantinniedermann/tco-app/issues/50), Hinweis an die alte Adresse [#43](https://github.com/konstantinniedermann/tco-app/issues/43)) |
| FR-26 | Einen Eintrag im Änderungsverlauf erzeugen, egal ob durch die Verwaltung, das Mitglied oder automatisch: jede Änderung an den Feldern des Mitglieds, an Rollen, sowie die Aktionen Mitglied angelegt (auch per Einlesen), neuer Brief-Code, Sitzungen beendet, für Fairgate vorgemerkt, in Fairgate übertragen, Austritt, Wiedereintritt, Löschung vorgemerkt und zurückgenommen, Auskunft erstellt und jede Änderung des CM-Admins an einer Anmeldung, neutral als «CM-Anmeldung geändert» (FR-46). Login-Vorgänge (Codes, Fehlversuche, Sitzungen) erzeugen keinen Eintrag (SI-05). Einträge werden nach 12 Monaten vom Zeitgeber gelöscht, beim Status *gelöscht* des Mitglieds (FR-04) schon früher | A-MITGLIED-06, [SI-12](sicherheitskonzept.md#vorgaben) | umgesetzt |
| FR-27 | Ein Anlass ist für alle aktiven Mitglieder sichtbar, solange sein Beginn nicht vorbei ist | A-ANLASS-01 | umgesetzt |
| FR-28 | An- und abmelden geht bis zum Anmeldeschluss (einschliesslich der Minute); der Anmeldeschluss liegt nicht nach dem Beginn | A-ANLASS-01 | umgesetzt |
| FR-29 | Je Mitglied und Anlass gibt es höchstens eine Antwort, *kommt* oder *kommt nicht*; eine neue Antwort ersetzt die alte | A-ANLASS-01 | umgesetzt |
| FR-30 | Eine Bemerkung gibt es nur bei *kommt nicht*, höchstens 500 Zeichen; wechselt die Antwort auf *kommt*, wird sie gelöscht | A-ANLASS-01 | umgesetzt |
| FR-31 | Löscht der Mitglieder-Admin einen Anlass, sind alle Antworten dazu mit gelöscht | A-ANLASS-01 | umgesetzt |
| FR-32 | Ändert der Mitglieder-Admin Beginn oder Ort, bleiben die Antworten; eine Antwort, die älter ist als die Änderung, gilt als *zu prüfen*, bis das Mitglied erneut antwortet oder der Anmeldeschluss vorbei ist | A-ANLASS-01 | umgesetzt |
| FR-33 | Ein Turnier hat ein Jahr (2020–2100, je Jahr eines), einen Namen (1–120 Zeichen) und einen Anmeldeschluss im Turnierjahr. Turniernummern sind freiwillig (Ziffern, 1–12; Bezeichnung 1–60 Zeichen). Gespeichert wird *in Vorbereitung*, *Anmeldung offen* oder *Anmeldung geschlossen*; wirksam gilt *Anmeldung geschlossen*, wenn *offen* gespeichert ist und der Anmeldeschluss vorbei ist (offen bis und mit 23:59 Schweizer Zeit des Tages). Öffnen geht aus *in Vorbereitung* oder *Anmeldung geschlossen*, nur vor Ablauf des Anmeldeschlusses und mit mindestens einer nicht abgesagten Kategorie; schliessen nur aus wirksam *offen*; Jahr, Name, Anmeldeschluss und Turniernummern bleiben in jedem Status änderbar, wer nach Ablauf wieder öffnen will, verschiebt zuerst den Anmeldeschluss; zurück nach *in Vorbereitung* gibt es nicht | A-TURNIER-01, A-TURNIER-02, A-ANMELDUNG-07 | umgesetzt |
| FR-34 | Eine Kategorie hat einen Namen (1–60 Zeichen, unter den nicht abgesagten des Turniers eindeutig ohne Gross-/Kleinschreibung) und im Einzel Jahrgang von/bis (je freiwillig, 1900 bis Turnierjahr, von ≤ bis; das Doppel hat keinen Jahrgang). Im Einzel gilt ein Klassierungsbereich (von/bis Pflicht, von nicht schwächer als bis; Reihenfolge stark nach schwach N1–N4, R1–R9); im Doppel eine Mindestsumme 0–20 (vorbelegt 9) ohne Klassierungsbereich. *Mixed* gibt es nur im Doppel | A-TURNIER-03 | umgesetzt (Doppel ohne Jahrgang mit #59) |
| FR-35 | Eine Kategorie sagt der CM-Admin ab (Rückfrage vorher); der Status *abgesagt* hat keinen Rückweg. Die Turnierseite zeigt sie mit Plakette *abgesagt* ohne Link. Absagen geht nur ohne aktive Anmeldungen (*bestätigt* oder *beantragt*); offene Anfragen der Kategorie verfallen (und werden gelöscht), der Anfragende bekommt eine Meldung, sofern der CM-Admin das Häkchen lässt (FR-56) | A-TURNIER-03 | umgesetzt |
| FR-36 | Ändert der CM-Admin eine Kategorie so, dass aktive Anmeldungen nicht mehr passen, warnt MyTCO mit der Zahl; gespeichert wird erst nach Bestätigung. Im Doppel zählen Paare nach Geschlecht und Mindestsumme, Spieler, die allein suchen, nach Geschlecht. Einzel/Doppel wechseln nur ohne aktive Anmeldungen; offene Partner-Anfragen der Kategorie verfallen dabei (und werden gelöscht), der Anfragende bekommt eine Meldung | A-TURNIER-03 | umgesetzt |
| FR-37 | Vor der ersten CM-Anmeldung muss das Mitglied Klassierung, Geschlecht und Jahrgang angegeben haben; Geschlecht und Jahrgang trägt es einmal selbst ein, wenn sie leer sind, die Klassierung jederzeit | A-ANMELDUNG-03 | umgesetzt |
| FR-40 | Push gilt je Gerät und nur nach Einschalten durch das Mitglied; das Abo gehört zur Sitzung und endet mit ihr | N-APP-02 | umgesetzt |
| FR-41 | Themen *Anlässe*, *Clubmeisterschaft*, *Verein*, für neue Konten an; sie gelten für Push und E-Mail einer Mitteilung, nicht für Bestätigungen und Codes | N-APP-02 | umgesetzt |
| FR-42 | Eine Mitteilung verschickt der Mitglieder-Admin (Anlass, Verein) oder der CM-Admin (Turnier, nicht *in Vorbereitung*), von Hand, nach Vorschau und Rückfrage; Titel 1–50, Text 1–200 Zeichen | N-APP-02 | umgesetzt |
| FR-43 | Empfänger sind aktive Mitglieder; beim Anlass genau eine Auswahl *alle*, *noch keine Antwort*, *kommt*, *kommt nicht*, *zu prüfen* (wie FR-32); wer das Thema abgeschaltet hat, fällt weg. Beim Verein *alle* oder *alle mit Rolle …* (genau eine; Thema *Verein* gilt); beim Turnier genau eine Auswahl *alle*, *angemeldet*, *spielberechtigt, noch nicht angemeldet*, *Doppel: sucht Partner*, die zwei mittleren und die letzte wahlweise für eine Kategorie; *spielberechtigt* gilt nach der Regel der Anmeldung (wie FR-07), wer die Höchstzahl der Anmeldungen hat (FR-06), fällt bei *noch nicht angemeldet* weg | N-APP-02 | umgesetzt |
| FR-44 | Weg *nur Push*, *Push, sonst E-Mail*, *Push und E-Mail*; bei *Push, sonst E-Mail* bekommt eine E-Mail, wer kein Abo hat oder bei wem jeder Push scheiterte | N-APP-02 | umgesetzt |
| FR-45 | Der Verlauf nennt Zeit, Absender, Titel, Text, Auswahl, Weg und Zahlen, keine Empfängernamen; Einträge älter als 365 Tage löscht der nächste Versand | N-APP-02 | umgesetzt |
| FR-46 | Der CM-Admin meldet von Hand an und verschiebt auch gegen FR-06, FR-07 und den Anmeldeschluss: MyTCO warnt, nach Bestätigung gilt es; nicht während *in Vorbereitung*. Verschieben, im Einzel wie im Doppel, geht nur für *aktive* Spieler; wer ausgetreten oder gelöscht ist, bleibt in seiner Kategorie (die Anmeldung lässt sich löschen). Im Doppel auch zusammenlegen, eine offene Anfrage als Paar anmelden oder löschen, Partner ändern (mit oder ohne Ersatz; die alte Anmeldung wird *zurückgezogen*, das neue Paar ist eine neue Anmeldung). Beim Löschen einer Doppel-Anmeldung verfallen die offenen Anfragen ihrer Spieler in der Kategorie (FR-48). Anmelden, Verschieben, Löschen und Entscheiden stehen im Änderungsverlauf des Spielers neutral als «CM-Anmeldung geändert», mit dem CM-Admin als Urheber, ohne Kategorie, Wildcard oder Entscheid, weil auch der Mitglieder-Admin den Verlauf sieht (FR-26) | A-ANMELDUNG-06 | umgesetzt |
| FR-47 | Meldungen der CM an Einzelne (Wildcard-Antrag an die CM-Admins, Entscheid, Änderung durch den CM-Admin) gehen *Push, sonst E-Mail*; die Themen (FR-41) gelten nicht; Meldungen über Änderungen durch die Verwaltung kann diese abwählen (FR-56); der Wildcard-Entscheid und die hinfälligen Anfragen nach einem Wechsel der Art gehen immer (der Wildcard-Antrag an die CM-Admins ist keine solche Änderung) | A-ANMELDUNG-06, A-ANMELDUNG-10 | umgesetzt |
| FR-48 | Partner-Anfrage: nur an Mitglieder mit Login, die passen; höchstens eine eigene offene Anfrage je Kategorie, Anfragen an einen selbst unbegrenzt; Annehmen setzt ein Login beider voraus, prüft FR-06, FR-07 und den Anmeldeschluss neu und lässt die übrigen offenen Anfragen beider in der Kategorie verfallen; nach dem Anmeldeschluss ändern Mitglieder nichts mehr an Anfragen, der CM-Admin meldet sie als Paar an oder löscht sie (sie verfällt; der Anfragende bekommt eine Meldung, sofern das Häkchen bleibt, FR-56); Ablehnen ohne Grund; meldet sich ein Suchender ab oder löscht der CM-Admin seine Anmeldung, verfallen seine Anfragen in der Kategorie in beide Richtungen, die anderen bekommen eine Meldung (beim CM-Admin, sofern das Häkchen bleibt); erledigte Anfragen werden gelöscht, offene ab dem 1.1. nach dem Turnierjahr ohne Meldung | A-ANMELDUNG-04 | umgesetzt |
| FR-49 | Wer allein im Doppel angemeldet ist, *sucht Partner* und kann einen Kommentar (0–120 Zeichen) setzen, den alle Mitglieder sehen; er wird gelöscht, sobald ein Partner gefunden ist oder der Spieler abmeldet | A-ANMELDUNG-04 | umgesetzt |
| FR-50 | Ein Gespräch je Mitglied und Turnier; es entsteht mit der ersten Nachricht. Eine Nachricht hat 1–1000 Zeichen, nur Text, und lässt sich nicht ändern oder löschen | A-TURNIER-04 | umgesetzt |
| FR-51 | Schreiben darf ein aktives Mitglied, solange das Turnier für Mitglieder sichtbar ist, eine gültige Kontaktperson hat und das Turnierjahr nicht vorbei ist; die Kontaktperson selbst schreibt nicht als Mitglied. Sonst nur lesen. Antworten und den Zustand setzen dürfen CM-Admins bis Ende des Turnierjahres | A-TURNIER-04 | umgesetzt |
| FR-52 | Zustand *offen*/*erledigt*: Eine Nachricht des Mitglieds setzt *offen*, eine Antwort ändert ihn nicht; jeder CM-Admin setzt ihn | A-TURNIER-04 | umgesetzt |
| FR-53 | Meldung ohne Inhalt und ohne Namen (DS-05): bei einer Nachricht des Mitglieds nur an die gültige Kontaktperson, bei einer Antwort ans Mitglied; das Mitglied sieht nie, welcher Admin antwortet | A-TURNIER-04 | umgesetzt |
| FR-54 | Gelöscht werden die Gespräche eines Turniers ab dem 1.1. nach dem Turnierjahr (Zürich) und das Gespräch eines Mitglieds bei seiner endgültigen Löschung | A-TURNIER-04 | umgesetzt |
| FR-55 | Kontaktperson eines Turniers kann nur sein, wer gültig CM-Admin ist: Mitglied *aktiv*, Konto nicht gesperrt (heute nie gesetzt, siehe *Konto*), Rolle CM-Admin. Gewählt wird nur eine gültige; Mitglieder sehen sie nur, solange sie gültig ist. Wird sie ungültig (Rolle entzogen, Austritt, Löschung vorgemerkt, Konto gesperrt), bleibt die Wahl gespeichert und wirkt wieder, sobald sie gültig ist; endgültig gelöscht, bleibt das Turnier ohne Kontaktperson | A-TURNIER-01, A-TURNIER-04 | umgesetzt |
| FR-56 | Ändert die Verwaltung Angaben, Rollen, Mitgliedschaft (Wiedereintritt, Rücknahme) oder CM-Anmeldungen eines Mitglieds, wählt sie pro Änderung, ob das Mitglied eine Meldung bekommt (*Push, sonst E-Mail*; bei Angaben nennt der Text nur das geänderte Feld, nie den neuen Wert; bei Rollen und CM nennt er die Änderung: Rolle, Kategorie, im Doppel den anderen Spieler nach DS-05). Das Häkchen ist nur bei den CM-Aktionen vorbelegt (auch bei Kategorie absagen: Meldung an die, deren offene Partner-Anfrage wegfällt), bei Klassierung korrigieren, Profil, Rollen, Wiedereintritt und Rücknahme leer. Keine Meldung bei Austritt und Vormerken zum Löschen und nie bei Änderungen der Verwaltung an sich selbst; der Hinweis an die alte E-Mail-Adresse (FR-25) geht unabhängig vom Häkchen | A-MITGLIED-02, A-ANMELDUNG-06 | umgesetzt |
| FR-57 | TCO Fantasy, Spielerliste: Wählbar sind die TCO-Spieler der Teams *ic* (Aktive und Senioren), jeweils für ein Team. Vor Runde 1 sind es die Spieler, die in der Vorsaison für dieselbe Team-Nummer gespielt haben; ein neuer Spieler kommt ab der Runde nach seinem ersten Einsatz für das Team dazu. Swiss Tennis liefert keine gemeldeten Spieler vor der Saison (ADR-011). Für ein neues Team ohne Vorsaison setzt der Projektleiter die Spieler per Befehl als Handliste, aus TCO-Spielern mit früheren Interclub-Einsätzen. Spielt jemand in zwei Teams, ist er für beide wählbar, und es zählen nur die Begegnungen des gewählten Teams; weil ein Spieler pro Interclub-Runde nur in einem Team spielt, zählt er nie doppelt | [Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md), #102 | umgesetzt (Server, [#105](https://github.com/konstantinniedermann/tco-app/issues/105)) |
| FR-58 | TCO Fantasy, Runde und Stichtag: Eine Runde ist eine Rundennummer von Swiss Tennis, Gruppenspiele und Auf- oder Abstiegsspiele mit derselben Nummer zusammen; ein verschobenes Spiel zählt in seiner Runde. Die Aufstellung schliesst um 24 Uhr Schweizer Zeit am letzten freien Tag vor dem ersten Spiel eines TCO-Teams der Runde, danach ist sie fest. Wer nichts einträgt, spielt mit der Aufstellung der Vorrunde, aber nur für Stichtage, an denen die Person Mitglied war (bis zum Austritt bzw. zur Löschvormerkung); für Runden in der Lücke zählt auch nach einem Wiedereintritt keine Aufstellung; die erste Teilnahme braucht eine eigene | [Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md), #102 | umgesetzt (Server, [#105](https://github.com/konstantinniedermann/tco-app/issues/105)) |
| FR-59 | TCO Fantasy, Aufstellung: 6 verschiedene Teams, die in der Runde spielen (spielen weniger, alle), je Team Prio 1 und Prio 2 und ein Team als Captain. Pro Team zählt das Einzel von Prio 1, sonst das von Prio 2, und das Doppel von Prio 1, sonst das von Prio 2. Der Captain zählt doppelt, auch wenn die Punkte von Prio 2 kommen | [Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md), #102 | umgesetzt (Server: Aufstellung [#105](https://github.com/konstantinniedermann/tco-app/issues/105), Punkte [#106](https://github.com/konstantinniedermann/tco-app/issues/106)) |
| FR-60 | TCO Fantasy, Punkte je Partie (Entscheid Projektleiter): Sieg +10, gewonnener Satz +3, gewonnenes Game +1 (Match-Tiebreak, eine Seite mit mindestens 10: nur der Satz, keine Games), kein Abzug, nie negativ. Multipliziert mit dem Faktor f: je Stufe, die der Gegner stärker ist, × 1,15, je Stufe schwächer × 0,85 (2 Stufen stärker 1,15 × 1,15 = 1,32), auf zwei Stellen gerundet, begrenzt auf 0,4–2,0; Stufe R9 = 1 … R1 = 9, N4 = 10 … N1 = 13, im Doppel der Unterschied der Durchschnitte beider Paare (auch halbe Stufen), ohne Klassierung f = 1. Das Doppel zählt halb. w.o.-Sieg +5 ohne Games, gewichtet und im Doppel halbiert wie jede Partie; bei Aufgabe behalten beide Seiten die gespielten Games und fertigen Sätze, die Seite ohne Aufgabe bekommt die fehlenden Sätze bis 2 (je +3) und den Sieg (+10, ganzer Sieg); ein angefangener 3. Satz zählt als Match-Tiebreak (ohne Games), ausser bei Teams, deren Liga «NLA» enthält; ein gespielter dritter Satz bei einer Aufgabe gilt immer als angefangen; vorher entschiedene Partien ohne Spieler zählen nicht. Eine Nachkommastelle; die Klassierung gilt zum Zeitpunkt des Spiels (je Spielbericht gespeichert) | [Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md), [Punkte](superpowers/specs/2026-12-07-fantasy-punkte-design.md), #102 | umgesetzt (Server, [#106](https://github.com/konstantinniedermann/tco-app/issues/106)) |
| FR-61 | Ein Anlass kann *mit Essen* sein (Mitglieder-Admin). Dann gehört zu *kommt* die Angabe Essen ja/nein, Pflicht beim Senden; bei *kommt nicht* gibt es keine, ein Wechsel auf *kommt nicht* löscht sie. Entfernt der Admin das Essen, sind die Angaben des Anlasses gelöscht; setzt er es später, sind bestehende Zusagen *offen*, bis das Mitglied sie bis zum Anmeldeschluss ergänzt | A-ANLASS-01 | umgesetzt |
| FR-62 | TCO Fantasy, Teilnahme und Sichtbarkeit (Entscheid Projektleiter): Jedes Mitglied mit Login tritt freiwillig für eine Saison bei, ohne Teamname; aussteigen während der Saison geht nicht. Eine Aufstellung wird nur für Stichtage übernommen, an denen die Person Mitglied war (nicht nach Austritt, Löschvormerkung oder Löschung); war es das nicht, hält der Lauf «keine Aufstellung» fest, auch über einen Wiedereintritt oder die Rücknahme der Vormerkung hinaus (die Lücke bleibt ohne Punkte); die Punkte abgeschlossener Runden bleiben (die Aufstellung ist am Stichtag festgeschrieben, auch bei Austritt am oder nach dem Stichtag). Alle Mitglieder sehen bis zum 31.12. nach der Saison die ganzen Ranglisten (Runde und Gesamt) mit Name, Rufname und Punkten, fremde Aufstellungen erst nach dem Stichtag der Runde; ab dem 1.1. nur die Top 10 der Endrangliste mit Punkten, jedes Mitglied dazu den eigenen Rang und die eigenen Aufstellungen. Gleichstand: mehr Captain-Punkte vorn, sonst gleicher Rang. Eine Runde gilt als *vorläufig*, bis alle Spielberichte der eigenen Begegnungen da sind (ohne Frist). Spielerin und Spieler der Runde sehen alle Mitglieder. Die Fantasy-Punkte der Interclub-Spieler sehen alle Mitglieder ohne Ende, wie die Einzelpartien. Teilnahmen, Aufstellungen und Punkte bleiben über die Saisons, bei der Löschung mit dem Namen | [Datenschutz](datenschutz.md#löschen), #103 | umgesetzt (Server: Teilnahme [#105](https://github.com/konstantinniedermann/tco-app/issues/105), Ranglisten und Sichtbarkeit [#106](https://github.com/konstantinniedermann/tco-app/issues/106); Seiten [#107](https://github.com/konstantinniedermann/tco-app/issues/107)) |
| FR-63 | CM-Verwaltung, «Zu erledigen» und «Nicht mehr dabei» (#110): Die Turnierseite zeigt in einer Karte, was in der CM-Anmeldung offen ist, je Punkt mit Sprung zur Zeile in der Kategorie: Wildcard-Anträge, Suchende im Doppel, offene Partner-Anfragen, fehlende Klassierung und Anmeldende, deren Mitgliedschaft nicht mehr aktiv ist; die Turnierliste nennt die Zahl. Nur bei Turnieren, die noch nicht vergangen sind. Jede Kategorie führt eine zugeklappte Liste «Nicht mehr dabei»: wer angemeldet war und zurückgezogen hat, mit Datum von Anmeldung und Rückzug und dem Vermerk «abgelehnt» bei einem abgelehnten Wildcard-Antrag. Grenzfall, bewusst hingenommen: Wer in Kategorie A zurückgezogen, sich dort wieder angemeldet hat und dann nach B verschoben wurde, steht in A weiter unter «Nicht mehr dabei» | A-ANMELDUNG-06, A-ANMELDUNG-10 | umgesetzt ([#110](https://github.com/konstantinniedermann/tco-app/issues/110)) |
| FR-64 | TCO Fantasy, Push (#108, Entscheid Projektleiter): nur zum Thema *Fantasy*, nur Push. Das Thema ist für alle Konten aus und geht beim ersten Beitritt zu TCO Fantasy an; ein abgestelltes Thema bleibt aus. *Rundenresultat* «Runde 3: 47.0 Punkte, Rang 12» (Rang der Runde) an alle aus der Rangliste der Runde, erst wenn alle Spielberichte der eigenen Begegnungen da sind (kein vorläufiger Push), nur solange der Stichtag der Runde höchstens 21 Tage zurückliegt; werden mehrere Runden zugleich fertig, nur die neueste; wird eine ältere Runde erst fertig, nachdem eine neuere gemeldet ist, kommt für sie kein Push. *Erinnerung* «Runde 3: Aufstellung bis Fr 13.03., 24 Uhr» am Vortag des Stichtags ab 18 Uhr (Zürich) an alle Teilnehmenden ohne eigene Aufstellung für die Runde, auch wenn die Vorrunde übernommen würde. Je Saison, Runde und Art höchstens ein Push pro Konto; wer das Thema erst nach dem Versand einschaltet, bekommt für diese Runde nichts | N-APP-02, [Entwurf](superpowers/specs/2026-12-09-fantasy-push-design.md) | umgesetzt ([#108](https://github.com/konstantinniedermann/tco-app/issues/108)) |

## Lebenszyklen

| Objekt | Zustände |
|--------|----------|
| Turnier | *in Vorbereitung* → *Anmeldung offen* ⇄ *Anmeldung geschlossen* (wieder öffnen nur vor dem Anmeldeschluss, FR-33; von selbst geschlossen nach dem Anmeldeschluss) → *läuft* → *abgeschlossen* (die zwei letzten geplant, noch ohne Issue; der Code kennt heute nur die ersten drei; FR-19 hängt am Turnierjahr, nicht an *abgeschlossen*) |
| Kategorie | *aktiv* → *abgesagt* (FR-35) |
| Partner-Anfrage | *offen* → *angenommen* (wird Anmeldung) / *abgelehnt* / *zurückgezogen* / *verfallen* (einer der beiden hat inzwischen einen Partner, Austritt oder Löschung, Kategorie abgesagt oder Art gewechselt, verschoben, vom CM-Admin gelöscht, Anmeldung des Suchenden zurückgezogen oder gelöscht, 1.1. nach dem Turnierjahr; FR-04, FR-10, FR-19, FR-35, FR-36, FR-46, FR-48); erledigte Anfragen werden sofort gelöscht |
| Gespräch | *offen* ⇄ *erledigt*: Nachricht des Mitglieds → *offen*, jeder CM-Admin setzt beides (FR-52); gelöscht nach FR-54 |
| Anmeldung | *bestätigt* (ohne Wildcard sofort) · *beantragt* → *bestätigt* / *abgelehnt* (mit Wildcard) · → *zurückgezogen*: durch das Mitglied bis zum Anmeldeschluss (FR-10), bei Austritt oder Löschvormerkung bis zum Datum des Anmeldeschlusses, auch nach vorzeitigem Schliessen von Hand (FR-04), durch den CM-Admin jederzeit (FR-46) |
| Aufstellung (Fantasy) | *offen* (bis zum Stichtag änderbar) → *fest* (FR-58; am Stichtag geschrieben, eine übernommene als Kopie mit «übernommen aus», ohne Mitgliedschaft am Stichtag als leere Zeile) |
| Resultat | *gemeldet* → *bestätigt* / *bestritten* → *bestätigt* (Entscheid des CM-Admins) |
| Lizenzantrag | *beantragt* → *exportiert* → *erledigt* · *beantragt* → *zurückgezogen* |
| Mitglied | *aktiv* → *ausgetreten* (inaktiv) → *gelöscht* nach der Frist (Austritt plus 1 Jahr), nur noch der Name · *ausgetreten* → *aktiv* bei Wiedereintritt · *aktiv* oder *ausgetreten* → *Löschung vorgemerkt* → *gelöscht* nach einer Woche; dazwischen rückgängig machbar, zurück in den Zustand davor (*aktiv*, oder *ausgetreten* mit dem alten Austrittsdatum) (FR-04) |

## Ausblick

Nicht Teil dieser Etappen, aber so angelegt, dass sie andocken
(N-ERWEITERBAR-01):

- **Weitere Anlässe** (Junioren-Training, weitere Turniere): *Anlass* gibt es schon (siehe oben,
  für alle Mitglieder, ohne Zielgruppe); Zielgruppen, Teilnehmerlisten und Mails kommen dazu. Das
  Turnier bleibt eigenständig.
- **Junioren-Funktionen** (Training, Turniere, Junioren-Leiter). Konten für Junioren gibt es
  schon ab der CM 2027, siehe oben.
- **Spielplan fürs Finalwochenende:** *Platz* und Termin am Spiel (A-SPIELPLAN).
- **Newsfeed, Lizenzliste als PDF, Registrierung:** eigene Objekte, keine Änderung an den
  bestehenden.
