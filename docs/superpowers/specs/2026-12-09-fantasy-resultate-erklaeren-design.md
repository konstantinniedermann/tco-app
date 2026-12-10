# TCO Fantasy – Resultate verständlich, Regeln übersichtlich, Wischen, eine Team-Reihenfolge

Stand 09.12.2026 · Entwurf im Design-Artifact «MyTCO TCO Fantasy», Abschnitt F und G
(F1 zugeklappt, F2 aufgeklappt, F3 übernommene Aufstellung, G1 Regeln).

## Absicht

Wer eine fertige Runde anschaut, soll ohne Hilfe von aussen verstehen, woher die Punkte kommen.
Anlass: Der Projektleiter (PL) konnte aus der heutigen Ansicht diese drei Fragen nicht beantworten:

1. Warum hat ein Team 0 Punkte? Heute steht «spielt in Runde 1 nicht», obwohl das Team gespielt hat
   und nur die beiden gewählten Spieler nicht eingesetzt waren. Das ist falsch.
2. Was hat bei einem Team gezählt, von wem, und warum diese Zahl? Heute stehen nur Name, Prio und Punkte.
   Ob Einzel oder Doppel fehlte und wie die Punkte entstanden, sieht man nicht.
3. Kann ein Team ohne Spiel in der Aufstellung stehen? Ja, wenn die Aufstellung aus der Vorrunde
   weiter gilt. Das muss die App zeigen, und die Regeln müssen es sagen.

Dazu kommen drei Wünsche des PL, die über diese Seite hinausgehen: übersichtlichere Regeln,
Wischen zwischen Seiten mit Seitenpunkten und überall dieselbe Reihenfolge der Teams.

## Ziele

- **Z1 Resultat einer Runde (persönliche Aufstellung nach dem Stichtag, eigene und fremde):**
  - **Zugeklappt:** eine Tabelle *Team · Einzel · Doppel · Total*, sortiert nach Total (das beste
    zuoberst; bei Gleichstand gilt die Team-Reihenfolge aus Z6).
  - **Aufgeklappt (pro Team):** nur, was gezählt hat: wer mit welcher Prio, Partner, Partie,
    Resultat, die Rechnung und ein kurzer Grund, wenn eine Art fehlt oder Prio 2 zählt.
- **Z2 Null Punkte richtig begründen.** Drei Fälle werden unterschieden:
  - Das Team hat gespielt, aber keiner der beiden war eingesetzt (mit Tag und Ort des Spiels).
  - Das Team war spielfrei, und die Aufstellung der Vorrunde galt weiter.
  - Das Spiel fehlt noch (Plakette «Spiel fehlt» wie heute).
- **Z3 Rundenwahl auf der Aufstellung:** Die persönliche Aufstellung (eigene und fremde aus der
  Rangliste) bekommt für die Runden nach dem Stichtag die *Rundenwahl* mit Seitenpunkten und Wischen.
- **Z4 Wischen überall (neue Regel im UI-Leitbild):** Wo Seitenpunkte stehen, blättert ein Wisch
  nach links oder rechts zur nächsten bzw. vorherigen Seite, wie die Pfeile. Beim Blättern, mit
  Wisch oder Pfeil:
  - Dieselben Aufklappbereiche bleiben offen (gleicher Schlüssel, z. B. dasselbe Team).
  - Die Ansicht bleibt beim zuletzt aufgeklappten bzw. angetippten Bereich stehen.
  - Fehlt dieser Bereich auf der neuen Seite (Team spielt dort nicht), bleibt er gemerkt und ist
    beim Zurückblättern wieder offen.
  - Gilt für alle heutigen und künftigen Seiten mit Seitenpunkten: Rangliste, Spieler, Aufstellung.
- **Z5 Regeln übersichtlich:** kurze Listen statt Fliesstext und vier Tabellen:
  - Wer zählt
  - Punkte je Partie
  - Aufgabe
  - Faktoren

  Dazu die Liste der Stufen und ein Rechenbeispiel (Entwurf G1). Neu steht ausdrücklich: Ohne eigene
  Eingabe gilt die Aufstellung der Vorrunde, auch mit Teams, die jetzt spielfrei sind; zur Wahl
  stehen nur Teams, die in der Runde spielen.
