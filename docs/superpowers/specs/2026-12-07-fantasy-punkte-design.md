# TCO Fantasy – Punkte rechnen, Ranglisten und Spieler der Runde (#106)

Stand 07.12.2026, Projektleiter (PL) und Claude. Baut auf dem
[Gesamtentwurf](2026-12-06-tco-fantasy-interclub-design.md), dem
[Entwurf von #105](2026-12-06-fantasy-runde-aufstellung-design.md) und FR-57 bis FR-62 auf; was dort
steht, gilt und wird hier nicht wiederholt. Markiert: Entscheide des PL («PL»), Entscheide von
Claude beim Entwurf («Claude»).

## Warum

Die Punkte sind der Kern des Spiels: Aus den echten Einzelpartien entstehen Punkte je Spieler, daraus
die Punkte jeder Aufstellung und die Ranglisten. Ohne sie gibt es nichts anzuzeigen (#107) und nichts
zu melden (#108). Ohne Oberfläche: Nachweis über Tests gegen die echte Datenbank.

## Ziele

- Punkte je Partie nach FR-60, mit den Präzisierungen unten (PL, 07.12.).
- Punkte je Platz nach der Prio-Regel und dem Captain (FR-59), je Teilnahme und Runde.
- Rangliste je Runde und Gesamtrangliste (PL), Punkte je Spieler und Runde, «Spieler der Runde» und
  «Spielerin der Runde» (PL).
- Eine Runde ist *vorläufig*, solange Spiele fehlen; nachgetragene Berichte zählen, sobald sie da
  sind (PL).
- Ein Austritt oder eine Löschung ändert keine vergangene Rangliste (PL, #105).
- Schnittstellen für #107 mit der Sichtbarkeit nach FR-62; Punkte und Rang in der Auskunft (DS-07).

## Nicht-Ziele

- Keine Seiten, kein Layout, keine Abruf-Module der Oberfläche (#104, #107).
- Kein Push (#108).
- Keine älteren Fantasy-Saisons in den Schnittstellen: Sie zeigen nur die Fantasy-Saison (neueste
  Saison mit `ic`-Teams). Rückblick und ewige Rangliste brauchen einen neuen Entscheid (Datenschutz).
- Kein «Spieler des Teams» (siehe Mögliche Erweiterung).

## Anti-Ziele

- Punkte eines Spielers werden negativ oder hängen an etwas anderem als seinen Partien.
- Eine Rangliste ändert sich, weil jemand austritt oder gelöscht wird.
- Ein Bericht, der nach Tagen oder Wochen kommt (verschobenes Spiel), zählt nicht mehr.
- Die Oberfläche bekommt Personennummern von Swiss Tennis oder fremde Aufstellungen vor dem Stichtag.

## Ansätze

**Wann gerechnet wird:**

| | Ansatz | Dafür | Dagegen |
|---|---|---|---|
| **A** | **Beim Anzeigen rechnen (Claude)**: jede Anfrage rechnet aus `ic_partie`, `ic_spieler` und den Aufstellungen | ein nachgetragener Bericht zählt sofort; läuft lokal und in E2E ohne Interclub-Abruf (dort aus, DS-08); wenige Teile | jede Anfrage rechnet (bei einem Verein: einige Dutzend Teilnahmen × höchstens 6 Runden × rund 60 Partien, unkritisch) |
| B | Im Takt des Interclub-Abrufs rechnen und speichern | Lesen ist billig | lokal und in E2E gibt es keinen Abruf, also keine Punkte; doppelte Daten |

**Wie eine Runde eingefroren wird (PL gewählt: festschreiben am Stichtag):**

| | Ansatz | Dafür | Dagegen |
|---|---|---|---|
| **A** | **Aufstellung am Stichtag festschreiben (PL)**: ein Takt speichert nach dem Stichtag jede übernommene Aufstellung als eigene Zeile; die Punkte rechnet der Server immer neu aus festen Aufstellungen | Austritt ändert nichts mehr, auch nicht in einer laufenden Runde; ein spätes Auf- oder Abstiegsspiel und ein verschobenes Spiel zählen noch | braucht einen Takt |
| B | Punkte speichern, sobald die Runde fertig ist (so stand es im Issue) | kein Neurechnen | Austritt zwischen Stichtag und Rundenende kostet die übernommene Aufstellung; ein Spiel, das erst danach im Spielplan erscheint, zählt nicht mehr (Auf- und Abstiegsspiele tragen die Nummer der letzten Gruppenrunde, liegen aber bis eine Woche später) |
| C | Beides | am sichersten | doppelt so viele Teile |

Der PL hat A gewählt. Der Grund für das Einfrieren (Übernahme gilt nur für aktive Mitglieder) ist
damit erfüllt, ohne Punkte zu speichern.

## Entscheide

### Punkte je Partie (FR-60, präzisiert vom PL am 07.12.)

Für jede Seite einer Partie (TCO-Spieler bzw. TCO-Paar):

- **Grundpunkte:** Sieg +10, gewonnener Satz +3, gewonnenes Game +1, kein Abzug.
- **Match-Tiebreak:** Ein Satz, in dem eine Seite 10 oder mehr hat, ist ein Match-Tiebreak (Claude:
  ein normaler Satz endet spätestens 7:6). Er bringt nur den Satz (+3), **keine Game-Punkte** (PL;
  FR-60 sagte bisher «und 1 Game» und wird angepasst).
- **Sieg ohne Aufgabe:** wer mehr Sätze gewonnen hat (wie `partieErgebnis` in der Interclub-Ansicht).
- **w.o.** (Aufgabe ohne gespielten Satz): Der Sieger bekommt +5, keine Games, keine Sätze; der
  Verlierer 0. Gewichtet und im Doppel halbiert wie jede Partie.
- **Wer aufgegeben hat** steht in `ic_partie.aufgabe`. Der Import las den w.o.-Vermerk von Swiss
  Tennis bis 07.12.2026 verkehrt herum (`wo: 1` steht beim Sieger); korrigiert mit
  `fix/wo-richtung` samt Migration der gespeicherten Partien, vor diesem Issue (PL). Swiss Tennis
  gibt dem Sieger einer Aufgabe ebenfalls die fehlenden Sätze.
- **Aufgabe mitten in der Partie** (PL: «ganzer Sieg»):
  - Ein Satz ist *fertig*, wenn er nach den Regeln zu Ende war: ein normaler Satz mit 6 und
    mindestens 2 Games Vorsprung oder 7:5 bzw. 7:6; ein Match-Tiebreak mit 10 oder mehr und
    mindestens 2 Vorsprung (Claude).
  - **Beide Seiten** bekommen die Games aller gespielten Sätze, auch des angefangenen, ausser in einem
    Match-Tiebreak (dort keine Games, wie oben). Und je +3 für jeden fertigen Satz, den sie gewonnen
    haben. Ein **angefangener dritter Satz** gilt als Match-Tiebreak (keine Games), ausser in einem
    Team mit «NLA» in der Liga (PL). Ein gespielter dritter Satz bei einer Aufgabe gilt immer als
    angefangen: Ein fertiger dritter Satz hätte die Partie beendet. Die Daten 2021–2026 zeigen im
    Einzel meist volle dritte Sätze (223 von 227) und im Doppel immer Match-Tiebreaks; der PL hat die
    einfache Regel gewählt.
  - **Wer nicht aufgibt**, bekommt zusätzlich die Sätze, die ihm zum Sieg fehlen (bis 2 gewonnene
    Sätze, je +3), und den Sieg (+10). Beispiel: Gegner gibt bei 6:3, 2:1 auf → TCO-Spieler 2 Sätze
    (+6), Sieg (+10), Games 6 + 2 = 8, Grundpunkte 24. Der Gegner bekäme 3 + 1 = 4.
  - **Wer aufgibt**, bekommt nur seine Games und seine fertig gewonnenen Sätze, keinen Sieg.
- **Gewicht** (PL am 10.12., ersetzt f = 1 + 0,15 × Unterschied): je Stufe, die der Gegner stärker ist,
  × 1,15, je Stufe schwächer × 0,85, also f = 1,15^d bzw. 0,85^−d mit d = Stufe des Gegners − eigene
  Stufe; auf zwei Stellen gerundet, begrenzt auf 0,4–2,0. Stufe R9 = 1 …
  R1 = 9, N4 = 10 … N1 = 13. Im Doppel der Durchschnitt jedes Paars. Fehlt eine Klassierung (auch nur
  eine der vier im Doppel) oder fehlt der Gegner (w.o. ohne Gegnerspieler), ist f = 1 (Claude).
- **Klassierung zum Zeitpunkt des Spiels (PL):** gilt die in `ic_spieler` gespeicherte. Swiss Tennis
  aktualisiert die Klassierungen Anfang April und Anfang Oktober und zeigt dann auch alte Partien mit
  der neuen; MyTCO speichert jeden Bericht einmal kurz nach dem Spiel und holt ihn nicht neu
  (ADR-011); so bleibt die Klassierung beim Spiel erhalten. Die lokalen Daten 2021–2026 zeigen über
  die Saisons verschiedene Klassierungen (78 von 134 Spielern); ob Swiss Tennis alte Berichte
  rückwirkend ändert, belegen sie nicht, weil alle Spiele einer Saison zwischen April und Oktober
  liegen. Grenze: Wird eine Saison nach Anfang Oktober neu eingelesen (z. B. Test neu aufgesetzt),
  können die nachgeführten Klassierungen hineinkommen. Die Spielerliste zeigt weiter die letzte
  bekannte Klassierung (#105).
- **Doppel** zählt halb: Grundpunkte × f × 0,5.
- **Genauigkeit (PL):** Punkte haben eine Nachkommastelle. Jede Partie wird auf eine Nachkommastelle
  gerundet (kaufmännisch); alles Weitere sind Summen davon, gerechnet in Zehnteln als ganze Zahlen,
  damit sich nichts verschiebt (Claude). Nachkommastellen entstehen aus dem Gewicht (23 × 1,15 =
  26,45) und dem halben Doppel.
- **Ohne Spieler:** Vorher entschiedene Partien stehen nicht in `ic_partie`; ein w.o. des TCO ohne
  eingetragenen Spieler hat keine TCO-Spieler. Beides gibt niemandem Punkte.

### Punkte je Spieler und Runde

- Ein Spieler (Personennummer) bekommt in Runde *N* die Summe seiner Partien in allen eigenen
  Begegnungen der `ic`-Teams der Fantasy-Saison mit Rundennummer *N* (Gruppe und Auf- oder Abstieg,
  wie `ladeRunden`). Einzel und Doppel getrennt geführt, weil die Prio-Regel sie trennt.
- Ein Spieler in zwei Teams: Die Punkte gehören zum Team, für das er gespielt hat (FR-57). Innerhalb
  einer Meisterschaft verbietet Swiss Tennis zwei Teams in einer Runde (PL). Aktive und Senioren sind
  aber getrennte Meisterschaften, und Fantasy legt ihre Runden über die Nummer zusammen: 2024 spielte
  eine Spielerin am 9.6. das Gruppenspiel Runde 5 der Aktiven und am 16.6. das Aufstiegsspiel
  Runde 5 der Senioren (30+). Wer sie für beide Teams wählt, bekommt in
  jedem Platz die Partien dieses Teams; das wird hingenommen (Claude, im Sinn des PL-Entscheids zu
  FR-57). In der Spielerliste sind ihre Rundenpunkte die Summe beider Teams.

### Punkte je Platz, Teilnahme und Runde (FR-59)

Für einen Platz (Team *T*, Prio 1 *A*, Prio 2 *B*) in Runde *N* zählen nur Partien von *T* in *N*:

- Einzel: die Einzelpunkte von *A*, wenn *A* ein Einzel für *T* gespielt hat, sonst die von *B*.
- Doppel: die Doppelpunkte von *A*, wenn *A* ein Doppel für *T* gespielt hat, sonst die von *B*.
- «Gespielt» heisst: steht als TCO-Spieler in einer Partie dieser Art (auch bei einer Niederlage
  durch w.o. mit eingetragenem Spieler) (Claude).
- Spielen *A* und *B* im selben Doppel, zählt es einmal (folgt aus der Regel).
- Captain: Was im Platz zählt, zählt doppelt. **Captain-Punkte** = die Punkte des Captain-Platzes
  vor dem Verdoppeln (Claude; für die Reihenfolge bei Gleichstand gleichwertig).
- Ein Platz für ein Team, das in *N* nicht spielt, gibt 0.
- Rundenpunkte einer Teilnahme = Summe der Plätze; ohne gültige Aufstellung keine Punkte in dieser
  Runde (wer dann in welcher Rangliste steht: siehe Ranglisten).

### Aufstellung am Stichtag festschreiben (PL)

- **Neue Spalte** `uebernommen_aus` (Rundennummer, leer = selbst gespeichert) in
  `fantasy_aufstellung`, über eine neue Migration (nur hinzufügen).
- **Takt «Fantasy»** (`starteZeitgeber`, eigene Art, stündlich, erster Lauf nach 2 Minuten): läuft mit
  `FANTASY=an`, auch lokal, nicht mit `ZEITGEBER=aus` (E2E). Für jede Runde der Fantasy-Saison, deren
  Stichtag vorbei ist, aufsteigend, und jede Teilnahme ohne eigene Zeile für diese Runde: liefert
  `ladeGueltigeAufstellung` eine Aufstellung aus der Vorrunde, wird sie als Zeile der Runde mit
  `uebernommen_aus` gespeichert (gleiche Plätze). Gibt es keine, wird nichts gespeichert.
- **Gültige Aufstellung** (Anpassung von `ladeGueltigeAufstellung`): Eine Zeile der Runde mit
  `uebernommen_aus` liefert Herkunft *Vorrunde* mit dieser Runde, sonst *eigene* wie bisher. So
  bleibt die Antwort von `GET /api/fantasy` gleich, und die Kette Runde 1 → 2 → 3 funktioniert über die
  Kopien.
- **Nach dem Stichtag** ändert niemand mehr eine Zeile (die Schnittstelle weist ab, #105); die Kopie
  kollidiert also nicht mit einer eigenen.
- **Bis der Takt gelaufen ist** (höchstens eine Stunde nach dem Stichtag, oder wenn der Takt aus
  ist), rechnet der Server mit `ladeGueltigeAufstellung` wie bisher; das Ergebnis ist gleich,
  auch bei einem Austritt nach dem Stichtag (ein ausgetretenes Mitglied mit Austritt am oder nach
  dem Stichtag gilt für diese Runde weiter).
- **Auskunft:** Die Kopie ist eine Aufstellung des Mitglieds und erscheint dort mit Vermerk
  «übernommen aus Runde N».

### Runde vorläufig oder fertig (PL)

- Gerechnet wird bei jeder Anfrage; ein Bericht zählt, sobald der Abruf ihn gespeichert hat, auch
  Wochen später (verschobenes Spiel).
- Eine Runde ist **fertig**, wenn jede eigene Begegnung der Runde einen Bericht hat (PL). Sonst
  **vorläufig**, auch über Wochen, wenn ein Spiel verschoben ist; die Antwort sagt, wie viele
  Begegnungen noch fehlen, damit #107 «Es fehlen noch Spiele, die Rangliste kann sich noch ändern»
  zeigen kann. Keine Frist: Seit 2021 hat jede eigene Begegnung einen Bericht (geprüft 07.12.2026).
  «Fertig» braucht es nur für die Anzeige und den Push nach Rundenende (#108).
- Kommt nach «fertig» doch noch ein Bericht oder eine neue Begegnung (spätes Auf- oder Abstiegsspiel),
  wird sie mitgerechnet und die Runde ist wieder vorläufig, bis sie da ist. «Fertig» ist eine Anzeige,
  kein Speicherzustand. (#108 braucht für den Push einen Merker, welche Runde gemeldet ist.)
- Eine Runde vor ihrem Stichtag hat keine Punkte und keine Rangliste.

### Ranglisten (PL: je Runde und nach Total)

- **Rangliste der Runde *N*:** alle Teilnahmen der Saison mit einer gültigen Aufstellung für *N*,
  absteigend nach Rundenpunkten. Wer keine hat (noch nicht dabei, nichts eingetragen), steht nicht
  drin (Claude).
- **Gesamtrangliste:** alle Teilnahmen der Saison mit der Summe über die Runden mit Stichtag vorbei,
  auch mit 0 (Claude: wer beigetreten ist, soll sich finden).
- **Gleichstand:** mehr Captain-Punkte (in der Runde bzw. Summe) liegen vorne (PL im Issue). Sind auch
  diese gleich, teilen sich beide den Rang (1, 2, 2, 4), sortiert nach Name (Claude).
- **Name:** Vorname und Nachname, dazu der Rufname, wo es einen gibt (FR-62). Bei Gelöschten nur Vor-
  und Nachname (der Rufname ist geleert).

### Spieler der Runde und Spielerin der Runde (PL)

- Zwei Auszeichnungen je Runde für den ganzen Verein, nicht je Liga (PL): «Spielerin der Runde» ist
  die Beste aller Damen-Teams (Liga mit «Damen», Aktive und Senioren), «Spieler der Runde» der Beste
  aller Herren-Teams (PL: Art des Teams, ohne neue Daten über Personen). Eine Frau in einem
  Herren-Team zählt dort als Spieler.
- Ausgezeichnet ist, wer die meisten Punkte hat (über 0). Bei Gleichstand alle mit diesem Wert
  (Claude). Auch in einer vorläufigen Runde, dann als vorläufig.

### Sichtbarkeit (FR-62, serverseitig)

- Bis zum 31.12. des Saisonjahres (Zürich): ganze Ranglisten (Runde und Gesamt) mit Namen und
  Punkten; fremde Aufstellungen einer Runde erst nach ihrem Stichtag.
- Ab dem 1.1.: nur die Top 10 der Gesamtrangliste (mit geteilten Rängen kann es mehr als 10 Zeilen
  geben: alle mit Rang ≤ 10, Claude), dazu der eigene Rang mit Punkten; keine Ranglisten der Runden,
  keine fremden Aufstellungen. Die eigenen Aufstellungen bleiben sichtbar.
- Punkte der Spieler: immer, ohne Ende.

### Schnittstellen (Liste der Mitglieder, mit Sitzung, `FANTASY=an`)

| Schnittstelle | Antwort |
|---|---|
| `GET /api/fantasy/rangliste` | Saison; Runden mit Nummer, Stichtag, Zustand vorläufig/fertig, fehlende Begegnungen; Gesamtrangliste; Rangliste je Runde mit Stichtag vorbei; je Zeile Rang, Name, Rufname, Punkte, Captain-Punkte, ein Schlüssel der Teilnahme (für die Aufstellung) und ob es die eigene ist. Nach der Sichtbarkeit gekürzt |
| `GET /api/fantasy/spieler` | je Spieler (Schlüssel, Name, Klassierung je Runde zum Zeitpunkt des Spiels, Team) die Punkte je Runde (Einzel, Doppel, Summe) und Total; je Runde Spieler und Spielerin der Runde |
| `GET /api/fantasy/aufstellung/[teilnahme]/[runde]` | Aufstellung einer Teilnahme für eine Runde mit Herkunft; je Platz Team, Prio 1 und 2 (Schlüssel, Name), Captain, welche Prio im Einzel und im Doppel zählt und die Punkte. Fremde nur nach dem Stichtag und nur bis 31.12.; sonst 404 |

- Teilnahme-Schlüssel: die `id` von `fantasy_teilnahme` (eine Nummer ohne Bedeutung, Claude).
- Neue Schnittstellen in `FANTASY_SCHNITTSTELLEN`, Routen nur `+server.ts`.

### Auskunft (DS-07)

Je Saison und Runde mit Stichtag vorbei die eigenen Punkte, Captain-Punkte und der Rang (Runde und
Gesamt), zu den schon enthaltenen Aufstellungen.

## Mögliche Erweiterung (nicht bauen)

**«Spieler des Teams»** (PL): Der Spieler eines IC-Teams mit den meisten Punkten in der Runde bekommt
einen kleinen Bonus auf seine Punkte, ähnlich wie der Captain. Wird erst nach einem Entscheid über
Höhe und Wirkung auf die Ranglisten gebaut.

## Tests (gegen die echte Datenbank, Personen erfunden, DS-08)

- Punkte je Partie: Einzel-Sieg und -Niederlage, Drei-Satz mit Match-Tiebreak (keine Games), 7:6,
  w.o. beide Richtungen, Aufgabe mitten im Satz beide Richtungen (Beispiel 6:3, 2:1), Aufgabe nach
  einem fertigen Satz, Aufgabe im angefangenen 3. Satz (Match-Tiebreak, beim NLA-Team Satz), Gewicht (stärkerer/schwächerer Gegner, Grenzen 0,4
  und 2,0, N-Klassierung, fehlende Klassierung), Doppel mit Durchschnitt und halb, Rundung auf eine
  Nachkommastelle.
- Prio-Tabelle: jede Zeile (beides, nur Einzel, nur Doppel, gar nicht), gemeinsames Doppel einmal,
  Captain doppelt auch von Prio 2, Team spielt nicht → 0, Spieler in zwei Teams.
- Ranglisten: Runde und Gesamt, Gleichstand mit Captain-Punkten, geteilter Rang, ohne Aufstellung
  nicht in der Runde, Gesamt mit 0.
- Vorläufig/fertig: fehlender Bericht (auch lange nach dem Spieldatum), nachgetragener Bericht
  ändert die Punkte und macht die Runde fertig, spätes Auf- oder Abstiegsspiel macht die Runde wieder
  vorläufig.
- Spieler und Spielerin der Runde über alle Teams, Damen- und Herren-Team, Gleichstand.
- Festschreiben: Takt kopiert übernommene Aufstellung nach dem Stichtag, nicht davor, nicht bei
  eigener; Punkte einer Runde bleiben nach Austritt und nach Löschung gleich (DoD); Kette über drei
  Runden; Herkunft bleibt *Vorrunde*.
- Sichtbarkeit: fremde Aufstellung vor dem Stichtag 404, nach dem 31.12. Top 10 + eigener Rang, keine
  Runden-Ranglisten; keine Personennummer in einer Antwort; Schalter aus → 404.
- Auskunft mit Punkten und Rang.

## Doku im selben Branch

- Fachmodell: FR-60 (Match-Tiebreak ohne Game, Aufgabe «ganzer Sieg», eine Nachkommastelle,
  Klassierung zum Zeitpunkt des Spiels) und Status «umgesetzt (Server)»; FR-59 Punkte umgesetzt;
  FR-62 Ranglisten und Sichtbarkeit (Server) umgesetzt; Entität *Punkte (Fantasy)*: gerechnet beim
  Anzeigen, nicht gespeichert; *Aufstellung (Fantasy)*: übernommen aus (Runde); Spieler und
  Spielerin der Runde.
- Datenschutz: «Punkte rechnet #106 und speichert sie je Runde» → Aufstellungen werden am Stichtag
  festgeschrieben, Punkte daraus gerechnet; Auskunft mit Punkten und Rang.
- Gesamtentwurf: Abschnitt Punkte (Match-Tiebreak, Aufgabe), Abschnitt Wertung (Spielerin der Runde),
  Spielerliste (Spieler in zwei Teams derselben Runde kommt vor).
- `docs/versionen.md` «Unveröffentlicht».

## Dem Bau überlassen

Namen von Funktionen und Feldern, Form der JSON-Antworten im Einzelnen, Aufteilung in Dateien
(z. B. `punkte.ts` rein ohne Datenbank für die Partie, `wertung.ts` mit Datenbank), Pfade der
Schnittstellen, wie der Takt in `hooks.server.ts` eingehängt wird.
