[← Übersicht](index.md)

# Datenschutzkonzept

Was MyTCO mit Personendaten tut. Grundlage ist das Schweizer Datenschutzgesetz (nDSG):
nur nötige Daten, für die Mitglieder erkennbar, gelöscht, wenn sie nicht mehr gebraucht
werden (Art. 6 nDSG). Eine Einwilligung braucht es dafür nicht.

**Grundlage für jede Funktion:** Was hier nicht steht, baut MyTCO nicht — erst wird das
Konzept angepasst, dann die Funktion ([Änderungen](#änderungen-an-diesem-konzept)).

**Vorschlag K-NN** = vom Vorstand noch zu bestätigen, Frage in den [Abklärungen](abklaerungen.md).

## Verantwortung

- Verantwortlich ist der **TC Olten**. Fragen von Mitgliedern gehen an eine Person, die der
  Vorstand bestimmt (**Vorschlag K-06.1:** Präsidium; der Vorstand nennt eventuell den Kommunikationsverantwortlichen). Die Datenschutzerklärung gibt der
  Gesamtvorstand frei (K-06.2).
- Projektleiter und die Admin-Rollen (MyTCO-, Mitglieder-, CM- und Lizenz-Admin) bearbeiten
  Daten nur für ihre Aufgabe ([Rollen und Rechte](rollen-und-rechte.md)).
- Hoster und E-Mail-Dienst bearbeiten Daten nur im Auftrag des Vereins (Art. 9 nDSG).

## Welche Daten

Nur diese Felder (vom Vorstand bestätigt, K-07):

| Feld | Wozu | Pflicht |
|------|------|---------|
| Vorname, Nachname | Konto, Anmeldung, Resultate | ja |
| Rufname | Wiedererkennen im Club, angezeigt neben dem Namen | nein (freiwillig, setzt nur das Mitglied) |
| Postadresse | Login-Briefe | ja |
| E-Mail-Adresse | Bestätigungen, Benachrichtigungen, neuer Einmal-Code (A-LOGIN-10); je Mitglied eine eigene (FR-25) | ja, ausser bei Junioren, die ein Elternteil führt (Vorschlag K-08) |
| Telefonnummer | Absprache der Gruppenspiele; Erreichbarkeit für den Verein (Entscheid Projektleiter, 13.12.2026, FR-02) | ja, ab dem ersten Login; die Mitgliederverwaltung darf sie leer lassen |
| Geschlecht, Jahrgang | Zulassung zu Kategorien; Empfänger von Mitteilungen zur CM auswählen (über die Spielberechtigung); für die CM reicht der Jahrgang (K-40.2) | für die CM ja, beim Anlegen freiwillig; leer trägt das Mitglied sie einmal selbst ein (FR-37) |
| Geburtsdatum | Dieselben Stammdaten wie in der Mitgliederliste des Vereins (Fairgate); ist es gesetzt, folgt der Jahrgang daraus (Entscheid Projektleiter, 05.12.2026). Sehen nur das Mitglied, der Mitglieder-Admin und lesend der MyTCO-Admin; alle anderen Rollen höchstens den Jahrgang | nein; kommt nur aus dem Einlesen oder vom Mitglieder-Admin, das Mitglied trägt es nicht selbst ein |
| Mitgliedernummer aus Fairgate | Wiedererkennen beim Einlesen (A-MITGLIED-07) | Pflicht beim Einlesen und beim Befehl *Admin festlegen*, sonst freiwillig |
| Lizenznummer, Klassierung | Anmeldung (die Klassierung fragt die CM-Seite vor der ersten Anmeldung ab, FR-37), Empfänger von Mitteilungen zur CM auswählen (über die Spielberechtigung), Lizenzanträge, Export an Swiss Tennis | nein; Klassierung für die CM ja |
| Konto, Rollen, Benachrichtigungs-Einstellungen: Themen *Anlässe*, *Clubmeisterschaft*, *Verein* (für neue Konten an), *Fantasy* (seit #108; aus, geht beim Beitritt zu TCO Fantasy an); gefolgte Interclub-Teams (Team-Nummer von Swiss Tennis, seit wann) | Login, Berechtigungen, Empfänger von Mitteilungen an eine Rolle, Mitteilungen abstellen; Push nach neuem Endstand (A-INTERCLUB-02); Hilfe bei Problemen (der Mitglieder-Admin sieht den Stand der Themen auf der Detailseite, die gefolgten Teams nicht) | ja; Folgen ist freiwillig |
| Zeitpunkt am Konto, zu dem das Mitglied seine Angaben beim ersten Login bestätigt hat (FR-02); leer, solange es sie nicht bestätigt hat | Die Seite «Stimmen deine Angaben?» nur einmal zeigen | — |
| Push-Abo je Gerät (nur nach Einschalten durch das Mitglied): Adresse beim Push-Dienst, zwei Schlüssel, eingerichtet am, zugehörige Sitzung | Push zustellen (FR-40); Hilfe bei Problemen (der Mitglieder-Admin sieht je Gerät nur, ob Push an ist und seit wann, nie Adresse oder Schlüssel) | nein |
| Verlauf der Mitteilungen: Absender, Zeit, Titel, Text, Auswahl in Worten (bei der CM mit Name der Kategorie), Weg, Zahlen; keine Empfängernamen (FR-45) | Doppelte Mitteilungen vermeiden, nachvollziehen | — |
| Sitzungen: je angemeldetes Gerät *angemeldet am* und *zuletzt genutzt*, ohne IP-Adresse und Gerätenamen; beim MyTCO-Admin die Rolle einer laufenden *Ansicht als …*; bei Admins der Zeitpunkt, zu dem die Verwaltung per Code bestätigt wurde, und der laufende Admin-Code als Hash mit Ablauf und Fehlversuchen (SI-08) | Hilfe bei Problemen (der Mitglieder-Admin sieht je Gerät *angemeldet am* und *zuletzt genutzt*); Login merken und nach einem Jahr ohne Nutzung beenden (*zuletzt genutzt*); *angemeldet am*, um Missbrauch nachzuvollziehen, etwa wenn ein Mitglied ein fremdes Gerät vermutet; die Ansicht, damit sie nur lesend bleibt; die Bestätigung, damit die Verwaltung höchstens einmal pro 30 Tage einen Code verlangt | — |
| Passkey (A-LOGIN-07): je Passkey Kennung, öffentlicher Schlüssel, Zähler, Übertragungswege, Adresse der App (Relying-Party-ID), grobe Gerätebezeichnung (nur das Etikett aus dem Browser, z. B. *iPhone*), eingerichtet am, zuletzt benutzt; je Konto eine zufällige Passkey-Kennung (keine Personendaten); je Sitzung ein Merker, ob der Passkey-Hinweis noch erscheint. Name und E-Mail-Adresse liegen nur im Schlüsselbund des Mitglieds (sein Gerät zeigt sie an), MyTCO speichert sie dafür nicht zusätzlich | Login ohne Code; Hilfe bei Problemen (der Mitglieder-Admin sieht Gerätebezeichnung, eingerichtet am, zuletzt benutzt) | nein |
| IP-Adresse bei Login-Versuchen und E-Mail-Wechseln; eingetippte E-Mail-Adresse einer Code-Anfrage, Empfänger-Adressen eines E-Mail-Wechsels und des Hinweises an die alte Adresse | Schutz vor Durchprobieren von Codes und E-Mail-Adressen; die Adresse nur im Arbeitsspeicher und nur für die Grenze; beides höchstens 24 Stunden | — |
| Laufender E-Mail-Wechsel (A-KONTO-01, SI-09): neue Adresse, beide Codes nur als Hash, Ablauf, Fehlversuche; nur im Arbeitsspeicher des Servers, gültig höchstens 15 Minuten. Die neue Adresse liegt dazu im Gerätespeicher des eigenen Geräts, damit Schritt 2 ein Neuladen übersteht (wie die Code-Anfrage beim Login); gelöscht nach Bestätigung, bei «‹ Andere Adresse», beim Abmelden, sonst nach Ablauf (15 Minuten) spätestens beim nächsten Start der App | Neue Adresse mit je einem Code an die alte und die neue bestätigen | — |
| Markierung *für Fairgate offen seit* (Annahme K-19.2) | Der Mitglieder-Admin sieht, welche Kontaktangaben (Adresse, E-Mail, Telefon) er noch von Hand nach Fairgate übertragen muss: die das Mitglied selbst geändert hat und die die Verwaltung beim Ändern mit «Für Fairgate vormerken» auf die Liste gesetzt hat (Liste *Für Fairgate*, A-KONTO-02) | — |
| Anmeldungen zur CM (Kategorie, Status, bei Wildcard mit Kommentar, im Doppel bei *sucht Partner* mit freiwilligem Kommentar bis 120 Zeichen), Spiele, Resultate, Lizenzanträge | Clubmeisterschaft, Lizenzen, Empfänger von Mitteilungen zur CM auswählen | — |
| Partner-Anfragen zur CM (Kategorie, von, an, gestellt am); erledigte Anfragen werden gelöscht | Doppelpartner anfragen, annehmen oder ablehnen | — |
| Gespräche mit der Turnierleitung (je Mitglied und Turnier: Nachrichten mit Text und Zeitpunkt, Absender Mitglied oder Turnierleitung mit dem antwortenden Admin, Zustand *offen*/*erledigt*, wann das Mitglied zuletzt geöffnet hat; keine Angaben zur Gesundheit) | Fragen zur CM beantworten | nein (freiwillig, setzt nur das Mitglied) |
| Anmeldungen zu Anlässen: Antwort *kommt* / *kommt nicht*, bei Anlässen mit Essen dazu Essen ja/nein (ohne Angaben zu Ernährung oder Unverträglichkeiten), freiwillige Bemerkung (ohne Angaben zur Gesundheit) | Planung des Anlasses, z. B. der Generalversammlung (A-ANLASS-01) | nein |
| *Erstellt von* am Anlass: der Mitglieder-Admin, der ihn angelegt hat | Rückfragen zum Anlass: nachvollziehen, wer ihn angelegt hat | — |
| *Kontaktperson* am Turnier: ein CM-Admin, den der CM-Admin wählt | Mitglieder wissen, an wen sie sich bei Fragen zur CM wenden | nein |
| Interclub-Einzelpartien der TCO-Teams (A-INTERCLUB-01): Einzel oder Doppel, Position, Sätze, w.o.; von den TCO-Spielern Vor- und Nachname, Klassierung, Rangliste-Nummer und Personennummer bei Swiss Tennis, übernommen von Swiss Tennis, wo sie öffentlich sind; von den Gegnern (keine Mitglieder) Vor- und Nachname und Klassierung, ohne Nummern | Resultate der TCO-Teams zeigen und über die Saisons verfolgen; daraus die Fantasy-Punkte der Spieler rechnen ([TCO Fantasy](#tco-fantasy)) | — |
| TCO Fantasy (Server seit #105 und #106, Seiten seit #107): Teilnahme je Saison (seit wann), Aufstellung je Runde (Teams, je Prio 1 und Prio 2, Captain); eine von der Vorrunde übernommene Aufstellung speichert MyTCO direkt nach dem Stichtag als Kopie («übernommen aus Runde N»); war die Person am Stichtag nicht Mitglied (ausgetreten oder Löschung vorgemerkt), speichert MyTCO stattdessen eine leere Zeile ohne Angaben, damit nach einem Wiedereintritt die Lücke nicht zählt; Punkte werden bei der Anzeige aus Resultaten und Aufstellungen gerechnet, nicht gespeichert; kein Teamname | Spiel zur Interclub-Saison mit Ranglisten; Rückblick für das Mitglied; spätere Auswertungen wie eine ewige Rangliste (sichtbar erst nach einem neuen Entscheid und einer Änderung dieses Konzepts) | nein; wer beitritt, bleibt bis zum Ende der Saison dabei |
| Austrittsdatum; Zeitpunkt der Löschvormerkung und Zustand davor | Löschfrist, Bedenkzeit, Rückgängig | — |
| *Verwaltet von*: Elternteil, der das Konto eines Juniors führt (Vorschlag K-08) | Kind ohne eigenes Login | — |
| Änderungsverlauf: wer hat wann welches Feld geändert oder welche Aktion ausgelöst, ohne Werte (SI-12) | Fehler und Missbrauch nachvollziehen, Abgleich mit Fairgate (A-MITGLIED-07) | — |

Beim ersten Login prüft, ergänzt und bestätigt das Mitglied Adresse, E-Mail, Telefon und Lizenznummer einmal (FR-02); die Lizenznummer bleibt freiwillig. E-Mail, Telefon und Lizenznummer (Annahme K-19.1, FR-02) sowie die Adresse (Annahme K-19.2) ändert das Mitglied danach selbst im Profil; ein gespeichertes Telefon kann es ändern, aber nicht leeren; die E-Mail erst nach je einem Code an die alte und die neue Adresse (SI-09). Geschlecht und Jahrgang trägt das Mitglied einmal selbst ein, wenn sie leer sind (FR-37), danach ändert sie der Mitglieder-Admin; den Rufnamen setzt, ändert und löscht nur das Mitglied selbst im Profil; Name und Mitgliedernummer ändert weiterhin nur der Mitglieder-Admin. Ändert er die E-Mail-Adresse, erhält die alte einen Hinweis ohne Adressen (SI-09). Ausser dem Rufnamen und dem Zeitpunkt der Bestätigung (eigene Datenarten, siehe Tabelle der Datenarten) entstehen dadurch keine neuen Datenarten.

Der Befehl *Admin festlegen* legt nur den ersten Admin selbst an (MyTCO- und Mitglieder-Admin, K-18.4); alle anderen Mitglieder kommen über das Einlesen oder die Verwaltung.

Keine Gesundheitsdaten (auch nicht als Grund für eine Abmeldung), keine Fotos, keine
Bankdaten.


Die Liste der bereits gemeldeten Interclub-Begegnungen (Saison, Begegnung, gemeldet am) enthält keine Personendaten.

## Wer sieht was

| Wer | Sieht |
|-----|-------|
| Mitglied | alle eigenen Daten, auch die gefolgten Interclub-Teams (im Profil die Teams der neusten Saison, jedes gefolgte Team auf seiner Seite; die Karte «Einstellungen» der Verwaltung zeigt sie nicht; über die Auskunft DS-07 sieht sie der Mitglieder-Admin, der MyTCO-Admin nur lesend), auch die eigenen Anmeldungen zu Anlässen und das eigene Gespräch mit der Turnierleitung (ohne den Namen der antwortenden Admins); bei TCO Fantasy die eigenen Aufstellungen und Punkte der letzten Saison mit dem eigenen Rang in der App, aller Saisons über die Auskunft (DS-07); den Änderungsverlauf zum eigenen Konto auf Anfrage bei der Ansprechperson |
| Elternteil, der ein Kind führt | alle Daten des Kindes, ändert sie und meldet es an (Vorschlag K-08) |
| Mitglieder-Admin | alle Daten der Mitglieder (von der CM nur bestätigte Anmeldungen, ohne Wildcard-Anträge, Kommentare und Gespräche mit der Turnierleitung) und den Änderungsverlauf; in der Liste *Für Fairgate* die selbst geänderten und die von der Verwaltung vorgemerkten Kontaktangaben, bis er sie abhakt; alle Anmeldungen zu Anlässen mit Essen und Bemerkung (**Annahme K-50.3:** nur Mitglieder- und MyTCO-Admins, nicht der ganze Vorstand; der Präsident ist Mitglieder-Admin und sieht damit alle Mitgliederdaten, K-50.1); Einmal-Codes sind nach der Ausgabe für niemanden abrufbar. Die Druckansicht der Login-Briefe hält Name, Adresse und Code nur im Browser des Mitglieder-Admins; eine als PDF gespeicherte Datei löscht er nach dem Druck. Ebenso die Druckansicht der Anmeldungen zu einem Anlass: Ein Ausdruck oder gespeichertes PDF geht nur an den Vorstand zur Planung des Anlasses und wird danach gelöscht bzw. vernichtet; Helfer und Catering erhalten nur Zahlen (z. B. wie viele essen mit), keine Namen |
| MyTCO-Admin | alles, was eine der anderen Rollen sieht, auch Bemerkungen zu Anlässen und Wildcard-Kommentare, und den Änderungsverlauf, auch die Gespräche mit der Turnierleitung; nur lesend. **Zweck:** die anderen Rollen unterstützen, Fehler suchen, die Rollenvergabe prüfen. *Ansicht als …* zeigt ihm nichts darüber hinaus. Die Rolle erhalten nur Personen, die MyTCO technisch betreuen: zum Start Projektleiter und Hauptansprechperson im Vorstand als Stellvertretung (K-18.4, vgl. SI-16), nicht weitere Vorstandsmitglieder; eine Abmachung des Vereins, die App erzwingt sie nicht |
| CM-Admin | Namen aller Mitglieder; E-Mail und Telefon nur der Spieler eines Turniers: wer eine aktive Anmeldung hat (bestätigt oder als Wildcard beantragt, auch *sucht Partner*) oder an einer offenen Partner-Anfrage beteiligt ist, auch nach Austritt oder Löschvormerkung, bis zum 1.1. nach dem Turnierjahr (K-42, eingegrenzt); Anmeldungen mit Kommentar und Wildcard-Antrag; Klassierung, Geschlecht und Jahrgang der Spieler (zum Zuordnen in Kategorien; nie das Geburtsdatum), ebenso der Treffer der Suche beim Anmelden von Hand (jedes aktive Mitglied, höchstens 20 Treffer). Die Klassierung korrigiert auch der CM-Admin (A-ANMELDUNG-06, Matrix in `rollen-und-rechte.md`); Geschlecht und Jahrgang ändert nur der Mitglieder-Admin; zurückgezogene und abgelehnte Anmeldungen der Kategorien (Name, angemeldet am, zurückgezogen am, Mitgliedsstatus wie ausgetreten oder gelöscht; ohne Kontaktdaten und Kommentar), damit er sieht, wer nicht mehr dabei ist; offene Partner-Anfragen (von, an, seit wann); alle Gespräche mit der Turnierleitung, auch wer geantwortet hat; den Verlauf der Mitteilungen zur CM (ohne Empfängernamen) |
| Lizenz-Admin | Name, E-Mail und Telefon der Mitglieder mit Lizenz oder Lizenzantrag (K-42, eingegrenzt; umgesetzt mit [#53](https://github.com/konstantinniedermann/tco-app/issues/53)); Lizenzanträge |
| Alle Mitglieder | Name und Rufname, Kategorien (Namen der bestätigten Anmeldungen) und Resultate der Clubmeisterschaft; Name und Rufname der Kontaktperson, die der CM-Admin für das Turnier gewählt hat (die Seite zeigt Vor- und Nachname), ohne E-Mail und Telefon, solange sie als Kontaktperson gültig ist (FR-55); wer in einer Doppelkategorie *sucht Partner* mit seinem Kommentar; bei der Wahl des Doppelpartners die Namen und die Klassierung der Mitglieder, die für die Kategorie passen, dazu den Vermerk *Klassierung fehlt* oder *Angaben fehlen* (im Doppel: Geschlecht fehlt); die Interclub-Resultate der TCO-Teams mit den Einzelpartien, darin Name und Klassierung der Spieler beider Teams (Rangliste- und Personennummer zeigt MyTCO nicht); bei TCO Fantasy die Fantasy-Punkte der Interclub-Spieler je Runde und die «Spielerin der Runde» und den «Spieler der Runde» des ganzen Vereins, bis zum 31.12. nach der Saison die ganzen Ranglisten (Runde und Gesamt) mit Name, Rufname und Punkten der Teilnehmenden und ihre Aufstellungen nach dem Stichtag der Runde, ab dem 1.1. nur noch die Top 10 der Endrangliste mit Punkten |
| Angefragter Doppelpartner | mit der Anfrage Name, Klassierung und Telefonnummer (sonst E-Mail) des Anfragenden, den dieser damit freigibt; die Kontaktdaten des Angefragten sieht der Anfragende erst nach dem Annehmen |
| Gegner und Doppelpartner | E-Mail und Telefon, bis zum Ende der CM (1.1. nach dem Turnierjahr, Entscheid Projektleiter), ohne weitere Einwilligung (K-31); beim Doppelpartner erst nach dem Annehmen der Anfrage und nicht mehr, wenn der Partner ausgetreten oder zum Löschen vorgemerkt ist |
| Alle, ohne Login | Kalenderdatei eines Anlasses über einen nicht erratbaren Link: Titel, Beginn, Ort, Einladung, keine Personendaten |
| Alle, ohne Login | Spielplan des Finalwochenendes mit Name (ohne Rufname), Kategorie, Platz, Zeit, Resultat (**Vorschlag K-39**, spätere Etappe) |
| Swiss Tennis | Anmeldungen, Resultate und Lizenzanträge, als Export von Hand |

**Kontaktdaten:** Wer sich zur CM anmeldet, wird vorher darauf hingewiesen, dass Gegner
und Doppelpartner E-Mail und Telefon sehen. Verbergen geht nicht — die Spieler sprechen
die Gruppenspiele selbst ab. Wer das nicht will, meldet sich nicht an.
Ein Doppelpartner wird vor dem Annehmen einer Anfrage nochmals darauf hingewiesen. Wer
eine Partner-Anfrage stellt, gibt dem Angefragten Name, Klassierung und Telefonnummer (sonst
E-Mail) frei; die Kontaktdaten des Angefragten sieht er erst nach dem Annehmen. Der Kommentar
bei *sucht Partner* soll keine Angaben zur Gesundheit enthalten. Meldungen zum Doppel (an das
Mitglied und aus der Verwaltung) nennen den anderen Spieler (Partner, Anfragenden oder
Angefragten); sie gehen einzeln an die Beteiligten, wie es die Ausnahme in DS-05 erlaubt. Ändert die Verwaltung Angaben, Rollen oder CM-Anmeldungen eines Mitglieds, kann sie ihm eine persönliche Meldung schicken (FR-56); sie geht nur an das Mitglied selbst. Bei Angaben nennt sie nur das geänderte Feld, nie den neuen Wert; bei Rollen und CM-Anmeldungen nennt sie die Änderung (Rolle, Kategorie; im Doppel den anderen Spieler nach DS-05). Gibt der CM-Admin bei der Ablehnung eines Wildcard-Antrags einen Grund an, steht er nur in der Meldung an den Spieler und wird nicht gespeichert.

## Löschen

- **Austritt:** Der Mitglieder-Admin erfasst ihn. Konto sofort inaktiv (Login gesperrt, Sitzungen und
  Push-Abos weg; Passkeys und Rollen bleiben, damit sie nach einem Wiedereintritt wieder wirken).
  Einzel- und Doppel-Anmeldungen zur CM (auch Wildcard-Anträge) werden bis zum Datum des Anmeldeschlusses zurückgezogen (im Doppel bekommt der Partner eine Meldung ohne Grund), auch wenn der CM-Admin die Anmeldung vorher von Hand geschlossen hat; danach bleiben sie stehen. Offene Partner-Anfragen verfallen,
  Antworten zu kommenden Anlässen werden gelöscht, die Markierung *für Fairgate offen* entfernt. Die Daten
  bleiben eine Frist lang, falls das Mitglied zurückkommt, dann werden sie gelöscht; der Name bleibt in
  vergangenen Resultaten (**Vorschlag K-38:** Austritt plus 1 Jahr; die Frist legt der Verein fest).
  Heute erfasst der Mitglieder-Admin den Austritt von Hand; später übernimmt das das Einlesen der
  Mitgliederliste (A-MITGLIED-07, K-17.1, [#46](https://github.com/konstantinniedermann/tco-app/issues/46)).
- **Zeitgeber:** Ein täglicher Zeitgeber der App (auch kurz nach jedem Start; `ZEITGEBER=aus` schaltet
  ihn ab, ein Datenbank-Sperrschloss verhindert parallele Läufe) löscht, was fällig ist. Die Frist nach
  dem Austritt und die Bedenkzeit rechnen nach Schweizer Kalenderzeit; gelöscht wird nie vor dem
  angezeigten Datum. Verlauf und Antworten zu Anlässen löscht der Lauf nach einer Grenze von 12 Monaten (UTC).
- **Was bei der Löschung bleibt:** nur Vor- und Nachname; der Rufname wird gelöscht. Konto mit Sitzungen, Passkeys, Rollen und
  Push-Abos, die eigenen Verlauf-Einträge, die Antworten zu Anlässen und das eigene Gespräch mit der Turnierleitung entfallen. Teilnahmen und Aufstellungen bei TCO Fantasy bleiben mit dem Namen. Verweise als *erstellt
  von*, Urheber oder Absender werden leer und erscheinen als *gelöschtes Konto*; die *Kontaktperson*
  eines Turniers wird leer.
- **Auskunft** (Mitglieder-Admin, DS-07): druckbare Seite mit allen gespeicherten Daten des Mitglieds
  ausser Geheimnissen; Verlauf-Einträge, in denen die Person nur Urheber bei anderen ist, fehlen (sie
  nennen Dritte). Interclub-Einzelpartien fehlen, weil sie nicht am Konto hängen (Abschnitt *Interclub*). Von TCO Fantasy enthält sie Teilnahmen, Aufstellungen (die gültige je Runde; leere Zeilen ohne Angaben lässt sie weg) sowie Punkte (mit Captain-Punkten) und Rang je Runde (daraus gerechnet), bei einer übernommenen Aufstellung «übernommen aus Runde N», und das Total je Saison (erst nach dem ersten Stichtag) aller Saisons, auch eine Aufstellung vor ihrem Stichtag (Entscheid Projektleiter). Schritte der Verwaltung zeigt die Auskunft als «Mitgliederverwaltung», nicht mit dem
  Namen des Admins. Von der CM enthält sie nur bestätigte Anmeldungen, ohne Wildcard-Kommentar, weil
  der Mitglieder-Admin Wildcard-Anträge nicht sieht; die übrigen Anmeldungen, Wildcard-Anträge und Kommentare
  gibt auf Wunsch der CM-Admin bekannt, ebenso die Gespräche mit der Turnierleitung. Das Erstellen steht im Änderungsverlauf, auch wenn der MyTCO-Admin
  die Auskunft nur lesend oder in der «Ansicht als …» öffnet: So bleibt sichtbar, wer die Daten eingesehen hat.
- **Mitglied löschen** (Mitglieder-Admin, DS-07): Bedenkzeit von 7 Tagen (Anzeige «wird gelöscht»); wie beim Austritt werden Einzel- und Doppel-Anmeldungen bis zum Datum des Anmeldeschlusses zurückgezogen, auch wenn von Hand früher geschlossen wurde, und Antworten zu kommenden Anlässen gelöscht. Die Markierung *für Fairgate offen* entfernt nur der Austritt; die Löschung räumt sie ohnehin ab. In dieser Zeit steht das Mitglied
  im Zustand *Löschung vorgemerkt*, das Login ist gesperrt, und der Mitglieder-Admin kann die Löschung
  rückgängig machen; dann gilt wieder der Zustand davor (*aktiv*, oder *ausgetreten* mit dem alten Austrittsdatum). Nach der Woche wird gelöscht wie nach der Frist beim Austritt.
- **CM-Anmeldungen:** bleiben beim vergangenen Turnier, wie Resultate. Wird ein Mitglied gelöscht, bleibt in seinen Anmeldungen nur der Name (der Wildcard-Kommentar einer Einzel-Anmeldung und der Kommentar *sucht Partner* werden geleert, Partner-Anfragen gelöscht); Grund: Die Turniergeschichte mit Namen und Resultaten ist bei Swiss Tennis ohnehin öffentlich einsehbar.
- **Gefolgte Interclub-Teams:** entfallen mit dem Konto. Beim Austritt bleiben sie wie die Themen stehen; Push gibt es dann ohnehin nicht mehr (Abos weg).
- **TCO Fantasy** (Server seit #105 und #106, Seiten seit #107): Teilnahmen und Aufstellungen bleiben über die Saisons (Rückblick, spätere Auswertungen); Punkte rechnet MyTCO bei der Anzeige aus Resultaten und Aufstellungen und speichert sie nicht. Aussteigen während der Saison gibt es nicht. Beim Austritt bleibt das Mitglied mit den Punkten abgeschlossener Runden in den Ranglisten der Saison, weil seine Aufstellungen am Stichtag festgeschrieben sind (auch die aus der Vorrunde übernommene); danach wird keine Aufstellung mehr übernommen, also nicht nach Austritt, Löschvormerkung oder Löschung; für diese Runden steht eine leere Zeile, auch nach einem Wiedereintritt oder der Rücknahme einer Löschvormerkung. Bei der Löschung bleibt wie bei der CM der Name (ohne Rufname), damit die Ranglisten lesbar bleiben (Entscheid Projektleiter); das Thema *Fantasy* entfällt mit dem Konto.
- **Interclub:** Resultate und Einzelpartien bleiben über die Saisons, wie bei Swiss Tennis öffentlich. Sie hängen nicht an Konten: Austritt und Löschung eines Mitglieds ändern daran nichts, und die Auskunft (DS-07) enthält sie nicht. Ausblenden auf Wunsch gibt es nicht, auch nicht aus der Spielerliste von TCO Fantasy. Übernommen werden die Saisons ab 2021 ([ADR-011](adr/adr-011-interclub-schnittstelle-swiss-tennis.md)), auch mit Spielern, die heute nicht mehr Mitglied sind. Einen Spielbericht übernimmt MyTCO einmal nach dem Spiel und holt ihn nicht neu: Korrigiert oder entfernt Swiss Tennis ihn später, bleibt der frühere Stand, bis er auf Hinweis von Hand nachgeführt wird.
- **Partner-Anfragen:** Erledigte Anfragen werden sofort gelöscht (abgelehnte, zurückgezogene, verfallene); angenommene werden zur Anmeldung. Der Kommentar *sucht Partner* wird gelöscht, sobald ein Partner gefunden ist oder der Spieler abmeldet; dann verfallen auch seine offenen Anfragen in der Kategorie, ebenso wenn der CM-Admin seine Anmeldung löscht. Was am 1.1. nach dem Turnierjahr (Schweizer Kalenderzeit) noch offen ist, zeigt MyTCO nicht mehr und löscht der Zeitgeber, ohne Meldung.
- **Gespräche mit der Turnierleitung:** alle Gespräche eines Turniers samt Nachrichten ab dem 1.1. nach dem Turnierjahr (Schweizer Kalenderzeit), vom Zeitgeber; das Gespräch eines Mitglieds mit seiner endgültigen Löschung (nicht schon beim Vormerken). Antwortende Admins erscheinen danach als *gelöschtes Konto*. DS-05 gilt: Meldungen ohne Inhalt und ohne Namen.
- **1.1. nach dem Turnierjahr (Ende der CM):** Gegner und Doppelpartner sehen keine Kontaktdaten mehr, die CM-Admins in den Listen des Turniers auch nicht; es bleiben die Namen.
- **Lizenzanträge:** Ende des Folgejahres.
- **Anmeldungen zu Anlässen:** ein Jahr nach Beginn des Anlasses (**Vorschlag K-50.3**), vom Zeitgeber gelöscht;
  mit dem Anlass sind alle Anmeldungen dazu ohnehin gelöscht.
- **Push-Abo:** mit der Sitzung (Abmelden, Sitzung beendet, nach einem Jahr ohne Nutzung), beim Abschalten, wenn der Push-Dienst es als ungültig meldet, beim Austritt und bei der Löschvormerkung sowie mit dem Konto.
- **Verlauf der Mitteilungen:** 365 Tage nach dem Versand, ohne Hintergrund-Job: Jeder neue Versand löscht ältere Einträge mit; mit dem Anlass, wenn er gelöscht wird.
- **Merker «Push-Hinweis abgelehnt»:** nur im Gerätespeicher.
- **Merker «TCO Fantasy: Nein, danke»** (mit der Saison, für die er gilt): nur im Gerätespeicher; gilt nur für diese Saison, in der nächsten erscheint der Hinweis einmal wieder.
- **Eingelesene Mitgliederliste** (A-MITGLIED-07): wird nach dem Einlesen nicht aufbewahrt;
  übernommen werden nur Felder aus [Welche Daten](#welche-daten). Weitere Spalten des
  Fairgate-Exports (z. B. Mitgliedschaft, Lizenzart) laufen nur durch den Arbeitsspeicher; die
  Vorschau nennt nur ihre Spaltennamen.
- **Logs und Backups:** höchstens 30 Tage.
- **Änderungsverlauf:** 12 Monate, vom Zeitgeber gelöscht; Einträge zu einem Mitglied früher, sobald es den Status *gelöscht* hat (FR-04).
- **IP-Adressen** (Schutz vor Durchprobieren von Codes, Logs): höchstens 24 Stunden.
- **E-Mail-Adresse einer Code-Anfrage** (Grenze pro Adresse): nur im Arbeitsspeicher, höchstens 24 Stunden.
- **Passkeys:** wenn das Mitglied ihn entfernt, sonst mit dem Konto. Die zufällige Passkey-Kennung des Kontos entsteht beim ersten Einrichten-Versuch (auch bei Abbruch) und bleibt, bis das Konto gelöscht wird.
- **Sitzungen:** beim Abmelden, beim Widerruf oder nach einem Jahr ohne Nutzung (dann beim
  nächsten Login eines Mitglieds). Die Rolle einer *Ansicht als …* mit *Beenden*, beim Abmelden
  oder mit dem Entzug der Rolle MyTCO-Admin.
- ***Erstellt von* am Anlass:** mit dem Anlass; wird der Mitglieder-Admin als Mitglied gelöscht, bleibt der
  Anlass ohne diese Angabe.
- ***Kontaktperson* am Turnier:** bleibt beim Turnier wie die CM-Anmeldungen, auch wenn die Person nicht mehr
  gültig ist (FR-55: Rolle entzogen, ausgetreten, Konto gesperrt; Mitglieder sehen sie dann nicht mehr); wird sie als Mitglied gelöscht, bleibt das Turnier
  ohne Kontaktperson.
- **E-Mail-Adresse im Gerätespeicher** während einer Code-Anfrage: nach dem Login, sonst beim
  nächsten Start der App, sobald die Anfrage älter als 15 Minuten ist.
- **Laufender E-Mail-Wechsel** (neue Adresse, Code-Hashes): nur im Arbeitsspeicher; weg bei
  Bestätigung oder neuem Wechsel, nach 5 Fehlversuchen, abgelaufen (15 Minuten) spätestens
  10 Minuten später, und mit jedem Neustart von MyTCO.
- **Neue E-Mail-Adresse im Gerätespeicher** während eines E-Mail-Wechsels: nach der
  Bestätigung, bei «‹ Andere Adresse» zu Schritt 1, beim Abmelden, sonst nach Ablauf (15 Minuten)
  spätestens beim nächsten Start der App.
- **Markierung für Fairgate offen:** sobald der Mitglieder-Admin die Angaben als übertragen abhakt; das
  Abhaken steht im Änderungsverlauf.
- **Testgruppe:** Wer nicht mehr mitmachen will, wird auf Test gelöscht wie ein Mitglied (*Mitglied
  löschen*, 7 Tage Bedenkzeit, der Name bleibt); alles, auch die Namen, mit dem Neuaufsetzen von Test,
  spätestens wenn der Projektleiter die Testgruppe auflöst; umgeleitete Mails im Postfach der Regie mit
  der Auflösung;
  Fairgate-Export und umgewandelte Datei in `intern/` nach dem Einlesen und dem Lauf; Liste der Testpersonen mit der Auflösung der Testgruppe; Formularantworten nach der Auswertung des jeweiligen Laufs; Spalten zur
  Testgruppe in der Fragen-Tabelle bei der Übernahme in die Liste ([Testgruppe](#testgruppe)).

## Testgruppe

Eine Testgruppe hat im Dezember 2026 die ganze App in einem Probelauf auf Test durchgespielt und
bleibt danach als ständige Testgruppe auf Test, um Neues auszuprobieren
([Testgruppe](testgruppe.md)). Die Testpersonen spielen sich selbst, mit ihren Angaben aus Fairgate.

- **Echte Daten der Testpersonen auf Test** (Ausnahme zu DS-08), mit ihrem Einverständnis: Name,
  Geschlecht, Geburtsdatum (mit ihrem Einverständnis, Projektleiter, 05.12.2026), Jahrgang,
  E-Mail, Handy, Adresse und die Fairgate-Kontakt-ID als Mitgliedernummer, aus dem
  Fairgate-Export. Klassierung und Lizenznummer tragen sie selbst ein. Mitgliedschaft und
  Lizenzart aus dem Export kommen nicht nach MyTCO, weil MyTCO sie nicht speichert. Versand der Mails über eine Adresse bei Infomaniak (Schweiz, DS-01), die nur für die
  Testgruppe besteht; nur die Adressen der Erlaubt-Liste (`MAIL_ERLAUBT`) bekommen ihre Mails echt.
- **Wer die Daten sieht:** wie im Betrieb. Alles sehen der Mitglieder-Admin und die Regie
  (Projektleiter, MyTCO-Admin); der CM-Admin sieht die Spieler des Turniers. Name und Klassierung
  sehen alle Mitglieder mit Login in der Partnersuche und in den Listen der Angemeldeten; Telefon
  oder E-Mail sehen der Doppelpartner und, wer angefragt wird, die Angaben dessen, der anfragt
  (FR-19). Die Admin-Rollen spielen die künftigen Admins.
- **Export und umgewandelte Datei** liegen nur im gitignorierten Ordner `intern/`. Die
  Datei zum Einlesen (im ersten Lauf die umgewandelte, ab dem nächsten Lauf der Export selbst,
  weil MyTCO ihn direkt einliest) schickt der Projektleiter privat an die Testperson der
  Mitgliederverwaltung, nicht in den Gruppenchat; sie löscht sie nach dem Einlesen, der
  Projektleiter Export und Datei nach dem Lauf.
- **Aufbewahrung:** solange die Person mitmacht. Die Testpersonen wollen den Zugang behalten
  (Rückmeldung an den Projektleiter, 13.12.2026). Angekündigt war ihnen die Löschung nach dem Lauf;
  der längeren Aufbewahrung haben sie auf die
  [Nachricht im Chat](testgruppe.md#chat-nachrichten) hin zugestimmt (Meldung des Projektleiters, 13.12.2026). Auf Wunsch
  wird jederzeit gelöscht, mit *Mitglied löschen* wie im Betrieb: Login sofort gesperrt, Angaben nach
  7 Tagen weg, der Name bleibt bei CM-Anmeldungen und TCO Fantasy. Ganz leer wird Test, wenn der
  Projektleiter die Testgruppe auflöst (Neuaufsetzen).
- **Admin-Rollen:** Die Testpersonen behalten sie, damit sie auch die Verwaltung testen können. Wer
  Mitglieder-Admin ist, sieht damit weiter alle Angaben der anderen Testpersonen.
- **Keine Codes hinter dem Test-Passwort:** Solange echte Daten auf Test liegen, bekommt
  der Mail-Fänger keine Mails (SI-17); er öffnet mit demselben Passwort wie Test.
- **Erfundene Konten:** nur *Sepp Spät* und *Otto Ohnehandy*, keine Testdaten-Konten (Test startet
  leer, `TESTDATEN=aus`). Mails an Otto gehen umgeleitet an ein Postfach der Regie, nicht in den
  Mail-Fänger. Sepp ist erfunden, seine Mails gehen aber an eine zweite echte Adresse einer
  Testperson (Erlaubt-Liste).
- **Test-Passwort:** Die Testpersonen bekommen es und sehen damit auch die öffentlichen
  Interclub-Resultate mit Spielernamen (DS-08).
- **Liste der Testpersonen** (Name, Rolle, Fairgate-Kontakt-ID, Gerät, Softwareversion,
  Mail-Adresse, Altersgruppe grob, Einverständnis) nur im gitignorierten Ordner `intern/`, vom
  Projektleiter selbst angelegt. An Claude (Anthropic, USA) gehen nur Rolle, Fairgate-Kontakt-ID,
  Gerät, Softwareversion und Altersgruppe; keine Namen, Adressen und Mail-Adressen. Die Kontakt-ID
  ist pseudonym: In Fairgate führt sie zur Person. Werkzeuge, die Claude auf den Dateien laufen
  lässt, geben nur Anzahlen und Feldnamen aus. Ins Repo kommen nur Anzahl und Verteilung.
- **Fragen-Tabelle** (Google): Wer aus dem Vorstand mitmachen will, trägt sich auf *Wer ist
  wer* mit Handymodell ein. Die Spalten werden bei der Übernahme in die Liste geleert.
- **Formular** (Google, ausserhalb CH/EU): ohne Name und ohne E-Mail-Adresse, aber mit Rolle.
  Der Projektleiter kann die Antworten über die Rolle den Personen zuordnen; das sagt die
  Begrüssung. Antworten und Tabelle werden nach der Auswertung gelöscht.
- **Chat** (WhatsApp-Gruppe des Projektleiters) ist nicht Teil von MyTCO. In der Gruppe sehen
  alle die Telefonnummern der anderen, und die Begrüssung nennt, wer welche Rolle spielt. Codes
  und Adressen gehören nicht in den Chat. Inhalte und Screenshots kommen nur als Befund ohne
  Namen ins Repo und in Issues.
- **Brief-PDF** enthält die echten Angaben der Person: nur an sie, privat. **Rollenbücher** nennen
  nur Rollen.

Die [Datenschutzerklärung](datenschutzerklaerung.md) bleibt unverändert: Der Probelauf läuft auf
Test, nicht im Betrieb, ebenso die ständige Testgruppe, und Liste, Formular und Chat sind Organisation durch den Projektleiter,
nicht Funktionen von MyTCO. Die Testpersonen erfahren in der
[Begrüssung und der Nachricht zum Übergang](testgruppe.md#chat-nachrichten), wer ihre Daten sieht und wie lange sie bleiben.

## TCO Fantasy

Spiel zur Interclub-Saison, Server seit #105 und #106, Seiten seit #107 ([Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md), FR-57 bis FR-62 im [Fachmodell](fachmodell.md#fachregeln)). Mitmachen ist freiwillig.

- **Interclub-Spieler:** Über sie entstehen keine neuen Daten. Ihre Fantasy-Punkte rechnet MyTCO aus den Einzelpartien, die alle Mitglieder schon sehen. Wählbar sind alle TCO-Spieler der Teams der Aktiven und Senioren, auch Junioren darin und Spieler, die nicht mehr Mitglied sind; Ausblenden auf Wunsch gibt es nicht (Entscheid Projektleiter). Es gibt je Runde «Spielerin der Runde» (Teams, deren Liga «Damen» enthält) und «Spieler der Runde» (übrige Teams) des ganzen Vereins, sichtbar für alle Mitglieder; daraus entstehen keine neuen Angaben über Personen. Keine Liste der schlechtesten.
- **Teilnehmende:** Was gespeichert wird, wer es sieht und wie lange: [Welche Daten](#welche-daten), [Wer sieht was](#wer-sieht-was), [Löschen](#löschen).
- **Handliste und Spieler-Schlüssel:** Die Handliste ordnet für ein neues Team bekannte Interclub-Spieler diesem Team zu; sie bringt keine neuen Angaben über Personen. Die Seiten zeigen die Namen der Spieler; der Spieler-Schlüssel ist eine interne Nummer zwischen Seite und Server und nie die Personennummer bei Swiss Tennis. Handliste und Spieler-Schlüssel bleiben wie die übrigen Fantasy-Daten über die Saisons.
- **Push:** nur zum Thema *Fantasy* (#108, [FR-64](fachmodell.md#fachregeln)): nach jeder fertigen Runde die eigenen Punkte und der eigene Rang, am Vortag des Stichtags eine Erinnerung; ohne andere Personen (DS-05). Damit kein Push doppelt kommt, merkt sich MyTCO je Saison, Runde und Art nur, dass gemeldet wurde, ohne Konto und ohne Namen; dafür entstehen keine Personendaten.

## Junioren

Junioren spielen ab der Clubmeisterschaft 2027 mit (K-46). Über Junioren speichert MyTCO nicht
mehr als über Erwachsene. Sie werden zum Start mit allen Mitgliedern erfasst (K-17.1),
spätestens bis zur CM-Anmeldung. Spielt ein Junior Interclub, sehen alle eingeloggten Mitglieder
seinen Namen und seine Klassierung in den Einzelpartien, wie bei Swiss Tennis öffentlich; ebenso
von Junioren anderer Vereine, die gegen den TCO spielen. Spielt ein Junior in einem Team der Aktiven oder Senioren, ist er bei TCO Fantasy wählbar wie alle (Entscheid Projektleiter); Junioren-Teams sind nicht dabei.

**Vorschlag K-08:**

- Jeder Junior hat ein eigenes Konto; eine Altersgrenze gibt es nicht (Vorstand, 11.11.2026).
- Hat das Kind keine eigene E-Mail-Adresse und ist ein Elternteil Mitglied, führt der
  Elternteil das Konto: Er wechselt in seiner eigenen App zum Kind und erledigt dort das
  Administrative (Daten, CM-Anmeldung), ohne zweites Login. Für Gegner und Doppelpartner
  gelten dann E-Mail und Telefon des Elternteils (K-31).
- Sobald das Kind eine eigene Adresse hat, meldet es sich selbst an; das Führen durch den
  Elternteil endet (FR-25: eine Adresse gehört zu höchstens einem Mitglied).
- Sind die Eltern nicht Mitglied, meldet sich das Kind selbst an, mit der Adresse der Eltern.
- Die Bestätigung des Vorstands zu diesem Vorschlag steht aus (Rückfrage vom 12.11.2026).

## Rechte der Mitglieder

Mitglieder können erfahren, welche Daten MyTCO über sie hat, sie als Datei erhalten,
berichtigen und löschen lassen (Art. 25, 28, 32 nDSG). Die Ansprechperson antwortet innert
30 Tagen. Informiert werden die Mitglieder über die
[Datenschutzerklärung](datenschutzerklaerung.md), auf die die Login-Briefe verweisen
(Art. 19 nDSG).

## Vorgaben für Technik und Hosting

Verbindlich für ADRs, Code und Tests, insbesondere
[Backend und Hosting](https://github.com/konstantinniedermann/tco-app/issues/8).

| ID | Vorgabe |
|----|---------|
| DS-01 | Server, Datenbank, Backups und E-Mail-Versand in der Schweiz oder in der EU/EWR (Art. 16 nDSG) |
| DS-02 | Hoster und E-Mail-Dienst mit Auftragsbearbeitungsvertrag oder passenden AGB (Infomaniak: [ADR-003](adr/adr-003-hosting-infomaniak-vps.md); Metanet: kein Vertrag (K-09.7), darum kein Versand über ein Postfach dort, Entscheid Projektleiter; Scaleway: DPA vorhanden, [Kosten](kosten.md)) |
| DS-03 | Kein Tracking, keine Werbung, keine Inhalte von fremden Servern (CDN, Google Fonts); nur technisch nötige Cookies, deshalb kein Cookie-Banner. Im Browser liegen nur Login, E-Mail-Wechsel, der weggeklickte Push-Hinweis, der weggeklickte Hinweis auf TCO Fantasy und in der Verwaltung die Spaltenbreiten der Listen (keine Personendaten) |
| DS-04 | Nur Felder aus [Welche Daten](#welche-daten); Exporte nur mit den Feldern, die Swiss Tennis braucht |
| DS-05 | Push-Nachrichten und Sammel-E-Mails ohne Daten anderer Mitglieder („Neues Resultat in Ihrer Gruppe“). Ausnahme: Einzelmeldungen zum Doppel an die Beteiligten nennen den anderen Spieler (Partner, Anfragender oder Angefragter), nie dessen Telefon oder E-Mail und nie den Namen des CM-Admins (die Rolle «Der CM-Admin» darf stehen). E-Mails gehen je Empfänger einzeln, nie mehrere Adressen in einem Empfängerfeld. Bei Mitteilungen (FR-42) weist das Formular darauf hin; die Vorschau zeigt dem Mitglieder-Admin nur Namen, die er schon sehen darf |
| DS-06 | Löschfristen aus [Löschen](#löschen) sind umgesetzt; Logs ohne Inhalte (keine Einmal-Codes, Kontaktdaten, Resultate); IP-Adressen höchstens 24 Stunden, auch in Logs |
| DS-07 | Der Mitglieder-Admin kann die Daten eines Mitglieds als druckbare Auskunft ausgeben und das Mitglied löschen (umgesetzt, Etappe 3 von #43) |
| DS-08 | Entwicklung und Tests nur mit erfundenen Personendaten; öffentliche Daten ohne Personennamen (z. B. Interclub-Resultate der Teams von Swiss Tennis) dürfen 1:1 verwendet werden; in Beispiel-Einzelpartien sind Namen und Personennummern der Spieler erfunden; Begegnungsnummer, Position, Klassierung und Rangliste-Nummer bleiben echt, obwohl sie über Swiss Tennis zur echten Person führen (dort öffentlich, Entscheid Projektleiter). Auf Test, hinter dem Test-Passwort, stehen die echten Interclub-Daten von Swiss Tennis, wie auf mytennis.ch öffentlich (Entscheid Projektleiter, 22.11.2026); dort auch als Kopie («Beispiel-Saison» für TCO Fantasy, vor dem echten Import der nächsten Saison entfernt; Entscheid Projektleiter, 09.12.2026). Screenshots fürs Repo und für Issues zeigen davon nur Teams, Endstände und Tabellen, nie Einzelpartien mit Namen. Ausnahme [Testgruppe](#testgruppe): echte Angaben der Testpersonen aus Fairgate, mit ihrem Einverständnis, solange sie mitmachen; gelöscht auf Wunsch (*Mitglied löschen*, der Name bleibt) oder ganz mit der Auflösung der Testgruppe (Entscheid Projektleiter, 13.12.2026; vorher nur bis nach dem Probelauf, 30.11.2026) |
| DS-09 | Die Datenschutzerklärung ist in MyTCO auch ohne Login erreichbar |
| DS-10 | Datensicherheit (verschlüsselte Verbindung, Einmal-Codes nur als Hash, Zugriff nach Rolle) regelt das [Sicherheitskonzept](sicherheitskonzept.md) |

## Offene Fragen an den Verein

K-06.1 (Ansprechperson), K-08 (Konten der Junioren), K-38 (Löschfrist), K-39 (öffentlicher Spielplan), K-40.1
(Jahrgang für Lizenzanträge) — alle in den [Abklärungen](abklaerungen.md). Was schon entschieden ist, steht unter
[Beantwortet](abklaerungen.md#beantwortet).

## Änderungen an diesem Konzept

Bevor eine Funktion Personendaten neu erhebt, anders verwendet, anderen zeigt, an einen
neuen Dienst gibt oder länger aufbewahrt: dieses Konzept und die
[Datenschutzerklärung](datenschutzerklaerung.md) anpassen, bei Bedarf eine Frage in den
[Abklärungen](abklaerungen.md) eintragen. Jedes Issue prüft das im Abschnitt *Datenschutz*
der Issue-Vorlage.

- 13.12.2026: Erster Login (Entscheid Projektleiter, #117, FR-02): Das Mitglied bestätigt seine Angaben einmal; Telefon ist ab dann Pflicht, mit dem weiteren Zweck «Erreichbarkeit für den Verein»; neu am Konto der Zeitpunkt der Bestätigung, auch in der Auskunft. Wer die Daten sieht, ändert sich nicht.
- 13.12.2026: Ständige Testgruppe (Entscheid Projektleiter, #40): Die Testpersonen behalten nach dem Probelauf Zugang, Konto und Rollen auf Test; ihre echten Angaben bleiben, solange sie mitmachen, statt nach dem Lauf gelöscht zu werden (DS-08). Keine neuen Daten, sichtbar für dieselben Rollen; Versand weiter über Infomaniak. Die Datenschutzerklärung bleibt richtig, sie gilt für den Betrieb.
- 13.12.2026: «Ende der CM» festgelegt (Entscheid Projektleiter, #39): Kontaktdaten des Doppelpartners und des Anfragenden sind nur bis zum 1.1. nach dem Turnierjahr sichtbar, offene Partner-Anfragen werden dann gelöscht. Sie verfallen auch, wenn sich ein Suchender abmeldet oder der CM-Admin seine Anmeldung löscht. Datenschutzerklärung und Hinweis vor der Anmeldung nennen das Ende des Turnierjahres.
- 11.12.2026: TCO Fantasy, Lücke und Löschvormerkung (Entscheid Projektleiter, #116): Für Stichtage, an denen die Person nicht Mitglied war, speichert der stündliche Lauf eine leere Zeile ohne Angaben, damit nach einem Wiedereintritt keine Aufstellung von vorher für die Lücke zählt; eine Löschvormerkung zählt wie ein Austritt ab ihrem Datum. Die Auskunft (DS-07) zeigt je Runde die gültige Aufstellung und lässt die leeren Zeilen weg, weil sie nichts enthalten. Keine neuen Angaben über Personen (dass in diesen Runden keine Punkte zählen, zeigt schon die Rangliste); die Datenschutzerklärung bleibt richtig.
- 09.12.2026: DS-08 präzisiert (Entscheid Projektleiter, #107): Auf Test liegt die neueste Interclub-Saison auch als Kopie («Beispiel-Saison» für TCO Fantasy, als nächste Saison mit verschobenen Daten und erfundenen Mitspielenden); sie enthält dieselben öffentlichen Daten wie das Original und wird vor dem echten Import der nächsten Saison entfernt. Keine neuen Daten, die Datenschutzerklärung bleibt richtig.
- 09.12.2026: TCO Fantasy, Einstieg (Entscheid Projektleiter, #104): Wer den Hinweis auf TCO Fantasy mit «Nein, danke» wegklickt, wird für diese Saison nicht mehr gefragt; das merkt sich nur das Gerät (wie beim Push-Hinweis), der Server speichert nichts dazu. Wer nicht mitspielt, kann während der Saison zuschauen (Ranglisten, Punkte der Spieler, fremde Aufstellungen nach dem Stichtag); das sahen alle Mitglieder schon bisher, es entstehen keine neuen Daten. DS-03 und die Datenschutzerklärung nennen den Merker. Die geänderte Erklärung geht mit der nächsten Gesamtfreigabe an den Vorstand (K-06.2).
- 09.12.2026: TCO Fantasy, Rückblick (Entscheid Projektleiter, #107): Die App zeigt dem Mitglied die eigenen Aufstellungen und Punkte nur der letzten Saison mit dem eigenen Rang; alle Saisons enthält die Auskunft (DS-07). Die frühere Zusage «aller Saisons» in der App entfällt, weil der Server nur die neueste Saison liefert. Keine neuen Daten; die Datenschutzerklärung sagt es nirgends anders und bleibt richtig.
- 09.12.2026: Sicht des CM-Admins auf zurückgezogene und abgelehnte Anmeldungen einer Kategorie (Entscheid Projektleiter, #110): Name, angemeldet am, zurückgezogen am und Mitgliedsstatus (z. B. ausgetreten, gelöscht), ohne Kontaktdaten und Kommentar, damit er sieht, wer nicht mehr dabei ist; lesend auch für den MyTCO-Admin. Keine neuen Daten, keine längere Aufbewahrung (die Anmeldungen bleiben wie bisher beim vergangenen Turnier gespeichert), kein neuer Kreis über die CM-Admins hinaus; die Datenschutzerklärung bleibt richtig.
- 07.12.2026: Druckansicht der Anmeldungen zu einem Anlass (Entscheid Projektleiter, #109): dieselben Daten wie in der App, für dieselben Rollen; ein Ausdruck oder PDF geht nur an den Vorstand zur Planung und wird danach gelöscht bzw. vernichtet, Helfer und Catering erhalten nur Zahlen. Keine neuen Daten, kein neuer Zweck; die Datenschutzerklärung bleibt richtig.
- 07.12.2026: TCO Fantasy Punkte (Entscheid Projektleiter, #106): Punkte werden bei der Anzeige gerechnet, nicht gespeichert; eine übernommene Aufstellung wird direkt nach dem Stichtag als Kopie gespeichert, damit ein Austritt vergangene Ranglisten nicht ändert; je Runde «Spielerin der Runde» und «Spieler der Runde» des ganzen Vereins, sichtbar für alle Mitglieder, ohne neue Daten über Personen. Die Auskunft (DS-07) enthält Punkte und Rang je Runde, daraus gerechnet. Die geänderte Erklärung geht mit der nächsten Gesamtfreigabe an den Vorstand (K-06.2).
- 07.12.2026: Zweck der Markierung *für Fairgate offen* erweitert (Entscheid Projektleiter, Rückmeldung aus dem Probelauf): Ändert die Verwaltung E-Mail, Telefon oder Adresse, kann sie die Änderung mit «Für Fairgate vormerken» ebenfalls auf die Liste setzen; nur bei aktiven Mitgliedern. Keine neuen Daten, keine längere Aufbewahrung, sichtbar für dieselben Rollen; die Datenschutzerklärung bleibt richtig.
- 06.12.2026: TCO Fantasy (Entscheid Projektleiter, #103): neue Daten der Teilnehmenden (Teilnahme je Saison, Aufstellungen, Punkte), freiwillig, ohne Teamname, kein Aussteigen während der Saison; alle Mitglieder sehen bis zum 31.12. nach der Saison die ganzen Ranglisten mit Name und fremde Aufstellungen nach dem Stichtag, ab dem 1.1. nach der Saison nur die Top 10, jedes Mitglied den eigenen Rang; die Daten bleiben über die Saisons (Rückblick, spätere Auswertungen), bei der Löschung mit dem Namen wie bei der CM; neuer Zweck der Interclub-Einzelpartien (Fantasy-Punkte der Spieler, auch von Junioren in Teams der Aktiven und Senioren, ohne Ausblenden); Thema *Fantasy* für Push. Die geänderte Erklärung geht mit der nächsten Gesamtfreigabe an den Vorstand (K-06.2).
- 05.12.2026: Neue Datenart Geburtsdatum (Zweck: dieselben Stammdaten wie Fairgate; sichtbar für Mitglied, Mitglieder-Admin, lesend MyTCO-Admin); das Einlesen nimmt den Fairgate-Export direkt; die Testpersonen haben in ihr Geburtsdatum auf Test eingewilligt (Entscheid Projektleiter, #46). Die Feldliste aus K-07 ist damit erweitert; die geänderte Erklärung geht mit der nächsten Gesamtfreigabe an den Vorstand (K-06.2).
- 24.11.2026: Zusagen präzisiert (Entscheid Projektleiter, Beobachtungs-Auswertung): Interclub ab der Saison 2021 mit früheren Spielern, ein Spielbericht wird einmal übernommen und auf Hinweis von Hand nachgeführt; gefolgte Teams im Profil nur, solange sie in der neusten Saison spielen; die Verwaltung speichert die Spaltenbreiten ihrer Listen im Browser. Die Auskunft (DS-07) nennt bei gefolgten Teams jetzt auch «seit wann».
- 24.11.2026: Neue Zwecke «Empfänger von Mitteilungen zur CM auswählen» (über Anmeldung und Spielberechtigung: Geschlecht, Jahrgang, Klassierung) für den CM-Admin und «Empfänger von Mitteilungen an eine Rolle» (Rollen) für den Mitglieder-Admin; der Verlauf der Mitteilungen zur CM nennt den Namen der Kategorie, keine Empfängernamen, und ist sichtbar für die CM-Admins, lesend für den MyTCO-Admin (#95, #97).
- 30.11.2026: Probelauf mit echten Daten der Testpersonen aus Fairgate statt erfundener Personas; an Claude zusätzlich die Fairgate-Kontakt-ID (Entscheid Projektleiter, #40).
- 23.11.2026: Testgruppe läuft als Probelauf auf Test statt auf Live; DS-08 mit Ausnahme für die Mail-Adresse der Testpersonen (Entscheid Projektleiter, #40).
- 23.11.2026: Persönliche Meldungen der Verwaltung an das Mitglied über Änderungen an seinen Daten, Rollen und CM-Anmeldungen (Push, sonst E-Mail): bei Angaben nur das geänderte Feld, nie der Wert; bei Rollen und CM die Änderung (Rolle, Kategorie, im Doppel der andere Spieler); nur an das Mitglied selbst (#94).
- 23.11.2026: Gefolgte Interclub-Teams (Team-Nummer, seit wann) als freiwillige Daten für den Push nach neuem Endstand; sichtbar für das Mitglied und über die Auskunft (DS-07) für den Mitglieder-Admin, lesend für den MyTCO-Admin, nicht auf der Karte «Einstellungen» der Verwaltung; Push nennt Teams und Endstand, keine Personen (#81 Teil 3b, A-INTERCLUB-02).
- 23.11.2026: Zweck der Bestätigung der Verwaltung angepasst: höchstens einmal pro 30 Tage statt pro 24 Stunden einen Code (SI-08, Entscheid Projektleiter); keine neuen Daten, keine längere Aufbewahrung.
- 23.11.2026: Neuer Zweck «Hilfe bei Problemen» (Entscheid Projektleiter): Mitglieder-Admin (MyTCO-Admin nur lesend) sieht auf der Detailseite eines Mitglieds den aktuellen Stand von Themen, angemeldeten Geräten mit Push-Stand und Passkeys, ohne Push-Adresse und Schlüssel; kein Verlauf, keine neuen Daten.
- 22.11.2026: DS-08 präzisiert (Entscheid Projektleiter, #81 Teil 3a): Test holt mit dem regelmässigen Abruf dieselben echten Interclub-Daten wie Live, auch die Einzelpartien mit Namen; lokal und im E2E bleibt der Abruf aus. Screenshots zeigen davon nur Teams, Endstände und Tabellen.
- 13.11.2026: Auskunft ohne Interclub-Einzelpartien (hängen nicht am Konto, in der Erklärung genannt); DS-08: Beispiel-Einzelpartien mit echten Begegnungsnummern, Positionen und Ranglisten (Entscheid Projektleiter, #81 Teil 2).
- 13.11.2026: Interclub-Einzelpartien (Entscheid Projektleiter, #81 Teil 2): Name, Klassierung, Rangliste- und Personennummer der TCO-Spieler, auch von Junioren; sichtbar für alle eingeloggten Mitglieder nur Name und Klassierung; von den Gegnern (keine Mitglieder, auch Junioren) Name und Klassierung, ohne Nummern, wie bei Swiss Tennis öffentlich; bleiben über die Saisons; kein Ausblenden auf Wunsch.
- 13.11.2026: DS-08 präzisiert (Entscheid Projektleiter): gilt für Personendaten; öffentliche Daten ohne Personennamen wie die Interclub-Resultate der Teams dürfen 1:1 in Tests und Seed (#81, Teil 1 ohne Spielernamen).
- 09.11.2026: Kontaktdaten für CM- und Lizenz-Admin nach Aufgabe statt von allen (K-42 eingegrenzt, Entscheid Projektleiter): CM-Admin nur die Spieler eines Turniers (aktive Anmeldung oder offene Partner-Anfrage) bis zum 1.1. nach dem Turnierjahr, Lizenz-Admin nur Mitglieder mit Lizenz oder Lizenzantrag.
- 09.11.2026: Zusagen an den Code angeglichen (Beobachtungs-Auswertung, Entscheid Projektleiter): Alle Mitglieder bekommen Name und Rufname der Kontaktperson, solange sie nach FR-55 gültig ist (aktiv, Konto nicht gesperrt, CM-Admin); das Öffnen einer Auskunft steht auch beim nur lesenden MyTCO-Admin und in der «Ansicht als …» im Änderungsverlauf.
- 09.11.2026: Gespräche mit der Turnierleitung: Nachrichten des Mitglieds und Antworten der CM-Admins, lesbar für alle CM-Admins und lesend für den MyTCO-Admin, nicht für den Mitglieder-Admin; gelöscht ab dem 1.1. nach dem Turnierjahr (#71).
- 09.11.2026 (Doku-Abgleich vor dem Release): Mitglieder-Admin sieht die Gespräche mit der Turnierleitung nicht; bei der Löschung entfällt das eigene Gespräch. Datenschutzerklärung: Nachrichten an die Turnierleitung unter *Welche Daten*, «nur» CM- und MyTCO-Admins lesen sie, Auskunft dazu durch die CM-Admins.
- 09.11.2026: Kontaktperson im Datenkatalog nachgetragen; die Löschung eines Mitglieds leert sie am Turnier.
- 09.11.2026: Alle Mitglieder sehen auf der Seite einer CM den Namen der Kontaktperson, die der CM-Admin unter den CM-Admins wählt (ohne E-Mail und Telefon).
- 08.11.2026: CM-Admin sieht offene Partner-Anfragen; Doppelpartner sieht Kontaktdaten nicht mehr, wenn der Partner ausgetreten oder zum Löschen vorgemerkt ist; Meldungen der Verwaltung zum Doppel nennen den anderen Spieler (#59 Etappe 2).
- 08.11.2026: DS-05 präzisiert (Entscheid Projektleiter): Einzelmeldungen zum Doppel an die Beteiligten nennen den anderen Spieler, nie dessen Telefon oder E-Mail und nie den CM-Admin; gilt auch für die Meldungen aus Etappe 1 (#59).
