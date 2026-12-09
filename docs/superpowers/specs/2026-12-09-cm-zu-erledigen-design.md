# CM-Verwaltung: «Zu erledigen» und «Nicht mehr dabei» (#110)

## Warum

Rückmeldung des CM-Admins aus dem Probelauf: Einen Wildcard-Antrag sieht man nur, wenn man die
Kategorie öffnet, obwohl er Arbeit für die Verwaltung ist. Der Projektleiter will deshalb auf der
Turnierseite alles sehen, was der CM-Admin noch erledigen muss (Teil 1). Dazu soll man ein Bild
bekommen, wer angemeldet war und nicht mehr dabei ist (Teil 2).

## Ziele, Nicht-Ziele

- Ziel: Auf der Turnierseite stehen alle offenen Punkte des Turniers, und jeder führt in einem Tipp
  zur betroffenen Zeile der Kategorie. Die Turnierliste nennt die Zahl.
- Ziel: In jeder Kategorie zeigt eine Liste, wer dort angemeldet war und jetzt nicht mehr ist.
- Nicht-Ziel: Entscheiden oder Korrigieren auf der Turnierseite. Das bleibt in der Kategorie.
- Nicht-Ziel: ein Protokoll aller Bewegungen. Wer zurückgezogen hat (Mitglied, CM-Admin, App),
  wird nicht gespeichert und nicht gezeigt.
- Anti-Ziel: Leute als «nicht mehr dabei» zeigen, die noch dabei sind. Das kann durch
  Zusammenlegen, Partnerwechsel oder Verschieben passieren.

## Wege (entschieden)

- **Gewählt: A.** Eine Karte mit Links auf der Turnierseite, entschieden wird in der Kategorie.
- **Verworfen: B.** Wildcard direkt in der Karte entscheiden: Derselbe Entscheid stünde an zwei
  Orten, was mehr Bau- und Testaufwand bedeutet.
- **Verworfen: C.** Nur Plaketten in der Kategorien-Tabelle: Man sieht nicht wer, und muss die
  Kategorie trotzdem öffnen.
- **Teil 2 pro Person statt pro Anmeldung.** Mehrere technische Abläufe schliessen Anmeldungen,
  obwohl die Person weiterspielt: `bildePaar` beim Zusammenlegen zweier Suchender, `aenderePartner`
  (altes Paar zurückgezogen, neues angelegt). Pro Person filtert das heraus.

## Teil 1: Karte «Zu erledigen»

Sie steht zuoberst auf der Turnierseite (`/verwaltung/turniere/[id]`), vor «Nachrichten», nach
dem Grundsatz «oben handeln». Es ist eine `.karte` mit Titel «Zu erledigen» und rechts der
Plakette «n offen» (`plakette-offen`, nur wenn n > 0), wie bei «Nachrichten». Jeder Punkt ist ein
`a.kachel.karte-teil` «Kategorie · Name · Art ›». Gibt es keinen Punkt: «Nichts zu erledigen.».

| Art | Bedingung | Text | Sprungziel in der Kategorie | zählt |
|---|---|---|---|---|
| Wildcard-Antrag | Einzel-Anmeldung *beantragt* | «Wildcard-Antrag» | `#anmeldung-{id}` | ja |
| Sucht Partner | aktive Doppel-Anmeldung mit genau einem Spieler | «sucht Partner» | `#suchend-{id}` | ja |
| Anfrage offen | offene Partner-Anfrage in einer Doppel-Kategorie | «Anfrage an <Name>» (Name des Anfragenden in der Spalte Name) | `#anfrage-von-{id}` | ja |
| Klassierung fehlt | aktive Anmeldung, einem Spieler fehlt die Klassierung | «Klassierung fehlt» | Zeile der Anmeldung | ja |
| Ausgetreten / wird gelöscht / gelöscht | aktive Anmeldung eines Spielers mit diesem Mitgliedsstatus | Plakette wie `mitgliedVermerk` | Zeile der Anmeldung | **nein**, nur Hinweis |

Regeln:
- Es zählen nur aktive Kategorien, abgesagte nicht.
- Die Karte gibt es nur, wenn das Turnierjahr ≥ dem laufenden Jahr ist (Schweizer Zeit, dieselbe
  Regel wie `kontaktSichtbar`). Bei vergangenen Turnieren fehlt die Karte, und die Spalte der
  Turnierliste bleibt leer.
- Reihenfolge: zuerst zählende Punkte nach Art (Reihenfolge wie in der Tabelle), dann nach
  Kategorie (Reihenfolge der Kategorien-Tabelle), dann nach Name; Hinweise zuletzt.
- Ein Spieler mit fehlender Klassierung und Austritt erscheint zweimal (zwei Arten). Gewollt.
- Kein Kommentar und keine Kontaktdaten in der Karte.
- Im Doppel nennt «Name» den betroffenen Spieler (Klassierung, Status) bzw. den Suchenden oder
  Anfragenden.

**Turnierliste** (`/verwaltung/turniere`): neue Spalte «Zu erledigen» mit der Zahl der zählenden
Punkte (leer bei 0 und bei vergangenen Turnieren). «Offen» bleibt für die Gespräche mit der
Turnierleitung.

**Daten:** Es gibt keine neue Schnittstelle. `TurnierDetail` bekommt `zuErledigen` (Liste) und
`TurnierZeile` bekommt `zuErledigen` (Zahl). Die Berechnung liegt im Modul `cm` (z. B.
`src/lib/server/cm/pendenzen.ts`); `turnier/turniere.ts` darf `cm` schon importieren.

