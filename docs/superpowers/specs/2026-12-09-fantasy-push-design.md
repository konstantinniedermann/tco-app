# TCO Fantasy – Push mit Rundenresultat und Erinnerung (#108)

Stand 09.12.2026. Grundlage: [Entwurf TCO Fantasy](2026-12-06-tco-fantasy-interclub-design.md),
Abschnitt «Benachrichtigung», und die Entscheide des Projektleiters (PL) in dieser Session.

## Wozu

Die Mitglieder sollen während der Interclub-Saison regelmässig in die App kommen. Ein kurzer Push
nach jeder Runde (eigene Punkte, eigener Rang) und eine Erinnerung vor dem Stichtag holen sie
zurück.

**Ziele**
- Jede Person, die bei Fantasy mitspielt, bekommt pro Runde höchstens einen Resultat-Push und
  höchstens eine Erinnerung.
- Nur Push, Texte kurz.
- Abstellbar über ein eigenes Thema «Fantasy» im Profil.

**Nicht-Ziele**
- Keine E-Mail, kein Rückfall auf E-Mail.
- Kein zweiter Push «jetzt fertig» nach einem vorläufigen.
- Kein Thema «Fantasy» im Mitteilungsformular der Verwaltung. Das Thema gilt nur für diese
  automatischen Pushes.

**Was es zum Misserfolg macht**
- Ein Push nennt andere Personen (DS-05) oder kommt doppelt.
- Ein Push-Schwall für alte Runden, wenn die Funktion zum ersten Mal läuft (Einspielen,
  Beispiel-Saison auf Test).

## Entscheide des PL

