# TCO Fantasy Interclub

Stand 06.12.2026, Projektleiter (PL) und Claude. Etappe *TCO Fantasy* mit #102–#108. Markiert sind
Entscheide des PL («PL») und Vorschläge von Claude («Vorschlag»), die der PL noch umstossen kann.

## Warum

Ein Spiel für die Mitglieder zur Interclub-Saison: Man stellt jede Runde aus echten
TCO-Interclub-Spielern eine Fantasy-Aufstellung zusammen, die echten Resultate geben Punkte, und es
gibt eine Rangliste. Ziele (PL):

1. **Mitglieder in die App holen.** Während der Saison öffnen auch Mitglieder MyTCO regelmässig,
   die selbst nicht spielen.
2. **Teams verbinden.** Man verfolgt nicht nur das eigene Team, sondern sechs von zehn.
3. **Spass für die Interclub-Spieler.** Eigene Punkte, sich gegenseitig necken, wer wen gewählt hat.

## Grundlage

**Wie Fantasy-Ligen funktionieren** (Recherche 06.12.2026): Man wählt einen Kader aus echten
Spielern, oft mit einem Budget, bei dem gute Spieler teuer sind. Vor jeder Runde gibt es eine
Stichzeit. Punkte kommen aus echten Resultaten, ein Captain zählt doppelt, zwischen den Runden
wechselt man aus, und private Ligen unter Freunden machen den Reiz aus. Beispiele sind Fantasy
Premier League und ATP Fantasy (8 Spieler, 100 Credits, Preise nach Weltrangliste). Fertige
Fantasy-Spiele für einen einzelnen Amateurverein gibt es nicht. Externe Plattformen kennen nur
Profis.

