# Bauregeln durchsetzen – eine Uhr, Server statt Spiegel, Prüfregeln, Fantasy-Ränder (#118)

Stand 15.12.2026. Grundlage: Issue #118 (Befunde aus der Prüfung Oberfläche/Server und der
Gesamtprüfung von #116, nachgeprüft in der Beobachtungs-Auswertung vom 15.12.2026) und die
Entscheide des Projektleiters (PL) dort und in dieser Session. Das Issue nennt Fundstellen und
Dateien; dieser Entwurf wiederholt sie nur, wo er etwas festlegt.

## Wozu

Mehrere Bauregeln der `CLAUDE.md` gelten heute nur auf dem Papier (Uhr, Logs, keine Datenbank in
Schnittstellen-Dateien), und die Oberfläche rechnet Regeln des Servers mit eigenen Werten nach.
Ändert sich dann nur der Server, zeigt die Oberfläche still Falsches. Ziel ist, dass jede dieser
Regeln eine Prüfung hat, die rot wird, und dass Werte einer Regel nur eine Quelle haben. Dazu drei
Ränder von TCO Fantasy, die die Gesamtprüfung von #116 gefunden hat.

**Ziele**
- Eine Uhr im Betrieb, gebaut in `dienste.ts`; ESLint verhindert eine zweite.
- Schnittstellen-Dateien fragen die Datenbank nicht selbst ab; ESLint verhindert es.
- Logs enthalten nur feste Texte (Ausnahmen benannt); ESLint verhindert anderes.
- Grenzen, Fristen und Zustände, die der Server durchsetzt, liest die Oberfläche vom Server oder
  aus einer mit ihm geteilten Konstante.
- Verschieben im Einzel wie im Doppel nur für aktive Spieler; Fantasy in der «Ansicht als …» ohne
  Tasten, die der Server ohnehin abweist; drei Fantasy-Ränder behoben.

**Nicht-Ziele**
- Keine neuen Personendaten, keine neue Tabelle oder Spalte, keine Migration.
- «Grosse Dateien und Kopien» (CM-Seite, Profil, Anmeldungs-/Doppelliste,
  `fantasy/schnittstellen.ts`, `cm/anmeldungen.ts`) werden nicht aufgeteilt.