- **Z6 Eine Team-Reihenfolge auf allen neutralen Seiten:** Interclub-Seite, Interclub-Mitteilungen,
  Folgen, Fantasy *Spieler*, Fantasy *Aufstellung* vor dem Stichtag, Blatt, Vorgaben-Liste. Die
  Regel des PL, in dieser Rangfolge:
  1. Damen vor Herren
  2. höhere vor tieferer Liga (NLA, NLB, NLC, 1L, 2L, 3L, 4L, 5L)
  3. Aktive vor Senioren
  4. *(Call Claude)* bei Senioren die jüngere Altersklasse zuerst
  5. *(Call Claude)* Team 1 vor Team 2
  6. Junioren-Teams ganz unten, untereinander in der Reihenfolge von Swiss Tennis

  Einzige Ausnahme: die Resultat-Tabelle aus Z1 (nach Punkten).

## Nicht-Ziele

- Aufgeklappt kein Resultat einer Prio, die nicht gezählt hat (Entscheid PL).
- Keine Gegner-Namen; Gegner nur mit Klassierung.
- Keine Änderung an der Punkte-Rechnung, an Ranglisten, an den Fantasy-Pushes oder an
  gespeicherten Daten. *(Call Claude)* Der Interclub-Push zu Endständen (`interclub/melden.ts`)
  ordnet seine Zeilen nach Z6 neu; bei zwei gefolgten TCO-Teams im selben Spiel entscheidet dort
  ebenfalls Z6, welches Team im Text steht und wohin der Link führt.
- Keine neue Datenbanktabelle, keine Migration.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es läuft)

- Die Oberfläche rechnet Punkte selbst nach (zweite Fassung der Punkte-Logik).
- Fester Text bricht bei normaler Schrift um oder läuft in langen Sätzen über mehrere Zeilen
  (Wunsch PL: kurze feste Zeilen; bei grosser Schrift darf umbrechen).
- Die Personennummer von Swiss Tennis (`st_id`) erreicht die Oberfläche.
- Wischen ersetzt die Pfeile: Pfeile und Tastatur bleiben vollwertig, Wischen kommt dazu.

## Rahmenbedingungen

- **Dauerregeln aus `CLAUDE.md`:**
  - Leitbild zuerst, dann Code; Stile nur unter `src/lib/design/`.
  - Abruf nur über die Abruf-Module.
  - Eine Route ruft eine Schnittstellen-Funktion; Fachfunktionen ohne HTTP; Zeit über `jetzt`.
  - Jede Verhaltensänderung beginnt mit einem roten Test; E2E über Rolle und Beschriftung.
  - Keine neuen Abhängigkeiten (Wischen mit Pointer-Ereignissen selbst gebaut).
- **Datenschutz:** Resultate, Partner und Gegner-Klassierungen sehen alle Mitglieder schon auf der
  Interclub-Seite; es entstehen keine neuen Angaben über Personen (`docs/datenschutz.md`, TCO
  Fantasy, «Interclub-Spieler»). Kein Eintrag nötig; im PR festhalten, dass geprüft.
- **Fremde Aufstellung:** weiterhin erst nach dem Stichtag ihrer Runde und ab dem 1.1. nach der
  Saison nicht mehr (bestehende Regeln bleiben).

## Ansätze

1. **Server schickt die Rechnung mit (gewählt).** Die Schnittstelle der Aufstellung liefert pro Team
   und Art die gezählten Partien samt den Teilen der Rechnung (Games, gewonnene Sätze, Sieg,
   Grundpunkte, Faktor, halb) und ob bzw. wann das Team in der Runde gespielt hat. Die Oberfläche
   zeigt nur an. Die Punkte-Logik bleibt eine; die reine Funktion `partieZehntel` wird in eine
   Rechnung mit Teilen zerlegt, aus der die Zehntel folgen.
2. **Oberfläche rechnet nach (verworfen):** Die Logik stünde zweimal da und liefe auseinander.
3. **Eigene Abfrage beim Aufklappen (verworfen):** mehr Teile und Wartezeit beim Aufklappen ohne
   Gewinn; die Daten einer Runde sind klein.

Der PL hat Ansatz 1 bestätigt.

## Entscheide des PL

