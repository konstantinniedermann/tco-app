[← Übersicht](index.md)

# Architektur nach arc42

Gesamtbild von MyTCO für die Nachfolge im Verein, den Website-Betreuer von tcolten.ch und
neue Claude-Sessions. Diese Seite verweist auf die Einzeldokumente und wiederholt sie nicht;
was dort steht, gilt. Kapitel ohne eigene Aussage fehlen (Laufzeitsicht: Login-Ablauf im
[Sicherheitskonzept](sicherheitskonzept.md#login); Begriffe im [Glossar](glossar.md)).

## 1 Ziele und Randbedingungen

MyTCO ist die Mitglieder-App des Tennis-Club Olten: Login ohne Passwort, eigene Angaben,
Anlässe, Mitteilungen per Push und E-Mail, Anmeldung zur Clubmeisterschaft, später deren
Resultate und Lizenzanträge.
Mitglieder-Admins pflegen darin die Mitglieder, CM- und Lizenz-Admins ihre Bereiche, der
MyTCO-Admin vergibt die Rollen. Umfang und Termine: [Roadmap](roadmap.md),
[Anforderungen](anforderungen/anforderungen.md).

| Qualitätsziel | Bedeutet | Anforderung |
|---------------|----------|-------------|
| **Einfach für alle** | Mitglieder jeden Alters kommen ohne Hilfe hinein und zurecht; zuerst fürs Handy | N-BARRIEREFREI-01, N-DESIGN-02 |
| **Datenschutz** | Nur nötige Daten, in der Schweiz oder EU/EWR, nach nDSG; Kontaktdaten anderer nur, soweit der Verein es festlegt | N-DATENSCHUTZ-01, -02 |
| **Übergabefähig** | Ehrenamtlich betreut; Ziel ist, dass eine Nachfolge übernehmen kann, heute nur geplant zusammen mit dem Projektleiter (siehe Kapitel 11) | [Betrieb und Übergabe](betrieb-und-uebergabe.md) |

**Randbedingungen:** laufende Kosten im niedrigen dreistelligen Bereich pro Jahr
(N-KOSTEN-01, [Kosten](kosten.md)); Daten in der Schweiz oder EU/EWR (DS-01), der Server in
der Schweiz ([ADR-003](adr/adr-003-hosting-infomaniak-vps.md)); vorerst
ohne Anbindung an Fairgate und ohne Einbindung in tcolten.ch (N-EIGENSTAENDIG-01); der Code
entsteht mit Claude Code, die Regeln dafür erzwingen Prüfungen in Hook und CI.

## 3 Kontextabgrenzung

```mermaid
flowchart LR
  M([Mitglieder, Handy oder PC]) -->|Browser, App auf dem Startbildschirm| APP[MyTCO]
  A([Admin-Rollen]) -->|Verwaltung im selben Browser| APP
  APP -->|Einmal-Codes, Bestätigungen| MAIL[Mail-Versand]
  MAIL --> M
  BRIEF[Login-Brief auf Papier] -->|Brief-Code, QR-Code| M
  APP -->|Druckansicht| BRIEF
  DNS[DNS von tcolten.ch bei Metanet] -.->|my.tcolten.ch zeigt auf den Server| APP
  FG[Fairgate] -.->|Mitgliederliste als Datei, geplant| APP
  APP -.->|Liste Für Fairgate, Mitglieder-Admin überträgt von Hand| FG
  APP -.->|Lizenznummern, später| ST[Swiss Tennis Advantage]
  ST -.->|Gruppen und Tableaus als Excel, später| APP
  IC[Swiss Tennis Interclub-Schnittstelle] -->|Teams und Resultate des Vereins, stündlich bzw. täglich vom Zeitgeber| APP
  GH[GitHub: Code, CI, Container-Ablage] -->|Auslieferung| APP
```

| Nachbar | Was fliesst | Stand |
|---------|-------------|-------|
| **Mail-Versand** | Einmal-Codes und Bestätigungen über einen austauschbaren SMTP-Zugang | Absender `mytco@tcolten.ch` (K-11); Anbieter hängt an K-11.2 (Scaleway oder nach dem Website-Umzug ein Postfach bei Infomaniak, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md)) |
| **Login-Brief** | Brief-Code und QR-Code zum ersten Login; MyTCO erzeugt die Druckansicht, gedruckt wird ausserhalb | wer druckt, hängt an K-16.1 |
| **tcolten.ch** | Nur die Adresse: `my.tcolten.ch` und `test.my.tcolten.ch` zeigen auf den Server von MyTCO; die Website selbst ist nicht verbunden (Umzug zu Infomaniak bewilligt, K-48) | erlaubt (K-10); wer die DNS-Einträge setzt, hängt an K-10.2 ([Recherche](recherche/2026-11-04-tcolten-website.md)) |
| **Fairgate** | Keine Schnittstelle. Hinein per Datei (A-MITGLIED-07), hinaus von Hand über die Liste *Für Fairgate* (A-KONTO-02) | [ADR-006](adr/adr-006-eigenstaendig-ohne-fairgate.md); Einlesen hängt an K-45 |
| **Swiss Tennis Advantage** | MyTCO liefert die Lizenznummern zum Einfügen in Advantage (A-ADVANTAGE-01) und übernimmt Gruppen und Tableaus als Excel (A-ADVANTAGE-02); Resultate liefert MyTCO als Liste, eingetragen werden sie in Advantage von Hand (A-ADVANTAGE-04) | ab Etappe *CM-Betrieb* |
| **Swiss Tennis Interclub-Schnittstelle** | Der Server von MyTCO liest die Interclub-Teams und -Resultate des Vereins (`low-scalability.microservices.swisstennis.ch/interclub`, ohne Login, nicht dokumentiert und nicht offiziell freigegeben). Seit Teil 3a holt der Zeitgeber der App selbst (nur mit `IC_ABRUF=an`, Test und Live), dazu lokal `make ic-import`; hinaus gehen nur Vereinsnummer, Team- und Begegnungsnummern, keine Personendaten; herein kommen seit Teil 2 auch die Spieler der Einzelpartien ([Datenschutz](datenschutz.md)) | [ADR-011](adr/adr-011-interclub-schnittstelle-swiss-tennis.md), [#81](https://github.com/konstantinniedermann/tco-app/issues/81) |
| **GitHub** | Code, CI, Container-Ablage; liefert auf den Server aus | [CI/CD und Release](ci-cd-und-release.md) |

## 4 Lösungsstrategie

| Entscheid | Kern | ADR |
|-----------|------|-----|
| Web-App zuerst | Installierbare Web-App (PWA) mit Admin-Bereich in derselben App; Store-App später als Hülle mit Capacitor | [ADR-001](adr/adr-001-web-app-zuerst.md) |
| Technik | TypeScript, SvelteKit, PostgreSQL; die Oberfläche holt Daten nur über Schnittstellen (Bauregel) | [ADR-002](adr/adr-002-sveltekit-postgresql.md) |
| Hosting | Eigener Server bei Infomaniak in der Schweiz, Test und Live getrennt darauf | [ADR-003](adr/adr-003-hosting-infomaniak-vps.md) |
| Login | Einmal-Code per Brief oder Mail, kein Passwort, lange Sitzung | [ADR-004](adr/adr-004-login-einmal-code.md) |
| Passkey | Freiwillig, als Komfort, mit SimpleWebAuthn | [ADR-005](adr/adr-005-passkey-simplewebauthn.md) |
| Eigenständig | Eigene Mitgliederliste, keine Anbindung an Fairgate | [ADR-006](adr/adr-006-eigenstaendig-ohne-fairgate.md) |
| Versionen | Eine Versionsnummer entsteht nur beim Release `dev` → `main`; Merges nach `dev` sammeln ihre Einträge unter «Unveröffentlicht» (löst ADR-007 ab) | [ADR-012](adr/adr-012-version-beim-release.md) |
| Löschfristen | Ein täglicher Zeitgeber in der App ruft den Löschlauf auf, kein Cron, kein Datenbank-Job | [ADR-008](adr/adr-008-zeitgeber-in-der-app.md) |
| Grüner Stand | Der Pre-Push-Hook prüft einen schon grün geprüften Stand nicht noch einmal voll; die CI prüft jeden Push auf `dev` | [ADR-009](adr/adr-009-gruener-stand.md) |
| Öffentliches Repo | Repo öffentlich: CI gratis, `main` geschützt; nie echte Mitgliederdaten im Repo | [ADR-010](adr/adr-010-repo-oeffentlich.md) |
| Interclub | Der Server liest die Interclub-Daten von der nicht dokumentierten Schnittstelle von Swiss Tennis, ohne Anfrage; Kopie in der Datenbank | [ADR-011](adr/adr-011-interclub-schnittstelle-swiss-tennis.md) |
| Struktur | Jeder gemeinsame Baustein hat einen Ort (`http.ts`, `dienste.ts`, `fehler.ts`, `admin/rechte.ts`, `abruf.ts`, `waechter.ts`, `design/`); ESLint und Prüfskripte halten Struktur und Importrichtung fest (Kapitel 5) | [ADR-013](adr/adr-013-gemeinsame-bausteine.md) |
| Lizenz | MIT, Rechteinhaber der Projektleiter; Material des Vereins (Wappen, Anforderungsdokument) ausgenommen | [ADR-014](adr/adr-014-lizenz-mit.md) |

## 5 Bausteinsicht

```mermaid
flowchart TD
  S["Seiten: src/routes, +page.ts lädt, +page.svelte zeigt"] --> W["Wächter: src/lib/login/waechter.ts"]
  S --> AM["Abruf-Module je Thema und Abruf-Baustein src/lib/abruf.ts"]
  S --> UI["Oberfläche: src/lib, ohne server"]
  AM -->|JSON| API["Schnittstellen: src/routes/api, nur +server.ts"]
  H["hooks.server.ts: Sitzung, Sicherheits-Header"] --> API
  H --> DI
  API --> DI["Dienste: src/lib/server/dienste.ts"]
  API --> F["Fachmodule: src/lib/server/login, sitzung, admin, profil, anlass, turnier, cm, mitteilung, gespraech, brief, interclub"]
  DI -.->|reicht Datenbank, Bremsen und Versender hinein| F
  F --> DB["Datenbank: src/lib/server/db, Drizzle, Migrationen in drizzle/"]
  DB --> PG[(PostgreSQL)]
```

Das Bild vereinfacht: `/api/sitzung` geht über `dienste.ts` (`holeSitzungDienste`); `/api/status` holt die Datenbank unmittelbar aus `db/index.ts`, `/api/kontakt` liest nur die Einstellungen; beide gehen nicht über `dienste.ts`. `/api/status` und `/api/kontakt` bauen ihre Antwort zudem in der Route selbst, ohne Schnittstellen-Funktion.

| Baustein | Aufgabe | Regel |
|----------|---------|-------|
| **Seiten** (`src/routes/**/+page.*`) | Bildschirme für Mitglieder und `verwaltung/` für die Admin-Rollen; laufen nur im Browser (`ssr = false`); das erste Laden steht in `+page.ts` (nur die Push-Bausteine laden beim Einhängen selbst) | keine Server-Dateien ausser `+server.ts`, keine Form Actions, keine Remote Functions ([ADR-002](adr/adr-002-sveltekit-postgresql.md), Prüfung `bauregel`) |
| **Abruf** (`src/lib/abruf.ts`, Abruf-Module in `src/lib/<thema>/`, `src/lib/fehler.ts`) | Eine Anfrage an eine Schnittstelle und ihre Antwort als Ergebnis `{ art }`; die Statuscodes deutet nur `abruf.ts` (Tabelle `STATUS_DES_WORTS` in `fehler.ts`), es wirft nie. Das Modul eines Themas nennt Adresse, Anfrage und seinen Vertrag (die Fehlerwörter, die es kennt). Server und Oberfläche teilen die Liste der Fehlerwörter und die Fehlerform `{ fehler, felder? }` | Seiten sprechen mit dem Server nur über die Abruf-Module; kein Aufruf `fetch(…)` unter `src/` (ESLint), `holen` wird hineingereicht |
| **Wächter** (`src/lib/login/waechter.ts`, `ladeSitzung` in `src/lib/login/sitzung.ts`) | Wohin die App führt, wenn Anmeldung, Verwaltungsrolle oder Code-Bestätigung fehlen: eine Tabelle von Fällen und zwei Hüllen, `leiteUmBeimLaden` in der Ladefunktion und `leiteUmNachAktion` nach einer Aktion | Keine Seite schreibt die Umleitung zum Login selbst |
| **Ablauf einer Aktion** (`src/lib/cm/ablauf.ts`, `Textdialog.svelte`; `src/lib/verwaltung/Aktionsdialog.svelte`) | Sperren, abrufen, nach dem Ergebnis verzweigen: `fuehreAblauf` für die CM-Seite der Mitglieder, `Aktionsdialog` für die Rückfragen in der Verwaltung (Anmelde- und Doppel-Listen, Rollen) | Eine neue Aktion mit Rückfrage nutzt einen der beiden, keine neue Sperre und Verzweigung von Hand |
| **Schnittstellen** (`src/routes/api/**/+server.ts`) | JSON für die Seiten; `api/admin/` nur für Verwaltungsrollen, je Bereich Lesen und Schreiben getrennt (`src/lib/verwaltung/bereiche.ts`: Mitglieder schreibt `mitglieder`, Clubmeisterschaft `cm`, Rollen `mytco`; `mytco` liest alle Bereiche) | Admin-Routen nutzen nur die Einträge aus `ADMIN_SCHNITTSTELLEN` (`src/lib/server/admin/schnittstellen.ts`), `TURNIER_SCHNITTSTELLEN` (`src/lib/server/turnier/schnittstellen.ts`), `CM_ADMIN_SCHNITTSTELLEN` (`src/lib/server/cm/verwaltung-schnittstellen.ts`), `GESPRAECH_ADMIN_SCHNITTSTELLEN` (`src/lib/server/gespraech/verwaltung-schnittstellen.ts`), `MITTEILUNG_ADMIN_SCHNITTSTELLEN` (`src/lib/server/mitteilung/verwaltung-schnittstellen.ts`) oder `ANLASS_ADMIN_SCHNITTSTELLEN` (`src/lib/server/anlass/verwaltung-schnittstellen.ts`), die Sitzung, Bereich und Art prüfen, dazu den frischen Mail-Code (SI-08); während *Ansicht als …* weist der Hook jedes Speichern ab (SI-20). Die Schnittstellen der Mitglieder stehen in den Listen `ANLASS_`, `CM_`, `FANTASY_`, `GESPRAECH_`, `INTERCLUB_`, `MITTEILUNG_`, `PROFIL_` und `PASSKEY_SCHNITTSTELLEN` ihres Moduls; die Antwort von `/api/sitzung` baut `src/lib/server/sitzung/schnittstellen.ts` aus vier Themen zusammen. Antwort, JSON-Prüfung, Körper lesen und die Standardantworten kommen nur aus `src/lib/server/http.ts` |
| **Dienste** (`src/lib/server/dienste.ts`) | Zusammenbau: geteilte Bremsen, Mail- und Push-Versender und die eine Uhr (`jetzt`, für den Hook `holeUhr`) entstehen hier, träge beim ersten Aufruf, und die Einstiege holen die Datenbank aus `src/lib/server/db/index.ts` (`holeDb`); dreizehn Einstiege (`holeLoginDienst`, `holePasskeyDienst`, `holeAdminDienste`, `holeMitteilungAdminDienste`, `holeProfilDienste`, `holeCmDienste`, `holeMitteilungDienste`, `holeAnlassDienste`, `holeInterclubDienste`, `holeFantasyDienste`, `holeSitzungDienste`, `holeFantasyMelder`, `holeInterclubAbruf`) | Oberste Schicht: Sie holen nur Routen, Hook und einzelne Tests, kein Modul unter `src/lib/server/` importiert die Datei; Skripte und die meisten Tests bauen ihre eigenen Dienste; die Vertragstests (Routen-Test, Bremsen-Test, `MAIL_NUR_AN`-Test) nutzen bewusst die echten Einstiege, direkt oder über die Routen |
| **Fachmodule** (`src/lib/server/<thema>/`) | Fachregeln aus dem [Fachmodell](fachmodell.md) (`FR-NN`) und Rechte aus [Rollen und Rechte](rollen-und-rechte.md) (`RR-NN`) | Rechte prüft immer der Server; `liest`, `schreibt` und `mitKonto` (`admin/rechte.ts`) nutzen nur die Schnittstellen-Dateien der Verwaltung (Prüfung `bauregel`); Importe zwischen den Modulen nur in eine Richtung (ESLint, `eslint.config.js`) |
| **Gespräch mit der Turnierleitung** (`src/lib/server/gespraech/`, Tabellen `gespraech`, `nachricht`) | Fachmodell FR-50 bis FR-54: Mitglied schreibt, CM-Admins antworten und setzen den Zustand; Schnittstellen für Mitglieder `/api/cm/[id]/gespraech`, für die Verwaltung `/api/admin/gespraeche/…` und `/api/admin/turniere/[id]/gespraeche`; Meldung an die Kontaktperson über `meldeMitgliedern` (ohne Inhalt und Namen); Löschung nach dem Turnierjahr in `raeumeAuf` | Antworten und Zustand nur bis Ende des Turnierjahres, Rechte prüft der Server |
| **Interclub** (`src/lib/server/interclub/`, Tabellen `ic_*`) | Kopie der Teams, Begegnungen, Ranglisten, Auf-/Abstiegsspiele und Einzelpartien des Vereins von Swiss Tennis; Import mit Formprüfung und Zeitgrenze (`import.ts`, Befehl `make ic-import`), regelmässiger Abruf (`abruf.ts`, `faellig.ts`, Versuche in `ic_abruf`), Ansicht für Mitglieder (`/api/interclub`), Teams folgen (`folgen.ts`, Tabelle `ic_folgen`) und Push nach neuem Endstand (`melden.ts`, schon gemeldete Begegnungen in `ic_gemeldet`); eine gemeinsame Team-Reihenfolge (`src/lib/interclub/reihenfolge.ts`, Regel im [Leitbild](ui-leitbild.md#team-reihenfolge)) für Interclub-Seite, Folge-Listen, Auskunft, Push-Texte, Teamwahl und Spielerseite von Fantasy; einzige Ausnahme ist die Resultat-Tabelle von Fantasy, sortiert nach Punkten | Nur der Server fragt Swiss Tennis ab ([ADR-011](adr/adr-011-interclub-schnittstelle-swiss-tennis.md)); die Ansicht liest nur die Kopie |
| **TCO Fantasy** (`src/lib/server/fantasy/`, Tabellen `fantasy_*`) | Fachmodell FR-57 bis FR-62 und FR-64 (Server mit #105, #106 und #108): wählbare Spieler und Handliste, Runden und Stichtag aus den Interclub-Daten, Teilnahme, Aufstellung je Runde mit der gültigen Aufstellung (Übernahme für jeden Stichtag, an dem die Person Mitglied war, eine Löschvormerkung zählt wie ein Austritt ab ihrem Datum; für Stichtage ohne Mitgliedschaft schreibt der stündliche Lauf eine leere Zeile); Push mit Rundenresultat und Erinnerung (`melden.ts`, Merker in `fantasy_gemeldet` je Saison, Runde und Art, Thema *Fantasy* am Konto); Schnittstellen `/api/fantasy/…` (`FANTASY_SCHNITTSTELLEN`; die Aufstellung nach dem Stichtag liefert je Platz die *Rechnung* jeder Partie, also Klassierungen, Sätze, Games, Faktor und Punkte, dazu das Spiel des Teams und die Runden, nie eine Personennummer), Befehl `make fantasy-spieler`; Schalter `FANTASY` | Liest die Interclub-Kopie, schreibt dort nichts; Punkte und Ranglisten (beim Anzeigen gerechnet) seit #106, Seiten folgen mit #107 |
| **Datenbank** (`src/lib/server/db/`, `drizzle/`) | Schema und Migrationen | Migrationen fügen nur hinzu, damit der Rückfall auf das vorherige Image geht ([CI/CD und Release](ci-cd-und-release.md#auslieferung)) |
| **Oberfläche** (`src/lib/` ohne `server/`) | Bausteine (`ui/`) und Stile (`design/`: `tokens.css` und zehn Stil-Dateien, die das Wurzel-Layout in fester Reihenfolge importiert; `brief.css` nur der Briefdruck), Teile je Thema (`verwaltung/`, `login/`, `profil/`, `anlass/`, `turnier/`, `cm/`, `mitteilung/`, `interclub/`, `push/`, `hilfe/`, `datenschutz/`) | nur aus dem [UI-Leitbild](ui-leitbild.md) |
| **Zeitgeber** (`src/lib/server/zeitgeber.ts`, gestartet in `hooks.server.ts`) | Takte in der App, je Art ein Merker: täglich der Löschlauf `raeumeAuf` (`src/lib/server/admin/loeschung.ts`), stündlich der Interclub-Abruf `fuehreAbrufAus` mit anschliessendem Melden `meldeEndstaende` (nur mit `IC_ABRUF=an`), stündlich der Fantasy-Takt: erst fehlende Spieler-Schlüssel anlegen (`legeSchluesselAn`), dann Festschreiben `schreibeFest` (auch leere Zeilen für Runden ohne Mitgliedschaft), dann Melden `meldeFantasy` (nur wenn `FANTASY` an) | `ZEITGEBER=aus` schaltet alle drei ab (E2E); Datenbank-Sperrschlösser verhindern parallele Läufe der ersten beiden, der Fantasy-Takt hat kein Sperrschloss und ist wiederholbar (eindeutige Zeile je Teilnahme und Runde; Pushes über den Merker je Saison, Runde und Art, erst eintragen, dann senden) ([ADR-008](adr/adr-008-zeitgeber-in-der-app.md)) |
| **Skripte** (`scripts/`) | Ersten Admin festlegen, Seed, Testdaten, Musterbrief, Prüfungen für Hook und CI | Befehle über `make help` |
| **Betrieb** (`betrieb/`) | Einrichtung, Auslieferung und Sicherung auf dem Server | siehe Kapitel 7 |

Welche Pfade zu welcher Aufgabe gehören: [Context-Scopes](context-scopes.md).

## 7 Verteilungssicht

In Betrieb seit 18.11.2026, vorerst nur Test; Live ist aus ([#39](https://github.com/konstantinniedermann/tco-app/issues/39)).
Lokal nachgewiesen mit `make betrieb-nachweis`.

```mermaid
flowchart LR
  GH[GitHub CI] -->|Image nach Merge auf dev bzw. main, per SSH-Türsteher| VPS
  B([Browser]) -->|HTTPS| C
  subgraph VPS[Server bei Infomaniak, Schweiz]
    C[Caddy: HTTPS, Test nur mit Passwort]
    subgraph T[Test]
      TA[App] --> TD[(PostgreSQL)]
      TA --> TM[Mail-Fänger]
    end
    subgraph L[Live]
      LA[App] --> LD[(PostgreSQL)]
    end
    C --> TA
    C -->|/_mail/| TM
    C --> LA
    R[Nächtliche Sicherung mit restic] --> LD
  end
```

| Element | Was | Mehr dazu |
|---------|-----|-----------|
| **Server** | Infomaniak VPS mit Linux, gehärtet nach SI-13 | [ADR-003](adr/adr-003-hosting-infomaniak-vps.md), [Sicherheitskonzept](sicherheitskonzept.md) |
| **Test und Live** | je App und eigene Datenbank, getrennt; Test mit den echten Angaben der Testgruppe und wenigen erfundenen Konten (DS-08) | [CI/CD und Release](ci-cd-und-release.md#umgebungen) |
| **Zustand im Arbeitsspeicher** | Die Bremsen, offene Passkey-Anfragen und laufende E-Mail-Wechsel hält die App im Arbeitsspeicher: Sie gelten nur für den einen Prozess und gehen bei Neustart und Auslieferung verloren. Das trägt, solange je Umgebung eine App läuft | [Sicherheitskonzept](sicherheitskonzept.md) (SI-09, SI-18) |
| **Adressen** | `my.tcolten.ch` (Live), `test.my.tcolten.ch` (Test); bis dahin eine Übergangsadresse aus der IP des Servers | erlaubt (K-10) |
| **Auslieferung** | Merge nach `dev` liefert auf Test, Merge des PR nach `main` auf Live | [CI/CD und Release](ci-cd-und-release.md#auslieferung) |
| **Sicherung** | nächtlich mit Probe in Infomaniak Object Storage (ADR-003); der Timer läuft erst mit Live | [Betrieb und Übergabe](betrieb-und-uebergabe.md#sicherung) |
| **Einrichtung von Hand** | Türsteher, Geheimnisse, Sicherungsziel, Timer | [`betrieb/README.md`](../betrieb/README.md) |
| **Store-App** | gibt es nicht; käme später als Hülle derselben Web-App ([ADR-001](adr/adr-001-web-app-zuerst.md), hängt an K-22) | [CI/CD und Release](ci-cd-und-release.md#ausblick-store-app) |

## 8 Querschnittskonzepte

| Thema | Wo |
|-------|-----|
| Login, Sitzung, Zugang zur Verwaltung | [Sicherheitskonzept](sicherheitskonzept.md#login), [ADR-004](adr/adr-004-login-einmal-code.md) |
| Rollen und Rechte | [Rollen und Rechte](rollen-und-rechte.md) |
| Löschfristen zur Laufzeit | Der Zeitgeber der App löscht täglich, was fällig ist: ausgetretene Mitglieder nach 1 Jahr, vorgemerkte nach 7 Tagen, Verlauf nach 12 Monaten, Antworten zu Anlässen ein Jahr nach Beginn des Anlasses, Gespräche mit der Turnierleitung ab dem 1.1. nach dem Turnierjahr ([Datenschutzkonzept](datenschutz.md#löschen)) |
| Personendaten, Löschen, Logs | [Datenschutzkonzept](datenschutz.md) (`DS-NN`), [Datenschutzerklärung](datenschutzerklaerung.md) |
| Sicherheit | [Sicherheitskonzept](sicherheitskonzept.md) (`SI-NN`) |
| Oberfläche, Sprache, Barrierefreiheit | [UI-Leitbild](ui-leitbild.md) (`UI-NN`) |
| Tests und Nachweis | [Testkonzept](testkonzept.md) |
| Konten, Geheimnisse, Übergabe | [Betrieb und Übergabe](betrieb-und-uebergabe.md) |

**Annahmen zu offenen Fragen:** Vieles hängt an Antworten des Vereins (IDs `K-NN`). Wird
ohne Antwort gebaut, ist die Annahme dort markiert, wo sie wirkt; `make annahmen` listet sie
auf und meldet sie, sobald die Antwort da ist. Regel und Schreibweisen:
[Abklärungen](abklaerungen.md).

**Erfundene Testdaten:** In Repo und Tests stehen nie echte Mitgliederdaten (DS-08); echte
Vereinsunterlagen liegen nur im gitignorierten Ordner `intern/`. Auf der Test-Umgebung stehen
erfundene Daten und als Ausnahme, mit ihrem Einverständnis, die echten Angaben der ständigen
[Testgruppe](testgruppe.md#ständige-testgruppe), solange die Testpersonen mitmachen.

## 11 Risiken

Die einzelnen Restrisiken stehen im [Sicherheitskonzept](sicherheitskonzept.md#restrisiken),
die offenen Fragen in den [Abklärungen](abklaerungen.md). Für das Ganze am wichtigsten:

- **Ein einziger Betreuer.** Code, Server und Zugangsdaten kennt heute nur der Projektleiter.
  Dagegen: Übergabe-Checkliste und Konten auf den Verein ([Betrieb und Übergabe](betrieb-und-uebergabe.md));
  wo die Zugangsdaten liegen, hängt an K-49.
- **Swiss Tennis ändert oder sperrt die Schnittstelle.** Nur der Bereich Interclub fällt weg; die App zeigt den letzten Stand
  ([ADR-011](adr/adr-011-interclub-schnittstelle-swiss-tennis.md)).
- **Zwei Mitgliederlisten.** MyTCO und Fairgate können auseinanderlaufen
  ([ADR-006](adr/adr-006-eigenstaendig-ohne-fairgate.md)).
- **Wer das Postfach hat, hat das Konto.** Folge des Logins ohne Passwort
  ([ADR-004](adr/adr-004-login-einmal-code.md)).
