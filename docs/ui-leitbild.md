[← Übersicht](index.md)

# UI-Leitbild

Das Corporate Design von MyTCO: Farben, Schrift, Abstände, Bausteine, Layout, Navigation,
Sprache und Barrierefreiheit. Jede Oberfläche von MyTCO hält sich daran. Die Regeln
`UI-NN` sind verbindlich.

## Zweck und Gebrauch

**Erst das Leitbild, dann der Code.** Wer am Design etwas ändern will, ändert zuerst dieses
Dokument. Jede Festlegung nennt die Stelle im Code, die sie umsetzt:

| Was | Code-Stelle |
|-----|-------------|
| Werte (Farben, Schrift, Abstände, Formen, Bewegung) | `src/lib/design/tokens.css` |
| Grundstil und Bausteine | `src/lib/design/grundlagen.css`, `rahmen.css`, `bedienelemente.css`, `karten.css`, `verwaltung.css`, `anleitung.css`, `uebergaenge.css`, `pc-layout.css`, `druck.css`, `verlauf.css`, `fantasy.css` (Reihenfolge wie in `src/routes/+layout.svelte`, nach `tokens.css`; `scripts/design-importe.test.ts` prüft, dass nur das Wurzel-Layout sie vollständig und in dieser Reihenfolge importiert, `brief.css` nur der Briefdruck; die Mockups und dieses Leitbild führen die Reihenfolge von Hand nach) |
| Wappen und App-Symbol (Farben fest in der Datei) | `static/wappen.svg`, `static/favicon.svg`, `static/*.png` |
| Manifest (Name, Farben fest in der Datei; `theme_color` und `background_color` stimmen von Hand mit `--farbe-marke` und `--farbe-hintergrund` überein) | `static/manifest.webmanifest` |
| Farbe der Browserleiste, Systemschrift-Einstellung, sichere Abstände zu Statusleiste und Notch über `env(safe-area-inset-*)` (`viewport-fit=cover`; nie `apple-mobile-web-app-status-bar-style` `black-translucent`, das schaltet den Schutz vor dem Schleier von iOS ab) | `src/app.html` |
| Kopfleiste, Fusszeile, Seitenaufbau mit Rollbereich, Seitenwechsel, Scrollposition | `src/routes/+layout.svelte` |
| Welcher Übergang, welcher Reiter aktiv, wo die Fusszeile steht | `src/lib/ui/navigation.ts` |
| Reiter (sofort aktiv, gleitende Markierung, nochmals antippen → nach oben) | `src/lib/ui/Reiter.svelte` |
| Lizenznummer in vier Kästchen (Fokus springt, Einfügen verteilt, Überlauf) | `src/lib/ui/Lizenznummer.svelte`, `src/lib/lizenznummer.ts` |
| Weiches Auf- und Zuklappen, gemerkte Aufklappbereiche | `src/lib/ui/klappe.ts` |
| Eingabe mit Tastatur (Reiter weg, Feld ins Blickfeld, «Weiter», Wappen schliesst die Tastatur) | `src/lib/ui/tastatur.ts` |
| Rückfrage bei ungespeicherten Änderungen (wann sie kommt), Wappen als Weg zur Startseite | `src/lib/ui/ungespeichert.ts`, `src/routes/+layout.svelte`, `src/routes/verwaltung/+layout.svelte` |
| Band *Ansicht als …*, Hinweis *Nur ansehen*, Bereiche der Verwaltung je Rolle und Umleitung | `src/routes/+layout.svelte`, `src/routes/verwaltung/+layout.svelte`, `src/lib/verwaltung/umleiten.ts`, `src/lib/verwaltung/AnsichtWahl.svelte` |
| Baustein Anleitung (Zeichnung, Ablauf) | `src/lib/ui/Anleitung.svelte`, `src/lib/ui/ZeichnungIphone.svelte`, `src/lib/ui/ZeichnungAndroid.svelte` |
| Brief mit Einmal-Code (Druck-Layout, Symbole der Anleitung) | `src/lib/server/brief/brief.ts`, `src/lib/server/brief/symbole.ts` |
| Druckansicht der Briefe (Seite *Briefe*, Seite eines Mitglieds) | `src/lib/verwaltung/Briefdruck.svelte` |
| Zurück-Link, Pfad, Name mit Rufname, Trefferliste der Verwaltung, Rückfrage-Dialog der Verwaltung (Anmeldelisten Einzel und Doppel, Rollen) | `src/lib/ui/Zurueck.svelte`, `src/lib/verwaltung/Pfad.svelte`, `src/lib/ui/Name.svelte`, `src/lib/verwaltung/Spielersuche.svelte`, `src/lib/verwaltung/Aktionsdialog.svelte` |
| Rückfrage mit Textfeld auf der CM-Seite der Mitglieder (Wildcard beantragen, Kommentar ändern) | `src/lib/cm/Textdialog.svelte` |
| Titel in der Kopfleiste (wann er einblendet) | `src/lib/ui/kopftitel.ts`, `src/routes/+layout.svelte`, `src/routes/verwaltung/+layout.svelte`, `src/lib/fantasy/FantasyKopf.svelte` |
| Kontakt eines Spielers in den Anmeldelisten der Verwaltung | `src/lib/verwaltung/Kontakt.svelte` |
| Seitenkopf der Verwaltung, Tasten einer Tabellenzeile, Dialog «Ändern» (ab drei Aktionen) | `src/lib/verwaltung/Seitenkopf.svelte`, `src/lib/verwaltung/Zeilentasten.svelte`, `src/lib/verwaltung/Zeilenaktionen.svelte`, `src/lib/verwaltung/zeilenaktionen.ts` |
| Rahmen «Fantasy» (eigene Stil-Datei `fantasy.css` als letzte in der Reihenfolge, eigenes Layout des Bereichs; Ball, Stille Zeile und Blatt, die auch ausserhalb des Bereichs stehen, in `karten.css`) | `src/lib/design/fantasy.css`, `src/lib/fantasy/FantasyKopf.svelte`, `src/lib/fantasy/FantasyReiter.svelte`, `src/lib/fantasy/Ball.svelte`, `src/routes/fantasy/` |
| Tabellen-Steuerung (Spaltentitel mit Sortieren, Filter und Breite; Kopfzeile über der Tabelle; Rechnen, Adresse, Gedächtnis) | `src/lib/verwaltung/Spaltentitel.svelte`, `src/lib/verwaltung/Tabellenkopfzeile.svelte`, `src/lib/verwaltung/tabellen-stand.svelte.ts`, `src/lib/verwaltung/tabelle.ts`, `src/lib/verwaltung/tabellen-gedaechtnis.ts` |

Zwei Prüfungen halten Leitbild und Code beisammen:

- **`design-tokens`** (läuft in `make docs`, auch bei reinen Doku-Änderungen): Jede
  Token-Zeile der Tabellen unten muss in `tokens.css` mit demselben Wert stehen und
  umgekehrt. Weicht etwas ab, nennt die Prüfung Token und beide Werte.
- **`design-festwerte`** (läuft in `npm run pruefungen`): In `src/` stehen Farbwerte und
  `px`-Angaben nur in `tokens.css`; `style`-Attribute im Markup sind verboten. So kann kein
  Bildschirm eigene Farben oder Grössen einführen.

Neue Bausteine oder Tokens kommen erst hierher, dann in den Code.

## Herkunft und Annahmen

