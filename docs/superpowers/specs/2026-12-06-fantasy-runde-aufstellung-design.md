# TCO Fantasy – Runden, Stichtag und Aufstellung speichern (#105)

Stand 06.12.2026, Projektleiter (PL) und Claude. Baut auf dem
[Gesamtentwurf](2026-12-06-tco-fantasy-interclub-design.md) und FR-57 bis FR-62 auf; was dort
steht, gilt und wird hier nicht wiederholt. Markiert: Entscheide des PL («PL»), Entscheide von
Claude beim Entwurf («Claude»).

## Warum

#105 ist der Server-Kern des Spiels: Er weiss, welche Runde offen ist und bis wann, welche Teams
und Spieler wählbar sind, und er speichert Teilnahme und Aufstellung. Auf ihm bauen die Punkte
(#106), der Fantasy-Bereich (#107) und der Push (#108) auf. Ohne Oberfläche: Nachweis über Tests
gegen die echte Datenbank.

## Ziele

- Offene Runde und Stichtag aus dem gespeicherten Spielplan ableiten (FR-58).
- Wählbare Teams und Spieler je Runde liefern (FR-57), mit einer Handliste für neue Teams (PL).
- Teilnahme und Aufstellung speichern, prüfen und nach dem Stichtag abweisen (FR-59, FR-62).
- Die gültige Aufstellung einer Runde liefern, auch die aus der Vorrunde übernommene (FR-58).

## Nicht-Ziele

- Keine Punkte, keine Ranglisten, keine fremden Aufstellungen (#106).
- Keine Seiten, kein Layout, keine Abruf-Module der Oberfläche (#104, #107).
- Kein Push, keine Erinnerung (#108).
- Keine Einstellung in der Verwaltung.

## Anti-Ziele

- Eine Runde geht nach dem Stichtag wieder auf, nachdem schon gespielt wurde.
- Die Oberfläche bekommt Personennummern von Swiss Tennis zu sehen (Datenschutz: «Rangliste- und
  Personennummer zeigt MyTCO nicht»).
- Der Fantasy-Code verändert den Interclub-Abruf oder dessen Tabellen.

## Ansätze

| | Ansatz | Dafür | Dagegen |
|---|---|---|---|
| **A** | **Alles beim Abfragen ausrechnen (PL gewählt)**: gespeichert wird nur, was Menschen tun (Teilnahme, Aufstellung, Handliste); Runde, Stichtag und übernommene Aufstellung rechnet der Server bei jeder Anfrage aus den Interclub-Tabellen | kein Zeitgeber, nichts kann verpasst werden, wenig Teile, wie die Interclub-Ansicht | #106 muss die übernommene Aufstellung ebenfalls ableiten (gleiche Funktion) |
| B | Beim Stichtag festschreiben: der Zeitgeber hält den Stichtag fest und kopiert fehlende Aufstellungen | #106 liest feste Zeilen | mehr Teile; fällt der Server zur Stichtagszeit aus, fehlen Kopien |
| C | Tabelle «Fantasy-Runde» nach jedem Abruf pflegen | übersichtlich | doppelte Daten, die bei verschobenen Spielen auseinanderlaufen |

## Entscheide

### Saison und Schalter

- **Schalter** `FANTASY=an` in den Einstellungen, wie `IC_ABRUF` (PL im Gesamtentwurf). Ohne ihn
  antworten alle Fantasy-Schnittstellen 404, als gäbe es sie nicht (Claude). Lokal in
  `.env.example` an, damit Entwicklung und E2E ihn haben; Test an, Live aus bis zum Entscheid des
  PL (Claude).
- **Fantasy-Saison** ist die neueste Saison mit Teams im Wettbewerb `ic` (Claude). Sie läuft,
  sobald diese Teams geladen sind; vorher gibt es keine Fantasy-Saison.

### Runde und Stichtag (FR-58)

- **Spiele einer Runde:** die *eigenen* Begegnungen der `ic`-Teams der Fantasy-Saison mit dieser
  Rundennummer, aus `ic_begegnung` und `ic_entscheid`. Gruppen- und Auf- oder Abstiegsspiele
  derselben Nummer bilden eine Runde (PL). Eigen nach der Regel der Interclub-Ansicht
  (`src/lib/server/interclub/ansicht.ts`): in der Gruppe ist `heim` oder `gast` gleich dem
  Teamnamen, bei Auf- und Abstieg `heimId` oder `gastId` gleich der Team-Nummer. `ic_begegnung`
  enthält den ganzen Spielplan der Gruppe, auch Spiele anderer Vereine (2025: 15 Zeilen, davon 5
  eigene); ohne diesen Filter wären Stichtag und wählbare Teams falsch (Claude, nach Prüfung der
  lokalen Daten). Ein Team «spielt in Runde *N*», wenn es dort eine eigene Begegnung hat.
- **Stichtag** = Beginn (00:00 Schweizer Zeit) des Tages des frühesten Spiels der Runde, also
  «24 Uhr am Vortag» (Claude, Auslegung von «letzter freier Tag vor dem ersten Spiel»: der Vortag
  des ersten Spiels der Runde ist immer frei von Spielen dieser Runde; Spiele früherer Runden, auch
  verschobene, zählen nicht). Beispiel 2025: Runde 2 begann Sa 10.5., Stichtag Fr 9.5. 24 Uhr;
  ein verschobenes Spiel der Runde 1 am 18.5. ändert daran nichts. Hilfe:
  `beginnDesTagesInZuerich` aus `src/lib/server/datum.ts`.
- **Offene Runde** = die kleinste Rundennummer der Fantasy-Saison, deren Stichtag nach `jetzt`
  liegt. Gibt es keine, ist die Saison vorbei (oder die nächste Runde, z. B. Auf- und Abstieg, steht
  noch nicht im Spielplan).
- **Bleibt zu (Anti-Ziel):** Weil der Stichtag am frühesten Spiel hängt, bleibt eine Runde zu,
  sobald eines ihrer Spiele heute oder früher datiert ist. Wieder aufgehen kann sie nur, wenn
  *jedes* Spiel der Runde nach dem Stichtag in die Zukunft verschoben wird, bevor eines gespielt
  ist; dann ist nichts gespielt und nichts verloren. Das wird hingenommen; kein gespeicherter
  Stichtag (Claude, verfeinert gegenüber der Rückfrage im Gespräch, wo ein Datum pro Runde als
  Absicherung genannt war: es ist nicht nötig).
- **Geändert** werden kann nur die Aufstellung der offenen Runde. Spätere Runden nicht, weil ihre
  Teams und Spieler erst nach der offenen Runde feststehen (Claude).

### Wählbare Teams und Spieler (FR-57)

Für Runde *N* der Saison *S* und ein Team *T* (Wettbewerb `ic`, spielt in Runde *N*) sind wählbar,
über die Personennummer (`st_id`):

1. TCO-Spieler, die in *S − 1* für dieselbe Team-Nummer gespielt haben (`ic_spieler`, Seite `tco`);
2. TCO-Spieler, die in *S* für *T* in einer Runde kleiner als *N* gespielt haben (Rundennummer
   über `ic_begegnung` bzw. `ic_entscheid` derselben Begegnung);
3. die **Handliste** für *S* und *T* (PL, siehe unten).

- **Team wählbar** nur mit mindestens 2 wählbaren Spielern (Claude, folgt aus Prio 1 und Prio 2).
- **Angezeigt** je Spieler: Name und letzte bekannte Klassierung (neuester Eintrag in
  `ic_spieler` über alle Saisons), sortiert nach Klassierung, dann Name (Claude).
- **Spieler-Schlüssel:** Die Oberfläche bekommt nie die Personennummer, sondern einen
  Spieler-Schlüssel (Datenschutz). Eine Tabelle `fantasy_spieler` (laufende Nummer, `st_id`
  eindeutig) gibt jedem Spieler einmal einen Schlüssel, über die Saisons stabil, damit #106 auch die
  Punkte je Spieler darüber zeigen kann. Fehlende Einträge legt die Funktion an, die die Spielerliste
  baut (`on conflict do nothing`) (Claude).

### Handliste für neue Teams (PL)

- Ein neues Team (Team-Nummer ohne Vorsaison) hat vor Runde 1 keine wählbaren Spieler. Der PL legt
  sie per Befehl fest; danach kommen weitere wie bei allen Teams nach dem ersten Einsatz dazu (PL).
- **Befehl** (Skript unter `scripts/`, `make`-Ziel, lokal und per stdin im App-Container auf Test
  und Live wie andere Betriebsskripte): zeigt die Teams der Fantasy-Saison ohne Vorsaison und die
  TCO-Spieler, die schon Interclub gespielt haben (Name, letzte Klassierung, Team und Saison des
  letzten Einsatzes), und setzt die Liste eines Teams (ersetzt sie ganz). Nur Spieler mit
  bekannter Personennummer, keine Eingabe von Hand (PL).
- Tabelle `fantasy_vorgabe` (Saison, Team-Nummer, `st_id`). Erlaubt ist sie für jedes Team, gedacht
  für neue (Claude: eine Sperre auf «nur neue Teams» bringt nichts).
- **Datenschutz:** Die Handliste ordnet bekannte Interclub-Spieler einem Team zu; neue Angaben über
  Personen entstehen nicht. Der Abschnitt [TCO Fantasy](../../datenschutz.md#tco-fantasy) bekommt
  einen Satz dazu; FR-57 ebenso.

### Teilnahme (FR-62)

- Mitmachen ist ein eigener Schritt (`POST`), damit die Oberfläche vorher zeigen kann, dass der Name
  in der Rangliste steht und Aussteigen nicht geht (Claude). Jedes aktive Mitglied mit Sitzung;
  zweimal mitmachen ist kein Fehler (gleiches Ergebnis).
- Mitmachen geht, solange die Saison eine offene Runde hat, auch mitten in der Saison (Claude).
- Tabelle `fantasy_teilnahme` (Mitglied, Saison, seit), eindeutig je Mitglied und Saison.

### Aufstellung (FR-59)

- **Speichern** ersetzt die ganze Aufstellung der offenen Runde (`PUT`). Gültig ist sie nur, wenn:
  Teilnahme besteht; Plätze = min(6, Zahl der wählbaren Teams der Runde); verschiedene Teams, jedes
  wählbar in der Runde; je Platz Prio 1 und Prio 2 verschieden und beide für dieses Team wählbar;
  genau ein Captain. Nach dem Stichtag: abgewiesen mit eigenem Fehlerwort.
- Tabellen `fantasy_aufstellung` (Teilnahme, Runde, gespeichert am; eindeutig je Teilnahme und Runde)
  und `fantasy_platz` (Aufstellung, Team-Nummer, Prio 1 und Prio 2 als `st_id`, Captain), wie im
  Fachmodell.
- **Gültige Aufstellung** einer Runde *N* (eine Fachfunktion, die #106 mitbenutzt): die eigene von
  *N*; sonst die jüngste eigene mit Runde kleiner *N*, aber nur, solange das Mitglied den Status
  *aktiv* hat und `austritt_am` leer oder nicht vor dem Stichtag von *N* liegt; sonst keine. Die
  eigene Aufstellung der Runde gilt immer. Die Punkte abgeschlossener Runden schützen die
  Ranglisten (gespeichert mit #106). Herkunft *eigene* / *Vorrunde* geht mit.
  Plätze für Teams, die in *N* nicht spielen, bleiben drin (0 Punkte in #106).

### Schnittstellen (Liste der Mitglieder)

Ein neues Modul `src/lib/server/fantasy/` mit Fachfunktionen (Datenbank und `jetzt` hereingereicht,
Ergebnis-Wort zurück) und einer Schnittstellen-Datei; neue Liste in
`tests/hilfen/mitglieder-listen.ts`. Fehlerwörter in `src/lib/fehler.ts`.

| Schnittstelle | Zweck |
|---|---|
| `GET /api/fantasy` | Saison, offene Runde mit Stichtag (oder keine), ob ich mitmache, meine gültige Aufstellung der offenen Runde mit Herkunft, wählbare Teams mit Spielern (Schlüssel, Name, Klassierung) |
| `POST /api/fantasy/teilnahme` | mitmachen |
| `PUT /api/fantasy/aufstellung` | Aufstellung der offenen Runde speichern (JSON: Plätze mit Team, Prio 1, Prio 2 als Schlüssel, Captain) |

## Tests (gegen die echte Datenbank)

Stichtag je Runde (Wochenende, 65+ am Dienstag → Montag 24 Uhr, verschobenes Spiel früherer Runde
zählt nicht, Auf- und Abstieg in derselben Runde); offene Runde und Saison vorbei; wählbare Spieler
(Vorsaison, neu ab der Folgerunde, Handliste, Team mit weniger als 2 nicht wählbar, Junior-Team nie);
Abweisung nach dem Stichtag; ungültige Aufstellungen (doppeltes Team, gleicher Spieler zweimal,
nicht wählbar, kein oder zwei Captains, falsche Zahl Plätze); weniger als 6 Teams; Übernahme aus der
Vorrunde, nicht nach Austritt, keine vor der ersten eigenen; Spiele anderer Vereine in der Gruppe
zählen nicht; Auskunft mit Teilnahme und Aufstellung; Schalter aus → 404; keine Personennummer in
einer Antwort. Personen in Tests erfunden (DS-08).

### Auskunft (DS-07)

Die Auskunft enthält von TCO Fantasy Teilnahmen und Aufstellungen aller Saisons, auch eine
Aufstellung vor ihrem Stichtag (verbindlich in `docs/datenschutz.md`). Weil #105 diese Daten als
erstes speichert, kommt die Auskunft in #105 dazu (`src/lib/server/admin/auskunft.ts` mit Test);
Punkte und Rang ergänzt #106 (Claude).

### Lokale Daten und Test

#105 hat keine Oberfläche; der Nachweis läuft über Tests auf eigener Datenbank. Lokal und auf Test
ist die neueste Saison 2026 vorbei, es gibt also keine offene Runde, und lokal hat 2026 erfundene
Personennummern. Eine Beispiel-Saison mit
offener Runde zum Ausprobieren baut #107, das sie für die Seiten braucht; #105 ändert den Seed nicht
(Übergabe an #107).

## Doku im selben Branch

Fachmodell (Tabellen, FR-57 Handliste, Status), Datenschutz (Handliste, Spieler-Schlüssel),
`docs/versionen.md` «Unveröffentlicht», Einstellungen (`FANTASY`) wo `IC_ABRUF` beschrieben ist,
neue Migration.

## Dem Bau überlassen

Namen von Funktionen und Feldern, Form der JSON-Antwort im Einzelnen, Aufteilung in Dateien,
Name des `make`-Ziels, ob der Befehl interaktiv fragt oder Argumente nimmt.

## Abweichungen beim Bau

- **POST statt PUT** beim Speichern der Aufstellung: Das Projekt kennt nur GET und POST.
- **Fehlerwörter:** `passt-nicht` und neu `nicht-dabei` (Teilnahme fehlt) in `src/lib/fehler.ts`.
- **Schalter:** `FANTASY` ist auf Test bis #107 aus; Live bleibt aus.
- **Übernahme:** nur für aktive Mitglieder (siehe «Gültige Aufstellung»), nicht nur nach dem
  Austrittsdatum; entschieden vom Projektleiter, weil `austritt_am` bei der Löschung direkt aus
  *aktiv* leer ist und bei der endgültigen Löschung geleert wird.
- **Lokale Beispiel-Saison:** liegt bei #107, das sie für die Seiten braucht; #105 ändert den Seed
  nicht.
