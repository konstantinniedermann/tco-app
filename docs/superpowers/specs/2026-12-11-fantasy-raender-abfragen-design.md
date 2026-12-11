# TCO Fantasy – Ränder der Wertung, Kachel und Reiter, weniger Abfragen (#116)

Stand 11.12.2026. Grundlage: Issue #116 (zwölf belegte Befunde aus der Beobachtungs-Auswertung vom
10.12.2026), die Entwürfe [TCO Fantasy](2026-12-06-tco-fantasy-interclub-design.md),
[Bereich](2026-12-09-tco-fantasy-bereich-design.md) und [Push](2026-12-09-fantasy-push-design.md)
sowie die Entscheide des Projektleiters (PL) in dieser Session.

## Wozu

Live ist aus, heute betrifft keiner der Befunde jemanden. Vor der ersten echten Saison
(Interclub 2027) soll TCO Fantasy aber richtig rechnen, das Richtige anzeigen und die Datenbank
nicht mit Tausenden Einzelabfragen belasten. Die Wertung läuft auf der Startseite, der
Interclub-Seite, im Profil, auf allen Fantasy-Seiten und stündlich im Hintergrund.

**Ziele**
- Punkte zählen nur für Stichtage, an denen die Person Mitglied war (Befunde 1, 2).
- Kachel, Reiter und Auskunft zeigen dasselbe wie die Seiten, auf die sie verweisen (3–6).
- Die Zahl der Abfragen hängt nicht mehr von der Zahl der Teilnehmenden und Runden ab (7, 8).
- Lesende Anfragen schreiben nichts (10); Beitritt und Import sind gegen halbe Zustände
  abgesichert (11, 12).

**Nicht-Ziele**
- Keine gespeicherten Punkte, keine neue Tabelle (Weg 3, verworfen; siehe Ansätze).
- Keine Änderung an Punkteregeln, Rangierung, Sichtbarkeit (FR-59, FR-60, FR-62 bis auf die
  Ränder unten) oder an den Push-Texten (FR-64).
- Keine neuen Personendaten, keine neue Spalte in `mitglied`.

**Was es zum Misserfolg macht**
- Eine Rangliste, ein Push oder die Auskunft zeigen andere Punkte als vor dem Umbau, ausser in
  den Fällen 1 und 2.
- Eine schon festgeschriebene Runde ändert nachträglich ihre Punkte.
- Eine GET-Anfrage schreibt in die Datenbank.

## Entscheide des PL

1. **Wiedereintritt: Die Lücke zählt nicht.** Runden, an deren Stichtag die Person nicht Mitglied
   war, bringen ihr auch nach einem Wiedereintritt keine Punkte. Dasselbe gilt nach dem
   Zurücknehmen einer Löschvormerkung für die Runden der Vormerkung (Vorschlag Claude, dem PL
   genannt).
2. **Löschvormerkung wie Austritt:** Eine vorgemerkte Person behält den Rückfall für Stichtage
   bis `vorgemerktAm`, wie ein Austritt für Stichtage bis `austrittAm`.

**Umsetzung von 1 (Entscheid Claude nach der Prüfung des Entwurfs):** Der stündliche Lauf hält
am Stichtag nicht nur eine übernommene Aufstellung fest, sondern auch «keine»: Ist die Person am
Stichtag nicht Mitglied (Austritt, Vormerkung oder Löschung vor dem Stichtag) und fehlt eine Zeile
der Runde, schreibt `schreibeFest` eine **leere Zeile** (Aufstellung ohne Plätze). Nach einem
Wiedereintritt findet die Regel diese Zeile zuerst und gibt «keine Aufstellung» zurück; die
Runden vor dem Abgang behalten ihre Kopien. Verworfen wurde, das Datum der Rückkehr aus dem
Änderungsverlauf zu lesen: Der Verlauf wird nach 12 Monaten gelöscht (danach kämen die Punkte
der Lücke zurück), sein Zweck im Datenschutzkonzept deckt die Wertung nicht, und die Sperre träfe
auch Runden vor dem Abgang ohne Kopie. Rest-Rand, bewusst hingenommen: War der stündliche Lauf
während der ganzen Abwesenheit aus (`FANTASY=aus`, Zeitgeber aus), fehlen die leeren Zeilen, und
die Lücke zählt wie heute.
3. **Weg 1 für die Abfragen** (siehe Ansätze), bestätigt nach Abschätzung der Mengen.
4. **Reiter folgt dem Zurück-Link** (Entscheid vom 10.12.2026, im Issue): eigene Aufstellung einer
   Runde → Reiter *Aufstellung*, Zurück-Link «‹ Aufstellung»; fremde → *Rangliste*, «‹ Rangliste».