Das Design lehnt sich an die Website [tcolten.ch](https://tcolten.ch) an, mit abgeändertem
Farbkonzept (N-DESIGN-01). Von der öffentlichen Website übernommen: das Wappen (Teil des
Vereinslogos), das Petrol `#095d5d` und das Lindgrün `#cde3b9`. Die Website nutzt die Schrift
Poppins; MyTCO nimmt die Systemschrift (siehe [Schrift](#schrift-und-systemschriftgrösse)).

- Das Vereinslogo von tcolten.ch darf MyTCO als App-Symbol verwenden (K-13). Das Wappen in
  `static/` ist dieselbe Zeichnung wie im Logo der Website (Bildvergleich vom 25.11.2026).
- Farbkonzept Variante C (eigenes Grün + Sandplatz-Rot) als Abgrenzung von tcolten.ch,
  entschieden am 25.11.2026 (K-13.2). Das Petrol der Website ist dafür im Farbton Richtung
  Rasengrün verschoben.

## Farben

Alle Paare von Text und Hintergrund erfüllen mindestens WCAG AA (gemessen).

| Token | Wert | Verwendung | Kontrast |
|-------|------|------------|----------|
| `--farbe-marke` | `#0f6b4f` | Kopfleiste, Titel, Links, aktiver Reiter, Fokusrahmen | Weiss darauf 6.5 : 1 |
| `--farbe-marke-hover` | `#187a5c` | Hover eines nicht aktiven Reiters in der Kopfleiste (PC), etwas heller als `--farbe-marke` | Weiss 5.3 : 1 |
| `--farbe-marke-dunkel` | `#0b5640` | Seitenleiste der Verwaltung, Seite im [Rahmen «Fantasy»](#rahmen-fantasy) | Weiss 8.7 : 1 |
| `--farbe-marke-hell` | `#cde3b9` | Wappen auf Grün, Bereichstitel der Verwaltung; im Rahmen «Fantasy» leise Schrift, Reiter, Ball, Rang-Marke 2 und 3 | auf marke-dunkel 6.3 : 1 |
| `--farbe-marke-zart` | `#e3efdc` | Plakette *aktiv*, Tabellenkopf, aktiver Reiter am PC | marke darauf 5.5 : 1 |
| `--farbe-aktion` | `#a84f1f` | nur die Haupttaste (UI-04), Hervorhebung „Jetzt aktuell", Tipp-Kreis der Anleitung (sagt wie die Haupttaste „hier tippen") | Weiss 5.5 : 1 |
| `--farbe-aktion-dunkel` | `#8c4018` | Haupttaste gedrückt | Weiss 7.3 : 1 |
| `--farbe-flaeche` | `#ffffff` | Karten, Eingabefelder, Reiter | — |
| `--farbe-hintergrund` | `#f4f7f2` | Seitenhintergrund | Text 13 : 1 |
| `--farbe-text` | `#1f2a2a` | Fliesstext | — |
| `--farbe-text-leise` | `#4a5a58` | Hilfetexte, Nebeninfos | 6.7 : 1 auf Hintergrund |
| `--farbe-rand` | `#4a5a58` | Rand von Eingabefeldern | 7.3 : 1 (mind. 3 : 1 nötig) |
| `--farbe-linie` | `#d5ddd9` | Trennlinien, rein dekorativ | — |
| `--farbe-fehler` | `#b3261e` | Fehlermeldungen, Plakette *gesperrt*; Endstand und Plakette einer Niederlage (Interclub) | 6.5 : 1 |
| `--farbe-fehler-flaeche` | `#fce8e6` | Hintergrund der Plakette *Niederlage* | fehler darauf 5.5 : 1 |
| `--farbe-hinweis` | `#7a5200` | Hinweise, Plakette *Brief offen* | 6.3 : 1 auf hinweis-flaeche |
| `--farbe-hinweis-flaeche` | `#fdf3e7` | Hintergrund von Hinweisen | — |

Fest eingebrannt (HTML und Bilder kennen keine Tokens), bei Änderung von Hand nachziehen:
`--farbe-marke` in `src/app.html` (`theme-color`) und `static/favicon.svg`;
`--farbe-marke-hell` in `static/wappen.svg` und `static/favicon.svg`; die PNG-Symbole werden
aus `static/favicon.svg` neu erzeugt.

## Schrift und Systemschriftgrösse

MyTCO nutzt die Schrift des Geräts (iPhone: San Francisco, Android: Roboto, Windows: Segoe UI).
Sie lädt nichts nach, ist auf jedem Gerät gut lesbar und erfüllt DS-03 (keine Inhalte von
fremden Servern). Codes stehen in Festbreitenschrift, damit man sie leichter abtippt.

| Token | Wert | Verwendung |
|-------|------|------------|
| `--schrift-text` | `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` | alles ausser Codes |
| `--schrift-code` | `ui-monospace, 'SF Mono', Menlo, Consolas, monospace` | Brief- und Mail-Codes |
| `--groesse-klein` | `1rem` | Hilfetexte, Plaketten, Reiter-Text (16 px) |
| `--groesse-text` | `1.125rem` | Grundgrösse (18 px) |
| `--groesse-gross` | `1.375rem` | Zwischentitel, Kopfleiste, Codes (22 px) |
| `--groesse-titel` | `1.75rem` | Seitentitel (28 px) |
| `--groesse-symbol` | `1.5rem` | Symbole in Reitern und Kacheln (24 px) |
| `--zeilenhoehe-text` | `1.5` | Fliesstext |
| `--zeilenhoehe-titel` | `1.25` | Titel |

Die px-Angaben gelten bei Standardeinstellung. **MyTCO folgt der Schriftgrösse, die das
Mitglied an seinem Gerät eingestellt hat:**

- Alle Grössen und Abstände sind in `rem`, nie in `px` (UI-02). `html` setzt keine
  Schriftgrösse in px; die Grundgrösse sitzt auf `body`.
- Android (Chrome ab Version 146): `<meta name="text-scale" content="scale">` in `src/app.html`.
- iPhone und iPad (Safari): `html { font: -apple-system-body; }` in `grundlagen.css` übernimmt die
  Dynamic-Type-Grösse (Standard 17 px statt 16 px, Grundschrift also gut 19 px). Die Regel
  greift nur auf iOS (`-webkit-touch-callout`); Safari am Mac setzte sonst 13 px.
- PC: Zoom und Schriftgrösse des Browsers wirken über `rem`.

## Abstände und Formen

| Token | Wert | Verwendung |
|-------|------|------------|
| `--abstand-1` | `0.25rem` | innerhalb eines Bausteins |
| `--abstand-2` | `0.5rem` | Bezeichnung zu Feld |
| `--abstand-3` | `0.75rem` | zwischen Karten, Innenabstand klein |
| `--abstand-4` | `1rem` | Seitenrand Handy, Innenabstand Karte |
| `--abstand-5` | `1.5rem` | zwischen Abschnitten |
| `--abstand-6` | `2rem` | grosse Abschnitte, Seitenrand PC |
| `--radius` | `10px` | Karten, Tasten, Felder |
| `--radius-rund` | `999px` | Plaketten, Zähler-Balken |
| `--tippflaeche` | `3rem` | Mindesthöhe von Tasten, Feldern, Reitern (48 px) |
| `--rand-duenn` | `1px` | Trennlinien |
| `--rand-dick` | `2px` | Rand von Feldern und Nebentasten |
| `--fokus-breite` | `3px` | Fokusrahmen |
| `--fokus-abstand` | `2px` | Abstand des Fokusrahmens |
| `--rand-akzent` | `4px` | Akzentbalken: aktiver Reiter, Rand von hervorgehobener Kachel und Hinweis |
| `--schatten-karte` | `0 1px 3px rgb(0 0 0 / 0.13)` | Karten, Tabellen |
| `--breite-inhalt` | `40rem` | maximale Breite des Inhalts |

Ab einer Breite von `60rem` (960 px bei Standardschrift, also auch Tablets quer) gilt das
PC-Layout. Massgebend ist die Breite des App-Rahmens
`.app` (Container-Abfrage), nicht die des Fensters; so zeigen auch die Mockups im
Handy-Rahmen das Handy-Layout. Der Wert steht nur in den Stil-Dateien (`pc-layout.css` und wo ein Baustein ihn braucht), weil Abfragen keine Tokens
erlauben. Weil `.app` ein Container ist, gehen Überlagerungen nur mit `<dialog>` oder, für den
*Aufklapper* der Tabellen-Steuerung, mit `popover` (beide in der obersten Ebene), nicht mit
`position: fixed`. Einzige Ausnahme ist das Statusleisten-Band; es steht ausserhalb von `.app`.

In der Mitglieder-App (nicht in der Verwaltung) ist `.app` genau so hoch wie der sichtbare
Bildschirm (`.schale`): Kopfleiste oben und Reiter unten stehen fest, nur der Rollbereich
dazwischen scrollt. Die Seite als Ganzes scrollt nie.

## Bewegung

Dauern und Kurven aller Bewegungen ausser der Anleitung (UI-09). Die Werte sind einem
iPhone nachempfunden und am Muster abgenommen (#54). Wo Bewegung vorkommt, steht unter
[Bewegung und Bedienung](#bewegung-und-bedienung).

| Token | Wert | Verwendung |
|-------|------|------------|
| `--dauer-kurz` | `150ms` | Überblenden beim Reiterwechsel, Gedrückt-Zustand, Schliessen der Rückfrage |
| `--dauer-mittel` | `250ms` | Markierung des Reiters, Aufklappbereich, Öffnen der Rückfrage, Blättern unter der Rundenwahl |
| `--dauer-schieben` | `350ms` | Unterseite hinein und zurück |
| `--kurve-standard` | `cubic-bezier(0.2, 0, 0, 1)` | alles ausser Schieben und Überblenden (dieses linear) |
| `--kurve-schieben` | `cubic-bezier(0.32, 0.72, 0, 1)` | Schieben, ähnlich der Feder-Bewegung von iOS |

## Bausteine

Jeder Baustein ist genau einmal als Klasse in den Stil-Dateien unter `src/lib/design/` gebaut (Bedienelemente, Karten, Verwaltung und Anleitung je in ihrer Datei; die Reihenfolge der Dateien ist fest). Svelte-
Komponenten entstehen erst, wenn ein Bildschirm sie braucht, und verwenden diese Klassen.

| Baustein | Klasse | Regel |
|----------|--------|-------|
| Kopfleiste | `.kopf` | grün, Wappen + „MyTCO" (zusammen in `.kopf-marke`; der eingeblendete Titel steht darin hinter „MyTCO" und wird gekürzt, nie umgebrochen); in der App ab `60rem` zusätzlich die Reiter in der Mitte (siehe [Layout und Navigation](#layout-und-navigation)), dort am PC eine einzige grüne Zeile; in der Verwaltung steht sie am PC zuoberst in der Spalte der Seitenleiste; blendet den Seitentitel ein, sobald das `<h1>` der Seite unter der Kopfleiste verschwindet (`.kopf-titel`); reicht auf dem Handy unter die Statusleiste (Abstand `env(safe-area-inset-top)`), damit Wappen und Titel unter Uhr und Akku frei bleiben, und steht fest oben (in der App scrollt nur der Rollbereich darunter, in der Verwaltung ist sie `sticky`, auch auf dem Handy), damit kein Inhalt unter Uhr und Akku durchläuft; seitlich mindestens der sichere Bereich (Querformat, Notch). Das Wappen ist ein Link zur Startseite (`.kopf-start`, zugänglicher Name «Zur Startseite»): in der App zu Start, in der Verwaltung zu deren erster Seite. Die Kopfleiste sieht aus wie ohne Link; die Tippfläche reicht unsichtbar über das Wappen hinaus auf `--tippflaeche` (UI-03). Bei offener Tastatur schliesst der Tipp nur die Tastatur ([Eingabe mit Tastatur](#eingabe-mit-tastatur)), bei ungespeicherten Änderungen kommt zuerst die Rückfrage ([Ungespeicherte Änderungen](#ungespeicherte-änderungen)) |
| Titel in der Kopfleiste | `.kopf-titel` | der Seitentitel in der Kopfleiste (Text des `<h1>` ohne Plaketten `.plakette`; trägt das `<h1>` `data-kopftitel`, dessen Wert), nach Wappen, „MyTCO" und einem dünnen Trenner, in `--groesse-text`; einzeilig, zu lang endet mit „…"; sichtbar mit `data-sichtbar`, sonst durchsichtig; immer `aria-hidden="true"`, denn das `<h1>` steht auf der Seite; Bewegung unter [Bewegung und Bedienung](#bewegung-und-bedienung) |
| Zusatz in der Kopfleiste | `.kopf-zusatz` | „Verwaltung" neben „MyTCO" in der Kopfleiste der Verwaltung; unter `60rem` blendet er aus, solange der Titel sichtbar ist, und der Titel steht an seinem Platz (oben „MyTCO Verwaltung", gescrollt „MyTCO │ Damen R4/R9"); am PC bleibt er immer stehen, in der schmalen Spalte der Seitenleiste unter „MyTCO" neben dem Wappen, und der Titel kommt nicht in die Kopfleiste |
| Band *Ansicht als …* | `.ansicht-band` | nur solange der MyTCO-Admin *Ansicht als …* nutzt, auf jeder Seite von App und Verwaltung; liegt über der Kopfleiste. Fläche `--farbe-hinweis-flaeche`, Text `--farbe-hinweis`, unten ein Balken `--rand-akzent` in `--farbe-hinweis`; Text «Ansicht als <Rolle> — nur ansehen» und die Nebentaste *Beenden* (zurück zu den eigenen Rollen, die Seite lädt neu, sie bleibt dieselbe). Reicht wie die Kopfleiste unter die Statusleiste; die Kopfleiste darunter beginnt dann ohne diesen Abstand. Steht beim Seitenwechsel still wie die Kopfleiste; da die Kopfleiste der Verwaltung ebenfalls oben bleibt, liegen Band und Kopfleiste dort wie in der App übereinander, nie ineinander. In der Verwaltung scrollt das Dokument: Das Band scrollt mit der Seite weg, die Kopfleiste klebt dann ganz oben unter der Statusleiste |
| Statusleisten-Band | `.statusleiste` | ausserhalb von `.app`, fest oben, deckend in `--farbe-marke` wie die Kopfleiste darunter (auch in der Verwaltung). Im Browser so hoch wie `env(safe-area-inset-top)` (am PC 0); in der iPhone-App vom Startbildschirm (`display-mode: standalone`, nur iOS) zusätzlich `--abstand-3` hoch, also über dem oberen Rand der Kopfleiste und über 10 px; es gilt auch in der Verwaltung, weil deren Kopfleiste ebenfalls oben stehen bleibt. iOS legt sonst über Web-Apps vom Startbildschirm einen hellen Schleier über die Statusleiste; iOS lässt ihn nur weg, wenn oben in der Mitte ein fester oder mitlaufender, deckender, fast bildschirmbreiter Streifen liegt |
| Rollbereich | `.rollbereich` | Mitglieder-App: der einzige Bereich, der scrollt, zwischen Kopfleiste und Reitern; enthält Inhalt und Fusszeile. Beim Überziehen federt nur er, Kopfleiste und Reiter bleiben stehen |
| Seitenhintergrund (iPhone-App vom Startbildschirm) | `html`, `body` in `display-mode: standalone`, nur iOS | `--farbe-marke`; `.app` trägt dann `--farbe-hintergrund`. Was an Schleier bleibt, ist so grün statt hell |
| Reiter | `.reiter` | unten, 3–4 Einträge, Symbol + Text, aktiver Eintrag mit Balken oben (`.reiter-balken`, gleitet zum gewählten Reiter); ab `60rem` stehen sie stattdessen in der Mitte der Kopfleiste ([Layout und Navigation](#layout-und-navigation)), Symbol und Wort nebeneinander; Abstand `env(safe-area-inset-bottom)` über dem Home-Balken; reagiert beim Antippen sofort, auch wenn der Inhalt noch nachläuft; nicht markierbar; weg, solange die Tastatur offen ist ([Eingabe mit Tastatur](#eingabe-mit-tastatur)) ([Bewegung und Bedienung](#bewegung-und-bedienung)); eigene Reiter und Farben im [Rahmen «Fantasy»](#rahmen-fantasy) |
| Seitenleiste | `.seitenleiste` | nur Verwaltung, Bereiche nach Rolle; ab `60rem` bleibt sie beim Scrollen des Inhalts stehen, zusammen mit der Kopfleiste darüber (`.verwaltung-leiste`, `sticky`, volle Bildschirmhöhe); ist sie höher als der Bildschirm, scrollt sie für sich; unter `60rem` steht sie unter der Kopfleiste und scrollt mit der Seite weg; nicht im Druck |
| Haupttaste | `.taste-haupt` | Sandplatz-Rot, höchstens eine pro Bildschirm (UI-04) |
| Nebentaste | `.taste-neben` | weiss mit grünem Rand; gedrückt `--farbe-marke-zart` |
| Link | `a` | grün, unterstrichen |
| Zurück | `.zurueck` | „‹ <Titel der Elternseite>" oben links auf Unterseiten, z. B. „‹ Profil", „‹ Clubmeisterschaft 2027"; führt eine Stufe höher in der [festen Ordnung](#feste-ordnung), egal woher man kam; immer einzeilig, ein zu langer Name endet mit „…" |
| Pfad | `nav.pfad` | nur Verwaltung: über dem Titel jeder Unterseite die Stufen von der Seitenleiste bis hier, getrennt durch „›", z. B. „Turniere › Clubmeisterschaft 2027 › Herren R5/R9"; jede Stufe ein Link, die aktuelle Seite fett und ohne Link (`aria-current="page"`); unter `60rem` Breite des App-Rahmens steht statt seiner nur „‹ <Elternseite>" als `.zurueck`, darüber endet ein zu langer Pfad mit „…"; nie umbrechend, nicht im Druck; am PC klebt er mit dem Titel (Baustein *Seitenkopf*) |
| Eingabefeld | `.feld` | Bezeichnung über dem Feld, Hilfetext darunter; wo zwei Felder leicht zu verwechseln sind, sagt eine leise Zeile darunter beim Tippen, was die Eingabe bedeutet (`role="status"`, z. B. «Passt für Jahrgang 1971 und älter» unter *Jahrgang von/bis* einer Kategorie), „(freiwillig)" bei optionalen Feldern; auch mehrzeilig (`textarea`); ein Auswahlfeld (`select`) sieht aus wie ein Textfeld (gleiche Höhe, gleicher Rand) mit einem Pfeil rechts in `--farbe-text`, auf allen Geräten gleich statt im Aussehen des Browsers (UI-03); gesperrt ohne Pfeil; bei einer festen Höchstlänge zählt der Hilfetext mit („12 von 50 Zeichen", `.feld-hilfe`); als Dateiwahl (`input type="file"`, nur Verwaltung: *Einlesen*) mit dem Rand des Felds und der Wahltaste des Browsers im Aussehen der Nebentaste; Verhalten mit Tastatur unter [Eingabe mit Tastatur](#eingabe-mit-tastatur) |
| Auswahlfläche | `.auswahl` | eine Wahl aus wenigen (Radio) als Fläche: Rand `--rand-dick` in `--farbe-rand`, mindestens `--tippflaeche` hoch, Text neben dem Kreis; gewählt Rand `--farbe-marke`, Hintergrund `--farbe-marke-zart`, fett. Mehrere untereinander in einem `<fieldset class="auswahl-gruppe">` mit `<legend>`. Als Schalter (Ein/Aus, gilt sofort, ohne Speichern-Taste) dieselbe Fläche mit Häkchen statt Kreis (`type="checkbox"`), angehakt heisst ein: *Benachrichtigungen* im Profil, «Diesem Team folgen» auf der *Seite eines Teams*. Ein Hilfetext steht in der Fläche unter dem Text, leise und auch angehakt nicht fett (`<span class="leise auswahl-hilfe">` nach einem Zeilenumbruch). Im Formular oder in einer Rückfrage gilt ein Häkchen erst mit der Taste: *Mitglied benachrichtigen* über der Haupttaste, bei den Angaben eines Mitglieds darunter «Für Fairgate vormerken» (nur bei aktiven Mitgliedern, leer und nach dem Speichern wieder leer); in der Karte *Mitgliedschaft* über den Tasten, beschriftet nach der Aktion, die es betrifft («Mitglied über den Wiedereintritt benachrichtigen», «Mitglied über die Rücknahme benachrichtigen»); im Doppel und bei *Kategorie absagen* (nur Doppel) «Spieler benachrichtigen»; im Formular eines Anlasses «Mit Essen danach» nach dem Anmeldeschluss. Wo keine Meldung möglich ist (eigenes Mitglied, nicht aktiv, Konto gesperrt), fehlt das Häkchen |
| Code-Feld | `.feld-code` | Festbreitenschrift, grösser |
| Lizenznummer | `.lizenznummer` | vier Kästchen für 3, 2, 3 und 1 Ziffer mit festen Punkten dazwischen, in der Form von Swiss Tennis (`123.45.678.9`), damit niemand auf der Zifferntastatur einen Punkt sucht; ohne Hinweistext. Ist ein Kästchen voll, springt der Fokus ins nächste; eine Ziffer in einem vollen Kästchen schiebt die folgenden nach hinten, passt die Nummer dann nicht mehr (neun Ziffern), bleibt alles, wie es war; Löschen im leeren Kästchen oder an seinem Anfang löscht die letzte Ziffer davor und springt zurück; Punkt, Leerzeichen oder Strich springt weiter, die Pfeiltasten wechseln am Rand ins Nachbarkästchen; Einfügen verteilt eine ganze Nummer auf alle vier, ohne Ziffer oder mit mehr als neun ändert es nichts. Eine gespeicherte Nummer in alter Form bleibt unverändert, bis jemand tippt. Mit «Später im Profil angeben» (erster Login) sind die Kästchen leer und gesperrt. Die Bezeichnung benennt die Gruppe (`role="group"`) und gehört zum ersten Kästchen; jedes Kästchen heisst «Teil n von 4». Bei grosser Schrift brechen die Kästchen samt ihrem Punkt um (Baustein `Lizenznummer`, Profil und Verwaltung) |
| Karte | `.karte` | weisse Fläche auf Hintergrund; steht eine Überschrift zuoberst, hat sie oben keinen eigenen Abstand (der Innenabstand `--abstand-4` genügt, sonst klafft oben ein Loch); als `<dialog class="karte">` die Rückfrage vor einer folgenreichen Aktion (Abbrechen · Bestätigen; Tasten, Warnung und Fehler unter *Rückfrage*); im modalen `<dialog>` ist die bestätigende Taste die Haupttaste, und der Dialog zählt für UI-04 als eigener Bildschirm; die Rückfrage blendet weich ein (leicht vergrössert, `--dauer-mittel`) und schneller aus (`--dauer-kurz`) |
| Aufklappbereich | `.klappe` | Karte mit Titelzeile zum Auf- und Zuklappen (`<details>`/`<summary>`), Pfeil rechts in der Titelzeile; in der Verwaltung als `.karte.klappe`, die Titelzeile darf rechts eine Kurzinfo in `.leise` tragen; innerhalb einer Karte als `details.klappe.karte-teil` ohne eigene Fläche, mit der Trennlinie des Kartenteils (z. B. «3 suchen Partner»); als `.karte.klappe` mit Tabelle zugeklappt für Nachschlagbares (z. B. «Nicht mehr dabei» in der Kategorie der Verwaltung); klappt weich auf und zu (`--dauer-mittel`) |
| Kachel | `.kachel` | Eintrag mit Titel links und rechts entweder „›" (der ganze Eintrag ist ein Link) oder genau einer Aktion; `.hervor` = Balken links in Aktion-Farbe für das Wichtigste; ist der ganze Eintrag ein Link, gedrückt `--farbe-marke-zart` und leicht verkleinert und nicht markierbar; eine Kachel mit eigener Aktion bleibt ruhig und markierbar; innerhalb einer Karte als `a.kachel.karte-teil` (z. B. «12 angemeldet ›», in der Karte «Zu erledigen» je offener Punkt mit Sprung zur Zeile) |
| Trefferliste | `ul.trefferliste` | Ergebnisse einer Suche unter dem Suchfeld: je Treffer eine Kachel mit Trennlinie oben, Name links, genau eine Nebentaste rechts; Vermerke als Plakette unter dem Namen; erscheint ab zwei Buchstaben. Ohne Suche und ohne Tasten auch als reine Namensliste (Kategorie einer CM: Angemeldete, Suchende mit Kommentar). Ohne Suche, aber mit genau einer Nebentaste je Kachel als feste Liste: Inhaber einer Rolle auf der Seite *Rollen*, Name als Link, Taste «Entziehen», Stand als Plakette («ausgetreten», «wird gelöscht», «gesperrt») |
| Kartenteil | `.karte-teil` | Abschnitt innerhalb einer Karte mit eigenem Thema (z. B. «sucht Partner», eigene Anfragen, Abmelden): Trennlinie oben, Abstand `--abstand-3` darüber und im Inneren |
| Zähler | `.zaehler` | Balkensegmente + Text: „Schritt 2 von 3 · Kontakt"; nur für Schritte eines Formulars, nicht für Kontingente (wirkt sonst wie ein unfertiges Formular) |
| Kartenkopf | `.karte-kopf` | erste Zeile einer Karte: Titel links, rechts oben eine Plakette mit dem eigenen Stand (z. B. «angemeldet»); bei Platzmangel steht die Plakette unter dem Titel, der Titel wird nie abgeschnitten |
| Sprechblase | `.verlauf` (Liste), `.blase`, `.blase-eigen`, `.blase-leitung`, `.blase-kopf` | nur Mitglieder-App, Verlauf eines Gesprächs: älteste Nachricht oben; `.blase-eigen` rechts auf `--farbe-marke-zart`, `.blase-leitung` links auf `--farbe-flaeche`; im Kopf `.blase-kopf` (`.leise`) Absender («Du», «Turnierleitung») mit Wochentag, Datum und Uhrzeit, eine ungelesene Antwort trägt die Plakette «neu». In der Verwaltung gibt es keine Sprechblasen, dort ist jede Nachricht ein Kartenteil |
| Verlauf-Nachricht | `.verlauf-nachricht` | Verwaltung, eine Nachricht im Verlauf eines Gesprächs (Kartenteil): Absenderzeile (`.leise`) und Text ohne Absatzabstand, dazwischen `--abstand-1` |
| Plakette | `.plakette` (`.plakette-ok`, `.plakette-offen`, `.plakette-gesperrt`, `.plakette-niederlage`, `.plakette-leise`) | Status immer mit Text (UI-05). Zustände der Mitgliedschaft: *ausgetreten* = `.plakette`, *wird gelöscht* = `.plakette-gesperrt`. Ergebnis im Interclub: *Sieg* = `.plakette-ok`, *Niederlage* = `.plakette-niederlage` (`--farbe-fehler` auf `--farbe-fehler-flaeche`), *Unentschieden* = `.plakette-leise` (`--farbe-text-leise` auf `--farbe-hintergrund`) |
| Umschalter | `.umschalter` | Unterreiter mit Balken oben auf einer Seite (*Resultate · Teams*, *Spiele · Tabelle*): Tasten in einer Zeile mit Trennlinie `--farbe-linie` darunter, je mindestens `--tippflaeche` hoch; der aktive in `--farbe-marke`, fett, mit Balken `--rand-akzent` unten (`aria-pressed="true"`), die anderen in `--farbe-text-leise`; wechselt den Inhalt auf derselben Seite, ohne neue Stufe und ohne Seitenwechsel-Bewegung. Segmente (Knopfgruppe) sind verworfen |
| Resultatzeile | `.resultat` (`.resultat-stand`, `.resultat-tag`) | eine Begegnung im Interclub, als Kartenteil in einer Karte: links fett die Liga (Übersicht) bzw. «Heim – Gast», darunter «Heim – Gast» bzw. leise Datum und *Heim*/*Auswärts*; Auf- und Abstiegsspiele mit Uhrzeit («<Wochentag> <TT.MM.>, <HH:MM>»), auch kommende in der Übersicht; rechts der Endstand in `--groesse-gross` (`.resultat-stand`) und darunter die Plakette des Ergebnisses. Endstand eines Siegs in `--farbe-marke`, einer Niederlage in `--farbe-fehler`, sonst `--farbe-text`; Begegnungen ohne TCO-Team ohne Farbe und Plakette, kommende ohne Endstand; eine vergangene ohne Resultat (nur in «Letzte Resultate») rechts leise «Resultat folgt». Bricht bei grosser Schrift um: Endstand und Plakette rutschen unter den Text. In der Übersicht steht über den Begegnungen eines Tages leise und halbfett der Tag (`.resultat-tag`). Eine eigene, gespielte Begegnung ist ein Link auf ihre Seite (`a.resultat`), rechts mit dem Pfeil `.kachel-pfeil` |
| Partie | `details.partie` (`.partie-titel`, `.partie-nr`, `.partie-saetze`, `.partie-gegner`) | eine Einzelpartie im Interclub als *Aufklappbereich* in der Karte, ab der zweiten als Kartenteil. Titelzeile in normaler Schrift: leise die Position, die TCO-Spieler «Nachname Vorname» wie bei Swiss Tennis mit leiser Klassierung (im Doppel untereinander), rechts fett die Sätze aus Sicht des TCO, bei Sieg in `--farbe-marke`, bei Niederlage in `--farbe-fehler`, dazu der *Vorlesetext* «gewonnen» bzw. «verloren»; Pfeil wie beim *Aufklappbereich*. Aufgeklappt, eingerückt unter die Namen: leise «gegen», die Gegner mit leiser Klassierung (im Doppel untereinander), bei einer Aufgabe darunter leise «Gegner hat aufgegeben» bzw. «TCO hat aufgegeben». Ohne eingetragenen TCO-Spieler (w.o.) steht statt der Namen «–», ohne gespielte Sätze statt der Sätze «w.o.» bei einer Aufgabe, sonst «–». Ohne Plakette und ohne Verein des Gegners |
| Vorlesetext | `.vorlesen` | Text nur für Screenreader, auf dem Bildschirm unsichtbar; nur wo die Bedeutung sonst allein an einer Farbe hinge (z. B. *Partie*), wo ein Kürzel sichtbar ist (*Captain* «C») oder wo ein Wort bei grosser Schrift ausgeblendet wird («MyTCO» im [Rahmen «Fantasy»](#rahmen-fantasy)) |
| Rangliste | `table.rangliste` | einzige Tabellenart der Mitglieder-App (weitere Fassungen im [Rahmen «Fantasy»](#rahmen-fantasy): Teilnehmende, Punkte der Spieler): Kopfzeile *Rang · Team · Partien · Sätze* in `.leise`, Trennlinie `--farbe-linie`; Zahlen rechtsbündig in gleicher Ziffernbreite; Rang und Zahlen brechen nie um, der Teamname wird nie gekürzt (zu lang: er bricht um). Bei normaler Schrift ist jede Zeile einzeilig. Ist in der Karte weniger als `18rem` Platz (grosse Schrift oder schmaler Bildschirm; Container-Abfrage auf der Karte, der Wert steht nur in `karten.css`), wird jede Zeile zweizeilig: oben Rang und Team, darunter Partien und Sätze (in `--groesse-klein`); alle Zeilen teilen dieselben Spalten, die Rollen der Tabelle stehen ausdrücklich im Markup; die Zeile des eigenen Teams (`.rangliste-eigen`) fett auf `--farbe-marke-zart`. *Partien* = gewonnene : verlorene Einzelpartien |
| Blatt von unten | `dialog.blatt` (`.blatt-griff`) | das letzte Stück eines Ablaufs, ohne neue Stufe (zuerst im [Rahmen «Fantasy»](#rahmen-fantasy): Spieler eines Teams wählen; Stil in `karten.css`): modaler `<dialog>`, unten am App-Rahmen, volle Breite, höchstens 85 % der Höhe, scrollt darüber hinaus für sich; Fläche `--farbe-flaeche`, oben `--radius`, `--schatten-karte`; oben mittig ein Griff (`.blatt-griff`, `2.5rem` × `--rand-akzent`, `--farbe-linie`, rein zur Zierde); der Rest der App liegt unter einem Schleier (`::backdrop`, Schwarz zu 40 %). Inhalt: Titel, eine leise Zeile, die Wahl, zuunterst eine `.leiste` mit «Abbrechen» (Nebentaste) und der Haupttaste, die sagt, was sie tut («Übernehmen»); darunter höchstens ein Textlink für eine Nebensache («Team aus der Aufstellung nehmen», eine Taste `.textlink`). «Abbrechen», Esc und ein Tipp auf den Schleier schliessen es ohne Änderung, die Seite darunter bleibt. Zählt für UI-04 als eigener Bildschirm; schiebt sich von unten herein (`--dauer-schieben`, `--kurve-schieben`) und geht schneller wieder (`--dauer-kurz`); der Fokus geht beim Öffnen in das Blatt und beim Schliessen zur auslösenden Kachel zurück |
| Stille Zeile | `a.stille-zeile` | ein leiser Verweis auf einen anderen Bereich, ohne Fläche und ohne Aufforderung (Stil in `karten.css`), als letztes Element einer Seite (Interclub-Seite: *TCO Fantasy* für alle, die nicht mitspielen, sobald dort kein Hinweis auf TCO Fantasy steht): Linie `--rand-duenn` in `--farbe-linie` oben, Abstand `--abstand-5` darüber; vorne ein Symbol in `--groesse-symbol`, dann in `--groesse-klein` und `--farbe-text-leise` der Name fett und eine kurze Neuigkeit («**TCO Fantasy** · Spieler der Runde: Punktgewinn Remo»), rechts der Pfeil `.kachel-pfeil`; die ganze Zeile ist ein Link, mindestens `--tippflaeche` hoch, gedrückt wie eine Kachel. Keine Taste, kein «Nein, danke»: Sie lässt sich nicht wegklicken, weil sie zu nichts auffordert |
| Briefdruck | `.briefdruck` | nur Verwaltung: Druckansicht frisch erzeugter Briefe, siehe [Briefdruck](#briefdruck) |
| Druckseite | `.druckseite` | nur Verwaltung: Auskunft über die Daten eines Mitglieds und Anmeldeliste eines Anlasses, siehe [Druckseite](#druckseite-auskunft-anmeldeliste); Klasse `.nicht-drucken` blendet unter `@media print` aus |
| Anleitung | `.anleitung` | gezeichnetes Handy (`.anleitung-film`, ein `.anleitung-bild` pro Schritt), darunter die Taste (`.anleitung-taste`) und die nummerierten Schritte (`.anleitung-schritte`), am Schluss ein Eintrag „Fertig!" (`.anleitung-fertig`, mit ✓ statt Nummer); die Zeichnung ist für Screenreader verborgen, die Schritte tragen die Bedeutung; ein Schritt gehört zu genau einem Bild; in der Zeichnung nur Beschriftungen, die in der Hilfe von Apple bzw. Google belegt sind, sonst graue Balken (`.anleitung-eintrag.leer`); der Tipp-Kreis (`.anleitung-tipp`) zeigt, wo man tippt; Bewegung nach UI-09 |
| Hinweis | `.hinweis` | ocker, Balken links; immer mit einer Aktion zum Erledigen und einer zum Wegklicken („Nein, danke", „Schliessen"). Einzige Ausnahme ist *Nur ansehen*: oben auf Verwaltungsseiten, auf denen die eigene Rolle etwas nur lesen darf, «**Nur ansehen.** Ändern kann hier nur der <Rolle>.», ohne Aktion; er bleibt, solange die Rolle nur liest. In der Ansicht steht er nicht, dort sagt es das Band |
| Seiteninfo | `.seiteninfo`, `.seiteninfo-symbol` | nur Verwaltung: ein bis zwei Sätze direkt unter dem Seitenkopf, was man auf der Seite tut und wofür sie nicht gedacht ist (Svelte-Komponente `Seiteninfo`). Fläche `--farbe-flaeche` ohne Schatten, Balken links `--rand-akzent` in `--farbe-marke`, `--radius`, Innenabstand `--abstand-3`, höchstens `--breite-inhalt` breit; Schrift `--groesse-klein` in `--farbe-text`; vorne das Info-Symbol (Kreis mit «i») in `--farbe-marke`, für Screenreader verborgen. Für Screenreader eine Notiz «Über diese Seite» (`role="note"`). Ohne Taste, nicht wegklickbar, auf PC und Handy offen. Steht nie im Seitenkopf (sonst klebt sie am PC mit); *Nur ansehen* bleibt über dem Titel, eine Anzahl (`role="status"`) steht als leise Zeile darunter. Der Text beschreibt die Seite für jede Rolle, die sie sieht, ohne «du kannst …»; was eine lesende Rolle nicht darf, sagt der Hinweis *Nur ansehen*. Ändert sich, was die Seite kann, wird ihre Seiteninfo mitgeprüft |
| Nur lesen | `fieldset.nur-lesen` | Formular, das die eigene Rolle oder die Ansicht nur lesen lässt: die Felder stehen in `<fieldset disabled class="nur-lesen">` (ohne Rand und Abstand, Text in `--farbe-text`, damit er gut lesbar bleibt); Absende- und Aktions-Tasten fehlen, auch «Weitere …», «Entfernen», «… löschen» und Tasten zum Anlegen. In der Ansicht fehlen in der ganzen App alle Tasten, die etwas speichern (Profil, Antwort auf einen Anlass, Passkey, in TCO Fantasy «Aufstellung speichern» und «Mitmachen»); *Abmelden* bleibt |
| Fehlermeldung | `.fehler` | rot, direkt beim Feld (UI-06); betrifft sie das ganze Formular (z. B. *Inzwischen hat jemand anderes dieses Mitglied geändert*), unter dem Formular, mit dem Lösungsweg als Nebentaste daneben (*Neuen Stand laden*) |
| Tabelle | `.tabelle` | nur Verwaltung (in der App nur der Baustein *Rangliste*); auf schmalem Bildschirm (unter `60rem`) waagrecht scrollbar; ab `60rem` ist jede Zeile einzeilig und knapp (Zellen oben und unten mit `--abstand-2`): Tasten brechen nie um; Text, der nicht passt, endet mit „…" (`.zelle-kurz`); die Seite scrollt ab `60rem` nie zur Seite; würde eine Tabelle breiter als ihr Platz (Anmeldungen einer Kategorie), nimmt die Spalte mit Name und Kommentar die übrige Breite und kürzt sich (`.zelle-dehnbar`), sodass die Tabelle nicht zur Seite scrollt und die Tasten ganz im Bild liegen; der volle Text steht in der Detailseite, im Dialog oder, wo es keines von beiden gibt, als `title`; lange Listen (`.tabelle-lang`) ohne *Tabellen-Steuerung* (heute auf keiner Seite) sind ab `60rem` kein eigener Scrollbereich: ihre Spaltentitel kleben beim Scrollen direkt unter dem *Seitenkopf*, und jede Spalte mit freiem Text ist `.zelle-dehnbar` (dort dürfen es mehrere sein, sie teilen sich die übrige Breite), damit die Tabelle immer in ihren Platz passt und nichts abgeschnitten wird; Ausnahme Fairgate: Neue Angaben werden nicht gekürzt (sie werden von dort in Fairgate abgetippt), die Tabelle scrollt dann in ihrer Box; Ausnahme Paare: in Tabellen mit Doppelpaaren und offenen Partner-Anfragen (Spalte «Von / An») steht jeder Spieler in einer eigenen einzeiligen Zeile, Status und Taste stehen nur einmal pro Paar bzw. Anfrage. Auf jeder Breite (auch unter `60rem`): höchstens zwei kurze Tasten pro Zeile, ab drei Aktionen steht dort eine Taste «Ändern», die den Dialog *Ändern* öffnet; ist nur eine Aktion möglich, bleibt sie als Taste stehen; enthält sie keine Links oder Tasten, ist der Bereich eine benannte Region mit `tabindex="0"`, damit er per Tastatur scrollt |
| Tabellen-Steuerung | `.tabelle-steuerung` | nur Verwaltung, nur ab `60rem`, heute in *Mitglieder*, *Briefe* und *Änderungsverlauf*: Sortieren, Filtern und Spaltenbreite im Spaltentitel. **Box:** eigener Scrollbereich in beide Richtungen, höchstens so hoch wie der Platz unter dem *Seitenkopf* (`100dvh` minus `--hoehe-seitenkopf` minus `--abstand-6`); die Seite scrollt, bis die Box unter dem Seitenkopf liegt, dann scrollt die Box; was über der Tabelle steht, zählt nicht mit. Die Spaltentitel kleben oben in der Box; die Tabelle darf breiter werden als ihr Platz und scrollt dann in der Box zur Seite (Ausnahme zu *Tabelle*). **Spaltentitel** (`.spaltentitel` im `<th>` mit `aria-sort`): Sortiertaste (`.sortier`: Titel und Pfeil; sortiert in `--farbe-marke` mit ↑ bzw. ↓, sonst leises ↕ in `--farbe-text-leise`; erster Klick aufsteigend, zweiter absteigend), Trichter (`.filter-knopf`, `--tippflaeche` hoch und `--abstand-6` breit, «<Spalte> filtern», `aria-expanded`; Filter aktiv: Fläche `--farbe-marke`, Symbol gefüllt in `--farbe-flaeche`), Ziehgriff (`.ziehgriff`, am rechten Rand innerhalb des Titels, `role="separator"`, senkrecht, Wert in rem; Strich `--rand-dick` in `--farbe-linie`, beim Zeigen und Ziehen `--farbe-marke`; Pfeil links/rechts ändert um 0,5 rem). Sortiertaste mindestens `--tippflaeche` hoch; ist die Spalte schmaler als der Titel, endet er mit „…“. Die Startbreiten sind so gewählt, dass die Tabelle bei einem Fenster von 1280 px ohne Scrollen passt. **Aufklapper** (`.aufklapper`, `popover`): Karte mit `--schatten-karte` unter dem Spaltentitel, Esc und Klick daneben schliessen, der Fokus geht zum Trichter zurück; Titel «<Spalte> zeigen» (fett, `--groesse-klein`), darunter Häkchen als *Auswahlfläche* (bei mehr als acht Werten zweispaltig; beim Konto mit der Anzahl je Zustand leise rechts), von–bis als zwei *Felder* oder ein Textfeld «enthält»; jede Wahl wirkt sofort; unten «Alle zeigen» (Textlink) und «Schliessen» (*Nebentaste*). **Kopfzeile** (`.tabellen-kopfzeile`, über der Tabelle): die Anzahl (`role="status"`, gefiltert «9 von 412 Mitgliedern»), je aktiver Filter ein Wort «<Spalte>: <Werte>» (`.filter-wort`, `--farbe-marke` auf `--farbe-marke-zart`, Taste × «Filter <Spalte> entfernen»), rechts «Filter zurücksetzen» (nur mit aktivem Filter) und «Breiten zurücksetzen» als Textlinks. **Breiten:** je Spalte Start-, Mindest- und Höchstbreite in rem, auf dem Gerät gespeichert. **Klebende Spalten:** die Aktionsspalte rechts (`.klebt-rechts`), die Häkchen-Spalte links (`.klebt-links`), auf `--farbe-flaeche` mit einer Linie `--rand-duenn` in `--farbe-linie` zur scrollenden Seite. **Merken:** Sortierung, Häkchen und Zahlen stehen in der Adresse, Textfilter und Suche nie (Datenschutz); beides hält ein Gedächtnis im Arbeitsspeicher, solange der Tab offen ist. Unter `60rem` zeigt der Spaltentitel nur den Text: kein Pfeil, kein Trichter, kein Griff, keine gespeicherten Breiten |
| Zelle, gekürzt | `.zelle-kurz` | freier Text in einer Tabellenzelle (Name, Kommentar, Betreff): einzeilig, ein zu langer Text endet mit „…"; nur ab `60rem`. Die Klasse steht auf dem Textelement in der Zelle (z. B. `<span class="leise zelle-kurz">`), nicht auf dem `<td>`: dort wirkt die Höchstbreite ohne festes Tabellenlayout nicht; in `.zelle-dehnbar` wird sie schmaler, wenn der Platz fehlt |
| Zelle, dehnbar | `.zelle-dehnbar` | nur ab `60rem`: die eine Spalte einer Tabelle mit freiem Text (Name, Kommentar) nimmt die Breite, die die übrigen Spalten lassen; in einer langen Liste (`.tabelle-lang`) können es mehrere sein, sie teilen sich diese Breite; `<div class="zelle-dehnbar">` als einziges Kind des `<td>`, darin Name und Kommentar als `.zelle-kurz` und Plaketten nebeneinander in einer Zeile; Plaketten bleiben ganz; der Name (erstes Element) hat Vorrang und endet erst mit „…", wenn er allein nicht passt, ein Kommentar dahinter nimmt nur den Rest und endet mit „…". Unter `60rem` steht der Inhalt wie in jeder Zelle |
| Ändern-Dialog | `<dialog class="karte">` | öffnet die Taste «Ändern» einer Tabellenzeile (auf jeder Breite): Name der Zeile, der volle Text (z. B. Kommentar) und die Aktionen, die gerade gehen, je als Taste; jede Taste schliesst den Dialog und öffnet den Dialog der Aktion; «Abbrechen» schliesst; zählt für UI-04 als eigener Bildschirm |
| Rückfrage | `<dialog class="karte">` | Titel, darunter der Inhalt (Name der Zeile, Auswahl, Feld), zuunterst die Tasten in einer `.leiste`: zuerst «Abbrechen» (Nebentaste), zuletzt die Haupttaste; sie nennt, was sie tut («Löschen», «Verschieben», «Beantragen»). Gibt es zwei Entscheide, steht der zweite als Nebentaste dazwischen (Wildcard-Antrag: «Abbrechen · Ablehnen · Bestätigen»); gibt es nichts auszuführen (Verschieben ohne andere Kategorie, Einzel wie Doppel; ein gesperrter, nicht aktiver Spieler mit anderen Kategorien), bleibt die Haupttaste gesperrt stehen, mit der Erklärung dazu. In den Anmeldelisten der Turnier-Verwaltung (Einzel und Doppel, `Aktionsdialog`) gilt dazu: Warnt der Server, stehen die Warnungen über den Tasten als Liste, ein Satz je Punkt in der Reihenfolge des Servers (`role="alert"`); die Haupttaste heisst dann «Trotzdem …» («Trotzdem anmelden») und führt die Aktion trotz der Warnung aus; in den Dialogen, in denen der Server warnen kann, verwirft eine neue Wahl Warnungen und Fehler. Ein Fehler steht als *Fehlermeldung* über den Tasten, der Dialog bleibt offen. Bei Erfolg, oder wenn sich der Stand inzwischen geändert hat, schliesst er; die Liste lädt neu und sagt es in einem Satz über der Tabelle, der den Fokus bekommt. Mit einem Textfeld ist die Rückfrage ein Formular (CM-Seite der Mitglieder: *Wildcard beantragen*, *Kommentar ändern*): unter dem Titel leise die Kategorie, das Feld mit Hilfetext und Zähler, der Fehler direkt beim Feld (UI-06), darunter «Abbrechen» und die Haupttaste |
| Seitenkopf | `.seitenkopf` | nur Verwaltung: Pfad und `<h1>` einer Seite zusammen; ab `60rem` klebt er oben am Inhalt, auf der Fläche in `--farbe-hintergrund` mit einer dünnen Linie in `--farbe-linie` darunter, die beim Scrollen hereinblendet (rein in CSS per `animation-timeline: scroll()`; Browser ohne diese Zeitleiste zeigen die Linie immer); Seiten ohne Pfad kleben nur mit dem Titel; steht ein Hinweis darüber (*Nur ansehen*), beginnt der Seitenkopf unter ihm und überdeckt ihn nie; er ist seitlich etwas breiter als der Inhalt, damit der Schatten einer Tabelle darunter nicht durchscheint; seine Höhe gibt er als `--hoehe-seitenkopf` weiter, darunter kleben die Spaltentitel der *Tabelle*; unter `60rem` und im Druck klebt nichts |
| Treffer (Spielersuche) | `.treffer` | Trefferbereich der Spielersuche unter dem Suchfeld, überall wo sie steht (Von Hand anmelden, Doppelpartner ändern): immer da, mit fester Höhe `min(26.875rem, 35dvh)`, also etwa 5 Treffer, auf niedrigen Bildschirmen höchstens 35 % der sichtbaren Höhe; `26.875rem` sind 5 Treffer zu je zwei Zeilen (Name, darunter leise Angaben): 5 × 4,9375rem je `.auswahl` (Text 1,125 × 1,5 + leise 1 × 1,5 Zeilenhöhe, 2 × `--abstand-2` Polster, 2 × `--rand-dick` Rand, `--abstand-2` Abstand unten) + 2,1875rem Legende; Tippen und Treffer ändern die Grösse nie; vor der Suche steht darin leise «Ab 2 Buchstaben.», bei keinem Ergebnis «Keine Treffer.», bei einem Fehler dessen Text, alles im selben Bereich; bei mehr Treffern scrollt nur er, mit Tastatur und Finger; die Angabe steht nicht zusätzlich als Hilfetext unter dem Feld, beschreibt das Feld aber per `aria-describedby`; kein Aussenabstand unter der Gruppe im Bereich |
| Symbol | `.symbol` | eigene SVG-Symbole, 24er-Raster, Strich 2, immer mit Text |
| App-Rahmen | `.app` | umschliesst Kopfleiste, Inhalt und Reiter; misst die Breite fürs PC-Layout (Container `app`) |
| Rahmen in der App | `.app-rahmen` | in der Mitglieder-App unter `.app`; unter `60rem` ein Block, ab `60rem` ein Raster mit drei Spalten `1fr auto 1fr`: Kopfleiste über die ganze Breite, die Reiter in der Mitte (bezogen auf die ganze Breite, nicht auf den Platz rechts vom Wappen); `.app` selbst lässt sich nicht per Container-Abfrage stylen, nur seine Nachkommen |
| Inhaltsbereich | `.inhalt` | eine Spalte, höchstens `--breite-inhalt`, Seitenrand, im Querformat mindestens der sichere Bereich (`env(safe-area-inset-left/right)`) |
| Leiste | `.leiste` | Suche, Filter und Tasten nebeneinander, bricht bei Platzmangel um |
| Verwaltungsrahmen | `.verwaltung` | Seitenleiste links, Inhalt rechts; auf schmalem Bildschirm untereinander |
| Fusszeile | `footer.inhalt.leise` | nur vor dem Login (Einstiegsseite, Login, Login mit Mail-Code) und auf der Startseite: Links „Hilfe" · „Datenschutz" · Version; nicht auf Profil, Hilfe, Datenschutz, Fehlerseite und in der Verwaltung; als letztes Element (ohne Reiter) mit Abstand über dem Home-Balken |
| Textknopf | `.taste-text` | eine Aktion in einer Zeile mit Links, sieht aus wie ein Link, mindestens `--tippflaeche` hoch (*Abmelden* unter «Stimmen deine Angaben?»); nur für Nebensachen, sonst *Nebentaste* |
| Nebentext | `.leise` | kleiner und leiser, für Hilfen und Nebeninfos |
| Name mit Rufname | Svelte-Komponente, Nebentext `.leise` | Rufname in `--farbe-text` und Grundgrösse, dahinter mit einem Leerzeichen der amtliche Name als `.leise` («Hannes Johannes Muster»); bricht die Zeile um, darf der amtliche Name in die nächste rutschen. Ohne Rufname nur der amtliche Name in normaler Schrift. Der amtliche Name heisst «Vorname Nachname», in den Verwaltungsbereichen für Turniere, Anlässe und Mitteilungen «Nachname, Vorname». Screenreader lesen alles, nichts wird versteckt |
| Name mit Rufname, kurze Textform | reine Textfunktion | dieselbe Regel für Fliesstext und reinen Text: «Rufname (Vorname Nachname)», ohne Rufname «Vorname Nachname»; die Begrüssung nimmt nur den Rufnamen. Nur eingeloggt; Seiten ohne Login und die Mitgliederverwaltung zeigen den amtlichen Namen |
| Breite Taste | `.taste-breit` | Zusatz zu einer Taste: volle Breite (Formulare auf dem Handy) |
| Feld-Zeile | `.feld-zeile` | nur Verwaltung: Bezeichnung links, Eingabe rechts, gleiche Schriftgrösse; unter `60rem` steht die Bezeichnung über dem Feld |
| Inaktive Taste | `.taste-haupt:disabled`, `.taste-neben:disabled` | nur Verwaltung: grau, solange es nichts zu speichern gibt; die Taste nennt, was sie speichert (z. B. «Angaben speichern»); Haupt- und Nebentaste sehen inaktiv gleich aus |
| Spalten | `.spalten` | nur Verwaltung: zwei Spalten ab `60rem` |
| Kennzahl | `.kennzahl` in `.kennzahlen` | nur Verwaltung: Karte mit einer Zahl in `--groesse-titel` und dem Text darunter in `.leise` (*kommen*, *noch keine Antwort*, bei einem Anlass mit Essen *essen mit*); mehrere nebeneinander, brechen um |
| Mehrzeiliger Text | `.mehrzeilig` | Freitext mit Zeilenumbrüchen anzeigen, wie eingegeben (Einladung eines Anlasses) |

### Welche Fläche wofür

**UI-08: Jedes Thema einer Seite steht in einer eigenen Fläche.** Wer eine Seite öffnet, soll
sich an den Flächen zurechtfinden, ohne den ganzen Text zu lesen. Welche Fläche es ist, sagt
ihre Funktion und wie lange sie bleibt; Farbe und Balken zeigen das an. Eine neue Art Fläche
kommt nur hierher, wenn sie sich in Funktion oder Lebensdauer von allen bestehenden
unterscheidet.

| Fläche | Bedeutung | Lebensdauer |
|--------|-----------|-------------|
| Karte | ein festes Thema der Seite (Login: *Mit Passkey*, *Mit Code*) | bleibt immer |
| Aufklappbereich | ein festes Thema auf einer langen Seite (Profil) | bleibt immer |
| Kachel | führt weiter oder löst eine Aktion für einen Eintrag aus (*Clubmeisterschaft 2027 ›*, *iPhone · Entfernen*) | so lange, wie es den Eintrag gibt |
| Kachel hervorgehoben (roter Balken) | das Wichtigste, was gerade läuft; man kann sie nicht wegklicken | solange es aktuell ist |
| Hinweis (ocker Balken) | eine Mitteilung oder ein Angebot an das Mitglied (*Passkey einrichten*, *Brief-Code läuft bald ab*) | vorübergehend: verschwindet, wenn erledigt oder weggeklickt; *Nur ansehen* bleibt, solange die Rolle nur liest |
| Seiteninfo (grüner Balken, nur Verwaltung) | wozu die Seite da ist und wofür nicht (*Briefe*: nicht für verlorene Zugänge) | bleibt immer |
| Stille Zeile (keine Fläche, nur eine Linie oben) | ein leiser Verweis auf einen anderen Bereich, ganz unten; kein Thema der Seite, darum ohne Fläche (*TCO Fantasy* auf der Interclub-Seite) | solange der andere Bereich etwas zeigt |

Teile eines Bausteins heissen `<baustein>-<teil>`, z. B. `.kopf-wappen`, `.feld-hilfe`,
`.zaehler-balken`, `.zaehler-voll`, `.zaehler-text`, `.kachel-pfeil`, `.seitenleiste-bereich`,
`.klappe-titel`, `.kopf-titel`, `.kopf-zusatz`. Ohne Teil-Schreibweise, weil sie eigene Bausteine
sind: `.app-rahmen`, `.seitenkopf`, `.zelle-kurz`, `.zelle-dehnbar`, `.treffer`. Der aktive Reiter
und der aktive Eintrag der Seitenleiste tragen `aria-current="page"`, keine eigene Klasse.

## Layout und Navigation

**Mitglieder-App (Handy zuerst):** Kopfleiste oben, Inhalt in einer Spalte (höchstens
`--breite-inhalt`), Reiter unten. Ab `60rem` Breite stehen die Reiter mit denselben Symbolen wie auf dem Handy,
Symbol und Wort nebeneinander, in der Mitte der Kopfleiste (eine einzige grüne Zeile). Nicht
aktiv: weisse Schrift auf Grün; aktiv: helle Pille (`--farbe-marke-zart`) mit Schrift in
`--farbe-marke`, fett, ohne Unterstreichung; Hover hellt leicht auf; Fokus als Rahmen in
`--farbe-marke-hell`; Tippfläche mindestens `--tippflaeche`. Der Titel der Seite steht dann
zwischen „MyTCO" und den Reitern und wird gekürzt, wenn der Platz fehlt; die Reiter verschiebt
er nie.

- **Reiter:** Start · CM · IC · Profil; *IC* steht nur, wenn Interclub-Daten da sind (sonst
  Start · CM · Profil). Wo *Lizenz* hinkommt, entscheidet die Etappe *Lizenzanträge*. Höchstens
  4 Reiter, kein verstecktes Menü (☰). „CM" ist die Kurzform, weil „Clubmeisterschaft" bei
  grosser Schrift nicht in den Reiter passt; Seitentitel schreiben es aus. Die Reiter stehen
  nach dem Login auf jeder Seite der App; jede Seite markiert den Reiter ihres Bereichs
  ([feste Ordnung](#feste-ordnung)). Vor dem Login (Einstiegsseite, Login, Login mit Mail-Code,
  Hilfe und Datenschutz ohne Sitzung) und in der Verwaltung gibt es keine Reiter.
- **Reiter CM:** oberste Seite `/clubmeisterschaft`. Läuft keine Clubmeisterschaft (freigegeben,
  aus dem laufenden Jahr), steht dort der Titel „Clubmeisterschaft" und der Text „Zurzeit läuft
  keine Clubmeisterschaft. Sobald die Anmeldung offen ist, steht sie hier."; läuft genau eine,
  zeigt der Reiter direkt deren Seite (ohne Zurück-Link); laufen mehrere, je eine Kachel wie auf
  der Startseite. Die Kachel der CM auf der Startseite bleibt und führt in den Bereich CM.
- **Seite einer CM:** je Kategorie eine Karte mit *Kartenkopf* (Name, rechts die Plakette
  «angemeldet», «sucht Partner» oder «Wildcard beantragt»), den Bedingungen und der Taste; keine
  Namenslisten, stattdessen eine Kachel «12 angemeldet ›» (im Doppel «5 Paare ›») auf die Seite der
  Kategorie; die Suchenden im Doppel zugeklappt. Am Ende der Seite, auch wenn noch Angaben fehlen,
  die Karte «Fragen oder Probleme?» mit leise «Kontaktperson: <Vorname Nachname> (CM-Admin)» (amtlicher Name ohne Rufname, damit keine doppelten Klammern entstehen) und der Kachel
  «Schreib der Turnierleitung ›» (Kartenkopf mit Plakette «neue Antwort», `.plakette-offen`, solange eine Antwort ungelesen
  ist); ohne gültige Kontaktperson fällt die Karte weg, ausser es gibt schon ein Gespräch: dann ohne
  Zeile «Kontaktperson», mit der Kachel «Dein Gespräch mit der Turnierleitung ›». Die Kachel steht nur, wo geschrieben werden darf oder schon ein Gespräch besteht; die Kontaktperson selbst sieht die Karte mit ihrem Namen, ohne Kachel.
  Die **Kategorie einer CM** listet alle bestätigten Anmeldungen (im Doppel
  Paare und Suchende mit Kommentar) und hat keine Tasten.
- **Reiter IC:** oberste Seite `/interclub`, Titel «Interclub <Jahr>» (neueste Saison mit Daten),
  darunter leise «Stand: <TT.MM.JJJJ>, <HH:MM>». Umschalter **Resultate · Teams**; vorgewählt ist
  *Resultate* während der Saison und *Teams*, wenn die Saison abgeschlossen ist oder in den letzten
  und den nächsten 7 Tagen kein TCO-Team spielt (Pause zwischen Spieltagen). *Resultate*: Karte
  «Letzte Resultate» (Begegnungen der TCO-Teams der letzten 7 Tage, nach Tag gruppiert, neueste
  zuerst, auch vergangene ohne Resultat), darunter Karte «Nächste Spiele» (nächste 7 Tage, früheste zuerst); je Begegnung eine
  *Resultatzeile*, eine Begegnung zweier TCO-Teams nur einmal; leere Karten fallen weg; ist die Saison abgeschlossen, steht stattdessen eine
  Karte «Saison <Jahr> abgeschlossen. Die Saison <Jahr+1> steht hier, sobald Swiss Tennis den
  Spielplan veröffentlicht.»; in einer Pause zwischen Spieltagen eine Karte «In den letzten und den
  nächsten 7 Tagen spielt kein TCO-Team.». *Teams*: Zwischentitel «Aktive und Senioren» und «Junioren», je Team
  eine Kachel mit der Liga, darunter leise «<Teamname> · <Rang>. von <N>», gegebenenfalls
  « · Aufstiegsspiele» bzw. « · Abstiegsspiele»; ist die Saison abgeschlossen, darüber leise
  «Saison <Jahr> abgeschlossen: Schlussrang jedes Teams.». Fehlt in diesem Jahr ein Wettbewerb,
  steht in seinem Abschnitt «Spielplan <Jahr> noch nicht da». Ohne Daten (direkt aufgerufen):
  «Zurzeit gibt es keine Interclub-Resultate.». Entwurf: Design-Artifact «MyTCO Interclub» (#81).
  Dazu *TCO Fantasy*: oben der Hinweis (nicht dabei) bzw. die Kachel (dabei); wer nicht dabei ist und
  keinen Hinweis (mehr) sieht, ganz unten die *Stille Zeile* ([Einstieg](#einstieg-in-der-offiziellen-app)).
- **Seite eines Teams** (`/interclub/[id]`): Zurück «‹ Interclub», Titel die Liga, darunter leise
  «<Teamname> · Gruppe <G> · <Rang>. von <N>». Darunter, vor dem Umschalter, die *Auswahlfläche*
  als Schalter «Diesem Team folgen» mit dem Hilfetext «Push nach jedem Endstand»; sie gilt sofort.
  Es gibt sie, wenn das Konto auf irgendeinem Gerät Push hat oder dem Team schon folgt (entfolgen
  geht immer); sonst steht dort «Mit Push kannst du diesem Team folgen.» mit dem Link «Push
  einrichten» zum Profil. In der Ansicht fehlt beides. Umschalter **Spiele · Tabelle**. *Spiele*: je Runde
  eine Karte «Runde <n>» mit allen Begegnungen der Gruppe als *Resultatzeile*; die des eigenen
  Teams fett, mit Heim/Auswärts und Ergebnis. *Tabelle*: Karte «Gruppe <G>» mit dem Baustein
  *Rangliste* (ohne Rangliste statt ihrer «Die Tabelle steht nach der ersten Runde.»); darunter,
  falls vorhanden, Karte «Aufstiegsspiele» bzw. «Abstiegsspiele» mit
  Datum und Uhrzeit. Gegner stehen nur mit Team- bzw. Vereinsnamen.
- **Seite einer Begegnung** (`/interclub/[id]/[begegnung]`): erreichbar über die eigenen, gespielten
  Begegnungen in *Spiele* und *Resultate* (auch Auf- und Abstiegsspiele). Zurück «‹ <Liga>», Titel
  «<Heim> – <Gast>», darunter leise «<Wochentag> <TT.MM.> · Heim/Auswärts · Runde <n>», bei Auf- und
  Abstiegsspielen mit Uhrzeit und «· Aufstiegsspiel» bzw. «· Abstiegsspiel» statt der Runde. Eine
  Karte mit dem Endstand in einer Zeile: links leise «Endstand · Sätze <Heim>:<Gast>» (in derselben Reihenfolge wie der Endstand), rechts der
  Endstand wie in der *Resultatzeile* mit Plakette. Umschalter **Einzel · Doppel**, darunter eine
  Karte mit einer *Partie* je Einzel bzw. Doppel; gibt es keine Doppel, «Nicht gespielt: Die
  Begegnung war nach den Einzeln entschieden.», gibt es keine Einzel, «Keine Einzel gemeldet.».
  Ohne Einzelpartien von Swiss Tennis statt Umschalter und Karte: «Einzelpartien noch nicht da.»,
  liegt die Begegnung mehr als 7 Tage zurück «Swiss Tennis hat für diese Begegnung keine
  Einzelpartien.». Entwurf: Design-Artifact «MyTCO Interclub»,
  Reihe 7 (#81).
- **Startseite:** „Hoi <Rufname, sonst Vorname>", für Konten mit Verwaltungsrolle direkt darunter die Kachel
  „Verwaltung ›", dann „Jetzt aktuell" (Kacheln, die wichtigste hervorgehoben); Anlässe stehen als Kacheln unter „Jetzt aktuell" (A-STARTSEITE-02, A-STARTSEITE-04). Kommende Anlässe
  stehen unter „Jetzt aktuell" als hervorgehobene Kachel mit Datum und dem eigenen Stand
  (A-ANLASS-01). Angebote stehen vor „Jetzt aktuell", jedes als eigener Hinweis
  und immer nur eines zugleich (UI-04): zuerst *Passkey einrichten*, danach *Mitteilungen aufs Handy?*,
  danach vor der ersten Runde *TCO Fantasy* mit Countdown ([Einstieg](#einstieg-in-der-offiziellen-app)).
  Wer bei TCO Fantasy mitspielt, sieht unter „Jetzt aktuell" die Kachel *TCO Fantasy*, solange die
  Aufstellung der nächsten Runde nicht gespeichert ist.
  Eine ungelesene Antwort der Turnierleitung steht unter „Jetzt aktuell" als hervorgehobene Kachel
  «Neue Antwort der Turnierleitung ›» (leise der Turniername), bis das Gespräch geöffnet wird. Die Kachel
  „Verwaltung ›" trägt für CM-Admins leise «N Nachrichten an die Turnierleitung offen».
- **Gespräch mit der Turnierleitung** (`/clubmeisterschaft/[id]/kontakt`): Titel «Frage an die
  Turnierleitung», Zurück „‹ <Name der CM>", darunter der Verlauf als *Sprechblasen*, dann in einer
  Karte das Feld «Deine Nachricht» (Hilfe: «Alle CM-Admins lesen mit.»)
  und die Haupttaste «Senden». Kann das Mitglied nicht schreiben, steht statt des Felds der Satz
  «Schreiben geht zurzeit nicht.».
- **Unterseiten:** Zurück-Link mit Ziel oben links (Baustein *Zurück*), die Reiter bleiben.
  Formularschritte dürfen den Schritt nennen statt der Elternseite: *E-Mail ändern* Schritt 2
  „‹ Andere Adresse" (zurück zu Schritt 1).
- **Höchstens zwei Stufen unter dem Reiter**, z. B. CM › Herren R5/R9 › Spiel gegen X. Was
  tiefer wäre, wird ein *Umschalter* auf derselben Seite ([Bausteine](#bausteine)) oder ein
  *Blatt von unten* ([Vorgaben für Künftiges](#vorgaben-für-künftiges)).
- **Einstiegsseite** (nur im Handy-Browser, nicht vom Symbol aus): „Willkommen bei MyTCO", eine Karte „Zuerst auf den Startbildschirm" mit der Anleitung bzw. auf Android der Haupttaste „MyTCO installieren", darunter der Link „Ohne Startbildschirm weiter" zum Login.
- **Hilfe:** ohne Login, über die Fusszeile; jedes Thema ein Aufklappbereich, der Kontakt eine Karte.
- **Datenschutz:** ohne Login, über die Fusszeile (DS-09); Text der Datenschutzerklärung in einer Karte, solange er nicht freigegeben ist mit dem leisen Vermerk «Entwurf».
- **Fehlerseite** (Seite nicht gefunden oder gerade nicht erreichbar): Kopfleiste und Inhalt
  wie in der Mitglieder-App, auch unter der Verwaltung; oben links „‹ Zur Startseite" bzw.
  „‹ Zur Verwaltung", darunter eine Karte mit Titel und Meldung in Worten (UI-06).
- **Formulare:** mehr als etwa 4 Felder werden in Schritte geteilt, mit Schritt-Zähler.
  Ausnahme: *Stimmen deine Angaben?*, weil dort das meiste schon ausgefüllt ist.
- **Stimmen deine Angaben?** (`/angaben`, einmal nach dem ersten Login, FR-02): Titel «Hoi <Rufname
  oder Vorname>, stimmen deine Angaben?», darunter «Prüf sie einmal und ergänze, was fehlt.». Eine
  Karte mit *Kacheln* E-Mail, Adresse, Telefon, Lizenznummer, je mit «Ändern»; Leeres ist gleich als
  Feld offen. «Ändern» öffnet die Felder an Ort und Stelle, bei der E-Mail führt es auf *E-Mail
  ändern* und zurück. Ohne gespeicherte Lizenznummer steht unter den Kästchen die *Auswahlfläche*
  «Später im Profil angeben» (Kästchen dann leer und gesperrt); über ihnen steht hier die Hilfe
  «Swiss Tennis, 9 Ziffern», weil Neue die Nummer oft nicht kennen. Eine einzige Haupttaste «Stimmt,
  weiter» speichert und bestätigt alles; Fehler am Feld, der Fokus springt auf das erste. Unter der
  Karte leise Abmelden · Hilfe · Datenschutz. Keine Reiter, auch nicht auf den drei Seiten, die vorher
  schon offen sind (*E-Mail ändern*, Hilfe, Datenschutz); ihr Zurück-Link heisst dort „‹ Angaben". Danach
  geht es zur Seite, die man öffnen wollte, sonst zu Start.
- **Kontingente** (z. B. höchstens 3 Anmeldungen, FR-06) zeigt kein Zähler; ein Satz erscheint erst, wenn die Grenze erreicht ist.

**Verwaltung (vor allem am PC):** erreichbar über die Kachel „Verwaltung ›" auf der
Startseite, direkt unter der Begrüssung, nur für Konten mit einer Rolle über *Mitglied* hinaus
(RR-07). Dunkelgrüne Seitenleiste mit
„MyTCO Verwaltung", den Bereichen, die eine der eigenen Rollen lesen darf, und „‹ Zur App":
*Mitgliederverwaltung* (Mitglieder, Einlesen, Briefe, Anlässe, Mitteilungen, Für Fairgate mit Zahl der offenen,
Änderungsverlauf) für Mitglieder- und MyTCO-Admin, *Clubmeisterschaft* (Turniere) für CM- und
MyTCO-Admin, *MyTCO* (Rollen) nur für den MyTCO-Admin. Ab `60rem` bleiben Seitenleiste, Pfad und Titel beim Scrollen stehen (Bausteine *Seitenleiste* und *Seitenkopf*). Unter `60rem` bleibt die Kopfleiste oben stehen wie in der App, die Seitenleiste darunter scrollt weg; der Titel blendet dort in die Kopfleiste ein und ersetzt das Wort „Verwaltung". Tabellen sind ab `60rem` einzeilig (Baustein *Tabelle*). Inhalt: Titel,
Kennzahlen, eine Leiste mit Suche, Filter, Nebentaste und Haupttaste, darunter die Tabelle.
Darf die Rolle einen Bereich nur lesen, gilt der Baustein *Nur lesen* mit dem Hinweis *Nur
ansehen*. Eine Seite ausserhalb der eigenen Bereiche führt zur ersten Seite der Verwaltung, eine
Seite zum Anlegen ohne Schreibrecht zur Liste ihres Bereichs.

- **Rollen** (nur MyTCO-Admin): je Rolle ein Aufklappbereich mit der Zahl in der Titelzeile.
  Darin je Mitglied eine Kachel: der Name als Link zu seiner Seite, bei Ausgetretenen,
  Vorgemerkten und Gesperrten darunter die Plakette «ausgetreten», «wird gelöscht» bzw.
  «gesperrt», rechts die Nebentaste «Entziehen» mit der Rückfrage «Rolle <Rolle> entziehen?»;
  beim eigenen MyTCO-Admin steht dort zusätzlich «Du kannst danach keine Rollen mehr vergeben und
  siehst diese Seite nicht mehr.». Unten die Nebentaste «<Rolle> vergeben»; sie öffnet einen
  *Aktionsdialog* mit der Suche «Mitglied suchen», wer die Rolle schon hat, ist dort mit «hat die
  Rolle schon» gesperrt. Die Seite eines Mitglieds zeigt die Rollen nur als leise Zeile
  «Rollen: …», für den MyTCO-Admin mit dem Link «Auf der Seite «Rollen» ändern». Darunter die Karte *Ansicht als …*: vier Auswahlflächen (Mitglied,
  Mitglieder-Admin, CM-Admin, Lizenz-Admin) und die Haupttaste «Ansehen». Danach geht es zur
  ersten Seite dieser Rolle; bei Mitglied und Lizenz-Admin, die keine Verwaltung haben, zur
  Startseite der App.
- **Nachrichten** (CM-Admin lesend und schreibend, MyTCO-Admin nur lesend): Auf der Seite des Turniers steht der Abschnitt «Nachrichten» (Fragen an die Turnierleitung) zuoberst, mit Plakette «N offen», der Kontaktperson und der Kachel «Posteingang · N offen, M erledigt ›». Der **Posteingang** («Nachrichten an die Turnierleitung») ist eine Tabelle mit Kennzahlen offen/erledigt und den Spalten Mitglied · Letzte Nachricht · Zuletzt · Stand, darunter «Alle Gespräche dieses Turniers werden am 1. Januar <Jahr+1> gelöscht.». Das **Gespräch in der Verwaltung** zeigt den Verlauf als eine Karte, jede Nachricht ein Kartenteil mit «Turnierleitung (Vorname Nachname)»; darunter in eigener Karte das Feld «Antwort der Turnierleitung», die Haupttaste «Antworten» und die Nebentaste «Als erledigt markieren» bzw. «Wieder öffnen».
- **Kontakt in den Anmeldelisten** (Kategorie einer CM in der Verwaltung, K-42): Spalte «Kontakt»
  gleich nach dem Spieler, im Paar und bei offenen Anfragen eine Zeile je Spieler (bei Anfragen oben
  der Anfragende, darunter der Angefragte, wie in der Spalte «Von / An»). Darin zwei kurze Links «Tel.» (`tel:`) und «E-Mail» (`mailto:`), getrennt durch « · »;
  Nummer und Adresse stehen als `title` und im zugänglichen Namen («Tel. 079 …», «E-Mail anna@…»),
  damit jede Zeile am PC einzeilig bleibt; fehlt eine
  Angabe, steht nur die andere, fehlen beide: «–». Die Spalte fehlt, wenn in der Liste
  niemand eine Angabe hat, so auch ab dem 1.1. nach dem Turnierjahr (dann liefert der Server
  keine Kontaktdaten mehr).
- **Mitteilungen** (Seite des Anlasses und Bereich *Mitteilungen*): Taste «Neue Mitteilung», beim
  Anlass dann eine Vorlage oder «Leer anfangen». Titel, Text, Empfänger und Weg stehen in einer
  Karte; «Vorschau» zeigt die Zahlen und aufklappbar die Namen. «Senden» geht erst mit einer
  Vorschau zu den aktuellen Eingaben, fragt zurück (`<dialog class="karte">`) und ist während des
  Sendens gesperrt («Wird gesendet …»). Darunter der Verlauf als Tabelle, ohne Empfängernamen. Das
  Formular sieht nur, wer schreiben darf.
Namen von Mitgliedern stehen in allen Tabellen und Listen der Verwaltung als „Nachname,
Vorname", damit sie sich gleich lesen und sortieren.

Unterseiten der Verwaltung tragen über dem Titel den Baustein *Pfad*; die erste Stufe ist der
Eintrag der Seitenleiste. Die obersten Seiten (Einträge der Seitenleiste) haben keinen Pfad.
Druckansichten haben keinen Pfad: Die Auskunft behält ihre Leiste, die Taste heisst
„‹ <Nachname, Vorname>"; der Briefdruck behält „‹ Zurück", weil er nur die Ansicht schliesst.

### Feste Ordnung

Jede Seite gehört zu genau einem Bereich (Reiter) und hat höchstens eine Elternseite. Der
Zurück-Link führt immer dorthin; die Zurück-Taste oder -Geste des Geräts geht weiter den
Verlauf zurück. Gebaut in `src/lib/ui/navigation.ts`.

| Seite | Reiter | Zurück-Link |
|-------|--------|-------------|
| Start | Start | — |
| Anlass | Start | „‹ Start" |
| Hilfe, Datenschutz mit Sitzung | Start | „‹ Start" |
| Hilfe, Datenschutz ohne Sitzung, Login mit Mail-Code | — | „‹ Anmelden" |
| Clubmeisterschaft (Übersicht) | CM | — |
| Seite einer CM | CM | — wenn sie die einzige laufende ist, sonst „‹ Clubmeisterschaft" |
| Kategorie einer CM (alle Anmeldungen) | CM | „‹ <Name der CM>" |
| Doppel einer CM (Partnerwahl) | CM | „‹ <Name der CM>" |
| Gespräch mit der Turnierleitung | CM | „‹ <Name der CM>" |
| Interclub (Übersicht) | IC | — |
| Seite eines Teams | IC | „‹ Interclub" |
| Seite einer Begegnung | IC | „‹ <Liga>" |
| Profil | Profil | — |
| E-Mail ändern | Profil | „‹ Profil" |
| Stimmen deine Angaben? (einmal nach dem ersten Login) | — | — |
| E-Mail ändern, Hilfe, Datenschutz, solange die Angaben nicht bestätigt sind | — | „‹ Angaben" |
| TCO Fantasy: Aufstellung (auch *Mitmachen* und *Zuschauen*), Rangliste, Spieler, Regeln | eigener Reiter im [Rahmen «Fantasy»](#rahmen-fantasy) | — (in der Kopfleiste immer „‹ MyTCO" zu Start) |
| Eigene Aufstellung (TCO Fantasy) | Aufstellung | „‹ Aufstellung" |
| Fremde Aufstellung (TCO Fantasy) | Rangliste | „‹ Rangliste" |

| Seite der Verwaltung | Pfad |
|----------------------|------|
| Mitglied | Mitglieder › <Nachname, Vorname> |
| Änderungsverlauf eines Mitglieds | Mitglieder › <Nachname, Vorname> › Änderungsverlauf |
| Mitglied anlegen | Mitglieder › Mitglied anlegen |
| Anlass, Neuer Anlass | Anlässe › <Titel> bzw. Neuer Anlass |
| Turnier, Neues Turnier | Turniere › <Name> bzw. Neues Turnier |
| Kategorie, Neue Kategorie | Turniere › <Turnier> › <Kategorie> bzw. Neue Kategorie |
| Nachrichten (Posteingang) | Turniere › <Turnier> › Nachrichten |
| Gespräch mit einem Mitglied | Turniere › <Turnier> › Nachrichten › <Nachname, Vorname> |

### Team-Reihenfolge

Alle neutralen Seiten ordnen die Teams gleich, in dieser Rangfolge:

1. Damen vor Herren
2. höhere vor tieferer Liga (NLA, NLB, NLC, 1L, 2L, 3L, 4L, 5L)
3. Aktive vor Senioren
4. bei Senioren die jüngere Altersklasse zuerst
5. Team 1 vor Team 2; ein Team ohne Nummer gilt als Team 1
6. Junioren-Teams (JIC) ganz unten, untereinander in der Reihenfolge von Swiss Tennis

Liga-Texte ohne erkennbare Liga oder Geschlecht stehen nach den erkennbaren. Es gilt für die
Interclub-Seite, die Benachrichtigungen (gefolgte Teams), den Interclub-Push, die Auskunft (E4),
Fantasy *Spieler*, *Aufstellung* vor dem Stichtag und die Vorgaben-Liste. Einzige Ausnahme: die
*Resultat-Tabelle* (nach Punkten). Gebaut in `src/lib/interclub/reihenfolge.ts`.

### Vorgaben für Künftiges

Noch nicht gebaut; gilt für den CM-Betrieb und alles, was tiefer als zwei Stufen würde.
Entwurf: Design-Artifact «MyTCO Navigation und Tiefe» (#69).

- **Blatt von unten** für das letzte Stück eines Ablaufs (z. B. *Resultat melden*): als Baustein
  beschrieben ([Bausteine](#bausteine)), gebaut mit #107 im [Rahmen «Fantasy»](#rahmen-fantasy).

### Bewegung und Bedienung

MyTCO soll sich anfühlen wie eine App auf dem iPhone: Was man antippt, reagiert sofort, und
die Bewegung zeigt, wohin man gegangen ist. Dauern und Kurven stehen unter
[Bewegung](#bewegung).

**Seitenwechsel** (View Transitions; ohne Unterstützung im Browser sofort):

| Wechsel | Beispiele | Bewegung |
|---------|-----------|----------|
| gleiche Ebene oder anderer Bereich | Start ↔ Profil, Start → CM, Kachel der CM auf Start, Profil → Hilfe, Einstiegsseite → Login, Login → Start | Inhalt blendet über (`--dauer-kurz`, linear) |
| eine Ebene tiefer im selben Bereich | Start → Hilfe, Login → Datenschutz, Login → Login mit Mail-Code, Profil → E-Mail ändern, Start → Anlass, CM → Doppel | neue Seite schiebt sich von rechts herein, alte Seite weicht um 28 % nach links (`--dauer-schieben`, `--kurve-schieben`) |
| zurück | Zurück-Link, Reiter auf einer Unterseite | umgekehrt: Seite schiebt sich nach rechts weg |
| Zurück-Taste oder -Geste des Browsers, Verwaltung, unbekannte Adresse | | keine; die Geste animiert der Browser selbst, eine unbekannte Adresse lädt die Seite neu. Lässt sich eine bekannte Seite nicht laden, bewegt sich die Fehlerseite wie die Seite, die sie ersetzt |

Kopfleiste und Statusleisten-Band stehen beim Wechsel still, die Reiter auch, solange sie
auf beiden Seiten stehen. Der Titel in der Kopfleiste ist beim Wechsel weg (die Seite beginnt oben).

**Titel in der Kopfleiste:** Gilt in der Mitglieder-App und in der Verwaltung unter `60rem`, für
jede Seite mit `<h1>` (auch Start), nicht für Seiten ohne `<h1>`. Verschwindet das `<h1>` beim
Scrollen unter der Kopfleiste, blendet sein Text in der Kopfleiste ein (kurze Überblendung mit
etwas Verschieben von unten, `--dauer-kurz`/`--dauer-mittel`, `--kurve-standard`); kommt es
wieder ins Bild, blendet er aus. Bei „Bewegung reduzieren" erscheint und verschwindet er ohne
Bewegung, der Endzustand gilt sofort. Beim Seitenwechsel beginnt die Seite oben, der Titel ist
weg; kommt eine Seite mit gespeicherter Scrollposition zurück, steht er sofort da, falls das
`<h1>` nicht im Bild ist. Wechselt das `<h1>` ohne Seitenwechsel (Schritte eines Ablaufs), zeigt
die Kopfleiste den neuen Titel. Er flackert, springt und bricht nie um. Screenreader hören ihn
nicht doppelt (`aria-hidden`). In der Verwaltung am PC klebt stattdessen der Seitenkopf. Im
[Rahmen «Fantasy»](#rahmen-fantasy) steht er als zweite Zeile unter «TCO Fantasy».

**Reiter:** Der angetippte Reiter wird sofort aktiv, auch wenn die Seite noch lädt; der
Balken gleitet hinüber (`--dauer-mittel`). Weil nur der Rollbereich scrollt, wirkt der Tipp
auch, während der Inhalt noch nachläuft. Jeder Reiter beginnt oben. Wer den aktiven Reiter
nochmals antippt, kommt auf einer Unterseite zur obersten Seite des Bereichs (wie beim
iPhone), auf der obersten Seite nach oben. Nur der Zurück-Link, der aktive Reiter auf einer
Unterseite (er führt wie der Zurück-Link eine Stufe höher) und die Zurück-Taste oder -Geste
des Browsers bringen eine Seite dorthin zurück, wo man sie verlassen hat.

**Aufklappbereiche im Profil** (*Meine Angaben*, *Anmelden mit Passkey*, *Benachrichtigungen*)
sind anfangs zu und merken sich, ob sie offen sind, solange die App offen ist; nach dem
Abmelden sind sie wieder zu.

**Wischen:** Wo Seitenpunkte stehen, blättert ein Wisch auf der Wischfläche (`.wischflaeche`,
`touch-action: pan-y pinch-zoom`) unter der Rundenwahl nach links zur nächsten, nach rechts zur
vorherigen Seite, wie die Pfeile. Nur Finger oder Stift; Mindeststrecke 50 px, waagrecht mindestens
doppelt so weit wie senkrecht; kein Wisch, der in den äussersten 24 px des Fensters beginnt oder auf
einem Bereich, der selbst waagrecht scrollt; am Ende der Reihe nichts. Jedes Blättern (Wisch, Pfeil,
Umschalter) zeigt, was passiert ist: Der Inhalt unter der Rundenwahl gleitet in Blätterrichtung
hinaus, der neue kommt von der anderen Seite herein (vor: nach links, zurück: nach rechts;
`--dauer-mittel`, `--kurve-schieben`; View Transition nur für die Wischfläche, Kopfleiste, Reiter
und Rundenwahl stehen still; der Inhalt gleitet nur innerhalb der Spalte der App). Bei „Bewegung
reduzieren" oder ohne View Transitions wechselt er sofort. Braucht die neue Seite Daten vom Server
(Aufstellung), bleibt die alte stehen und bedienbar, bis sie da sind; erst dann gleitet sie; scheitert
das Laden, gleitet nichts. Beim Blättern
(Wisch, Pfeil, Umschalter) bleiben dieselben Aufklappbereiche offen (Schlüssel je Seite und Team,
ohne Runde), ein fehlender bleibt gemerkt; der zuletzt geöffnete oder angetippte Bereich bleibt an
derselben Höhe im Bildschirm, fehlt er, bleibt die Rundenwahl sichtbar. Gilt für jede Seite mit
Seitenpunkten.

**Benachrichtigungen im Profil:** zuerst der Schalter «Push auf diesem Gerät», dann die Gruppe
«Mitteilungen zu» mit den Themen und leise «Gilt für Push und E-Mail. …» (nur für die Themen).
Darunter, nur wenn es Interclub-Daten gibt (wie beim Reiter *IC*), die Gruppe «Interclub-Teams»: je gefolgtes Team der neuesten Saison (IC und JIC je für sich) ein
Schalter mit der Liga; darunter leise «Push nach jedem Endstand. Folgen kannst du auf der Seite eines Teams
unter IC.», ohne Push auf einem Gerät statt des ersten Satzes «Ohne Push bekommst du keine
Mitteilung.», ohne Team «Du folgst keinem Team. Folgen kannst du auf der Seite eines Teams unter
IC.»; «IC» ist ein Link zum Reiter. Ein abgewähltes Team bleibt bis zum nächsten Laden stehen,
damit man es wieder anwählen kann. In der Ansicht sind die Schalter gesperrt. Entwurf:
Design-Artifact «MyTCO Interclub», Reihe «Folgen und Push» (#81).

**Antippen:** kein grauer Blitz des Browsers, dafür ein Gedrückt-Zustand (`--dauer-kurz`):
Reiter in `--farbe-marke` mit etwas kleinerem Symbol; Kachel als Link in `--farbe-marke-zart`, leicht
verkleinert; Nebentaste, Zurück-Link, Titelzeile des Aufklappbereichs und Textlinks in
`--farbe-marke-zart`; Haupttaste in `--farbe-aktion-dunkel`.

**Markieren:** Kopfleiste, Reiter, Tasten, Zurück-Link, Kacheln als Link und Titelzeilen der
Aufklappbereiche lassen sich nicht markieren und öffnen beim langen Drücken kein Link-Menü.
Fliesstext, Codes, Angaben und Tabellen bleiben markier- und kopierbar.

**Grundeinstellungen:** Doppeltippen zoomt nicht; Zoomen mit zwei Fingern bleibt. MyTCO ist
immer hell (`color-scheme: light`), auch wenn das Gerät dunkel eingestellt ist. Im
Querformat bläht der Browser die Schrift nicht auf.

### Eingabe mit Tastatur

Gilt für jedes Feld, das die Tastatur des Handys öffnet: Profil, Login, Anmeldung zu
Anlässen, später CM und Lizenzen. Vorbild sind Formulare in iOS-Apps: Die Tastatur
schiebt sich über die Reiter, das Feld steht ruhig darüber.

- **Reiter weg:** Solange ein Feld den Fokus hat, sind die Reiter weg (Handy-Layout, Bedienung
  per Finger). Am PC und mit Maus bleiben sie.
- **Nichts springt:** Die Kopfleiste bleibt oben stehen, der Rollbereich endet über der
  Tastatur. Das Feld rückt mit seiner Bezeichnung einmal ins Blickfeld; danach bewegt sich
  nur, was man selbst scrollt.
- **Eingabetaste:** «Weiter» springt ins nächste Feld desselben Formulars, im letzten Feld
  sendet «Fertig» das Formular ab (Bedienung per Finger). Am PC, auch in der Verwaltung,
  sendet die Eingabetaste wie gewohnt sofort ab.
- **Wappen:** Ein Tipp aufs Wappen schliesst bei offener Tastatur nur die Tastatur, wie ein
  Tipp auf den Hintergrund; er führt nicht zur Startseite. Erst der nächste Tipp führt weiter.
- **Nach dem Absenden** geht die Tastatur zu, der Fokus geht zum Ergebnis (z. B. zu
  «Ändern» der gespeicherten Angabe).
- **Jedes Feld** hat die passende Tastatur (`type`, `inputmode`) und `autocomplete`.
  Schrift in Feldern nie unter 16 px (`--groesse-text`), sonst zoomt das iPhone hinein.

### Ungespeicherte Änderungen

Wer in einem Formular etwas geändert und nicht gespeichert hat und die Seite in der App
verlässt (Wappen, Reiter, Zurück-Link, Pfad, Seitenleiste und andere Links der Verwaltung), bekommt
zuerst die Rückfrage als `<dialog class="karte">`: **«Nicht gespeichert – trotzdem
verlassen?»** mit *Abbrechen* (Nebentaste: bleibt auf der Seite, die Eingaben bleiben) ·
*Verlassen* (Haupttaste: die Eingaben verfallen, die App geht zum Ziel).

- **Ungespeichert** ist ein Formular nur, solange ein Feld vom geladenen Stand abweicht. Wer
  etwas tippt und es wieder zurücksetzt, wird nicht gefragt; nach dem Speichern auch nicht.
- **Welche Formulare:** alle, die Angaben speichern: *Meine Angaben* im Profil, *Stimmen deine Angaben?* nach dem ersten Login, die Antwort auf
  einen Anlass, in der Verwaltung Mitglied (Angaben und Rollen), Anlass, Turnier und
  Kategorie, jeweils beim Anlegen und Bearbeiten, und die Mitteilung, bis sie gesendet ist (geladener Stand: leer oder die gewählte Vorlage); bei TCO Fantasy die Aufstellung einer offenen Runde, bis sie gespeichert ist. Login, Codes und E-Mail-Wechsel nicht: Sie haben keinen
  gespeicherten Stand, nur einen Ablauf. Im Code trägt das Formular `data-ungespeichert`,
  solange es abweicht.
- **Nur lesen:** Auf Seiten nur zum Lesen und in der Ansicht sind die Formulare gesperrt
  ([Baustein *Nur lesen*](#bausteine)); dort kommt keine Rückfrage.
- **Ohne Rückfrage:** Wechsel, die die App selbst auslöst (nach dem Speichern zur neuen Seite,
  abgelaufene Sitzung, Abmelden), Links aus der App hinaus (Kalender), die Zurück-Taste oder
  -Geste des Browsers oder Handys (auch am PC) und das Schliessen der App. Bei der Geste
  zeigt der Browser die vorige Seite schon an, bevor die App davon erfährt; beim Schliessen gibt es nur den Dialog des
  Browsers, nicht diese Rückfrage.

## Rahmen «Fantasy»

TCO Fantasy (das Spiel zur Interclub-Saison, [Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md))
ist ein eigener Bereich der Mitglieder-App mit eigener Kopfleiste und eigenen Reitern. Er stammt
«aus demselben Studio» wie MyTCO: dieselben Bausteine, dieselbe Schrift, dasselbe Wappen und
Verhalten. Man erkennt das Spiel an den umgekehrt eingesetzten Vereinsfarben (die Seite ist
dunkelgrün, die Karten weiss) und am gefüllten Tennisball. So verwechselt niemand Fantasy-Punkte
mit echten Resultaten. Entwurf: Design-Artifact «MyTCO TCO Fantasy», Rahmen B (#104). Er löst die Vorgabe der Spec
ab, das Spiel bekomme eine eigene Farbe als neues Token (Entscheid Projektleiter, #104).

Alles, was hier nicht anders steht, gilt wie in der übrigen App. Der Rahmen hängt an der Klasse
`.fantasy` auf `.app`; seine Regeln stehen in `fantasy.css`.

### Farben im Rahmen

Keine neuen Tokens: Der Rahmen ordnet die bestehenden neu zu. Alle Paare gemessen.

| Teil | Fläche | Schrift, Zeichen | Kontrast |
|------|--------|------------------|----------|
| Seite | `--farbe-marke-dunkel` | Titel, Zwischentitel, Absätze, Textlinks und *Zurück* direkt auf der Seite `--farbe-flaeche` | 8.7 : 1 |
| Leise Zeilen direkt auf der Seite | `--farbe-marke-dunkel` | `--farbe-marke-hell` | 6.3 : 1 |
| Kopfleiste | `--farbe-marke`, unten eine Linie `--rand-duenn` in `--farbe-marke-hell` | `--farbe-flaeche`; Ball `--farbe-marke-hell` mit Naht `--farbe-marke` | 6.5 : 1 |
| Reiter (Handy) | `--farbe-marke` | nicht aktiv `--farbe-marke-hell`, aktiv `--farbe-flaeche` (nicht fett), Balken `--farbe-flaeche` | 4.7 : 1 bzw. 6.5 : 1 |
| Reiter am PC (in der Kopfleiste) | wie Kopfleiste; Hover `--farbe-marke-hover`; aktiv Pille `--farbe-marke-zart` | nicht aktiv `--farbe-flaeche`, aktiv `--farbe-marke` | 6.5, 5.3 bzw. 5.5 : 1 |
| Umschalter direkt auf der Seite | — (Linie darunter `--farbe-marke`) | nicht aktiv `--farbe-marke-hell`, aktiv `--farbe-flaeche` mit Balken `--farbe-marke-hell` | 6.3 bzw. 8.7 : 1 |
| Fokusrahmen | auf der Seite, in Kopfleiste und Reitern `--farbe-marke-hell`, in Karten und im Blatt `--farbe-marke` | | 6.3 (Seite), 4.7 (Kopfleiste, Reiter) bzw. 6.5 : 1 |
| Gedrückt | Reiter behalten ihre Fläche; Links und *Zurück* direkt auf der Seite bekommen keinen Hintergrund (nicht `--farbe-marke-zart` wie in der App) | Reiter `--farbe-flaeche`, Links wie ungedrückt | 6.5 bzw. 8.7 : 1 |
| Karten, Blatt, Hinweis, Haupttaste | wie in der App | wie in der App | wie in der App |

Die Haupttaste darf direkt auf der Seite stehen (*Aufstellung speichern*). Ihre Fläche hebt sich
vom Dunkelgrün kaum ab (1.6 : 1); erkennbar ist sie an der Schrift (Weiss auf `--farbe-aktion`
5.5 : 1) und an der Form. Nebentasten, Felder, Kacheln, Plaketten, der *Punktestand* und Fehlermeldungen stehen nie direkt
auf der Seite, nur in Karten; eine Fehlermeldung beim Speichern steht in der Karte der Aufstellung
über den Teams. Ein Hinweis bringt seine eigene Fläche mit und bleibt unverändert.

### Kopfleiste und Weg zurück

- **Aufbau** (`.kopf` im Rahmen): links der Weg zurück `.kopf-zurueck`, ein Link aus «‹», dem
  Wappen und «MyTCO» in `--groesse-text`, normal (nicht fett), zugänglicher Name «Zurück zu
  MyTCO»; er führt immer zur Startseite der App, von jeder Seite des Bereichs. Danach ein dünner
  Trenner (`.kopf-trenner`, `--rand-duenn`, halb durchsichtig), dann `.kopf-spiel`: der Ball
  (`.ball`) und fett «TCO Fantasy» in `--groesse-gross`. Einzeilig, nie umbrechend.
- **Titel in der Kopfleiste** (`.kopf-spiel-titel`): Der Baustein *Titel in der Kopfleiste* gilt
  auch hier, mit eigenem Platz: Der Ball steht neben «TCO Fantasy», darunter (unter «TCO»
  beginnend) der Titel in `--groesse-klein`, normal, in `--farbe-marke-hell`; einzeilig, er reicht
  bis zum rechten Rand der Kopfleiste (am PC bis vor die Reiter), zu lang endet er dort mit „…". Er wiederholt nicht den Reiter, sondern sagt, was die Seite gerade zeigt
  (`data-kopftitel` am `<h1>`), und folgt Umschalter und Blättern:

  | Seite | Titel in der Kopfleiste |
  |---|---|
  | Aufstellung, Runde offen | «Runde 3 · bis Fr 13.03., 24 Uhr» |
  | Aufstellung, nicht dabei | «Runde 3 · du spielst nicht mit» |
  | Aufstellung, Saison vorbei | «Saison 2026 · vorbei» |
  | eigene Aufstellung einer Runde | nach dem Stichtag «Resultate Runde 2», davor «Aufstellung Runde 3» |
  | fremde Aufstellung | «Anna Muster · Runde 2» |
  | Rangliste | «Rangliste Runde 2» bzw. «Rangliste gesamt» |
  | Spieler | «Punkte Runde 2» bzw. «Punkte gesamt» |
  | Regeln | Titel des Abschnitts, der oben an der Kopfleiste steht (der letzte, dessen Oberkante sie erreicht hat; vorher der erste) |
  | Mitmachen | «Mitmachen 2026» |

  Ohne Runde (Rangliste oder Spieler vor den ersten Punkten) steht der Text des `<h1>`. Beide Zeilen mit enger Zeilenhöhe, so dass die Kopfleiste nicht höher
  wird als die Tippfläche des Wegs zurück: Sie springt beim Einblenden nicht. Ist der Titel
  weg, steht «TCO Fantasy» allein mittig; blendet er ein, rückt «TCO Fantasy» etwas nach oben.
  Ein- und Ausblenden, «Bewegung reduzieren» und `aria-hidden` wie im Baustein.
- **Grosse Schrift** (App-Rahmen schmaler als `22rem`): Trenner und «TCO » fallen weg, «MyTCO»
  hinter dem Wappen steht nur noch für Screenreader (`.vorlesen`). Es bleibt «‹ Wappen · Ball
  Fantasy».
- Ungespeicherte Änderungen, Statusleisten-Band und sichere Abstände wie in der App.

### Reiter im Rahmen

- **Aufstellung · Rangliste · Spieler · Regeln**, immer alle vier, mit eigenen Symbolen
  (24er-Raster, Strich 2): Klemmbrett, Pokal, zwei Personen, Buch.
- **Grosse Schrift:** Die Wörter trennen nur an festen Stellen, gesetzt als weicher Trennstrich
  im Text (`&shy;`, hier als «|»: «Auf|stel|lung», «Rang|liste», «Spie|ler», «Re|geln»), mit `hyphens: manual` und
  `min-width: 0`, damit alle vier Reiter gleich breit bleiben. Bei normaler Schrift steht kein
  Trennstrich. Nur hier sind Reiter mit mehrzeiligem Wort erlaubt; die Reiter der App bleiben
  kurz.
- **Aktiv nicht fett** (anders als in der App): Das fette «Aufstellung» passt auf einem iPhone mit
  375 px Breite nicht in seine Spalte und bräche um; die Leiste spränge dann in der Höhe, je nachdem,
  welcher Reiter aktiv ist. Den aktiven Reiter zeigen die Schrift `--farbe-flaeche` und der Balken.
  Am PC (Pille in der Kopfleiste, ohne Umbruch) bleibt er fett.
- Verhalten (sofort aktiv, gleitender Balken, nochmals antippen, weg bei offener Tastatur) und am
  PC die Lage in der Kopfleiste wie in der App.

### Bausteine im Rahmen

| Baustein | Klasse | Regel |
|----------|--------|-------|
| Ball | `.ball` (`.ball-flaeche`, `.ball-naht`) | gefüllter Tennisball als Zeichen des Spiels, damit er sich vom Umriss-Ball im Reiter *CM* unterscheidet: Kreis gefüllt, zwei Nähte als Strich; `1.1em` in der Kopfleiste, `--groesse-symbol` in Kachel und *Stiller Zeile*, `2.5rem` in der *Auszeichnung*; immer neben dem Wort «TCO Fantasy» oder einem Titel, rein zur Zierde (`aria-hidden`). In der Kachel *TCO Fantasy* stehen Ball und Text zusammen in `.kachel-mit-ball` (Stil in `karten.css`): nebeneinander, mittig, Abstand `--abstand-3`, die Gruppe füllt die Kachel bis vor den Pfeil (Grundbreite `10rem`) |
| Platzzeile | `.platz-zeile` (`.platz-spieler`, `.platz-leer`, `.prio`) | ein Team der Aufstellung als Kartenteil: fett das Team, daneben der *Captain*; darunter je Spieler eine Zeile in `--groesse-klein` mit der Prio als Zahl (`.prio`, leise, halbfett), dem Namen «Nachname Vorname» wie bei Swiss Tennis und leise der Klassierung; ohne Wahl leise «nicht gewählt» (`.platz-leer`) auf eigener Zeile. Vor dem Stichtag ist die Zeile eine Kachel mit «›», die das *Blatt von unten* öffnet (eine Taste `button.platz-zeile`, kein Link, weil die Seite bleibt); eine Prio ohne Wahl steht leise als «nicht gewählt» hinter ihrer Zahl. Nach dem Stichtag gilt die *Resultat-Tabelle*. Die Platzzeile ohne Wahl-Kachel zeigt die beiden Prios, solange die Runde nicht fest ist. In der Ansicht ist die Platzzeile auch vor dem Stichtag keine Taste: ein Kartenteil ohne «›», ein Tipp öffnet nichts |
| Captain | `.captain` | Kreis `1.5em` in `--farbe-marke` mit weissem, fettem «C» in `--groesse-klein`; das «C» ist für Screenreader verborgen (`aria-hidden`), daneben steht «Captain» als *Vorlesetext* |
| Prio-Taste | `.taste-neben.prio-taste` (`.prio-zeile`) | im Blatt je Spieler zwei quadratische Nebentasten «1» und «2» (mindestens `--tippflaeche`), rechts neben Name, Klassierung und Schnitt in einer Zeile (`.prio-zeile`), `aria-pressed`, zugänglicher Name «Prio 1: <Name>»; gewählt gefüllt in `--farbe-marke` mit weisser Ziffer. Eine Prio gehört genau einem Spieler: Wer «1» bei einem anderen wählt, nimmt sie dem bisherigen |
| Punktestand | `.punktestand` (`.punktestand-zahl`, `.punktestand-rang`, `.punktestand-grund`) | Punkte einer Runde gross (`--groesse-titel` × 1.6, 800, `--farbe-marke`, gleiche Ziffernbreite), rechts daneben «Rang 9» fett in `--groesse-gross` und leise «von 48»; bricht bei Platzmangel um. Darunter, solange nicht alle Spiele da sind, die Plakette «vorläufig» mit dem Grund («Ein Spiel fehlt noch.», `.punktestand-grund`) |
| Rang-Marke | `.rang-marke` (`.rang-marke-1`) | Rang 1–3 der Fantasy-Rangliste als Kreis `1.75em`: 1 gefüllt `--farbe-marke` mit weisser Zahl, 2 und 3 `--farbe-marke-hell` mit `--farbe-marke-dunkel`; ab Rang 4 die Zahl mit Punkt («4.»). Gleicher Rang, gleiche Zahl |
| Auszeichnung | `.auszeichnungen` > `figure.karte.auszeichnung` (`.auszeichnung-text`, `.auszeichnung-titel`, `.auszeichnung-name`, `.auszeichnung-team`, `.auszeichnung-punkte`) | «Spielerin der Runde» und «Spieler der Runde» als Karten untereinander (nebeneinander erst ab `18rem` je Karte, also am PC), Abstand `--abstand-3`; jede Karte eine Zeile im Raster: links der Ball (`2rem`), daneben linksbündig leise der Titel in `--groesse-klein`, fett der Name, leise «Klassierung · Team» in `--groesse-klein`; rechts die Punkte in `--groesse-gross`, 800, `--farbe-marke`, gleiche Ziffernbreite, nie umbrechend. Titel, Name und «Klassierung · Team» bleiben auf dem Handy (ab 320 px) je einzeilig; bricht doch etwas um (grosse Schrift), dann nur am Leerzeichen. Bei Gleichstand eine Karte je Person. Nur unter einer Runde, nicht unter *Gesamt*; eine Liste der schlechtesten gibt es nicht |
| Rundenwahl | `.rundenwahl` (`.rundenwahl-pfeil`), `.rundenwahl-punkte` | auf *Rangliste*, *Spieler* und *Aufstellung* nach dem Stichtag: der *Umschalter* «Runde n · Gesamt», links eine Pfeiltaste «‹» (zugänglicher Name «Vorherige Runde»), rechts «›» («Nächste Runde»); beide mindestens `--tippflaeche`, ohne Rand, «‹ ›» in `--groesse-gross` fett. Zu Beginn steht die neueste Runde mit Punkten; «‹» blättert eine Runde zurück, «›» erscheint erst, wenn man zurückgeblättert hat, und führt wieder vor. Eine Pfeiltaste, die nichts tun kann, ist unsichtbar und nicht erreichbar, behält aber ihren Platz, damit der Umschalter nicht springt. Darunter mittig je Runde mit Punkten ein Punkt (`0.5rem`, Umriss `--rand-duenn` in der leisen Farbe, die gezeigte Runde gefüllt in der Schriftfarbe), wie die Seitenpunkte auf dem Homescreen des iPhones; die Punkte sind Zierde (`aria-hidden`), die Runde steht im Umschalter. Unter *Gesamt* sind Pfeile und Punkte unsichtbar. Auf der Aufstellung ohne *Gesamt*: statt des Umschalters steht «Runde n» als Text (`.rundenwahl-runde`, fett, mittig), daneben die Pfeile, darunter die Punkte; nur Runden nach dem Stichtag mit Aufstellung. Darunter ist der Inhalt eine *Wischfläche* (siehe Bewegung und Bedienung). Kein Seitenwechsel: Beim Blättern gleitet nur der Inhalt der Wischfläche (siehe *Wischen*) |
| Resultat-Tabelle | `.resultat-tipp`, `.resultat-kopf`, `details.klappe.resultat.karte-teil` (`summary.resultat-zeile`, `.resultat-team`, `.resultat-zahl`, `.resultat-total`, `.resultat-leer`), `.resultat-detail` (`.resultat-block`, `.resultat-wer`, `.resultat-art`, `.resultat-grund`, `.resultat-rechnung`, `.resultat-captain`) | Kopfzeile *Team · Einzel · Doppel · Total* in `--groesse-klein` leise, `aria-hidden`; je Team ein `details.klappe.resultat.karte-teil`, Titelzeile im Raster `minmax(0,1fr) 2.9rem 2.9rem 3.3rem 0.8rem` (letzte Spalte für den Pfeil der Klappe), Abstand `--abstand-2`; bei grosser Schrift (App-Rahmen schmaler als `22rem`) fällt die Kopfzeile weg, und die Titelzeile stellt sich um: oben das Team (mit *Captain* und Plakette) und der Pfeil, darunter drei Zeilen «Einzel … 56.0», «Doppel … 13.8», «Total … 69.8», links das Wort leise in `--groesse-klein` (der *Vorlesetext* der Zahl wird sichtbar, der Vorlesename bleibt gleich), rechts die Zahl; Zahlen rechtsbündig, gleiche Ziffernbreite, nie umbrechend; Total fett in `--groesse-gross`; «–» leise für eine Art ohne Punkte; *Captain* hinter dem Team, seine Werte schon verdoppelt; jede Zahl trägt einen *Vorlesetext* («Einzel», «Doppel», «Total»); die Plakette «Spiel fehlt» unter dem Team. Unter dem Kartenkopf leise «Tippe auf ein Team: wer gezählt hat und woher die Punkte kommen.» (`.resultat-tipp`). Team und Tipp-Zeile brechen nur am Leerzeichen (`hyphens: manual`). Aufgeklappt (`.resultat-detail`, `--groesse-klein`, Abstand `--abstand-3`): je Art ein Block (`.resultat-block`) mit Kopf (`.resultat-wer`: fett die Art, rechts fett die Punkte, Linie `--rand-duenn` darunter), dann kurze Zeilen: Name mit leiser Klassierung · «Prio n»; Gründe leise; beim Doppel leise «mit <Partner> <Kl.>»; leise «Einzel 1 gegen R5 · <Sätze>» (Sätze als `.partie-saetze` mit `data-ergebnis`, fett); zwei Rechnungszeilen (`.resultat-rechnung`, leise, gleiche Ziffernbreite); zuletzt beim Captain «Captain: (13.8 + 1.4) × 2 = 30.4» (`.resultat-captain`, halbfett). Null-Fälle als leise Zeilen ohne Kopf; fehlt der Spielbericht und hat noch keine Art gezählt, leise «Der Spielbericht fehlt noch.». Zeilen mit Namen oder Gegnern (Name · Prio, «mit <Partner>», Gründe und Null-Fälle; `.resultat-grund`) brechen immer um, nur am Leerzeichen (`hyphens: manual`); die Rechen-Zeilen (Partie · Sätze, beide Rechnungszeilen, Captain) sind `nowrap`, bei grosser Schrift umbrechend. Sortiert nach Total, bei Gleichstand nach der *Team-Reihenfolge*. Anfangs alle zu; offen bleibt, was man öffnet (Schlüssel je Team). `details.resultat` hebt die Flex-Regeln der *Resultatzeile* des Interclubs (`.resultat`) auf |
| Regel-Tabelle | `table.regel-tabelle` in einer Karte `.regel`; `.regel-beispiel` | zwei Spalten, Kopfzeile leise normal, Zeilen mit Linie `--rand-duenn`, rechte Spalte fett, rechtsbündig, gleiche Ziffernbreite, nie umbrechend; `--groesse-klein`; bei grosser Schrift (App-Rahmen schmaler als `22rem`) dürfen letzte Spalte und Beispielzeilen umbrechen. Steht rechts Text statt einer Zahl (`.regel-tabelle-worte`, «Welcher Spieler zählt»), ist die rechte Spalte normal, linksbündig, etwa halb so breit wie die Tabelle und bricht um. Dazu `.regel-beispiel` (Fläche `--farbe-marke-zart`, `--radius`; Sätze brechen um, Rechenzeilen `.regel-rechnung` mit «+» und «×» sind kurz und `nowrap`), Zwischentitel als `h2` in `--groesse-text` (nicht `h3`: der `h1` der Seite steht direkt davor, axe heading-order), Absätze mit `--abstand-2` Abstand; Silbentrennung nur manuell (`hyphens: manual`) |
| Rangliste der Teilnehmenden | `table.rangliste` | Fassung des Bausteins *Rangliste* mit *Rang · Name · Punkte*: Rang als *Rang-Marke*, Name mit Rufname (Baustein *Name mit Rufname*) als Link auf die Aufstellung dieser Person in der Runde, Punkte fett mit einer Nachkommastelle; die eigene Zeile `.rangliste-eigen`. Rang und Punkte brechen nie um, der Name schon; bei grosser Schrift wie der Baustein *Rangliste*. Der Link führt unter *Runde n* zur Aufstellung dieser Runde, unter *Gesamt* zu der der neuesten Runde; ab dem 1.1. nach der Saison gibt es keinen Link |
| Punkte der Spieler | `table.rangliste` | Fassung mit *Kl. · Spieler · Punkte*, je Team ein Aufklappbereich: Klassierung, «Nachname Vorname», Punkte fett; wer in der Runde nicht gespielt hat, leise «nicht gespielt» und «–» statt Punkten |

Die *Rangliste* der Teilnehmenden zeigt ab dem 1.1. nach der Saison nur noch die Top 10 der
Endrangliste und die eigene Zeile ([Datenschutz](datenschutz.md#tco-fantasy)).

### Seiten des Bereichs

Jede Seite hat ihren Reiter; «‹ MyTCO» steht immer in der Kopfleiste. Der Wechsel in den Bereich
und hinaus ist ein Wechsel in einen anderen Bereich (überblenden), zwischen den Reitern ebenso; die
fremde Aufstellung ist eine Stufe tiefer (schieben).

- **Aufstellung** (vor dem Stichtag): Titel «Aufstellung», leise «Runde n · ändern bis
  <Wochentag> <TT.MM.>, 24 Uhr». Eine Karte mit Kartenkopf «<N> Teams spielen» und der Plakette
  «<k> von <m>» (`.plakette-offen`; m = 6, bei weniger Teams deren Zahl), darunter leise, was noch fehlt («Tippe auf ein Team und wähle 2
  Spieler. Noch 2 Teams.»), ab Runde 2 dahinter «Trägst du nichts ein, gilt deine Aufstellung aus
  Runde n-1.»; dann je Team der Runde eine *Platzzeile*. Unter der Karte die Haupttaste «Aufstellung
  speichern». Ist die Aufstellung gespeichert und nichts geändert, trägt der Kartenkopf die Plakette
  «gespeichert» (`.plakette-ok`), die leise Zeile heisst «Ändern bis zum Stichtag: Tippe auf ein
  Team.», und die Haupttaste fehlt, bis etwas geändert ist. Spielen weniger als 6 Teams, wählt man
  alle («In Runde 5 spielen nur noch 4 Teams. Du wählst alle 4, also 8 Spieler.»; Teams, die nicht
  mehr spielen, geben 0 Punkte). Zuunterst eine Karte mit dem *Punktestand* der Vorrunde und der
  Kachel «Deine Aufstellung in Runde n-1 ›»; sie führt eine Stufe tiefer (schieben) zur Aufstellung
  jener Runde wie nach dem Stichtag, mit Zurück «‹ Aufstellung». In der *Ansicht als …* ist die
  Aufstellung nur zu lesen: die Platzzeilen ohne «›», kein Blatt, keine Haupttaste, keine leise
  Zeile mit «Tippe …», die Plakette nur «gespeichert» bei gespeicherter eigener Aufstellung, keine
  Rückfrage beim Verlassen; die Karte der Vorrunde bleibt.
- **Spieler wählen:** Ein Tipp auf ein Team öffnet das *Blatt von unten*: Titel das Team, leise «Prio
  1 spielt, Prio 2 springt ein. Daneben: Punkte bisher im Schnitt.», je Spieler Name, Klassierung,
  leise «Ø <Punkte>» und die *Prio-Tasten*, darunter die *Auswahlfläche* «Captain» als Häkchen (hat
  schon ein anderes Team den Captain, leise «· statt <Team>»), dann «Abbrechen · Übernehmen» und der
  Link «Team aus der Aufstellung nehmen». «Übernehmen» ändert nur die Aufstellung auf der Seite;
  gespeichert wird mit der Haupttaste.
- **Aufstellung nach dem Stichtag:** leise «Runde n · fest seit <Wochentag> <TT.MM.>, 24 Uhr» bzw.
  bei übernommener Aufstellung «Runde n · Aufstellung aus Runde m übernommen»; *Rundenwahl* ohne
  Gesamt; *Punktestand*; Karte «Deine Plätze» mit der Plakette «fest» (`.plakette-leise`) und der
  *Resultat-Tabelle*. **Fremde Aufstellung** (aus der Rangliste): Zurück «‹ Rangliste», Titel der
  Name, leise «Runde n · Rang r · <Punkte> Punkte», darunter ebenso die Karte «Aufstellung Runde n».
  Hat man in einer eigenen Runde keine Aufstellung, steht stattdessen der Satz «Für Runde N hast du
  keine Aufstellung.» (eigene Reiter, Zurück «‹ Aufstellung»).
  Nur für Runden nach ihrem Stichtag. Die Kachel «Deine Aufstellung in Runde n-1» führt dorthin.
- **Rangliste:** Titel «Rangliste», leise «<N> Mitglieder spielen mit · Saison <Jahr>», die
  *Rundenwahl*, darunter eine Karte mit Kartenkopf «Runde n» bzw. «Gesamt nach n Runden» und der
  Plakette «vorläufig», solange ein Spiel fehlt (leise «Es fehlt noch ein Spiel, die Rangliste kann
  sich noch ändern.»), dann die *Rangliste der Teilnehmenden*.
- **Spieler:** Titel «Spieler», leise «Punkte aus den echten Interclub-Resultaten», die
  *Rundenwahl*, darunter die *Auszeichnungen* der Runde und je Team ein *Aufklappbereich* mit den
  *Punkten der Spieler* (beim ersten Aufbau das erste offen, danach wie gemerkt).
- **Regeln:** Titel «Regeln», leise «So funktioniert TCO Fantasy», je Thema ein Aufklappbereich,
  jeder nur mit seinem Thema, das erste offen. Geschrieben für jemanden, der das Spiel und die App
  nicht kennt: ganze Sätze, Fachwörter (Stichtag, Prio, Captain, Stufe, Match-Tiebreak, w.o.) beim
  ersten Vorkommen erklärt, Aufzählung nur, wo jeder Punkt für sich steht. *Was ist TCO Fantasy*
  (worum es geht, wer mitmachen kann, wann man einsteigt) · *Aufstellen* (6 Spieler aus 6
  verschiedenen Teams, je ein Ersatz aus demselben Team, in der App Prio 1 und Prio 2; weniger als 6
  Teams; Captain; Stichtag; ohne Eintrag gilt die Vorrunde; die erste Runde braucht eine eigene) ·
  *Wofür es Punkte gibt und wie viele* (Zwischentitel «Welcher Spieler zählt» mit Tabelle je Fall
  für Einzel und Doppel, «Dafür gibt es Punkte» mit den Grundpunkten und der Aufgabe, «Faktoren» mit
  der Tabelle der Stufen 1–3 stärker und schwächer und den Faktoren Doppel und Captain, dann das
  Beispiel mit «+» und «×» Schritt für Schritt) · *Rangliste* (Runden zusammen, Gleichstand,
  vorläufig, wer mitspielt, bleibt bis Saisonende in der Rangliste) · *Wer sieht was*. Einen
  eigenen Block «Stichtag» gibt es nicht.
- **Mitmachen** (wer noch nicht dabei ist, aus dem Hinweis «Ansehen»): Titel «TCO Fantasy <Jahr>»,
  leise «Das Spiel zur Interclub-Saison», eine Karte «So geht's» mit zwei kurzen Absätzen und dem
  Kartenteil «Gut zu wissen:» (der Name steht in der Rangliste, die alle Mitglieder sehen;
  Aussteigen geht während der Saison nicht), darin die Haupttaste «Mitmachen»; darunter der Link
  «Alle Regeln lesen». In der Ansicht fehlt die Haupttaste.
- **Zuschauen** (nicht dabei, während der Saison): Reiter *Aufstellung* mit leise «Runde n ·
  Stichtag <Wochentag> <TT.MM.>, 24 Uhr», eine Karte «Du spielst nicht mit» («Du kannst jederzeit
  einsteigen, solange eine Runde offen ist. Du startest in Runde n mit 0 Punkten.») mit der
  Nebentaste «Mitmachen» (in der Ansicht fehlt sie), darunter eine Karte der letzten Runde (Plakette «fest», leise «<N>
  Mitglieder spielen mit», Kacheln zum ersten Rang und zum Spieler der Runde). Rangliste, Spieler und
  Regeln sind wie für alle lesbar.

### Einstieg in der offiziellen App

Wer was sieht, hängt vom Stand der Saison ab und davon, ob man mitspielt. Hat jemand «Nein,
danke» gewählt, merkt sich das Gerät das für diese Saison (nur im Gerätespeicher,
[Datenschutz](datenschutz.md)); in der nächsten Saison kommt der Hinweis einmal wieder.

| Wann | Wer | Startseite | Interclub-Seite |
|------|-----|------------|-----------------|
| vor der ersten Runde | nicht dabei, ohne «Nein, danke» | Hinweis vor „Jetzt aktuell": «**Noch <n> Tage: TCO Fantasy startet.** Stell aus TCO-Spielern deine Aufstellung zusammen und sammle Punkte. Runde 1 am <Wochentag> <TT.MM.>.» mit «Ansehen» und «Nein, danke» (nach den Angeboten *Passkey* und *Push*, nur eines zugleich); gezählt bis zum ersten Spieltag, am Tag davor «Noch 1 Tag» | oben der Hinweis «**Neu: TCO Fantasy.** Stell aus TCO-Spielern deine Aufstellung zusammen und sammle Punkte.» mit «Ansehen» und «Nein, danke» |
| während der Saison | nicht dabei, ohne «Nein, danke» | — | oben derselbe Hinweis |
| während der Saison und bis zum 31.12. | nicht dabei, nach «Nein, danke» oder solange kein Hinweis steht | — | ganz unten die *Stille Zeile* «**TCO Fantasy** · Spieler der Runde: <Name>» bzw. nach der letzten Runde «· Endrangliste» |
| vor und während der Saison | dabei | Kachel *TCO Fantasy* mit Ball unter „Jetzt aktuell", nur solange für die nächste Runde nichts gespeichert ist: Runde 1 «Runde 1: noch nicht aufgestellt · bis <Stichtag>», ab Runde 2 «Runde n: noch nicht angepasst, sonst gilt Runde n-1 · bis <Stichtag>» | Kachel *TCO Fantasy* mit Ball unter dem Stand, leise «Runde n · ändern bis <Stichtag>» |
| nach der letzten Runde bis zum 31.12. | dabei | — | Kachel mit leise «Endrangliste · Rang r» |
| ab dem 1.1. | dabei gewesen | — | nichts; der Bereich ist nur noch über die Kachel «TCO Fantasy <Jahr>» im Profil erreichbar (eigener Rückblick: Endrangliste mit Top 10 und eigenem Rang, eigene Aufstellungen) |

«Ansehen» führt zu *Mitmachen*, die Kacheln zur *Aufstellung*, die *Stille Zeile* während der Saison zu
*Zuschauen*, nach der letzten Runde zur *Rangliste* unter *Gesamt*. «Nein, danke» blendet die Hinweise
auf beiden Seiten sofort aus.

## Brief (Druck)

Der Brief mit dem Einmal-Code (A-LOGIN-01) ist eine A4-Seite ohne Seitenrand des Druckers.
Sein Stil steht in `src/lib/design/brief.css` (die CSP erlaubt kein `<style>` und kein `style=`)
und gilt in der App global. Deshalb liegt jede Regel unter `.brief`, und die Seite ist eine
benannte (`@page brief { size: A4; margin: 0 }`, `.brief { page: brief }`); andere Druckseiten
wie die Auskunft behalten ihren Druckrand. Mehrere Briefe folgen mit je einer Seite
(`.brief + .brief { break-before: page }`). Der Brief nutzt dieselben Farb-, Schrift- und
Abstands-Tokens wie die App; nur Werte auf dem Papier stehen in absoluten Einheiten (Masse in `mm`, die
Grundschrift in `pt`), deshalb in eigenen Tokens. Die Symbole der
Anleitung (Teilen, Drei-Punkte-Menü) folgen dem Baustein *Symbol*: 24er-Raster, Strich 2,
Farbe `currentColor`, immer mit Text.

**Annahme K-16.1:** Fensterkuvert C5/6 mit Fenster rechts. Die Lage des Adressfelds ist eine
Konstante; ändert sich das Kuvert, ändern sich nur diese Tokens.

Der Brief setzt seine Grundschrift `--brief-schrift` beim Druck auf `html` (nur wo ein `.brief`
steht, `html:has(.brief)`); alle Schrift- und
Abstands-Tokens in `rem` werden damit auf Briefgrösse verkleinert, damit alles auf eine Seite
passt.

| Token | Wert | Verwendung |
|-------|------|------------|
| `--brief-rand` | `20mm` | Seitenrand des Briefs |
| `--brief-fenster-oben` | `45mm` | Abstand des Adressfelds vom oberen Blattrand |
| `--brief-fenster-links` | `118mm` | Abstand des Adressfelds vom linken Blattrand |
| `--brief-fenster-breite` | `80mm` | Breite des Adressfelds |
| `--brief-qr` | `35mm` | Kantenlänge des QR-Codes |
| `--brief-schrift` | `12pt` | Grundschrift des Briefs (1 rem auf Papier) |
| `--brief-breite` | `210mm` | Breite des Blatts (A4) in der Vorschau auf dem Bildschirm |

## Briefdruck

Die Druckansicht (`src/lib/verwaltung/Briefdruck.svelte`) zeigt frisch erzeugte Briefe, eine Seite
je Brief. Die Codes stehen nur hier (RR-04): nicht in der Adresse, nicht im Speicher des Browsers;
«‹ Zurück» verwirft sie.

- **Tasten:** Leiste mit «‹ Zurück» und «Drucken oder als PDF speichern» (beide Nebentasten),
  darunter in `.leise` «Die Codes stehen nur hier. Drucke jetzt oder speichere als PDF. Ein gespeichertes PDF löschst du nach dem Druck.»; alles
  mit `.nicht-drucken`.
- **Vorschau:** Die Briefe stehen untereinander in einem Rahmen `.briefdruck` (benannte Region
  mit `tabindex="0"`, waagrecht scrollbar wie eine Tabelle); jedes Blatt ist `--brief-breite`
  breit, weiss, mit Schatten `--schatten-karte`. Auf dem Bildschirm hat der Brief die
  Schriftgrösse der App: Die Vorschau zeigt nur, was gedruckt wird; massgebend ist der Ausdruck.
- **Druck:** Rahmen ohne Schatten und ohne Scrollen, die Verwaltung (`.inhalt` mit einem
  `.brief`) ohne Innenabstand: Das Blatt beginnt oben links auf dem Papier, das Adressfeld liegt
  wie im Musterbrief im Fenster des Kuverts.

## Druckseite (Auskunft, Anmeldeliste)

Die Auskunft über die Daten eines Mitglieds (DS-07) und die Anmeldeliste eines Anlasses sind
Seiten der Verwaltung, die für den Druck oder als PDF gedacht sind. Quelle des Entwurfs: Design
«Austritt und Löschen», Variante A, Seite *Auskunft*.

- **Anmeldeliste:** erreichbar über die Nebentaste «Liste drucken» unter «Antworten» auf der Seite
  eines Anlasses (nur, wenn es Antworten gibt). Titel «Anmeldungen: <Titel>», darunter Beginn · Ort,
  der Stand (Zeitpunkt des Ladens) und die Zahlen in einer Zeile. Zwei Abschnitte «Kommen (n)»
  (Name, bei Anlässen mit Essen dazu Essen) und «Kommen nicht (n)» (Name, Bemerkung ungekürzt),
  je nach Nachname sortiert, der Name als Zeilenkopf (fett, feste Breite, damit er nicht
  umbricht); ein leerer Abschnitt sagt «Niemand.». Die Taste zurück heisst
  «‹ <Titel des Anlasses>».

- **Fläche:** `.druckseite` hat weissen Grund (`--farbe-flaeche`) und Text in `--farbe-text`; auf
  dem Bildschirm mit Innenabstand, auf Papier ohne.
- **Kopfzeile:** Wappen auf `--farbe-marke` in einem Quadrat mit `--radius`, daneben «MyTCO · TC Olten»,
  darunter Titel und Untertitel.
- **Tabellen:** Abschnitt als `<h2>` mit Tabelle darunter in `.tabelle` (benannte Region mit `tabindex="0"`, auf dem Handy waagrecht scrollbar, auf Papier nicht beschnitten); 1 px Linien in `--farbe-rand`, Bezeichnung
  links fett, Tabellenkopf in `--farbe-marke-zart`.
- **Tasten:** «‹ <Nachname, Vorname>» bzw. «‹ <Titel des Anlasses>» und «Drucken oder als PDF speichern» tragen `.nicht-drucken`.
- **Druck:** Unter `@media print` verschwinden `.nicht-drucken`, `.seitenleiste` und `.kopf`,
  dazu der Hinweis «Nur ansehen» (`.hinweis`) und das Band der Ansicht (`.ansicht-band`); der
  Inhalt nutzt die ganze Breite: Rahmen und Raster der Verwaltung werden zu einem Block auf weissem Grund, ohne feste Höhe.

## Sprache

- **Du-Form**, kurze Sätze, Schweizer Schreibweise (ss statt ß), Begrüssung „Hoi".
- Tasten sagen, was passiert („Anmelden", „Speichern und weiter"), nie „OK".
- Optionale Felder tragen „(freiwillig)"; Pflichtfelder bleiben unmarkiert, kein Sternchen.
- Fachbegriffe wie im [Glossar](glossar.md).
- Beispiele in Mockups und Tests nur mit erfundenen Namen und Adressen `@example.org`.

## Barrierefreiheit

| ID | Regel |
|----|-------|
| UI-01 | WCAG 2.2 Stufe AA ist die Untergrenze; die E2E-Tests prüfen jeden Bildschirm mit axe auf iPhone, Android und PC. |
| UI-02 | Schrift folgt der Systemeinstellung des Geräts; Grössen und Abstände nur in `rem`. Bis 200 % Schrift wird nichts abgeschnitten und nichts waagrecht gescrollt, ausser Tabellen der Verwaltung; die *Rangliste* der App wird dafür zweizeilig (Baustein *Rangliste*, auch ihre Fassungen im Rahmen «Fantasy»). |
| UI-03 | Tasten, Felder und Reiter sind mindestens 48 × 48 px gross (`--tippflaeche`). Der Fokus ist immer sichtbar (`--farbe-marke`, `--fokus-breite`); auf grünen Flächen (Kopfleiste, Seitenleiste, Reiter am PC) in `--farbe-marke-hell`. |
| UI-04 | Höchstens eine Haupttaste pro Bildschirm. |
| UI-05 | Bedeutung nie nur über Farbe: Status als Plakette mit Text, Symbole immer mit Text. |
| UI-06 | Fehlermeldungen stehen beim Feld, in Worten, mit Lösungsweg. |
| UI-07 | Codes werden unabhängig von Gross-/Kleinschreibung, Leerzeichen und Bindestrich angenommen. |
| UI-09 | Bewegung gibt es nur, wo sie Orientierung gibt: beim Seitenwechsel, an der Markierung des Reiters, beim Auf- und Zuklappen, bei der Rückfrage, beim *Blatt von unten*, beim Einblenden des Titels in der Kopfleiste, beim Blättern unter der Rundenwahl ([Bewegung und Bedienung](#bewegung-und-bedienung), Dauern unter [Bewegung](#bewegung)) und im Baustein Anleitung. Bei „Bewegung reduzieren" wechselt alles sofort. Die Anleitung: weiche Überblendung, 3,5 s pro Schritt, 6 s für „Fertig", höchstens 3 Durchläufe, danach steht sie bei „Fertig". Eine Taste hält an (Anhalten · Abspielen · Nochmals abspielen). Bei „Bewegung reduzieren" keine Bewegung und keine Taste; die Bilder stehen nummeriert still nebeneinander. |

Lange Wörter („Clubmeisterschaft") werden getrennt statt abgeschnitten (`hyphens: auto`
auf `body`, Sprache `de-CH` in `src/app.html`). Ausnahme sind Tabellenköpfe (`.tabelle th`):
Sie trennen nicht, weil die Tabelle auf schmalem Bildschirm ohnehin waagrecht scrollt.
Nicht jeder Browser hat ein Trennwörterbuch; dann bricht `overflow-wrap: break-word` auf `body`
das Wort um. Das greift in einem Flex-Kind nur mit `min-width: 0`: Textblöcke neben einem Symbol
(z. B. Seiteninfo) brauchen es.

## Mockups

Vorlagen für die ersten Bildschirme (Abnahme durch den Projektleiter in #13). Die CM-Anmeldung
(Zähler) und die Reiter am PC sind dort überholt; massgebend ist der Text dieses Leitbilds. Sie binden `tokens.css`
und die Stil-Dateien unter `src/lib/design/` direkt ein und ändern sich mit, wenn sich ein Token ändert. Im Browser öffnen:

- [Mockups](ui-mockups/index.html): Login, erstes Login (Schritt 2 von 3), Startseite mit
  Reitern, CM-Anmeldung, Mitgliederverwaltung am PC
- [Passkey](ui-mockups/passkey.html): Hinweis nach dem Login, Login in zwei Karten, Profil mit
  Aufklappbereich
- [Hilfe beim Start](ui-mockups/hilfe.html): Einstiegsseite auf iPhone und Android (mit und
  ohne Taste), „Bewegung reduzieren", Seite Hilfe, Login mit Fusszeile
- [Grosse Schrift](ui-mockups/grosse-schrift.html): Startseite und CM-Anmeldung bei 150 %
  Systemschrift
- TCO Fantasy: Design-Artifact «MyTCO TCO Fantasy» (#104), Rahmen B, Reihen C–E; Rahmen A und
  die Auswahlfelder (C1) sind verworfen