- Push-Versand (#63) und Ausnahme `EIGEN` in `routen.test.ts` bleiben, wie sie sind.
- Die Oberfläche behält die Uhr des Geräts (`.svelte`, `src/lib/fantasy/anzeige.ts` u. ä.).

**Was es zum Misserfolg macht**
- Ein Mitglied oder die Verwaltung sieht nach dem Umbau etwas anderes als vorher, ausser an den
  mit **Verhalten** markierten Stellen.
- Eine neue Prüfregel ist aktiv, wird aber bei einem eingefügten Verstoss nicht rot.
- Ein Test bekommt seine Uhr nicht mehr gereicht und läuft still gegen die echte Zeit.

## Entscheide

Vom PL im Issue: eine Uhr aus `dienste.ts` (Punkt 1); Verschieben im Einzel nur für aktive
Spieler (2); der Löschlauf loggt nur Anzahlen (5); ein Branch, Test zuerst.

Von Claude, vom PL in dieser Session bestätigt:
- **`erstelltAm`** von Anlass und Turnier setzt künftig `jetzt` aus den Diensten (statt
  `defaultNow()` der Datenbank). Der Datenbank-Vorgabewert bleibt (keine Migration).
- **Fantasy-Grenzen** aus einer geteilten Konstante (Weg wie `src/lib/fehler.ts`), nicht als Wert
  in jeder Antwort.
- **Fristen der Mitgliedschaft** liefert der Server als fertige Daten, die Oberfläche rechnet
  nicht mehr mit eigenen Fristen.
- **Eigene Teilnahme ohne Aufstellung einer Runde:** Die Seite bleibt bei den eigenen Reitern und
  zeigt «Für Runde N hast du keine Aufstellung.»
- **Prüfung der Logs** als ESLint-Regel, nicht als Prüfskript.

## Ansätze

| Weg | Was | Abwägung |
|---|---|---|
| 1 Ein Branch, Schritte nach Risiko (gewählt) | Erst Prüfregeln und Uhr (nur Inneres), dann die Verhaltensänderungen; je Punkt eigene Commits | Prüfregeln sichern den Rest ab; eine Stelle für Review und `make check` |
| 2 Ein Branch je Punkt | Sechs kleine Branches | Vom PL verworfen: ein Branch, eine Session |
| 3 Erst Oberfläche, dann Regeln | Spiegel zuerst entfernen | Regeln kämen zuletzt und würden Verstösse der Zwischenschritte nicht mehr fangen |

## Entwurf je Punkt

### 1. Eine Uhr

- `dienste.ts` baut **eine** Uhr (`const uhr = () => new Date()`, privat) und reicht sie hinein:
  - in jedes Objekt der `hole…Dienste` als `jetzt` (Login, Passkey, Admin, Mitteilung-Admin,
    Profil, CM, Mitteilung, Anlass, Fantasy, Interclub) und in die Melder/Abrufe, die heute schon
    eine bekommen;
  - in die Fabriken `erstelleLoginDienst`, `erstellePasskeyDienst`, `erstelleZugangDienst`,
    `erstelleEmailWechselDienst`;
  - in `erstelleBremsen` und `new ChallengeSpeicher` (beide rechnen in Millisekunden: dort
    `() => uhr().getTime()`).
- In allen Typen wird `jetzt` **Pflicht** (`jetzt: () => Date` bzw. `() => number`); alle
  Rückfälle (`?? (() => new Date())`, `?? Date.now`, Vorgabewerte) fallen weg. `http.ts` →
  `jetzt(d)` ruft nur noch `d.jetzt()`; ob die Hilfe bleibt, entscheidet der Bau.
- **`/api/sitzung`:** `dienste.ts` bekommt einen Einstieg `holeSitzungDienste()` mit `db`, `jetzt`
  und dem Fantasy-Schalter; `getSitzung(e, d)` nimmt diese Dienste. Die Route nutzt danach nicht
  mehr `holeDb` direkt; die Ausnahme für `/api/sitzung` in `docs/arc42.md` und der Einstieg `db`
  in `routen.test.ts` werden entsprechend nachgeführt (`/api/status` bleibt Ausnahme). Der neue
  Einstieg zählt bei den «genau elf Einstiegen» im Kopf von `dienste.ts` mit.
- **`hooks.server.ts`:** `raeumeAuf` und `schreibeFest` bekommen die Zeit aus `dienste.ts`
  (z. B. ein exportierter Einstieg, der `jetzt` liefert, oder über die Fantasy-Dienste); kein
  `new Date()` mehr im Hook.
- **`erstelltAm`:** `anlass/anlaesse.ts` und `turnier/turniere.ts` setzen die Spalte beim Anlegen
  aus der hineingereichten Zeit.
- **ESLint-Regel** (`no-restricted-syntax`) für `src/lib/server/**` und `src/hooks.server.ts`,
  ausser `src/lib/server/dienste.ts` und Tests: verboten `new Date()` ohne Argument und
  `Date.now` (Aufruf und Weitergabe als Wert). `new Date(x)` bleibt erlaubt.
- Tests, die Dienste bauen, reichen eine Uhr; wo heute der Rückfall greift, ziehen sie mit.
- Nachweis: Probe-Test (siehe Punkt 5) — ein eingefügtes `new Date()` in einem Fachmodul wird rot.

### 2. Verschieben im Einzel nur für aktive Spieler — Verhalten

- Server: `cm/verwaltung.ts` → `verschiebe` antwortet `nicht-gefunden`, wenn `mitglied.status`
  nicht `aktiv` ist (wie `verschiebeDoppel`).
- Oberfläche: `Anmeldungsliste.svelte` sperrt «Verschieben» für nicht aktive Spieler wie
  `DoppelListe.svelte` (`verschiebenGesperrt`), mit derselben Erklärung.
- Test zuerst rot: DB-Test «Verschieben eines nicht aktiven Spielers im Einzel → nicht-gefunden».
  Der Test «FR-04: CM-Aktionen an einer Anmeldung eines gelöschten Mitglieds schreiben keinen
  Verlauf» erwartet danach für Verschieben `nicht-gefunden` und keinen Verlauf.
- FR-46 im Fachmodell nennt die Regel für Einzel und Doppel.

### 3. Werte vom Server statt Spiegel

- **Grenze «3 Anmeldungen»:** Die festen Texte in `clubmeisterschaft/[id]/+page.svelte` (4) und
  `doppel/[kid]/+page.svelte` (1) lesen `cm.grenze`.
- **Wildcard nach Anmeldeschluss:** `ladeCmAnsicht` liefert nach dem Anmeldeschluss nur noch
  Wildcard-Kategorien mit eigener Anmeldung (`anmeldungId !== null`), ohne die Namen der übrigen;
  der Filter in `[id]/+page.svelte` (`wildcardSichtbar`) und in `lib/cm/api.ts` fällt weg. Was
  das Mitglied sieht, bleibt gleich.
- **Fristen der Mitgliedschaft:** Den wirksamen Austritt liefert der Server schon (`loeschtAm`).
  Die Oberfläche rechnet nur noch zwei Vorschauen für die Rückfragen: «heute + 1 Jahr» (Austritt
  jetzt) und «heute + 7 Tage» (Löschung jetzt). Diese beiden Daten liefert künftig der Server in
  der Mitgliedsansicht der Verwaltung, gerechnet mit `FRIST_AUSTRITT`/`BEDENKZEIT` aus
  `admin/mitgliedschaft.ts` und `jetzt` der Dienste. Die Rechnung in `lib/verwaltung/anzeige.ts`
  fällt weg, soweit sie nur diesen Fristen dient.
- **Zustand vor der Löschung:** Der Server liefert `statusVorher` mit; `Mitgliedschaft.svelte`
  leitet ihn nicht mehr aus `austrittAm` ab.
- **Briefe:** `briefMoeglich` und `adresseFehlt` liefert der Server (Regel aus `admin/briefe.ts`);
  `verwaltung/mitglieder/[id]/+page.svelte` rechnet sie nicht mehr selbst.
- **Fantasy-Grenzen:** eine geteilte Datei (z. B. `src/lib/fantasy/grenzen.ts`, importiert
  nichts) mit `MAX_TEAMS = 6`, Spieler je Team und Captain-Anzahl. Der Server
  (`MAX_PLAETZE` in `server/fantasy/aufstellung.ts`) und `lib/fantasy/aufstellung.ts` lesen sie;
  der Text auf `fantasy/mitmachen/+page.svelte` (und die Zahl auf `fantasy/regeln`) setzt sich aus
  ihr zusammen. Aus `src/lib/server/` ist der Import dieser Datei als Wert erlaubt (wie die
  Liste in `fehler.ts`); die ESLint-Importregeln werden, falls nötig, gezielt dafür geöffnet.
- Wo eine Antwort neue Felder bekommt: Test der Schnittstelle zuerst rot; die Oberfläche zeigt
  unverändert dasselbe (E2E der betroffenen Seiten bleiben grün).

### 4. Fantasy in der «Ansicht als …» — Verhalten

- **Entscheid PL (nach der Prüfung des Entwurfs): Aufstellung nur lesen.** In der Ansicht zeigt
  Fantasy die gespeicherte Aufstellung des Mitglieds, aber nichts ist bedienbar: kein Tipp öffnet
  das Auswahlblatt, keine Taste «Aufstellung speichern», kein Link oder keine Taste «Mitmachen»,
  kein Zustand «nicht gespeichert», keine Rückfrage beim Verlassen. Rangliste und Resultate
  bleiben. Die Seite liest die Ansicht dort, wo Interclub sie liest (`nurAnsehen`); die
  Darstellung nimmt, wo es passt, die feste Zeile (`PlatzzeileFest`).
- E2E zuerst rot: In der «Ansicht als …» gibt es auf `/fantasy` und Mitmachen keine Taste
  «Aufstellung speichern» und kein «Mitmachen», ein Tipp auf eine Team-Zeile öffnet nichts, und
  das Verlassen fragt nicht nach.

### 5. Prüfregeln für Schnittstellen-Dateien und Logs

- **Keine Datenbank in Schnittstellen-Dateien:** Die Abfragen in `server/admin/schnittstellen.ts`
  (Status eines Mitglieds) und `server/profil/schnittstellen.ts` (Klassierung/Rufname, Rufname)
  wandern als Funktionen in die Fachmodule ihres Themas. Danach ESLint: Dateien
  `src/lib/server/**/*schnittstellen.ts` importieren weder `db/schema` noch `drizzle-orm`.
  Nachweis per Probe-Test (siehe unten).
- **Löschlauf:** `admin/loeschung.ts` loggt statt der Mitglied-IDs nur die Anzahl der Konten
  (`konten: ids.length`); die drei Erwartungen in `admin/loeschung.db.test.ts` ziehen mit (Test
  zuerst rot).
- **Logs nur feste Texte:** ESLint (`no-restricted-syntax`) unter `src/` (ohne Tests): Ein
  Aufruf `console.*` hat genau ein Argument, und das ist ein Text-Literal ohne Platzhalter.
  Ausnahmen: `server/status.ts` (begrenzter Fehlercode) und der Löschlauf in
  `admin/loeschung.ts` (fester Text und Anzahlen). **Entscheid Claude:** Die Ausnahmen sind
  **enge Selektoren**, die nur genau die eine Aufrufform in genau dieser Datei zulassen (nicht die
  ganze Datei ausgenommen, kein `eslint-disable`, siehe `scripts/fetch-regel.test.ts`: dort zählt
  ein `eslint-disable` nicht als Ausnahme). Ein weiteres `console.error(fehler)` in diesen Dateien
  wird rot. `zeitgeber.ts` (`console.error(art.fehler)`) wird so umgebaut, dass der Aufruf ein
  Literal hat (z. B. der Zeitgeber bekommt eine Funktion, die selbst loggt), oder bekommt einen
  engen Selektor mit Begründung — Entscheid beim Bau, im Bericht genannt.
- **Proben bleiben (Entscheid Claude):** Jede neue Regel (Uhr, Datenbank in Schnittstellen, Logs)
  bekommt einen dauerhaften Probe-Test nach dem Vorbild von `scripts/fetch-regel.test.ts`: Er lintet
  einen eingefügten Verstoss und erwartet Rot, und er belegt, dass die Ausnahmen nur die erlaubte
  Form durchlassen. Mehrere Blöcke mit `no-restricted-syntax` für dieselben Dateien ersetzen sich in
  ESLint still; die neuen Regeln kommen darum mit der bestehenden `fetch`-Regel in gemeinsame Blöcke,
  und die Probe-Tests decken das ab.
- `CLAUDE.md` (Logs, Uhr) und `docs/refactoring-analyse.md` (Lesart der Uhr-Regel) nachführen,
  wo sich der Wortlaut ändert.

### 6. Fantasy-Ränder — Verhalten

- **Eigene Teilnahme ohne gültige Aufstellung:** `getFantasyAufstellung` unterscheidet «die
  eigene Teilnahme hat für diese Runde keine Aufstellung» von «nicht sichtbar». Für die eigene
  Teilnahme antwortet sie mit einer Antwort, aus der die Seite `eigene = true` und «keine
  Aufstellung» liest (Form beim Bau; eine Fehlerantwort nur mit Zusatzangabe nach `fehler.ts`).
  Fremde Teilnahmen verhalten sich wie heute (`nicht-gefunden`, keine Auskunft, ob es eine
  Aufstellung gibt). Die Seite zeigt die eigenen Reiter, «‹ Aufstellung» und den Satz «Für Runde
  N hast du keine Aufstellung.» DB-/Schnittstellen-Test zuerst rot.
- **Handliste:** `scripts/fantasy-spieler.ts` ruft am Ende `legeSchluesselAn` auf. Test zuerst
  rot (Spieler ohne TCO-Einsatz hat nach dem Skript einen Schlüssel).
- **Erinnerung vor dem Stichtag:** `fantasy/melden.ts` zählt als «mit eigener Aufstellung» nur
  Zeilen der offenen Runde mit eigenen Plätzen (nicht leer, nicht übernommen). DB-Test zuerst
  rot.

## Reihenfolge der Umsetzung

1. Löschlauf-Log und Log-Regel (5b)
2. Datenbank aus den Schnittstellen-Dateien, Regel (5a)
3. Eine Uhr, Regel (1)
4. Verschieben im Einzel (2)
5. Werte vom Server (3)
6. Fantasy in der Ansicht (4)
7. Fantasy-Ränder (6)
8. Doku (`CLAUDE.md`, `docs/refactoring-analyse.md`, `docs/arc42.md`, Fachmodell FR-46),
   Eintrag unter «Unveröffentlicht», `make check`, E2E

## Datenschutz

Keine Personendaten neu erhoben oder gezeigt. Der Wildcard-Filter auf dem Server zeigt weniger
(Namen nach dem Anmeldeschluss nicht mehr ausgeliefert); der Löschlauf loggt keine Mitglied-IDs
mehr. `docs/datenschutz.md` ist nicht betroffen.

## Dem Bau überlassen

Namen neuer Funktionen und Felder, genaue Form der Antwort für «eigene Teilnahme ohne
Aufstellung», ob `jetzt(d)` in `http.ts` bleibt, wie `zeitgeber.ts` die Log-Regel erfüllt, wie
der Hook an die Uhr kommt.