- Zugeklappt kurz: Einzel, Doppel, Total; aufgeklappt die Rechnung (wer, welches Resultat, woher).
- Aufgeklappt nur, was gezählt hat.
- Sortierung der Resultat-Tabelle nach Punkten nur in der persönlichen Aufstellung; neutrale Seiten
  immer gleich (Z6).
- Team-Reihenfolge wörtlich nach seiner Rangfolge (Z6), Junioren zuunterst.
- Wischen und Offenbleiben gelten überall, wo Seitenpunkte stehen; ins Leitbild.
- Die persönliche Aufstellung bekommt die Rundenwahl (Z3).
- Mockup F1–F3 und G1 gutgeheissen; Zeilenumbrüche fester Texte vermeiden.

## Gestaltung (aus dem Entwurf)

- **Resultat-Tabelle (neuer Baustein im Rahmen «Fantasy»):**
  - Die Karte «Deine Plätze» bzw. «Aufstellung Runde n» hat eine Kopfzeile *Team · Einzel · Doppel ·
    Total* in leise klein.
  - Je Team ein `details.klappe.karte-teil`, dessen Titelzeile dieselben Spalten trägt. Zahlen
    rechtsbündig, gleiche Ziffernbreite; Total fett gross; «–» für eine Art ohne Punkte.
  - Captain mit dem «C» beim Team; seine Einzel- und Doppel-Werte stehen schon verdoppelt, damit
    die Zeile aufgeht.
  - Unter dem Kartenkopf leise: «Tippe auf ein Team: wer gezählt hat und woher die Punkte kommen.»
- **Aufgeklappt, je Art ein Block aus kurzen Zeilen** (Beispiel):
  ```
  Einzel                              13.8
  Muster Hans R6 · Prio 1
  Einzel 1 gegen R5 · 1:6 6:3 2:6
  9 Games · 1 Satz · ohne Sieg = 12
  Gegner stärker × 1.15 = 13.8
  ```
  - Beim Doppel eine Zeile «mit <Partner> <Kl.>».
  - Gründe als eigene kurze Zeile: «Prio 1 ohne Einzel → Prio 2», «Prio 1 spielte nicht → Prio 2»,
    «Muster Hans gab im 3. Satz auf».
  - Fehlt eine Art: Block «Doppel 0.0» mit «Prio 1 und Prio 2 ohne Doppel».
  - Captain zuletzt: «Captain: (13.8 + 1.4) × 2 = 30.4».
  - Null-Fälle (Z2): «Team spielte: So 03.05. in Zollikofen» + «<Name> (Prio 1) nicht eingesetzt» +
    «<Name> (Prio 2) nicht eingesetzt»; bzw. «Olten 2 ist in Runde 2 spielfrei.» + «Aufstellung aus
    Runde 1 galt weiter.» + «Team ohne Spiel: 0 Punkte».
- **Faktor-Wörter:** «Gegner gleich stark × 1», «Gegner stärker × 1.15», «Gegner schwächer × 0.92» (Faktor seit 10.12. auf zwei Stellen),
  bei Doppel «· halb». Unbekannte Klassierung: «Klassierung fehlt × 1». Sieg ohne Spiel: «w.o.:
  5 Punkte». Aufgabe des Gegners: Resultat mit «Aufgabe», Rechnung «… · 2 Sätze · Sieg».
- **Regeln:** wie G1; je Thema ein Aufklappbereich, das erste offen (wie heute). Tabellen als neue
  Fassung «Regel-Tabelle»: zwei Spalten, Kopfzeile leise, rechte Spalte fett rechtsbündig.
- **Rundenwahl auf der Aufstellung:** wie auf Rangliste/Spieler, aber ohne «Gesamt» (nur
  «‹ Runde n ›» und Punkte), nur Runden nach dem Stichtag. Die offene Runde zum Bearbeiten bleibt
  die heutige Seite unter dem Reiter *Aufstellung*; die Kachel «Deine Aufstellung in Runde n-1»
  führt zur Ansicht mit Rundenwahl.

## Verhalten Wischen (Z4)

- **Was als Wisch zählt:** waagrechte Bewegung über einer Mindeststrecke (Builder wählt, z. B.
  50 px), deutlich mehr waagrecht als senkrecht, im Inhaltsbereich unter der Rundenwahl. Links =
  nächste Seite («›»), rechts = vorherige («‹»).