## Ansätze (für 7 und 8)

| Weg | Was | Abwägung |
|-----|-----|----------|
| **1 – Alles laden, dann rechnen (gewählt)** | Je Saison alle Aufstellungen, Plätze und den Mitgliederstand in wenigen Sammelabfragen laden; welche Aufstellung gilt, entscheidet eine reine Funktion ohne Datenbank. | Abfragen fest (Ziel ≤ 10 für `ladeWertung`), Datenmenge klein (100 × 6 Aufstellungen ≈ 3 000 Plätze). Die Regel aus 1 und 2 steht an einer Stelle und ist ohne Datenbank testbar. |
| 2 – Wie heute, gleichzeitig | Schleife bleibt, Abfragen parallel | Gleich viele Abfragen; hilft kaum bei mehr Teilnehmenden. |
| 3 – Punkte speichern | Punkte beim Festschreiben in eine Tabelle | Neue Tabelle; jede Korrektur eines Interclub-Resultats müsste nachführen; widerspricht der Live-Wertung (FR-60). Verworfen. |

## Fachregel «gültige Aufstellung»

Neu als **reine Funktion** in `src/lib/server/fantasy/aufstellung.ts` (Name dem Builder
überlassen, hier `waehleGueltige`):

```
Eingabe: Zeilen der Teilnahme (runde, uebernommenAus, plaetze), Stand der Person
         { status, austrittAm, vorgemerktAm }, Runde { nummer, stichtag }
1. Gibt es eine Zeile der Runde:
   - ohne Plätze (leere Zeile, Entscheid 1) → keine Aufstellung (null)
   - sonst → sie gilt (eigene bzw. «vorrunde» mit uebernommenAus).
2. Sonst Rückfall nur, wenn die Person am Stichtag Mitglied war (`mitgliedAmStichtag`):
   - status 'geloescht' → nein
   - austrittAm gesetzt und < stichtag → nein
   - vorgemerktAm gesetzt und < stichtag → nein            (neu, Entscheid 2)
   - status 'ausgetreten' ohne austrittAm → nein (wie heute)
3. Rückfall = jüngste Zeile mit Plätzen und runde < nummer; herkunft 'vorrunde',
   runde = uebernommenAus ?? runde.
```

Vergleich «< stichtag» wie heute beim Austritt (Austritt *am* Stichtag behält die Runde). Für
die Vormerkung gilt dasselbe. `ladeGueltigeAufstellung` (eine Teilnahme, eine Runde) bleibt als
Hülle für die Stellen, die nur eine brauchen, und nutzt dieselbe Funktion.

**Festschreiben (`schreibeFest`):** Fehlt die Zeile einer vergangenen Runde, dann
- Regel ergibt Rückfall → Kopie mit `uebernommenAus` (wie heute);
- Person am Stichtag nicht Mitglied (`mitgliedAmStichtag` falsch) → leere Zeile
  (`uebernommenAus` leer, keine Plätze);
- sonst (z. B. noch nie aufgestellt) → nichts.
Ein zweiter Lauf schreibt nichts mehr. Leere Zeilen zählen überall als «keine Aufstellung»:
Rangliste der Runde (die Person fehlt dort wie heute), Auskunft, Rundenwahl, Erinnerung.

**Fachmodell:** FR-58, FR-62 und die Zeilen *Aufstellung (Fantasy)* und Zustände in
`docs/fachmodell.md` nachführen: Übernahme nur für Stichtage, an denen die Person Mitglied war
(bis zum Austritt bzw. zur Löschvormerkung); war sie es nicht, hält der Lauf «keine Aufstellung»
fest, auch über einen Wiedereintritt hinaus.

**Datenschutz:** Die Regel liest nur vorhandene Felder (Status, `austrittAm`, `vorgemerktAm`), den
Änderungsverlauf nicht. Eine leere Zeile enthält keine neuen Angaben (Teilnahme, Runde, Zeit),
sie fällt unter die bestehenden Fantasy-Daten. Vor der Umsetzung den Fantasy-Abschnitt in
`docs/datenschutz.md` gegenlesen.

