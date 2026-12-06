# Essen ja/nein bei der Anmeldung zu einem Anlass — Design

Ergänzung zu [#52](https://github.com/konstantinniedermann/tco-app/issues/52) und zum
[Design GV-Anmeldung](2026-11-05-gv-anmeldung-design.md), nach den Antworten des Vorstands auf
K-50.1 und K-50.2.

## Absicht

Der Vorstand will mit der Anmeldung zur GV gleich das Essen danach anmelden lassen (K-50.2). Heute
führt das Präsidium die Liste per Mail und Telefon (K-50.1). Darum bekommt der Präsident die Rolle
Mitglieder-Admin und sieht die Anmeldungen in MyTCO (Entscheid Projektleiter).

## Ziele, Nicht-Ziele

- Ziel: Pro Anlass entscheidet der Mitglieder-Admin, ob es ein Essen gibt. Wer bei so einem Anlass
  «Ich komme» wählt, sagt zusätzlich «Essen ja / nein». Die Verwaltung sieht pro Person die Antwort
  und die Zahl fürs Essen.
- Nicht-Ziel: Begleitperson, Menüwahl, frei wählbare Zusatzfragen pro Anlass (später möglich).
- Nicht-Ziel: Anmeldung nur zum Essen ohne den Anlass.
- Anti-Ziel: Angaben zu Unverträglichkeiten oder Ernährung — das wären Gesundheitsdaten.
- Kein Code für die Rolle: Der MyTCO-Admin vergibt sie auf der Seite *Rollen*.

## Ansätze

1. **Zwei neue Felder (gewählt):** `anlass.mit_essen` (Wahrheitswert, Vorgabe nein) und
   `anlass_anmeldung.essen` (Wahrheitswert, nullbar). Klein, passt zum gebauten Stand, ein Check in
   der Datenbank hält die Regel.
2. Frei wählbare Zusatzfragen pro Anlass: flexibel, aber deutlich mehr Bau für eine einzige Frage.
3. Essen als dritte Antwort («kommt mit Essen»): macht Zählen und Abmeldung umständlich.

## Verhalten

- **Anlass erfassen/ändern:** Ankreuzfeld «Mit Essen danach» im Formular der Verwaltung.
- **Anmelden:** Bei einem Anlass mit Essen erscheint unter «Ich komme» die Frage «Essen danach?»
  mit Ja/Nein, ohne Vorauswahl; ohne Antwort lässt sich «Ich komme» nicht senden (Feldfehler).
  Bei «Ich komme nicht» gibt es keine Essensfrage, `essen` bleibt leer.
- **Regel in der Datenbank:** `essen` ist leer, wenn die Antwort «kommt-nicht» ist. Ob der Anlass
  ein Essen hat, prüft die Fachfunktion: ohne `mit_essen` speichert sie keine Essensangabe (still
  leer, damit ein gerade entfernter Haken keinen Fehler beim Mitglied auslöst); mit `mit_essen` und
  «kommt» ohne Angabe meldet sie den Feldfehler, und die Seite blendet die Frage ein.
- **Haken später gesetzt:** Bestehende Anmeldungen «kommt» haben noch keine Essensangabe; die Liste
  zeigt «offen», das Mitglied sieht die Frage auf der Anlass-Seite und kann bis zum Anmeldeschluss
  nachtragen.
- **Haken entfernt:** Die Essensangaben des Anlasses werden im selben Schritt gelöscht
  (Datenminimierung).
- **Verwaltung:** In der Tabelle der Antworten eine Spalte «Essen» (ja / nein / offen, leer bei «kommt nicht») und eine
  Kennzahl «essen mit», beides nur bei Anlässen mit Essen.
- Kalenderdatei und Mitteilungen ändern sich nicht. Die Startseiten-Kachel nennt den Stand «Du
  kommst, mit Essen» bzw. «ohne Essen» und fragt bei offenem Essen nach (Entscheid beim Bau: sonst
  erfährt das Mitglied von einem nachträglichen Essen nichts).
- Wer das Häkchen entfernt, sieht vor dem Speichern: «Beim Speichern werden die Angaben zum Essen
  gelöscht.» (Befund aus dem Review).

## Datenschutz (vor dem Bau)

`docs/datenschutz.md` und Datenschutzerklärung: Die Anmeldung zu einem Anlass umfasst neu
«Essen ja/nein»; gleiche Sichtbarkeit (Mitglied die eigene, Mitglieder- und MyTCO-Admins alle) und
gleiche Löschfrist wie die Anmeldung. Der Präsident als Mitglieder-Admin sieht damit alle
Mitgliederdaten — so entschieden; Besetzung in `docs/rollen-und-rechte.md` nachführen.

## Abklärungen

K-50.1 und K-50.2 nach *Beantwortet*. Die Stellen mit `Annahme/Vorschlag K-50` werden aufgelöst:
Anmeldeschluss-Vorschlag und «gilt für alle aktiven Mitglieder» sind mit K-50.2 bestätigt; wer die
Liste sieht und die Löschfrist bleiben offen und werden zu `K-50.3`.

## Dem Bau überlassen

Beschriftungen nach dem UI-Leitbild (Auswahlfläche wie bei «Kommst du?»), Name des Fehlerworts
für die fehlende Essensangabe, Form der Migration.
