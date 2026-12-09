# TCO Fantasy – Bereich, Einstieg und Beispiel-Saison (#107)

Stand 09.12.2026, freigegeben vom Projektleiter (Antworten auf A–C eingearbeitet).

## Worum es geht

#107 baut die Seiten zu TCO Fantasy. Der Server steht schon (#105, #106). Das Aussehen ist mit #104
entschieden: Rahmen «Fantasy» in `docs/ui-leitbild.md` und Entwurf «MyTCO TCO Fantasy»
(Rahmen B, Reihen C–E). Dieses Dokument wiederholt das nicht. Es hält nur fest, was Leitbild und
Entwurf offen lassen.

- **Ziel:** Ein Mitglied kann mitmachen, die Aufstellung wählen und speichern, Rangliste, Spieler
  und Regeln lesen und von überall zurück zu MyTCO. Ausserdem gibt es den Einstieg auf Startseite und
  Interclub-Seite.
- **Nicht in #107:** Push zum Thema Fantasy, eine ewige Rangliste, eine Saisonwahl, neue Tokens.
- **Daran wäre es gescheitert:** Fantasy-Punkte sehen aus wie echte Resultate. Oder die Startseite
  meldet einen Fehler, solange Fantasy aus ist (Live heute).

## Ansätze

**Daten für den Einstieg** (Startseite, Interclub-Seite):

1. **Gewählt:** `/api/sitzung` meldet nur `fantasy: true/false` (an und eine Saison
   da), wie heute `interclub`. Ist es `true`, holen Startseite und Interclub-Seite eine kleine neue
   Schnittstelle `GET /api/fantasy/einstieg`. Sie enthält genau, was beide brauchen: Stand der
   Saison (vor, läuft, vorbei), dabei ja/nein, die offene Runde mit Stichtag, ob für sie schon etwas
   gespeichert ist, die Auszeichnung der Runde und den eigenen Endrang.
2. Die Seiten rufen die bestehenden Schnittstellen auf (`/api/fantasy`, `/spieler`). Das lädt auf
   der Startseite alle Teams und Spieler. Solange Fantasy aus ist, antworten sie mit 404, und das
   bei jedem Laden.
3. Alles kommt in `/api/sitzung`. Dann rechnet jede Seite die Wertung mit.

**Beispiel-Saison mit offener Runde** (Seed, E2E und Test):

1. **Gewählt:** Das Skript `scripts/beispiel-fantasy.ts` kopiert die neueste Saison, die
   in der Datenbank steht, als **nächste Saison** (lokal und im E2E die Beispieldaten
   2026 mit erfundenen Spielernamen nach DS-08, auf Test die echten öffentlichen Daten 2026; die
   wählbaren Spieler stammen aus der Vorsaison unter derselben Team-Nummer, darum zählt eine Kopie
   aus den Dateien auf Test nie), **mit allen Resultaten**. Die Daten werden relativ zum Lauf verschoben,
   die Abstände zwischen den Runden bleiben: Runde 1 und 2 sind gespielt, Runde 3 ist offen, ihr
   Stichtag liegt in 4 Tagen (verschoben wird um ganze Tage), die übrigen Runden folgen. Fantasy zählt eine Runde erst nach
   ihrem Stichtag, darum erscheinen die Punkte Runde für Runde. Dazu kommen erfundene Mitspielende
   mit Aufstellungen für Runde 1 und 2. Das Zieljahr kommt aus den Daten, nicht aus dem Kalender:
   Ist die neueste Saison schon eine Kopie (ihre Einzelpartien gleichen denen der Saison davor), wird
   sie ersetzt, sonst ist das Ziel die neueste Saison + 1; so hat die Kopie auch nach Neujahr ihre
   Vorsaison, bleibt die neueste Saison, und die Rangliste bleibt voll. `--weg` entfernt nur eine
   erkannte Kopie.
2. Man verschiebt die Beispieldaten 2026 selbst. Am 1.1. kippt die Rangliste dann auf die Top 10, und
   die E2E werden rot.
3. Ein eigener Testserver mit eigener Datenbank nur für Fantasy. Das ist viel Aufwand.

**Folge von 1:** Lokal, in den E2E und auf Test zeigt die Interclub-Seite die Beispiel-Saison
(auch Resultate von Spielen mit Datum in der Zukunft; nur Beispieldaten). Weil alle Resultate und
Tabellen mitkommen, ändern sich in `tests/e2e/interclub.test.ts` vor allem Jahr und Daten. Wer in den
E2E nicht mitspielt, sieht dort den Hinweis «Neu: TCO Fantasy». Betroffene Tests werden bei Bedarf
angepasst.

## Vorschläge zu den offenen Punkten

1. **Ø Punkte im Blatt.** Der Server ergänzt in `GET /api/fantasy` je Spieler `schnitt`. Das ist die
   Summe seiner Fantasy-Punkte dieser Saison geteilt durch die Zahl der Runden, in denen er gespielt
   hat (nur Runden nach dem Stichtag), mit einer Nachkommastelle. Wer noch nicht gespielt hat,
   bekommt «Ø –». **In Runde 1** gibt es keinen Schnitt (Entscheid PL): Das Blatt zeigt Name und
   Klassierung, der Satz «Daneben: Punkte bisher im Schnitt.» fällt weg.