## Sammelabfragen (7, 8, 9)

- **Laden je Saison** (neu, z. B. `ladeAufstellungenDerSaison(db, saison)`): Teilnahmen mit
  Mitgliederstand (eine Abfrage mit Join), alle Aufstellungen der Saison mit ihren Plätzen (eine
  oder zwei Abfragen). Ergebnis: je Teilnahme Stand und Zeilen.
- **`ladeWertung`** rechnet mit diesen Daten in einer Schleife ohne Datenbank. `ladeEigene` läuft
  je Wertung nur einmal (heute über `ladeEinsaetze` und `ladeRundenStand` doppelt).
- **Schnittstellen laden nur, was sie brauchen:**
  - `getFantasy` und `getFantasySpieler` brauchen Einsätze und Rundenstand, keine Rangliste →
    eigener, schlanker Ladeweg ohne Teilnahmen-Schleife.
  - `getFantasyAufstellung` braucht die Einsätze *einer* Runde und für die Rundenwahl nur, für
    welche vergangenen Runden diese Teilnahme eine gültige Aufstellung hat → die Daten der einen
    Teilnahme einmal laden, die Regel je Runde in Speicher anwenden (8). Die Seite
    `/fantasy/aufstellung/[teilnahme]/[runde]` lädt heute zusätzlich die ganze Rangliste, nur um
    `eigene`, Name und Rang zu kennen (`+page.ts`); diese Angaben liefert künftig
    `getFantasyAufstellung` selbst mit (eigene ja/nein, Name, Rang der Runde bzw. gesamt, soweit
    die Seite sie zeigt), damit die Seite keine zweite Wertung auslöst. Sichtbarkeit wie heute
    (FR-62).
  - `getFantasyEinstieg` braucht Gesamtrang und Auszeichnung → volle Wertung, aber gesammelt.
- **Stündlicher Takt:**
  - `meldeResultat` steigt vor `ladeWertung` aus, wenn keine Runde mit Stichtag in den letzten
    21 Tagen liegt (ganzjährig sonst leerer Lauf).
  - `schreibeFest` nutzt dieselben Sammeldaten statt je Teilnahme und Runde zu fragen.
  - `meldeErinnerung` liest `fantasy_aufstellung` nur für Teilnahmen der Saison (9).

**Nachweis (DoD):** Abfragen je Anfrage für Startseite (`getFantasyEinstieg`) und Rangliste
(`getFantasyRangliste`) bei 100 Teilnehmenden × 6 Runden vorher und nachher gezählt (z. B. über
einen zählenden Logger von Drizzle im DB-Test); Zahlen in den PR. Zusätzlich die Ladezeit der
Rangliste vorher/nachher in derselben Testumgebung messen (vom PL gewünscht). Ziel: Abfragen
unabhängig von Teilnehmenden und Runden.

## Anzeige (3–6)

- **3, 4 – Kachel der Startseite:** `getFantasyEinstieg` liefert zusätzlich die Runde, aus der die
  geltende Aufstellung der offenen Runde kommt (`gilt: number | null`; aus `herkunft`/`runde` der
  gültigen Aufstellung). `einstiegStart` (`src/lib/fantasy/anzeige.ts`) schreibt «sonst gilt
  Runde *gilt*»; ist `gilt` `null` und n > 1, ein eigener Satz, z. B. «Runde n: noch nicht
  aufgestellt · bis …» (genaue Worte dem Builder, knapp, im Stil der bestehenden Texte). Andere
  Einstiege (Interclub-Seite, Profil) prüfen, ob sie denselben Text bauen.
- **5 – Reiter:** `fantasyReiterVon` kennt heute nur die Route. Der Reiter der Seite
  `/fantasy/aufstellung/[teilnahme]/[runde]` hängt davon ab, ob die Teilnahme die eigene ist; die
  Seite weiss es schon (`eigene`). Wie der Reiter es erfährt (Ladedaten der Seite, die
  `FantasyReiter` liest, o. ä.), entscheidet der Builder; während der Navigation darf der
  Reiter nicht falsch aufblitzen. UI-Leitbild, Tabelle «Feste Ordnung»: Zeile «Eigene
  Aufstellung (TCO Fantasy) | Aufstellung | „‹ Aufstellung"» ergänzen, bevor der Code kommt.
