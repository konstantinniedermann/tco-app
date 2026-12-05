# Fairgate-Export direkt einlesen, Geburtsdatum speichern (#46, erster Teil)

Stand 05.12.2026, Projektleiter (PL) und Claude. Gehört zu #46; der Rückweg nach Fairgate und die
Übernahme geänderter Angaben bleiben der Rest von #46.

## Warum

Im Probelauf (#40, Akt 1) hat die Testperson der Mitgliederverwaltung den Fairgate-Export von Hand
in die MyTCO-Vorlage umgebaut. Rückmeldung: Besser wäre, MyTCO verarbeite den Export direkt, mit dem
genauen Geburtsdatum, so wie es aus Fairgate kommt; Geschlecht ist dort `1` (männlich) oder `2`
(weiblich). Der Upload der rohen Datei scheiterte an der Kopfzeile.

## Ziele

1. **Einlesen nimmt nur noch den Fairgate-Export** («Aktualisierungsexport Privatpersonen», CSV,
   `;`, UTF-8 mit BOM). Die MyTCO-Vorlage (`mytco-einlesen-vorlage.csv`) und
   `make fairgate-vorlage` fallen weg (Entscheid PL).
2. **MyTCO speichert das volle Geburtsdatum** neben dem Jahrgang. Zweck: MyTCO hält dieselben
   Stammdaten wie Fairgate (Entscheid PL). Sichtbar für das Mitglied selbst und den
   Mitglieder-Admin; der MyTCO-Admin liest es mit, weil er alle Detailseiten und die Auskunft
   lesend sieht (`BEREICHE.mitglieder.lesen` in `src/lib/verwaltung/bereiche.ts`).
3. **Jetzt**, während des Probelaufs, nach `dev` und damit auf Test (Entscheid PL). Die
   Testpersonen haben in das Geburtsdatum auf Test eingewilligt (Aussage PL, 05.12.2026).

## Nicht-Ziele

- Kein Abgleich bestehender Mitglieder: Wer schon da ist, bleibt unverändert (wie heute). Das
  Einlesen des Probelaufs (Akt 0, Schritt 0.2) ist schon gelaufen; die Testpersonen auf Test
  bekommen ihr Datum nicht über das Einlesen, die Mitgliederverwaltung kann es im Formular
  eintragen. Das Rollenbuch des laufenden Probelaufs wird nicht umgeschrieben.
- Kein Rückweg/Export nach Fairgate, kein Erkennen von Austritten (Rest #46).
- Das Mitglied trägt kein Geburtsdatum selbst ein; FR-37 (Geschlecht und Jahrgang einmal selbst
  eintragen, wenn leer) bleibt beim Jahrgang. MyTCO fragt Mitglieder nicht nach mehr Daten.
- Keine anderen Rollen sehen das Datum: CM-Admin, Lizenz-Admin, Partnersuche, Listen arbeiten
  weiter nur mit dem Jahrgang.
- Kein Excel-Einlesen (keine neue Bibliothek); Fairgate liefert CSV direkt.

## Anti-Ziele

- Ein Geburtsdatum taucht in einer Fehlermeldung, einem Log, einer Mitteilung oder der Meldung an
  das Mitglied (FR-56, nennt nur das Feld) auf.
- Eine Spalte wird geraten: Pflichtspalten mit unbekanntem Namen werden nicht «ähnlich» erkannt.
- Eine Zeile mit kaputten Angaben wird still mit leeren Feldern angelegt.

## Ansätze (erwogen)

| Frage | Erwogen | Gewählt |
|---|---|---|
| Kopfzeile | (a) Fairgate und MyTCO-Vorlage beide, (b) nur Fairgate | **(b)**, Entscheid PL: weniger zu erklären; eine von Hand umgewandelte Datei wird ab dem Merge abgewiesen |
| Datum wann | (a) jetzt, (b) nach dem Probelauf | **(a)**, Entscheid PL; Einwilligung liegt vor |
| Datenmodell | (a) neue Spalte `geburtsdatum` neben `jahrgang`, (b) `jahrgang` durch Datum ersetzen | **(a)**, Claudes Wahl: Jahrgang wird an rund 25 Stellen (CM, Kategorien, Mitteilungen) gebraucht und von Mitgliedern selbst eingetragen (FR-37); Migrationen fügen nur hinzu |
| Umwandlung | (a) Logik aus `scripts/fairgate-vorlage.ts` ins Einlesen ziehen, (b) neu schreiben | **(a)**, Claudes Wahl: Zuordnung und Telefon-Bereinigung sind dort schon erprobt |

## Datenschutz zuerst (vor dem Code, im selben Branch)

- `docs/datenschutz.md`, «Welche Daten»: Zeile «Geschlecht, Jahrgang» um **Geburtsdatum** ergänzen
  bzw. eigene Zeile: Zweck «dieselben Stammdaten wie Fairgate (Mitgliederverwaltung)»; freiwillig;
  sichtbar für Mitglied und Mitglieder-Admin, lesend für den MyTCO-Admin; kommt nur aus dem
  Einlesen oder vom Mitglieder-Admin. Der Satz «volles Geburtsdatum nur, falls Swiss Tennis …» wird ersetzt. Die
  Rollentabelle (wer sieht was) entsprechend; CM-Admin ausdrücklich nur Jahrgang.
- «Testgruppe»: Geburtsdatum kommt mit Einverständnis der Testpersonen nach Test (PL, 05.12.2026);
  Mitgliedschaft und Lizenzart weiterhin nicht. Der Satz zur «umgewandelten Datei» entfällt; der
  Export selbst liegt weiter nur in `intern/` und wird nach dem Lauf gelöscht.
- Einlesen: Spalten, die MyTCO nicht übernimmt (z. B. Mitgliedschaft, Lizenzen), laufen nur durch
  den Arbeitsspeicher, wie die Datei selbst (SI-05, DS-06).
- `docs/datenschutzerklaerung.md`: «Welche Daten» um Geburtsdatum ergänzen, mit Zweck und wer es
  sieht; Test in `src/lib/datenschutz/erklaerung.test.ts` dazu.
- Die Feldliste hatte der Vorstand bestätigt (K-07); die Erweiterung ist Entscheid des PL und
  braucht keine eigene Frage an den Vorstand (PL, 05.12.2026). Die geänderte Erklärung geht mit
  der nächsten Gesamtfreigabe an den Vorstand (K-06.2). K-07 bekommt einen Nachtrag.
- K-40 (Swiss Tennis und das volle Datum für Lizenzanträge) bleibt offen: Der Lizenz-Admin sieht
  das Datum vorerst nicht.

## Was gebaut wird

### Einlesen (Server, `src/lib/server/admin/einlesen.ts`, `angaben.ts`; Schema in `src/lib/verwaltung/einlesen.ts`)

Spalten (Gross-/Kleinschreibung egal, wie heute; Reihenfolge frei):

| Fairgate-Spalte | MyTCO-Feld | Pflicht | Umformung |
|---|---|---|---|
| Kontakt-ID | mitgliedernummer | ja | – |
| Vorname | vorname | ja | – |
| Nachname | nachname | ja | – |
| Strasse (Rg.) | strasse | ja | – |
| PLZ (Rg.) | plz | ja | – |
| Ort (Rg.) | ort | ja | – |
| Primäre E-Mail | email | ja | – |
| Handy | telefon | nein | bereinigt wie `fairgate-vorlage.ts` (`(0)` weg, nur Ziffern, Leerzeichen, `+`); passt es danach nicht zur Regel des Formulars, bleibt Telefon leer und die Vorschau nennt die Zeile («Handy nicht übernommen») — kein Zeilenfehler, wie bisher im Skript (Claudes Wahl) |
| Geschlecht | geschlecht | nein | `1` → m, `2` → w, `3` und leer → leer; anderes → Zeilenfehler «1, 2, 3 oder leer» |
| Geburtsdatum | geburtsdatum + jahrgang | nein | `T.M.JJJJ` oder `TT.MM.JJJJ`; muss ein echtes Datum sein, nicht in der Zukunft, ab 1900; Jahrgang = Jahr; sonst Zeilenfehler ohne den Wert |

- **Alle anderen Spalten** (Fairgate exportiert, was in der Kontakttabelle sichtbar ist) werden
  übersprungen und in der Vorschau genannt: «Nicht übernommen: Mitgliedschaft, Lizenzen [2/2]»
  (gekürzt wie heute die unbekannten Spalten). Kein Fehler.
- **Fehlt eine freiwillige Spalte** (Handy, Geschlecht, Geburtsdatum), ist das kein Fehler; die
  Vorschau weist darauf hin: «Geburtsdatum fehlt in der Datei, wird nicht übernommen» (Claudes
  Wahl: Bestehende Mitglieder werden nie aktualisiert, ein vergessenes Datum ginge sonst still
  verloren).
- **Fehlende Pflichtspalten** bleiben ein Fehler der Datei, mit Fairgate-Namen:
  «Im Fairgate-Export fehlen Spalten: Strasse (Rg.), PLZ (Rg.), Ort (Rg.). In Fairgate die
  Spalten in der Kontakttabelle einblenden und neu exportieren.» Doppelte bekannte Spalten wie
  heute.
- Die Umbenennung Fairgate → Feld geschieht an der Kopfzeile, bevor die Zeilen gelesen werden, damit
  Mehrfach-Prüfung (Nummer, E-Mail), Name in der Vorschau und `pruefeAngaben` unverändert auf den
  Feldnamen arbeiten.
- Zeilenfehler nennen die Fairgate-Spalte («Geburtsdatum: kein gültiges Datum»), nie den Wert.
- Lizenznummer: Fairgate liefert keine (nur Lizenzart); wird nicht eingelesen.
- `scripts/fairgate-vorlage.ts`, sein Test, das Make-Ziel und `static/mytco-einlesen-vorlage.csv`
  (bzw. wo die Vorlage liegt) werden entfernt.

### Geburtsdatum im Datenmodell

- Neue Spalte `mitglied.geburtsdatum` (Datum, nullbar), neue Migration.
- Ist ein Geburtsdatum gesetzt, ist der Jahrgang sein Jahr. Der Server sorgt dafür beim Einlesen
  und beim Speichern durch den Mitglieder-Admin.

### Verwaltung (Mitglieder-Admin)

- Formular «Mitglied anlegen/bearbeiten» (`Angabenformular.svelte`): neues freiwilliges Feld
  «Geburtsdatum» (`TT.MM.JJJJ`). Ist es ausgefüllt, folgt der Jahrgang daraus; steht im Feld
  Jahrgang ein anderes Jahr, Feldfehler am Jahrgang «passt nicht zum Geburtsdatum». Leeren des
  Datums lässt den Jahrgang stehen.
- Detailseite und Auskunft (DS-07) zeigen das Geburtsdatum.
- Verlauf und Meldung an das Mitglied (FR-56) nennen nur das Feld «Geburtsdatum».
- Mitgliederliste: keine neue Spalte.

### Mitglied

- Profil zeigt das eigene Geburtsdatum dort, wo heute «Jahrgang …» steht (statt des Jahrgangs,
  wenn vorhanden). Ändern nur über die Mitgliederverwaltung (Satz wie heute bei Name, Jahrgang,
  Nummer).

### Texte der Einlese-Seite

- Seiteninfo, Feldhilfe und Klappe «Aufbau der Datei» beschreiben den Fairgate-Export: in Fairgate
  den Aktualisierungsexport Privatpersonen als CSV holen, die nötigen Spalten in der
  Kontakttabelle sichtbar machen. Die Tabelle zeigt Fairgate-Spalte, Pflicht, Form. Kein Link
  auf eine Vorlage mehr. Neuer Text wird dem PL vor dem Merge gezeigt.

## Doku

- K-45 in `docs/abklaerungen.md`: Export gibt es auch als CSV (`;`, UTF-8 mit BOM); Geschlecht
  `2` = weiblich bestätigt (Mitgliederverwaltung im Probelauf, 05.12.2026); `3` unklar, wird leer.
- K-07: Nachtrag Geburtsdatum (Entscheid PL, 05.12.2026).
- Kommentar in #46: was dieser Teil erledigt, was bleibt.
- `docs/versionen.md` unter «Unveröffentlicht».
- `docs/testgruppe.md` (Voraussetzung «Fairgate-Export umgewandelt», Schritt 0.1) und
  `docs/datenschutz.md` «Testgruppe»/Löschen: für einen späteren Lauf schickt die Regie den rohen
  Export statt der umgewandelten Datei; der laufende Lauf bleibt, wie er ist.

## Nachweis

- Unit-/DB-Tests: Kopfzeile Fairgate, fehlende Spalten mit Fairgate-Namen, übersprungene
  Spalten, Geschlecht-Codes, Datum gültig/ungültig/Zukunft/T.M.JJJJ, Jahrgang folgt Datum,
  Geburtsdatum gespeichert; Formular (Datum ↔ Jahrgang); Auskunft und Profil zeigen das Datum;
  keine Werte in Fehlern.
- E2E: Einlesen mit einer erfundenen Fairgate-Datei bis «angelegt».
- Den echten Export aus `intern/fairgate/` lokal durch `pruefeDatei` schicken, nur Anzahlen
  berichten.
- Screenshot der Einlese-Seite mit Vorschau.

## Dem Bauenden überlassen

- Genaue Form der Vorschau-Zeile «Nicht übernommen».
- Ob die Fairgate-Zuordnung in `verwaltung/einlesen.ts` oder einem eigenen Modul steht.
- Datumsdarstellung im Profil (`TT.MM.JJJJ`).