2. **Auszeichnung in der stillen Zeile.** Sie zeigt die neueste Runde mit Punkten, wie die
   Rundenwahl. Genannt wird, wer von «Spielerin der Runde» und «Spieler der Runde» mehr Punkte hat,
   mit dem passenden Titel. Bei Gleichstand steht der erste Name nach dem Alphabet. Ohne Punkte in
   der Runde (Berichte fehlen) heisst die Zeile «**TCO Fantasy** · Runde n läuft». Nach der letzten
   Runde heisst sie «· Endrangliste».
3. **Countdown.** Der Stichtag von Runde 1 ist 0 Uhr (Zürich) am ersten Spieltag. «Runde 1 am
   <Wochentag> <TT.MM.>» nennt dieses Datum. «Noch n Tage» zählt die Kalendertage in Zürich von
   heute bis zu diesem Tag; heute kommt aus der Uhr des Geräts. Am Spieltag selbst ist Runde 1 zu,
   und der Hinweis verschwindet. Es braucht keinen Server-Zusatz.
4. **Profil: nur eine Kachel.** Ab dem 1.1. nach der Saison zeigt das Profil Mitspielenden eine
   Kachel «TCO Fantasy <Jahr>». Sie führt in den Bereich: Endrang, Top 10, eigene Aufstellungen mit
   Punkten je Runde. Eine eigene Rückblick-Seite gibt es nicht. Der Server liefert nur die neueste
   Saison. Darum wird die Zusage in `docs/datenschutz.md` («aller Saisons») präzisiert (Entscheid
   PL): In der App sieht man die letzte Saison, alle Saisons über die Auskunft (DS-07). Das gilt auch
   für die Datenschutzerklärung, wo sie es nennt, mit Eintrag im Protokoll.

## Zustände ohne Entwurf (eigene Festlegungen)

- **Rangliste und Spieler vor dem ersten Stichtag:** eine Karte «Die Rangliste beginnt nach dem
  Stichtag von Runde 1 (<Datum>).», ohne Rundenwahl.
- **Aufstellung ohne offene Runde (Saison vorbei):** leise «Saison <Jahr> vorbei». Eine Karte mit
  dem Punktestand *Gesamt* («Rang r von N»), darunter je Runde eine Kachel «Deine Aufstellung in
  Runde n ›». Wer nicht dabei war, sieht eine Karte «Die Saison <Jahr> ist vorbei.» und einen Link zur
  Rangliste.
- **Saison vorbei und niemand hat mitgespielt:** MyTCO zeigt sie nicht. Es gibt dann weder Bereich
  noch Einstieg, `fantasy: false`. Sonst tauchte bei «an» eine Saison 2026 auf, die nie gespielt
  wurde.
- **Abgelehnt beim Speichern** (`frist-abgelaufen`): die Fehlermeldung in der Karte, dann lädt die
  Seite neu und zeigt die Runde als fest.

## Test-Umgebung

Auf Test liegen die echten Interclub-Daten 2026, und die Saison ist vorbei. **Entscheid PL:** Test
bekommt die Beispiel-Saison, damit die Testgruppe spielen kann, und `FANTASY=an`. Die
Interclub-Seite auf Test zeigt dann die Beispiel-Saison «2027» statt der echten 2026.

- Das Skript kommt ins Image (`Dockerfile`, Falle «Skript nicht im Image»). Es läuft auf Test wie
  andere Betriebsskripte, und der Ablauf steht in der Betriebsdoku.
- Die Runden der Kopie laufen im Abstand des Originals ab. Ist die letzte vorbei, setzt ein neuer
  Lauf sie neu auf, mit frischen Daten.
- **Vor dem echten Import der Saison 2027 auf Test** wird die Kopie entfernt, mit Teilnahmen und
  Aufstellungen dieser Saison. Sonst mischen sich echte und erfundene Spieler. Ein zweiter Lauf
  ersetzt die Kopie, der Schalter `--weg` entfernt sie.

## Datenschutz

Keine neuen Daten über Personen. Der Schnitt und die Auszeichnung in der stillen Zeile werden aus
Punkten gerechnet, die alle Mitglieder schon sehen (`docs/datenschutz.md`, Interclub-Spieler). Der
Merker «Nein, danke» liegt nur im Gerätespeicher (schon festgehalten). Die Beispiel-Saison nutzt die
Beispieldaten nach DS-08, und die Mitspielenden darin sind erfunden. Auf Test spielen die
Testpersonen mit ihren Konten; ihre Teilnahmen fallen unter die Regel der Testgruppe (gelöscht beim
Neuaufsetzen) und gehen mit der Kopie weg. Die Zusage zum Rückblick wird präzisiert (siehe oben).

## Entscheide des Projektleiters (09.12.2026)

- **A – Ø in Runde 1:** kein Schnitt in Runde 1.
- **B – Rückblick:** die Zusage präzisieren (letzte Saison in der App, alle über die Auskunft).
- **C – Test:** die Beispiel-Saison auch auf Test.

## Dem Bau überlassen

Aufteilung in Bausteine und Abruf-Module (`src/lib/fantasy/`), Reihenfolge der Schritte, genaue
Texte der Zustände oben (im Rahmen des Leitbilds), welche E2E angepasst werden.