- **Wo nicht:** Ein Wisch, der am Bildschirmrand beginnt (Zurück-Geste des Browsers), zählt nicht.
  Ebenso nicht auf Bereichen, die selbst waagrecht scrollen.
- **Ende der Reihe:** Wo der Pfeil unsichtbar ist, tut der Wisch nichts.
- **Bewegung:** keine Seitenwechsel-Bewegung (wie die Rundenwahl heute); bei «Bewegung reduzieren»
  ohnehin keine.
- **Offen bleiben:** Schlüssel je Seite und Team (der bestehende Speicher `klappe.ts` genügt,
  Schlüssel ohne Rundennummer).
- **Stelle halten:** Nach dem Wechsel steht der zuletzt geöffnete bzw. angetippte Bereich an
  derselben Höhe im Bildschirm. Fehlt er, bleibt die Rundenwahl oben sichtbar.

## Server (Umfang)

- **`partie.ts`:** `partieRechnung(p)` gibt `{ games, saetze, sieg, wo, aufgabe, grund, faktor
  (Tausendstel), halb, zehntel }`; `partieZehntel` nutzt sie (gleiche Werte wie heute, Tests
  belegen das).
- **Einsätze:** tragen zusätzlich Partie-Angaben: Position, Sätze, Aufgabe, Partner (Name,
  Klassierung), Gegner-Klassierungen und die Rechnung. Ein Spieler kann in einer Runde mehrere
  Partien derselben Art haben (zwei Begegnungen): Die Rechnung ist eine Liste, die Summe zählt wie
  heute.
- **`AufstellungDetail.plaetze[]`:** neu `rechnung: { einzel: Partie[]; doppel: Partie[] }` (nur
  gezählte); `spiel: { datum, ort } | null`, wobei `ort` der Gegner bzw. Austragungsort ist und
  `null` spielfrei heisst; `uebernommenAus` der Aufstellung, falls übernommen. Keine `st_id`.
- **Team-Reihenfolge:** eine reine Funktion `vergleicheTeams(a, b)` auf Liga-Text und Wettbewerb, an
  einem Ort, den Server und Oberfläche erreichen (z. B. `src/lib/interclub/reihenfolge.ts`). Sie
  ersetzt `orderBy(reihenfolge, teamId)` bzw. die Sortierung nach `teamId` in Interclub-Ansicht,
  Folgen, Melden, Fantasy (wählbare Teams, Spieler, Aufstellung, Vorgaben). Liga-Texte wie «35+ NLA
  Herren», «2L Herren 1», «40+ 1L Damen», «Kids 10&U».

## Tests (Nachweis)

- **Einheit:**
  - `partieRechnung` für alle Fälle aus `partie.test.ts`: Teile und Summe gleich `partieZehntel`.
  - `vergleicheTeams` mit allen Liga-Texten 2021–2026.
  - Texte der Gründe (reine Funktionen in `src/lib/fantasy/anzeige.ts`).
- **Datenbank:** Schnittstelle der Aufstellung liefert Rechnung, Spiel bzw. spielfrei, übernommene
  Runde; keine `st_id` im Ergebnis.
- **E2E:**
  - Resultat-Tabelle zeigt Spalten und Reihenfolge nach Punkten.
  - Team aufklappen zeigt Rechnung.
  - Wischen in der Rundenwahl (Pointer-Ereignisse) wechselt die Runde, das Team bleibt offen.
  - Regeln zeigen die Tabellen.
  - Interclub- und Spieler-Seite in der neuen Reihenfolge.
- **Bilder:** Screenshot der Aufstellung (zu und auf) und der Regeln gegen den Entwurf, mit
  erfundenen Daten (keine Namen der Testgruppe).

## Dem Builder überlassen

- Mindeststrecke und Winkel des Wischs, Umsetzung als Svelte-Aktion.
- Wie die Rundenwahl ohne «Gesamt» gebaut wird (Variante desselben Bausteins oder Einstellung).
- Genaue Feldnamen; Aufteilung in Commits.
- Ob die Liste der Faktor-Wörter in `anzeige.ts` oder im Server entsteht (Wörter in der
  Oberfläche, Zahlen vom Server bevorzugt).