| Frage | Entscheid |
|---|---|
| Bauweise | Merker in einer Tabelle, Fachfunktion im stündlichen Fantasy-Takt (wie Interclub-Push, #81) |
| Rang im Resultat-Push | Rang der Runde: «Runde 3: 47.0 Punkte, Rang 12» |
| Wann das Resultat | sobald alle Begegnungen der Runde einen Bericht haben; sonst am Stichtag der nächsten Runde mit «vorläufig» |
| Letzte Runde | nur wenn fertig; fehlt ein Bericht dauerhaft, kommt kein Push |
| Erinnerung an wen | an alle Teilnehmenden ohne eigene gespeicherte Aufstellung für die Runde, auch an die, deren Vorrunde übernommen würde; ein Text für alle |
| Erinnerung wann | am Vortag des Stichtags um 18 Uhr. Der Stichtag heisst in der App «Fr 13.03., 24 Uhr», die Erinnerung kommt also am Donnerstag um 18 Uhr |
| Thema | «Fantasy», geht beim Beitritt an; für schon Teilnehmende schaltet es die Migration an |

## Ansätze

| | Ansatz | Dafür | Dagegen |
|---|---|---|---|
| **A** | **Merker-Tabelle, Fachfunktion im Fantasy-Takt (gewählt)** | gleiches Muster wie der Interclub-Push; «höchstens einmal» steckt im Primärschlüssel; läuft auch lokal und auf Test | eine neue Tabelle |
| B | Resultat direkt nach dem Interclub-Abruf | Push sofort nach dem Bericht | Erinnerung braucht trotzdem den Takt; der Abruf läuft lokal nie; Interclub müsste Fantasy kennen (falsche Importrichtung) |
| C | Spalte «zuletzt gemeldete Runde» an der Teilnahme | keine neue Tabelle | Resultat und Erinnerung schwer zu trennen; an die Teilnahme gebunden |

## Bau

### Merker: einer pro Runde und Art, nicht pro Konto

Neue Tabelle `fantasy_gemeldet` (Saison, Runde, Art `resultat` | `erinnerung`, gemeldet am),
Primärschlüssel (Saison, Runde, Art). **Entscheid Claude:** Der Merker hängt an der Runde, nicht
am Konto, genau wie `ic_gemeldet` an der Begegnung. Ein Lauf trägt den Merker ein und schickt
dann allen Empfängern ihren eigenen Text. Jedes Konto bekommt so pro Runde und Art höchstens
einen Push, und die Tabelle enthält keine Personendaten: Datenschutzkonzept und Auskunft
brauchen keine neue Angabe. Folge, bewusst hingenommen: Wer das Thema erst nach dem Versand
einschaltet oder erst nach 18 Uhr am Vortag beitritt, bekommt für diese Runde nichts.

Wie bei `meldeEndstaende`: zuerst eintragen (`onConflictDoNothing` + `returning`), nur bei einem
neu eingetragenen Merker senden. Scheitert ein Versand, gibt es keinen zweiten Versuch.

### Fachfunktion `meldeFantasy`

Neue Datei `src/lib/server/fantasy/melden.ts`. Bekommt Datenbank, Push-Versender (oder `null`),
Adresse und `jetzt` hineingereicht (Dienste-Form wie `MeldeDienste`), kennt kein HTTP, wirft nie
und loggt nur einen festen Text. Ohne Fantasy-Saison: nichts.

**Resultat für Runde R** (nur Runden, deren Stichtag vorbei ist, also aus `ladeWertung`):
1. *Fertig* (`fehlend === 0`): melden.
2. *Nicht fertig* und es gibt eine nächste Runde, deren Stichtag erreicht ist: melden mit
   «vorläufig». Die nächste Runde ist die nächste in `ladeRunden` (nach Nummer).
3. *Nicht fertig* und R ist die letzte Runde: nicht melden.
4. **Frische (Entscheid Claude):** nur, solange der Stichtag von R höchstens 21 Tage zurückliegt.
   Das deckt Pausen zwischen Runden (Pfingsten) ab.
5. **Nur die neueste (Entscheid Claude, nach der Prüfung des Entwurfs):** Kommen in einem Lauf
   mehrere Runden in Frage, wird nur die neueste gemeldet; die älteren trägt der Lauf still als
   gemeldet ein. Im normalen Saisonlauf kommt nie mehr als eine Runde gleichzeitig in Frage. Die
   Regel verhindert den Schwall beim ersten Lauf, nach einem Ausfall und nach einem neuen Lauf der
   Beispiel-Saison auf Test (dort liegen Runde 1 und 2 nur wenige Tage zurück, die Frische allein
   hilft nicht).

Empfänger: jede Zeile der Rangliste der Runde (also wer für R eine gültige Aufstellung hatte),
deren Mitglied ein Konto hat mit Thema Fantasy an, Status `aktiv`, nicht gesperrt, mit mindestens
einem Push-Abo. Text je Konto mit den eigenen Zahlen.

**Erinnerung für die offene Runde R** (`offeneRunde`):
- Zeitfenster: von Vortag des Stichtags 18:00 Uhr (Zürich) bis zum Stichtag. Der Stichtag ist
  0 Uhr am Spieltag. Das Fenster beginnt also zwei Kalendertage vor dem Spieltag um 18 Uhr
  Zürcher Zeit (über `zuerichZuUtc`, damit die Sommerzeit stimmt).
- Liegt der Lauf im Fenster: Merker eintragen, dann an alle Teilnahmen der Saison ohne eigene Zeile
  in `fantasy_aufstellung` für R senden (Konto-Bedingungen wie oben).
- Verpasst der Takt das ganze Fenster (Server aus), entfällt die Erinnerung.

**Texte** (Titel «TCO Fantasy», Ziel `/fantasy`):
- Resultat: «Runde 3: 47.0 Punkte, Rang 12»
- Resultat vorläufig: «Runde 3 (vorläufig): 47.0 Punkte, Rang 12»
- Erinnerung: «Runde 3: Aufstellung bis Fr 13.03., 24 Uhr» (Tag wie `aendernBisText` in der App).
  **Entscheid Claude:** kein «morgen», weil ein Lauf nach einem Neustart auch erst am Freitag
  im Fenster liegen kann; der genannte Tag stimmt immer.
- Punkte mit einer Nachkommastelle wie in der App (`punkteText`, de-CH). Die Server-Funktion
  formatiert selbst gleich; die Oberflächen-Datei wird nicht importiert.

### Beispiel-Saison auf Test

`scripts/beispiel-fantasy.ts` baut die Beispiel-Saison mit der Nummer, die später die echte Saison
bekommt. **Entscheid Claude:** `loescheSaison` (neuer Lauf und `--weg`) löscht auch die Merker
dieser Saison. Sonst würden nach dem echten Import die Runden mit derselben Nummer nie gemeldet.
Ein neuer Lauf auf Test meldet dann wieder höchstens die neueste Runde (Regel 5).

### Zeitgeber

Im bestehenden Fantasy-Takt in `src/hooks.server.ts` (stündlich, nur mit `FANTASY=an`, aus mit
`ZEITGEBER=aus`): nach `schreibeFest` `meldeFantasy`, unabhängig voneinander (`try/finally` wie
beim Interclub-Takt). Den Push-Versender baut eine neue Funktion in `src/lib/server/dienste.ts`
(Dienste entstehen nur dort).

### Thema «Fantasy»

- Migration: Spalte `konto.thema_fantasy`, `boolean not null default false`. Dieselbe Migration
  setzt das Thema für jedes Konto an, dessen Mitglied schon eine Fantasy-Teilnahme hat (Entscheid
  PL: auf Test ist Fantasy an, die Testgruppe spielt schon mit). Dank Regel 5 kommt nach dem
  Einspielen höchstens ein Push pro Person.
- `machMit`: Wird die Teilnahme neu angelegt, setzt sie `thema_fantasy = true` am Konto des
  Mitglieds. Ein zweiter Beitritt zur selben Saison (Konflikt) schaltet ein abgestelltes Thema
  nicht wieder an.
- `Thema` bekommt `fantasy`. `pruefeThemen`, `ladeEinstellungen` und `setzeThemen` nehmen es mit.
  Die Empfänger-Abfragen der Mitteilungen (`empfaenger.ts`) bleiben unverändert.
- Profil (`Benachrichtigungen.svelte`): Schalter «Fantasy» nur, wenn Fantasy eingeschaltet ist
  (`sitzung.fantasy`); sonst unsichtbar, sein Wert geht beim Speichern unverändert mit.
- Verwaltung: Karte «Einstellungen» auf der Detailseite und Auskunft (DS-07) nennen «Fantasy» in
  der Liste der Themen (`THEMA_NAME`).

## Tests (Definition of Done)

DB-Tests gegen die echte Datenbank, Push-Versender als Attrappe:
- genau ein Resultat-Push pro Runde und Konto, auch nach einem zweiten Lauf;
- mehrere Runden gleichzeitig in Frage: nur die neueste wird gesendet, die älteren gelten als
  gemeldet;
- fertig ohne «vorläufig»; nicht fertig vor dem nächsten Stichtag: nichts; ab dem nächsten
  Stichtag: «vorläufig»; letzte Runde nicht fertig: nichts;
- nach einem vorläufigen Push kein zweiter, wenn die Runde fertig wird;
- Frische: Runde älter als 21 Tage: nichts;
- Erinnerung nur im Fenster, nur ohne eigene Aufstellung (auch wenn die Vorrunde übernommen würde),
  höchstens einmal;
- kein Push ohne Thema, ohne aktives Mitglied, mit gesperrtem Konto;
- der Text nennt nur eigene Punkte und eigenen Rang;
- Beitritt schaltet das Thema an; ein erneuter Beitritt schaltet ein abgestelltes Thema nicht an;
  Themen-Schnittstelle nimmt `fantasy` an und weist eine Anfrage ohne das Feld ab.

Dazu ein E2E-Test für den Schalter «Fantasy» im Profil (sichtbar mit Fantasy, speichert) und der
Push-Nachweis lokal mit Playwright und `getNotifications()` (Nachweis, nicht im Repo).

## Doku

- `docs/datenschutz.md`: Thema *Fantasy* und Push von «geplant» auf umgesetzt (#108).
- `docs/fachmodell.md`: Konto (Thema *Fantasy*), neue Fachregel für Zeitpunkte und Regeln der
  Fantasy-Pushes (nächste freie FR-Nummer, vor dem Merge gegen `dev` prüfen).
- `docs/datenschutzerklaerung.md` stimmt schon und bleibt.
- Eintrag unter «Unveröffentlicht» in `docs/versionen.md`.

## Dem Bauenden überlassen

Aufteilung in Funktionen, genaue Abfragen, Name der Dienste-Funktion, Form der Testdaten. Wo
der Entwurf schweigt, gilt das Muster von `src/lib/server/interclub/melden.ts`.