**Interclub des TCO, Saisons 2021–2026**, aus den Daten, die MyTCO schon holt (#81, ADR-011):

| | Aktive und Senioren (Wettbewerb `ic`) | Junioren (`jic`) |
|---|---|---|
| Teams 2026 | 10 | 7 |
| Runden | Rundennummer von Swiss Tennis. In Runde 1–4 spielen 8–10 TCO-Teams, in Runde 5 3–6 Teams, Runde 6 kommt selten vor (1 Team). Jedes Team spielt mindestens 4 Begegnungen, rund die Hälfte 5 | erst nach den Aktiven (2026: 31.5.–28.6.) |
| Daten | Gruppenspiele Anfang bis Mitte Mai, Auf- und Abstiegsspiele im Juni; die 65+ spielen dienstags, die anderen am Wochenende; verschobene Spiele liegen bis zu sechs Wochen später | |
| Spieler je Team und Saison | 6–11; Klassierung R1–R9, die meisten R6–R8 | 2–5 |
| Partien je Begegnung | 6 Einzel und 3 Doppel, bei Damen und 65+ 4 Einzel und 2 Doppel; dort spielt das Doppel oft jemand, der kein Einzel spielt | |

MyTCO hat jede Einzelpartie der TCO-Teams mit Spielern (Personennummer von Swiss Tennis, über die
Saisons stabil), Klassierung beider Seiten, Sätzen und w.o. (`ic_partie`, `ic_spieler`). Die
Punkte lassen sich also vollständig automatisch rechnen.

## Ziele

- Pro Saison ein Fantasy-Wettbewerb über die Interclub-Runden der Aktiven und Senioren.
- Punkte rechnet die App selbst aus den Spielberichten, ohne jede Handarbeit.
- Ein eigener Fantasy-Bereich, der klar anders aussieht als das offizielle MyTCO.

## Nicht-Ziele

- Keine Junioren-Teams (`jic`), weder ihre Spieler noch ihre Runden (PL). Junioren, die in einem Team
  der Aktiven oder Senioren (`ic`) spielen, sind wählbar wie alle anderen (PL).
- Kein Budget, kein Saisonkader, keine Transfers (PL: jede Runde neu wählen).
- Keine privaten Ligen unter Freunden in der ersten Fassung (Vorschlag: späterer Schritt).
- Kein Einsatz und kein Geld. Preise bestimmt der Verein, höchstens Ehrenpreise (Vorschlag).
- Keine Chat- oder Kommentarfunktion.
- Keine Handpflege der Spielerliste (PL, siehe Spielerliste).

## Anti-Ziele

- Fantasy-Punkte werden mit echten Resultaten verwechselt. Darum ein eigener Bereich mit eigenem
  Aussehen.
- Man findet aus Fantasy nicht mehr zurück ins offizielle MyTCO.
- Ein Spieler wird blossgestellt. Es gibt keine «Flop der Runde»-Liste, nur «Spieler der Runde»
  (Vorschlag).
- Das Spiel macht Arbeit für den Verein, etwa Ergebnisse eintragen oder Spielerlisten pflegen.

## Spielregeln

**Teilnahme.** Jedes Mitglied mit Login kann mitmachen, freiwillig, jeweils für eine Saison. Ohne
Teamnamen; in der Rangliste steht der Name (PL, #103). Aussteigen während der Saison geht nicht (PL).

**Wählbare Spieler (Spielerliste).** Wählbar sind TCO-Spieler der `ic`-Teams einer Saison, jeweils
für ein bestimmtes Team.
- **Vor Runde 1:** die Spieler, die in der Vorsaison für dieses Team gespielt haben. Zugeordnet
  wird über die Team-Nummer von Swiss Tennis, die über die Saisons gleich bleibt (PL).
- **Neue Spieler** kommen ab der Runde nach ihrem ersten Einsatz für das Team dazu (PL).
- **Aktive und Senioren** liegen in derselben Rundennummer; ein Spieler in zwei Teams bekommt in jedem Platz die Partien dieses Teams (Entwurf [Punkte](2026-12-07-fantasy-punkte-design.md)).
- **Geprüft (06.12.2026, #102):** Die Schnittstelle von Swiss Tennis liefert keine gemeldeten Spieler
  pro Team ([ADR-011](../../adr/adr-011-interclub-schnittstelle-swiss-tennis.md)). Es bleibt bei
  Vorsaison und laufender Ergänzung. In der Kalibrierung standen so 92 % der Einsätze einer Runde
  auf der Liste.
- **Ein Spieler in zwei Teams** (2026: zwei Spieler) ist für beide Teams wählbar. Für jedes Team
  zählen nur dessen Begegnungen (PL). Doppelt zählen kann er nie: Pro Interclub-Runde spielt ein
  Spieler nur in einem Team, als Ersatz hilft er höchstens in einer anderen Runde aus (PL). Wer ihn
  für beide Teams wählt, bekommt seine Punkte nur im Platz des Teams, in dem er gespielt hat; das
  wird so akzeptiert (PL).
- **Angezeigt** wird der Name wie bei Swiss Tennis und die letzte bekannte Klassierung.

**Runde.** Eine Fantasy-Runde ist eine Rundennummer von Swiss Tennis. Gruppenspiele und Auf- oder
Abstiegsspiele mit derselben Nummer bilden eine Runde (PL). Ein verschobenes Spiel zählt in
seiner Runde, auch wenn es Wochen später gespielt wird.
- **Warum die Teams unterschiedlich viele Runden haben (PL):** Teams in grösseren Gruppen spielen
  mehr Gruppenrunden und keine Auf- oder Abstiegsspiele. Teams in kleineren Gruppen spielen weniger
  Gruppenrunden, haben dafür aber sicher mindestens eine Auf- oder Abstiegsrunde.
- **Wie lange das Spiel läuft (PL):** bis zur letzten Runde, in der noch ein TCO-Team spielt, also
  auch durch die Runden 5 und 6, in denen nur noch wenige Teams spielen.

**Aufstellung (PL).**
- Pro Runde wählt man 6 verschiedene Teams und aus jedem Team 2 Spieler: Prio 1 und Prio 2, also
  12 Spieler.
- Wählbar sind nur Teams, die in dieser Runde spielen, und nur deren Spieler (PL).
- Spielen weniger als 6 Teams, wählt man alle, die noch spielen, und entsprechend weniger Spieler
  (PL).
- Pro Team zählt nur ein Platz. Prio 2 zählt nur, wo Prio 1 fehlt:

| Prio 1 spielt … | Es zählt |
|---|---|
| Einzel und Doppel | beides von Prio 1 (PL) |
| nur Einzel | Einzel von Prio 1 und Doppel von Prio 2 (PL) |
| nur Doppel | Doppel von Prio 1 und Einzel von Prio 2 (PL, umgekehrt zur Zeile darüber) |
| gar nicht | alles von Prio 2 (PL) |

Spielen Prio 1 und Prio 2 im selben Doppel, zählt das Doppel einmal; das folgt aus der Tabelle.

**Captain (PL).** Ein Team-Platz pro Runde ist Captain. Was in diesem Platz zählt, zählt doppelt,
auch wenn es von Prio 2 kommt (PL).

**Stichtag (PL).** Die Aufstellung schliesst am Ende des letzten freien Tages vor dem ersten Spiel
eines TCO-Teams in dieser Runde, um 24 Uhr Schweizer Zeit. Danach ist sie fest.
- **Folge:** Weil die 65+ dienstags spielen, schliesst die Runde dann am Montag. 2026 lag Runde 2
  damit einen Tag nach dem Ende von Runde 1.
- **Vergessen:** Wer nichts einträgt, spielt mit der Aufstellung der Vorrunde (PL). Ein Platz für ein
  Team, das in der neuen Runde nicht spielt, gibt 0 Punkte. Die erste Teilnahme braucht eine
  eigene Aufstellung (PL).
- **Fremde Aufstellungen** sieht man erst nach dem Stichtag (PL, #103: das gibt Stoff zum Necken,
  und niemand kopiert).

**Punkte (PL: Siege, Sätze und Games, gewichtet nach der Klassierung gegenüber dem Gegner; Einzel
zählt stärker als Doppel).** Festgelegt vom PL am 06.12.2026 nach der Kalibrierung (#102):

- **Grundpunkte je Partie:** Sieg +10, gewonnener Satz +3, gewonnenes Game +1. Verlorene Games
  kosten nichts (PL): Spielerpunkte sind nie negativ, weil alle Mitglieder sie sehen.
- **Match-Tiebreak** (eine Seite mit mindestens 10): zählt nur als gewonnener Satz (+3), ohne Games (PL, 07.12.2026).
- **Stufe der Klassierung:** R9 = 1 … R1 = 9, N4 = 10 … N1 = 13. Im Doppel gilt der Durchschnitt des
  Paars. Fehlt eine Klassierung, ist f = 1.
- **Gewicht:** je Stufe, die der Gegner stärker ist, × 1,15, je Stufe schwächer × 0,85 (seit 10.12.,
  vorher f = 1 + 0,15 × Unterschied), auf zwei Stellen gerundet, begrenzt auf 0,4–2,0; die Punkte
  werden mit f multipliziert. Gegen Stärkere bringt eine Partie also mehr.
- **Doppel:** zählt halb.
- **w.o. und Aufgabe:** Ein kampfloser Sieg gibt die halben Siegpunkte (+5) und keine Games, gewichtet und im Doppel
  halbiert wie jede Partie. Wer mitten
  in der Partie aufgibt, hat sie gespielt: Beide Seiten behalten gespielte Games und fertige Sätze,
  die andere Seite bekommt die fehlenden Sätze bis 2 und den ganzen Sieg (+10); ein angefangener
  3. Satz zählt als Match-Tiebreak ohne Games, ausser bei NLA-Teams (PL, 07.12.2026). Vorher entschiedene Partien
  ohne Spieler zählen für niemanden.

**Wertung.**
- **Ranglisten:** eine Rangliste der Runde und eine Gesamtrangliste (Summe aller Runden). Bei
  Gleichstand liegt vorne, wer mehr Captain-Punkte hat (FR-62), sonst gleicher Rang.
- **Spieler:** Jeder wählbare Spieler hat seine Fantasy-Punkte pro Runde, sichtbar für alle Mitglieder
  (PL). Dazu kommen «Spielerin der Runde» (beste Summe der Damen-Teams) und «Spieler der Runde», beide vereinsweit, bei Gleichstand alle (PL, 07.12.2026; Einzelheiten im Entwurf [Punkte](2026-12-07-fantasy-punkte-design.md)). Punkte mit einer Nachkommastelle.
- **Vorläufig:** Punkte erscheinen, sobald der Spielbericht da ist, über den stündlichen Abruf
  (ADR-011). Bis alle Begegnungen der Runde einen Bericht haben, gilt der Stand als vorläufig.

**Benachrichtigung (Vorschlag).** Pro Runde ein Push an die Teilnehmenden: «Runde 3: 147 Punkte,
Rang 12». Er geht, sobald alle Begegnungen der Runde einen Bericht haben, spätestens am Stichtag
der nächsten Runde mit «vorläufig». Dazu am Tag vor dem Stichtag eine Erinnerung an alle, die
noch nichts eingetragen haben. Nur Push, als neues Thema «Fantasy», das beim Einstieg angeht.
Umgesetzt mit #108 ohne vorläufigen Push: erst wenn die Runde fertig ist ([Entwurf Push](2026-12-09-fantasy-push-design.md)).

## Ansätze

| | Ansatz | Dafür | Dagegen |
|---|---|---|---|
| **A** | **In MyTCO, als eigener Bereich wie die Verwaltung (PL gewählt)** | holt Mitglieder in die App; Punkte vollautomatisch aus dem bestehenden Abruf; Push | eine ganze Etappe Aufwand |
| B | Probelauf ausserhalb mit Google-Formular und Tabelle | billig, prüft das Interesse | Handarbeit pro Runde, niemand kommt in die App |
| C | Externe Fantasy-Plattform | nichts zu bauen | kennt keine TCO-Spieler, alles von Hand erfassen, ausserhalb von MyTCO; früh verworfen |

## Der Fantasy-Bereich (Oberfläche)

PL: ein eigener Bereich wie die Verwaltung, mit eigenen Unterbereichen in den Reitern unten. Man
erkennt sofort, dass man nicht im offiziellen MyTCO ist. Von überall führt ein einfacher Weg zurück.

Vorschlag zur Umsetzung:

```
┌──────────────────────────────┐
│ ‹ MyTCO      TCO FANTASY     │  eigene Farbe, nicht TCO-Grün
├──────────────────────────────┤
│ Runde 3 · Stichtag Mo 24 Uhr │
│ Aufstellung                  │
│ 2L Herren 1  ★ A. (C)  R5    │
│              B. (Prio 2) R7  │
│ …                            │
├──────────────────────────────┤
│ Aufstellung│Rangliste│Spieler│Regeln │  eigene Reiter
└──────────────────────────────┘
```

- **Kopfleiste:** «TCO Fantasy» statt «MyTCO», in eigener Akzentfarbe.
- **Weg zurück:** links immer «‹ MyTCO» zur Startseite der App.
- **Reiter:** *Aufstellung* (Runde, Stichtag, 6 Teams mit Prio 1 und 2, Captain), *Rangliste*
  (Runde und Gesamt), *Spieler* (Punkte je Spieler und Runde, «Spieler der Runde»), *Regeln*
  (Punkte und Stichtag in Worten).
- **Einstieg:** eine Karte «TCO Fantasy» auf der Interclub-Seite der App. Ob es zusätzlich einen
  Eintrag auf der Startseite gibt, wird im Entwurf entschieden.
- **Reihenfolge:** Zuerst ein Design-Entwurf zum Vergleichen, dann ein neuer Rahmen «Fantasy» im
  [UI-Leitbild](../../ui-leitbild.md) (Farbe, Kopfleiste, Reiter), erst dann Code (Dauerregel in
  `CLAUDE.md`). Die Farbe kommt als Token ins Leitbild.

## Datenschutz

Über die Interclub-Spieler entstehen keine neuen Daten. Ihre Punkte sind aus den Einzelpartien
abgeleitet, die alle Mitglieder schon sehen. Neu sind Daten der Teilnehmenden. Festgelegt vom PL am
06.12.2026 (#103), verbindlich in [`docs/datenschutz.md`](../../datenschutz.md#tco-fantasy) und
FR-62:

- **Daten:** Teilnahme je Saison, Aufstellung je Runde, Punkte. Freiwillig, kein Teamname.
- **Wer sieht was:** Bis zum 31.12. nach der Saison sehen alle Mitglieder die ganzen Ranglisten mit
  Name und Punkten und fremde Aufstellungen nach dem Stichtag. Ab dem 1.1. sehen sie nur die Top 10
  der Endrangliste; jeder sieht seinen eigenen Rang und seine Aufstellungen. Die Fantasy-Punkte der
  Interclub-Spieler bleiben für alle sichtbar, wie die Einzelpartien.
- **Aufbewahrung:** Alles bleibt über die Saisons gespeichert, für den eigenen Rückblick und spätere
  Auswertungen wie eine ewige Rangliste (sichtbar erst nach neuem Entscheid).
- **Austritt mitten in der Saison:** Die Person bleibt mit ihren bisherigen Punkten in der
  Rangliste; ihre Aufstellung wird nicht weiter übernommen.
- **Löschen:** Wie bei der CM bleibt der Name bei Aufstellungen und Punkten.
- **Auskunft (DS-07):** enthält Teilnahmen, Aufstellungen und Punkte.
- **Interclub-Spieler:** Ausblenden auf Wunsch gibt es nicht.

## Technik

Die Bauregeln aus `CLAUDE.md` gelten. Für den Bau heisst das vor allem:

- **Seiten:** unter einer eigenen Route wie `src/routes/fantasy/` mit eigenem Layout (Rahmen und
  Reiter), vergleichbar mit `src/routes/verwaltung/+layout.svelte`. Abrufe über die Abruf-Module von
  `src/lib/fantasy/`.
- **Schnittstellen:** mit Login, in der Liste der Mitglieder-Schnittstellen
  (`tests/hilfen/mitglieder-listen.ts`). Die Rechte prüft der Server, auch den Stichtag: Nach dem
  Stichtag weist er jede Änderung ab.
- **Fachfunktionen** bekommen Datenbank und Zeit (`jetzt`) hineingereicht und rechnen die Punkte aus
  `ic_partie` und `ic_spieler`. Die Spieler werden über die Personennummer von Swiss Tennis (`st_id`)
  zugeordnet.
- **Rechnen:** nach jedem Interclub-Abruf im selben Takt des Zeitgebers (ADR-008) oder beim Anzeigen.
  Das entscheidet, wer baut.
- **Einschalten (Vorschlag):** Fantasy läuft für eine Saison automatisch, sobald ihre `ic`-Teams
  geladen sind. Ob es überhaupt läuft, steuert ein Schalter beim Ausliefern, wie `IC_ABRUF`. Es gibt
  keine Einstellung in der Verwaltung.
- **Daten:** Neue Tabellen nur über neue Migrationen.
- **Bekannte Grenze:** Einen schon gespeicherten Spielbericht holt MyTCO nicht neu (ADR-011).
  Korrigiert Swiss Tennis ihn später, bleiben die Fantasy-Punkte beim alten Stand.

## Kalibrierung vor dem Bau

Ein Wegwerf-Skript im Scratchpad rechnete die Punkte für alle TCO-Spieler 2021–2026, zuerst mit
Platzhalterzahlen, dann mit vier anderen Zahlensätzen. Die Auswertung geht nach Klassierung und Team, ohne Namen. Daran sieht man:
- ob nur hoch Klassierte vorne liegen;
- ob Doppel- und Senioren-Spieler eine Chance haben;
- wie weit die Punkte pro Runde streuen.

Der PL legt danach die Zahlen fest. Kein echter Name gelangt in Repo, Screenshots oder Issues
(DS-08).

**Ergebnis (06.12.2026, #102).** Gerechnet über 1459 Einsätze 2021–2026 und Aufstellungen in 20 Runden
2022–2025. Lokal hat 2026 erfundene Personennummern, darum fehlt diese Saison bei den Aufstellungen.
Verglichen wurden fünf Zahlensätze. Die Werte unten gelten für die festgelegten Zahlen:

| Frage | Ergebnis |
|---|---|
| Liegen nur hoch Klassierte vorne? | Nein. Mittel je Einsatz: R1–R5 rund 22, R6 22, R7 20, R8 16, R9 11. In den Top 10 der sechs Saisons belegen R1–R5 mit Gewicht 24 von 60 Plätzen, ohne Gewicht wären es 34. |
| Haben Doppel- und Senioren-Spieler eine Chance? | Ein reiner Doppel-Einsatz bringt etwa ein Drittel eines Einsatzes mit Einzel und Doppel. Das Doppel bringt ein Drittel aller Punkte. «Spieler der Runde» kamen aus allen Team-Arten. |
| Wie weit streuen die Punkte? | Eine zufällige Aufstellung holte pro Saison rund 520–680 Punkte, eine Wahl nach den bisherigen Punkten 520–930 und die beste Wahl im Nachhinein rund 1300–1400. Wissen lohnt sich, trotzdem bleibt das Ergebnis offen. |
| Spielt Prio 2 eine Rolle? | Ja. Prio 1 fehlte in jeder sechsten Runde, in jeder fünften spielte er nur Einzel oder nur Doppel. |
| Was bringt der Captain? | Rund 15 % der Rundenpunkte. |
| Wie oft spielen weniger als 6 Teams? | In 2 von 20 Runden. |

Verworfen wurden ein stärkeres Gewicht (0,25: Die Klassierung spielt für die Wahl kaum mehr eine
Rolle), kein Gewicht (die hoch Klassierten dominieren), Doppel × 0,75 und der Abzug für verlorene
Games (jeder sechste Einsatz im Minus, bis −10, für alle sichtbar).

## Zeitpunkt

Eigene Etappe *TCO Fantasy* ohne festen Termin. Die Interclub-Saison 2027 beginnt Anfang Mai (die 65+
schon Ende April). Bis dahin
laufen die Etappen *Mitglieder-Login* (28.02.) und *CM-Anmeldung* (15.04.), während der Saison
*CM-Betrieb* (bis 01.06.). Start zur Saison 2027 nur, wenn die CM-Etappen es zulassen, sonst 2028.
Das entscheidet der PL. Fantasy baut auf dem Interclub-Abruf der Etappe *Interclub* auf (#81).

## Offen

| Punkt | Wer |
|---|---|
| Preise und ob der Vorstand das Spiel ankündigt | PL mit dem Vorstand |
| Saison 2027 oder 2028 | PL |
| Aussehen des Bereichs | PL im Design-Entwurf |