- **6 – Auskunft:** `ladeFantasy` in `src/lib/server/admin/auskunft.ts` baut die Runden-Zeilen aus
  derselben Regel (gültige Aufstellung je vergangener Runde), damit Total und Zeilen
  übereinstimmen, auch vor dem Festschreiben. Übernommene Runden sind als solche erkennbar (wie
  heute die festgeschriebenen Kopien).

## Absicherungen (10–12)

- **10 – Schlüssel nur schreibend anlegen:** GET-Routen (`/api/fantasy`, `/api/fantasy/spieler`,
  `/api/fantasy/aufstellung/[teilnahme]/[runde]`) lesen Schlüssel nur (neue Lesefunktion, kein
  `insert`). Angelegt werden fehlende Schlüssel im stündlichen Fantasy-Takt vor dem
  Festschreiben, in einer Abfrage (`insert … select … on conflict do nothing`) für **alles, was
  `ladeWaehlbareTeams` anbieten oder eine Seite zeigen kann**: Personennummern der TCO-Seite aus
  `ic_spieler` der Fantasy-Saison und der Vorsaison sowie aus `fantasy_vorgabe` der Saison. Der
  Takt startet zwei Minuten nach dem Serverstart; vor der ersten Runde einer frischen Saison
  stehen die Schlüssel also bereit. Schreibende Wege (`postFantasyAufstellung`,
  `speichereAufstellung`) dürfen weiter fehlende Schlüssel anlegen. Fehlt in einer GET-Antwort ein
  Schlüssel trotzdem (neuer Spieler zwischen Interclub-Abruf und nächstem Takt), lässt sie den
  Spieler weg, statt zu schreiben oder zu scheitern. Seed, `scripts/beispiel-fantasy.ts`, E2E- und
  DB-Tests legen ihre Schlüssel selbst an (heute entstehen sie still beim ersten GET – das
  prüfen).
- **11 – Beitritt in einer Transaktion:** `machMit` legt Teilnahme und Thema *Fantasy* zusammen an.
- **12 – Gleiche Begegnungsnummer in Gruppe und Auf-/Abstieg (Entscheid Claude):** Statt den
  Import abzuweisen (das stoppte den Abruf der ganzen Saison für alle Teams, auch die
  Endstand-Meldungen, wegen eines Falls, der in den Daten nie vorkam), lösen `spieler.ts`
  (`rundeVon`/`datumVon`) und `einsatz.ts` (`ladeEigene`) denselben Fall gleich auf: beide nehmen
  die Gruppe. Ein DB-Test mit derselben Nummer in beiden Listen belegt, dass Runde und Einsatz
  übereinstimmen. Der Import bleibt unverändert.

## Tests (TDD, jeweils vorher rot)

- Reine Funktion der Regel: Tabelle der Fälle (eigene Zeile, Kopie, leere Zeile, Rückfall,
  Rückfall über eine leere Zeile hinweg, Austritt vor/am Stichtag, Vormerkung vor/am/nach
  Stichtag, gelöscht).
- DB-Tests: 1 (Austritt, Lauf schreibt leere Zeilen, Wiedereintritt: Lücke bleibt 0, Runden vor
  dem Abgang behalten ihre Punkte; ebenso Vormerkung und Zurücknahme; den bestehenden Test
  «wieder aufgenommen … Übernahme» in `aufstellung.db.test.ts` auf die neue Regel umstellen), 2,
  6, 11, 12; Zählung der Abfragen (7, 8);
  `schluesselFuer` aus keiner GET-Route (10, Verhaltenstest: GET legt keine Zeile in
  `fantasy_spieler` an).
- Gleichheit: Für die bestehenden Wertungs-Tests bleiben alle Ergebnisse gleich (Ranglisten,
  Gesamt, Pushes), ausser in den Fällen 1 und 2.
- E2E: Kachel-Text (3, 4) und Reiter (5); E2E nur über `make e2e`.

## Dem Builder überlassen

Namen der neuen Funktionen, Aufteilung von `ladeWertung` in Ladeweg und Rechnung, Form der
Rückgabe an `FantasyReiter`, genaue Kachel-Worte ohne gültige Aufstellung (knapp, im Stil der
bestehenden Texte), wie die Abfragen im Test gezählt werden.

## Abschluss

- Eintrag unter «Unveröffentlicht» in `docs/versionen.md` (Code).
- Fachmodell (FR-58, FR-62, Aufstellung), UI-Leitbild (Feste Ordnung), Haken der DoD in #116.