## Teil 2: «Nicht mehr dabei» in der Kategorie

Unter der Anmeldeliste der Kategorie (Einzel `Anmeldungsliste`, Doppel `DoppelListe`) steht ein
zugeklappter Aufklappbereich (`.karte.klappe`) «Nicht mehr dabei», mit der Zahl leise rechts. Er
fehlt, wenn die Liste leer ist. Darin ist eine Tabelle mit Name, «angemeldet am» und
«zurückgezogen am», die neueste Abmeldung zuoberst. Bei abgelehnten Wildcards steht in der Zeile
die Plakette «abgelehnt».

Regel pro Person und Kategorie:
- Eine Person steht in der Liste, wenn sie in dieser Kategorie mindestens eine Anmeldung mit Status
  *zurückgezogen* oder *abgelehnt* hat und **keine** aktive (*bestätigt*, *beantragt*).
- «angemeldet am» ist das früheste `angemeldetAm` ihrer geschlossenen Anmeldungen.
- «zurückgezogen am» ist das späteste `geaendertAm` ihrer geschlossenen Anmeldungen. Das ist
  verlässlich: Zurückziehen, Ablehnen, Austritt und die Doppel-Abläufe setzen `geaendertAm`; eine
  neue Anmeldung ist eine neue Zeile; die Löschung leert Kommentare, ohne `geaendertAm` anzufassen.
- Plakette «abgelehnt», wenn die späteste geschlossene Anmeldung *abgelehnt* ist.
- Wer in eine andere Kategorie verschoben wurde, erscheint nicht: Die Zeile wandert mit.
- Eine gelöschte Person erscheint mit dem Namen, der bleibt (wie in der Anmeldeliste).

**Daten:** neue lesende Schnittstelle `GET /api/admin/kategorien/[id]/nicht-mehr-dabei` für
beide Arten, über `liest(d, e, 'cm', …)`, eingetragen in `CM_ADMIN_SCHNITTSTELLEN` und den
Listen der Tests. Die Antwort enthält nur `mitgliedId`, `name`, `mitgliedStatus`,
`angemeldetAm`, `zurueckgezogenAm` und `abgelehnt`, ohne E-Mail, Telefon oder Kommentar (K-42
gilt nur für aktive Anmeldungen; Ausblenden ist kein Schutz).

## Rechte und Datenschutz

- Wer den Bereich CM liest, sieht beides: der CM-Admin, und der MyTCO-Admin nur lesend.
- Teil 1 bringt keine neuen Daten und keinen neuen Kreis.
- Teil 2 erweitert die Sicht des CM-Admins auf geschlossene Anmeldungen (Name und Daten). Die
  Daten bleiben laut `docs/datenschutz.md` («CM-Anmeldungen bleiben beim vergangenen Turnier»)
  ohnehin gespeichert. **Zuerst** kommt der Satz in die Rollentabelle von `docs/datenschutz.md`
  (Zeile CM-Admin) mit Änderungseintrag. Dann wird die Datenschutzerklärung geprüft; bei gleichem
  Zweck (Organisation der CM) bleibt sie voraussichtlich unverändert.

## Doku

- Fachmodell: neue FR(s) für «Zu erledigen» und «Nicht mehr dabei». Vor dem Merge die Nummer
  gegen `dev` prüfen (parallele Branches).
- UI-Leitbild: Es sind nur bestehende Bausteine im Einsatz (Karte, Kachel als Kartenteil,
  Aufklappbereich, Tabelle, Plakette). Das Leitbild wird nur ergänzt, wo es ein Beispiel nennt.
- Seiteninfo von Turnierliste, Turnierseite und Kategorie prüfen. Neue Texte zeigt der Builder dem
  Projektleiter vor dem Merge.
- `docs/rollen-und-rechte.md`: Zeile zu den Anmeldungen ergänzen, falls die Matrix die geschlossenen
  nicht abdeckt.
- `docs/versionen.md`: Eintrag unter «Unveröffentlicht».

## Dem Builder überlassen

- Ob der Sprung zur Zeile die Zeile hervorhebt: nur, wenn es im Leitbild einen Baustein dafür gibt.
  Sonst reicht der Sprung, der unter dem klebenden Seitenkopf landen muss (`scroll-margin`
  prüfen).
- Schnitt der Funktionen im Modul `cm` und Abfrageform (eine Abfrage pro Turnier statt pro
  Kategorie, wo es einfach geht).
- Wie die Karte auf dem Handy umbricht: Kachel-Text darf zweizeilig werden.

## Nachweis

- DB-Tests: jede Art erscheint unter ihrer Bedingung, Hinweise zählen nicht, abgesagte Kategorien
  und vergangene Turniere zeigen nichts; «Nicht mehr dabei» zeigt Zurückgezogene und Abgelehnte,
  aber nicht Zusammengelegte, Partnergewechselte, Verschobene und Wieder-Angemeldete.
  Die Antwort hat keine Kontaktdaten.
- Rechte-Matrix: Die neue Schnittstelle liest nur mit `cm` oder `mytco`.
- E2E: Die Karte nennt einen Wildcard-Antrag, ihr Link landet in der Kategorie bei der Zeile, die
  Zahl steht in der Turnierliste; nach einer Abmeldung steht die Person unter «Nicht mehr dabei».
- Screenshot der Turnierseite und der Kategorie für den Projektleiter (erfundene Daten).
