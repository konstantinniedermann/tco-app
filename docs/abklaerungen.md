[← Übersicht](index.md)

# Abklärungen beim Verein

Der Projektleiter kann jederzeit beim **Vorstand**, beim **Website-Betreuer** von
tcolten.ch, beim **Hoster** der Website (Metanet, über den Verein als Kunden) und bei den
Verantwortlichen von Clubmeisterschaft und Lizenzen nachfragen. Hier steht, was zu klären
ist, bei wem und bis wann. Fragen haben eine feste ID (`K-NN`), auf die Issues verweisen.

**So wird die Liste gepflegt:**

- Vor jeder Entscheidung prüfen, ob eine Rückfrage beim Verein Bedürfnisse schärft, Kosten
  feststellt oder eine Annahme ersetzt (siehe [Issue-Konventionen](issue-konventionen.md#abklärungen-beim-verein)).
  Wenn ja: Frage hier eintragen und im Issue auf die ID verweisen.
- Beantwortete Fragen wandern mit Datum und Antwort in den Abschnitt *Beantwortet*; was
  sich an den Anforderungen ändert, kommt ins [Änderungsprotokoll](anforderungen/README.md#änderungsprotokoll).
- Personen werden mit ihrer Rolle benannt, nicht mit Namen.

**Annahmen bis zur Antwort:** Wer ohne Antwort weiterarbeitet, markiert die Annahme dort,
wo sie wirkt, in der Doku oder im Code-Kommentar: `Annahme K-NN: <was angenommen ist>`.
Ebenso gelten `Vorschlag K-NN`, `Vermutung K-NN` und `hängt an K-NN` sowie jeder Verweis in
einem Abschnitt *Offene Fragen*. Eine Unterfrage aus der Tabelle wird mit ihrer ID markiert
(`K-25.4`). Ein blosser Verweis `(K-NN)` ohne Stichwort gilt nicht als Annahme.

- `make annahmen` listet alle Annahmen pro Frage, `make annahmen K=K-11` nur die zu einer Frage.
- Die Prüfung in `make docs`, `make check` und der CI schlägt fehl, sobald eine markierte Frage
  unter *Beantwortet* steht. Das gilt auch für die ganze Frage, wenn erst eine Unterfrage
  beantwortet ist. Ebenso schlägt sie bei einer ID fehl, die es hier nicht gibt.
- **Wenn eine Antwort eintrifft:** zuerst `make annahmen K=K-NN`, jede Stelle mit der Antwort
  vergleichen und Abweichungen dem Projektleiter zeigen, dann die Frage nach *Beantwortet*
  verschieben. Jede gemeldete Stelle wird aufgelöst: Die Antwort ersetzt die Annahme, der
  Verweis bleibt als `(K-NN)` ohne Stichwort stehen.
- Teilantworten stehen unter *Beantwortet* mit der ID der Unterfrage (`K-16.2`), eine Zeile
  pro ID. Andere Schreibweisen dort meldet die Prüfung als Fehler.
- Grenze: Die Unterfragen stehen nur in der Tabelle. Eine erfundene Unterfrage einer
  bestehenden Frage (`K-16.9`) fällt der Prüfung nicht auf.

**Einsammeln über die Tabelle:** Die Fragen gehen nicht als Liste an den Verein, sondern
über die Google-Tabelle *MyTCO – Fragen an den Verein* im Drive des Projektleiters. Die
Adressaten füllen sie selbst aus. Dafür braucht es ein Google-Konto und eine Einladung als
Bearbeiter: Die Sperre wirkt nur bei angemeldeten Personen, anonyme Bearbeiter über den Link
können alles ändern. Der Link allein erlaubt deshalb nur Lesen. Diese Seite bleibt die
Hauptliste. Die Tabelle dient nur zum Einsammeln.

- **Ein Blatt pro Adressat:** Vorstand, Website & Hoster, Clubmeisterschaft, Lizenzen.
  Pro Frage gibt es eine Auswahlliste und ein Freitextfeld. Immer wählbar sind auch
  „Noch offen“ und „Weiss ich nicht – bitte jemand anderen fragen“.
- **Teilfragen:** Zusammengesetzte Fragen sind in der Tabelle aufgeteilt (K-25 → K-25.1 bis
  K-25.5); die ID hier bleibt gültig.
- **Priorität 1 bis 3:** 1 = gebraucht bis zum Ende *Fundament*, 2 = bis zum ersten Release,
  3 = später. Das entspricht den Abschnitten unten.
- **Wer ist wer:** Welche Person im Verein welche Aufgabe hat, steht nur in der Tabelle,
  nicht im Repo. Die Adressaten korrigieren das Blatt selbst. Dort fragen zwei Spalten,
  ob jemand in der Testgruppe mitmacht (iPhone/Android) und mit welchem Handymodell
  (freiwillig). Ins Repo kommen davon nur Anzahl, Verteilung iPhone/Android und ob ein
  älteres Handy dabei ist (K-20, [Testgruppe](testgruppe.md#zusammensetzung)).
- **Gesperrt:** Jedes Blatt ist als Ganzes gesperrt. Frei sind nur die Antwortspalten der
  vorhandenen Fragen und die Einträge auf *Wer ist wer*. Bei neuen Zeilen den freien
  Bereich anpassen.
- **Rückfluss:** Beantwortete Fragen verschiebt der Projektleiter ins ausgeblendete Blatt
  *Beantwortet* (wer, wann, Runde). Hier landen sie im Abschnitt *Beantwortet*, mit Rolle
  statt Namen.
- **Neue Runde:** Neue Fragen zuerst hier eintragen, dann in der Tabelle als Zeile mit der
  nächsten Rundennummer anfügen. Vorher die Tabelle mit dieser Seite und den ADRs
  abgleichen, damit keine überholte Frage hinausgeht.

**Für das Gespräch mit dem Vorstand** zu App und Kosten gibt es eine eigene Seite:
[Entscheidungsgrundlage App-Varianten](recherche/2026-10-29-app-varianten-vorstand.html).

Jeder Abschnitt nennt den **spätesten** Termin für die Antwort. Das Fachmodell (#3)
beschreibt schon im *Fundament* alle Etappen bis zu den Lizenzanträgen; wo dort eine
Antwort fehlt (vor allem K-25, K-27, K-32, K-34), hält es eine Annahme fest und verweist
auf die Frage. Wer eine Antwort früher braucht, fragt früher.

## Vor Ende Fundament (26.11.2026)

Diese Antworten braucht es für die Konzepte und Technik-Entscheide des Milestones *Fundament*.
Dazu gehören auch Fragen zu späteren Etappen, die ein Fundament-Konzept schon braucht
(Rollen, Login-Ablauf, Datenschutz, Store-Erwartung).

| ID | Frage | An wen | Wozu |
|----|-------|--------|------|
| K-02 | Passen die mit \* markierten Etappen und Status in den Anforderungen? (Steht nicht in der Tabelle, weil es die Anforderungsliste voraussetzt: im Gespräch mit dem Vorstand klären. Den Ablauf des ersten Releases beantwortet K-02.1.) | Vorstand | [Anforderungen](anforderungen/anforderungen.md), #1 |
| K-43 | Welche Online-Dienste nutzt der Verein heute, bei welchem Anbieter und zu welchen Kosten? Damit lässt sich prüfen, ob MyTCO etwas mitnutzen kann, ob sich Dienste zusammenlegen lassen oder ob MyTCO getrennt läuft. | Vorstand | #9, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md) |
| K-06 | Wer ist im Verein Ansprechperson für den Datenschutz (Stand 03.11.2026: noch nicht bestimmt, der Vorstand bestimmt sie, eventuell den Kommunikationsverantwortlichen)? (Freigabe K-06.2 und Datenschutzerklärung auf tcolten.ch K-06.3: beantwortet.) | Vorstand | N-DATENSCHUTZ-01, #5, [Datenschutz](datenschutz.md) |
| K-08 | Junioren haben ab der CM 2027 ein Konto (K-46). Stand 11.11.2026 (Vorstand): Jedes Kind erhält ein eigenes Konto mit Login, ohne Altersgrenze; ist es zu jung, gibt es die Adresse der Eltern an; sind die Eltern nicht Mitglied, erhält der Junior gleich ein eigenes Login (K-08.1, K-08.2). Weil eine Adresse zu höchstens einem Mitglied gehört (FR-25), ging am 12.11.2026 eine Rückfrage an die Hauptansprechperson: Ist ein Elternteil Mitglied und hat das Kind keine eigene Adresse, führt der Elternteil das Konto des Kindes aus seiner eigenen App (Wechsel zum Kind, kein zweites Login); hat das Kind eine eigene Adresse, meldet es sich selbst an. Bestätigung ausstehend. | Vorstand | [Rollen und Rechte](rollen-und-rechte.md), #5, [Datenschutz](datenschutz.md#junioren), [#45](https://github.com/konstantinniedermann/tco-app/issues/45) |
| K-09 | Metanet: Was kostet das heutige Paket des Vereins? (Das Webhosting kann MyTCO selbst nicht betreiben, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md); Vertrag zur Auftragsbearbeitung: K-09.7 beantwortet.) Stand 17.11.2026: Der Präsident bittet die Hauptansprechperson, bei Metanet anzufragen; vorher klärt sie mit dem Website-Betreuer, ob er einen Zugang zu Metanet hat. Wie der Kommunikationsverantwortliche zu seiner Adresse @tcolten.ch kam, kann bei K-11 helfen. Am Zugang hängen auch K-10.2 und K-11.2. | Präsident, Hoster | [ADR-003](adr/adr-003-hosting-infomaniak-vps.md), #9, [Datenschutz](datenschutz.md) |
| K-48 | Website-Umzug: Lässt sich tcolten.ch von Metanet zu Infomaniak umziehen, damit Website und MyTCO bei einem Anbieter laufen? Womit läuft die Website (Sprache, Datenbank, Admin-Bereich; Stand 04.11.2026 von aussen: eigene Programmierung mit Admin-Bereich und News aus einer Datenbank)? Wer betreut sie nach einem Umzug? Ziehen die E-Mail-Postfächer @tcolten.ch mit (sie laufen heute auf demselben Metanet-Server wie die Website), und wie viele sind es? Wo ist die Domain registriert (Stand 04.11.2026 laut nic.ch: bei hosttech, nicht bei Metanet; die Nameserver liegen bei Metanet), wer ist dort Inhaber, und welche Laufzeit und Kündigungsfrist hat das Metanet-Paket? Stand 17.11.2026 (Vorstand): Der Umzug ist bewilligt, ohne die Kosten aus K-09 abzuwarten; er soll reibungslos laufen, die Website möglichst ohne Unterbruch, der Winter passt dafür. Wer die Website danach betreut, ist offen: Der Website-Betreuer wird gefragt, sonst der Projektleiter. Es gibt geschätzt etwa 7 Postfächer @tcolten.ch, sie ziehen mit; ist das zu aufwendig, bleiben sie vorerst bei Metanet. Die Technik der Website zeigt der Code auf GitLab (K-44). Stand 25.11.2026: Womit die Website läuft, ist aus dem Code beantwortet (K-48.2 beantwortet). Die Dateien liegen vollständig im Code, die Datenbank nicht: Für den Umzug braucht es einen Abzug bei Metanet (Zugang: K-09). Geprüft am 25.11.2026: Der Umzug auf ein Webhosting-Paket bei Infomaniak ist machbar; der Website-Betreuer muss dafür drei Stellen der Auslieferung anpassen (Tabellen-Aufbau nicht mehr von aussen lesen, Zielordner, Zugangsdaten) ([Recherche Programmcode](recherche/2026-11-25-tcolten-website-code.md)). | Website-Betreuer, Vorstand | #9, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md), [Kosten](kosten.md), K-44 |
| K-10 | Wer verwaltet die DNS-Einträge von `tcolten.ch` und richtet `my.tcolten.ch` und `test.my.tcolten.ch` ein? (Die Adressen selbst sind erlaubt: K-10.1 beantwortet.) Stand 04.11.2026: Die Nameserver liegen bei Metanet, `my.tcolten.ch` zeigt über einen Eintrag für alle Subdomains (Wildcard) auf den Website-Server, eingerichtet ist dafür noch nichts ([Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)). Stand 17.11.2026: hängt am Zugang zu Metanet (K-09). | Präsident | A-LOGIN-04, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md), [CI/CD und Release](ci-cd-und-release.md) |
| K-11 | E-Mail-Versand (Absender @tcolten.ch: K-11.1 beantwortet): Geht der Versand über das Hosting des Vereins, und reicht das Tageslimit für eine Mail an alle Mitglieder? Über Metanet nicht ohne Vertrag zur Auftragsbearbeitung (K-09.7); nach dem Umzug (K-48) wäre es ein Postfach bei Infomaniak. Wer setzt die nötigen DNS-Einträge gegen Spam-Verdacht? Stand 04.11.2026: SPF erlaubt Metanet und Fairgate, DMARC fehlt ([Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)); ein Versanddienst für MyTCO käme in denselben SPF-Eintrag. Sonst versendet MyTCO über Scaleway (EU). Stand 17.11.2026: Das Tageslimit konnte der Präsident nicht beantworten. | Präsident, Hoster | N-APP-02, A-LOGIN-10, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md), #9, #29 |
| K-16 | Wer druckt und verschickt die Briefe mit dem Einmal-Code? Fest steht seit 06.11.2026 nur: Der Mitglieder-Admin löst die Briefe aus, als Serie für alle Konten, die noch nicht aktiviert sind ([Design Rollen](superpowers/specs/2026-11-06-rollen-schaerfen-design.md)). Druck und Versand: Entscheid vertagt. (Porto und neuer Code per E-Mail: beantwortet.) | Vorstand | A-LOGIN-01, #6, #9, #29 |
| K-45 | Kann Fairgate die Mitgliederliste als Excel- oder CSV-Datei ausgeben, und mit welchen Angaben? Davon hängt ab, ob MyTCO die Liste einlesen kann (K-17). Gefragt ist nur, ob es geht. Führt Fairgate eine feste Mitgliedernummer, und ist sie im Export? Eine echte Liste kommt nicht ins Repo. Stand 17.11.2026: Ein Auszug geht; welche Formate und Angaben, prüft die Mitgliederverwaltung. Stand 30.11.2026: Ein Probe-Export liegt vor, als Excel-Datei (`.xlsx`, mit der Option «Exportdatei für Aktualisierungsimport optimieren»). Spalten: Kontakt-ID (7 Ziffern; über sie erkennt der Update-Import von Fairgate die Kontakte, nicht über die «Kontakt-ID Verein»), Vorname, Nachname, Geschlecht (1/2/3), Primäre E-Mail, Handy, Geburtsdatum (TT.MM.JJJJ), Mitgliedschaft. Fairgate exportiert die Spalten, die in der Kontakttabelle sichtbar sind; der Update-Import nimmt nur CSV. Stand 05.12.2026: Den «Aktualisierungsexport Privatpersonen» gibt es auch als CSV (`;`, UTF-8 mit BOM), mit Strasse (Rg.), PLZ (Rg.) und Ort (Rg.); Lizenzen nur als Lizenzart. Geschlecht `1` = männlich, `2` = weiblich (Mitgliederverwaltung im Probelauf); `3` unklar, MyTCO lässt es leer. MyTCO liest den Export seither direkt ein (#46). Offen bei der Mitgliederverwaltung: Lizenznummer im Export; ein Probe-Update-Import mit dem eigenen Kontakt (löscht eine leere Zelle den Wert, welche Spalten verlangt Fairgate zusätzlich, stimmen die Umlaute). | Vorstand (Mitgliederverwaltung) | A-MITGLIED-01, #16, #3, [#46](https://github.com/konstantinniedermann/tco-app/issues/46) |
| K-22 | Erwartet der Verein, dass MyTCO im App Store und bei Google Play steht, und ab wann? | Vorstand | N-APP-04, [ADR-001](adr/adr-001-web-app-zuerst.md) |
| K-23 | Ist der TCO steuerbefreit oder anderweitig behördlich als gemeinnützig anerkannt? Dann könnte Apple die Jahresgebühr der Store-App erlassen. | Vorstand | [ADR-001](adr/adr-001-web-app-zuerst.md) |
| K-37 | Reichen für Benachrichtigungen E-Mail und Push, oder braucht es SMS oder WhatsApp? Die beiden kosten pro Nachricht. | Vorstand | N-APP-02, A-ANMELDUNG-08, A-ANMELDUNG-09, #9 |
| K-38 | Vorschlag nach einer Anregung des Vorstands (03.11.2026): Nach dem Austritt wird das Konto inaktiv (Login gesperrt); die Daten bleiben eine Frist lang, falls das Mitglied zurückkommt, dann werden sie gelöscht, nur der Name bleibt in alten Resultaten. Wie lang ist die Frist (Vorschlag: 1 Jahr), und muss der Verein etwas länger aufbewahren (z. B. Lizenzanträge)? Die Frist kommt in die Datenschutzerklärung. Offen seit 04.11.2026: Laut Statuten Art. 23 wirkt ein Austritt erst auf Ende des Vereinsjahres (Kalenderjahr, mindestens einen Monat vorher schriftlich); FR-04 sperrt das Konto heute sofort. Wird das Konto beim Melden oder erst auf den 31.12. gesperrt? ([Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)) | Vorstand, Ansprechperson Datenschutz | #5, [Datenschutz](datenschutz.md), [#43](https://github.com/konstantinniedermann/tco-app/issues/43) |
| K-49 | Wo bewahrt der Verein die Zugangsdaten von MyTCO auf (Passwort der Sicherung, Notfall-Codes und Passwörter der Konten), damit der zweite Zugang und eine Nachfolge daran kommen? Zum Beispiel ein gemeinsamer Passwort-Tresor in einer App oder ein versiegelter Umschlag beim Präsidium. | Vorstand | [Betrieb und Übergabe](betrieb-und-uebergabe.md#geheimnisse), #10, #39 |
| K-40 | Verlangt Swiss Tennis für Lizenzanträge das volle Geburtsdatum, oder reicht der Jahrgang? (Für die Alterskategorien der CM reicht der Jahrgang: K-40.2 beantwortet.) | Lizenzverantwortlicher | K-07, #3, [Datenschutz](datenschutz.md) |

## Vor dem ersten Release *Mitglieder-Login* (28.02.2027)

| ID | Frage | An wen | Wozu |
|----|-------|--------|------|
| K-19 | Dürfen Mitglieder E-Mail und Telefon selbst ändern? Auch die Adresse, solange Fairgate nicht angebunden ist, und wer überträgt sie dann nach Fairgate? | Vorstand | A-KONTO-01, A-KONTO-02 |
| K-20 | Wer vom Vorstand macht in der [Testgruppe](testgruppe.md) mit? Stand 04.11.2026: Die Testgruppe stellt der Projektleiter selbst zusammen (K-20.1 beantwortet); in der Tabelle als K-20.2, Freiwillige tragen sich auf *Wer ist wer* ein. | Vorstand | #40, [ADR-001](adr/adr-001-web-app-zuerst.md) |
| K-21 | An wen wenden sich Mitglieder bei Fragen (Login klappt nicht, Installation auf dem Handy)? Der Kontakt steht im Brief, in der Meldung «Code schon benutzt» und auf der Seite Hilfe, die ohne Login für alle lesbar ist; darum eine Vereins-Adresse, keine private Nummer (#47). | Vorstand | #10, A-HILFE-01 |
| K-47 | Kann der CM-Verantwortliche eine Excel-Datei aus Advantage schicken, so wie Advantage sie für Gruppen und KO-Tableaus ausgibt, mit erfundenen oder geschwärzten Namen? Gebraucht wird nur der Aufbau (Spalten, Blätter), damit MyTCO die Übernahme rechtzeitig vor der CM bauen kann. Echte Daten kommen nicht ins Repo. | Verantwortliche CM | A-ADVANTAGE-02, A-ADVANTAGE-03, [Fachmodell](fachmodell.md) |

## Vor CM-Anmeldung (15.04.2027)

| ID | Frage | An wen | Wozu |
|----|-------|--------|------|
| K-24 | Wie sieht der CM-Kalender 2027 aus, und an welchem Datum schliesst die Anmeldung? Laut K-01: Anmeldung offen ab Mitte April, Auslosung Anfang Juni. Stand 16.11.2026 ([CM hinter den Kulissen](recherche/2026-11-16-cm-ablauf.md)): 2026 lief Phase 1 bis 25.07. (Gruppen und KO bis Achtelfinal), Phase 2 bis 05.08. (Viertelfinals), Champions-Weekend 14.–16.08.; Anmeldeschluss 25.05. | Verantwortliche CM | A-ANMELDUNG-07, [Glossar](glossar.md) |
| K-25 | Welche Kategorien und Alterskategorien bietet die CM an (Stand: Doppel ohne Alterskategorien, Entscheid Projektleiter, 08.11.2026), und gibt es je Phase eine eigene Turniernummer? Advantage kennt ein Finaltableau direkt nach den Gruppenspielen; laut Anforderungsdokument eröffnet der TCO fürs Finalwochenende aber neue KO-Turniere. Warum, und bleibt das so? (Nenngeld: beantwortet.) Stand 16.11.2026 ([CM hinter den Kulissen](recherche/2026-11-16-cm-ablauf.md)): 2026 gab es ein einziges Turnier (Club Champion Trophy); jedes Finaltableau ist eine eigene Konkurrenz im selben Turnier, kein neues Turnier. Juniorenkategorien verlangt Swiss Tennis als eigenes Turnier «Next Gen Trophy». | Verantwortliche CM | A-TURNIER-02, A-TURNIER-03, [Glossar](glossar.md) |
| K-26 | Was läuft heute bei der Clubmeisterschaft am schlechtesten: Anmeldung, Gruppenspiele, Resultate oder Finalwochenende? | Verantwortliche CM | Priorisierung der CM-Etappen |
| K-27 | Höchstens 3 Anmeldungen: Zählt ein Doppel für beide Partner? Muss der Doppelpartner zustimmen, und wer gilt als „verfügbar“? Stand: Zustimmung im Doppel per Anfrage (Entscheid Projektleiter, 08.11.2026); die Frage an den Verein bleibt offen. | Verantwortliche CM | A-ANMELDUNG-02, A-ANMELDUNG-04 |
| K-28 | Wie wird die Klassierung bei der Anmeldung festgelegt: gibt der Spieler sie an, oder prüft der CM-Verantwortliche? | Verantwortliche CM | A-ANMELDUNG-03, A-ANMELDUNG-06 |
| K-29 | Dürfen Spieler sich bis zum Anmeldeschluss selbst wieder abmelden oder ummelden? | Verantwortliche CM | A-ANMELDUNG-07 |
| K-51 | Im Doppel zählt laut Projektleiter die Summe der Klassierungen beider Spieler. Muss sie mindestens 9 sein (R4+R5 oder R1+R8 gehen, R3+R5 nicht)? Gilt der Wert für alle Doppelkategorien gleich? Wie zählen N-Spieler und Spieler ohne Lizenz? | Verantwortliche CM | A-ANMELDUNG-03, A-ANMELDUNG-04, [Entwurf CM-Anmeldung](superpowers/specs/2026-11-06-cm-anmeldung-design.md) |

## Vor CM-Betrieb (01.06.2027)

| ID | Frage | An wen | Wozu |
|----|-------|--------|------|
| K-32 | Muss der Gegner ein gemeldetes Resultat bestätigen? | Verantwortliche CM | A-RESULTAT-04 |
| K-33 | Wurde der Spielplan von Advantage fürs Finalwochenende schon ausprobiert, und was fehlt dort? Stand 16.11.2026 ([CM hinter den Kulissen](recherche/2026-11-16-cm-ablauf.md)): 2026 enthielt Advantage keinen Spielplan und keine Plätze; die Frage geht ins Gespräch mit der CM-Leitung (F9). | Verantwortliche CM | A-SPIELPLAN |
| K-41 | Mit welchem Spielformat laufen die Spiele der CM: zwei Gewinnsätze, dritter Satz als Match-Tiebreak, je Kategorie verschieden? | Verantwortliche CM | A-RESULTAT-03, A-RESULTAT-06, [Fachmodell](fachmodell.md) |

## Vor Lizenzanträgen (01.04.2028)

| ID | Frage | An wen | Wozu |
|----|-------|--------|------|
| K-34 | Ist das Storno einer Lizenz dasselbe wie die Sistierung bei Swiss Tennis (Frist Ende Februar)? Welcher Stichtag gilt für die Liste der Anträge? Offen seit 04.11.2026: Die Website nennt für die Sistierung Ende Februar, das Juniorenreglement verlangt die Abbestellung bei Junioren vor Jahresende ([Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)). Welche Frist gilt? | Lizenzverantwortlicher | A-LIZENZ-02, A-LIZENZ-03 |

## Nur falls eine Store-App kommt

| ID | Frage | An wen | Wozu |
|----|-------|--------|------|
| K-35 | Tritt der Verein als Herausgeber in den Stores auf? Wer darf für ihn bei Apple und Google unterschreiben, und wer beantragt die D-U-N-S-Nummer? Laut Statuten Art. 38 unterschreibt der Präsident zusammen mit einem weiteren Vorstandsmitglied ([Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)); offen bleibt, wer das Store-Konto führt. | Vorstand | N-APP-04, [ADR-001](adr/adr-001-web-app-zuerst.md), #10 |

## Später

| ID | Frage | An wen | Wozu |
|----|-------|--------|------|
| K-36 | Was gehört zu „Mitgliedschaft ändern“: Austritt, Wechsel der Mitgliederkategorie, anderes? | Vorstand | A-KONTO-04 |
| K-50 | Anmeldung zur Generalversammlung über MyTCO, frühestens ab der GV 2028 (die GV 2027 ist im Februar, dann sind die Mitglieder noch nicht in MyTCO; Projektleiter, 06.11.2026). In der Tabelle als Unterfragen mit Vorschlägen nach dem gebauten Stand: K-50.1 und K-50.2 beantwortet (siehe unten); offen K-50.3 Liste nur für Mitglieder- und MyTCO-Admins, Löschen ein Jahr nach dem Anlass; K-50.4 Anträge weiter schriftlich an den Präsidenten (Art. 30 der Statuten), keine Anträge oder Fragen über MyTCO. | Vorstand | A-ANLASS-01, #52, [Design GV-Anmeldung](superpowers/specs/2026-11-05-gv-anmeldung-design.md) |
| K-52 | Sollen Mitglieder in MyTCO auch untereinander schreiben können (z. B. Chat unter Mitgliedern, Reaktionen zu Resultaten)? Zu klären: Junioren, die bestehende WhatsApp-Gruppe, wer Beiträge entfernt. In die Fragen-Tabelle erst nach der Vorstandssitzung vom 16.11.2026 (Entscheid Projektleiter, 09.11.2026). | Vorstand | #71, #66 |
| K-53 | Interclub: Wer trägt pro Team die Spieler in MyTCO ein und schickt ihnen Mitteilungen, der Spielleiter oder der Lizenz-Admin? Die Teamliste pflegt jemand von Hand (Entscheid Projektleiter, 24.11.2026); der Projektleiter klärt es selbst ab, nicht über die Fragen-Tabelle. | Projektleiter (Spielleiter, Lizenzverantwortlicher) | #97 Runde 2, [Entwurf](superpowers/specs/2026-11-24-mitteilungen-gruppen-design.md) |
| K-39 | Soll der Spielplan des Finalwochenendes öffentlich, also ohne Login, sichtbar sein? Dann stehen Namen der Spieler auf einer öffentlichen Seite. | Vorstand, Ansprechperson Datenschutz | A-SPIELPLAN-08, #5, [Datenschutz](datenschutz.md) |

## Beantwortet

| ID | Frage | Antwort | Von, am | Folgen |
|----|-------|---------|---------|--------|
| K-15 | Wie gut muss MyTCO erreichbar sein? | Keine besonderen Anforderungen. Der TCO ist ein Hobbyverein, alle arbeiten ehrenamtlich; ist MyTCO einmal kurz nicht erreichbar, nimmt man das in Kauf. | Projektleiter, 30.10.2026 | N-BETRIEB-01; Server ohne SLA reicht ([ADR-003](adr/adr-003-hosting-infomaniak-vps.md)), #10 |
| K-16.2 | Wer trägt das Porto für die Briefe? | Der Verein | Projektleiter, 30.10.2026 | #9 |
| K-25.2 | Gibt es ein Nenngeld? | Nein | Projektleiter, 30.10.2026 | [Glossar](glossar.md) |
| K-25.3 | Soll MyTCO festhalten, wer das Nenngeld bezahlt hat? | Nein, es gibt keins | Projektleiter, 30.10.2026 | [Glossar](glossar.md) |
| K-31 | Dürfen Spieler die Kontaktdaten ihrer Gegner und Doppelpartner sehen, und braucht es dafür eine Einwilligung? | Ja, E-Mail und Telefon bis zum Ende der CM, ohne weitere Einwilligung | Projektleiter, 30.10.2026 | FR-19, [Datenschutz](datenschutz.md) |
| K-42 | Dürfen CM-Verantwortlicher und Lizenzverantwortlicher E-Mail und Telefon aller Mitglieder sehen? | Ja, von allen Mitgliedern. **Eingegrenzt (Projektleiter, 09.11.2026):** CM-Admin nur von den Spielern eines Turniers (aktive Anmeldung oder offene Partner-Anfrage) bis zum 1.1. nach dem Turnierjahr, Lizenz-Admin nur von Mitgliedern mit Lizenz oder Lizenzantrag | Projektleiter, 30.10.2026 | [Rollen und Rechte](rollen-und-rechte.md), [Datenschutz](datenschutz.md) |
| K-01 | Passt der Fahrplan mit den Etappen und Wunschterminen? | Ja, mit anderen Terminen: CM-Anmeldung offen ab Mitte April 2027, Auslosung Anfang Juni (genug Zeit vor den Sommerferien), Lizenzanträge ab Saisonstart 2028 (ca. April), damit der Ablauf über die Saison gleich bleibt | Hauptansprechperson im Vorstand, 03.11.2026 | [Roadmap](roadmap.md): CM-Anmeldung 15.04.2027, CM-Betrieb 01.06.2027, Lizenzanträge 01.04.2028 |
| K-02.1 | Erste Version: Mitglieder einmal erfassen, Brief mit QR-Code und Code, kein Passwort, danach eingeloggt bleiben. Passt das? | Anders: QR-Code und ein Brief sind gut, beim ersten Login soll man aber ein Passwort setzen, damit man auch vom PC hineinkommt und das Handy ohne Probleme wechseln kann | Hauptansprechperson im Vorstand, 03.11.2026 | Kein Passwort ([ADR-004](adr/adr-004-login-einmal-code.md)): PC und neues Handy gehen per Mail-Code (A-LOGIN-10). Dazu freiwillig ein Passkey für bequemeres Login, vorgezogen auf *Mitglieder-Login* (A-LOGIN-07; Projektleiter, 03.11.2026) |
| K-04.1 | Auf wen laufen die Konten für MyTCO (Server, E-Mail-Versand, Programmcode)? | Auf eine Vereinsadresse @tcolten.ch; der Vorstand lässt sie einrichten und schickt dem Projektleiter die Zugangsdaten | Hauptansprechperson im Vorstand, 03.11.2026 | [CI/CD und Release](ci-cd-und-release.md), [Sicherheitskonzept](sicherheitskonzept.md#restrisiken), #10 |
| K-04.2 | Wer erhält einen zweiten Zugang zu diesen Konten? | Ein anderes Vorstandsmitglied: vorerst die Hauptansprechperson, später eventuell ein weiteres | Hauptansprechperson im Vorstand, 03.11.2026 | #10 |
| K-04.3 | Gibt es eine Vereinsadresse @tcolten.ch für die Konten? | Kann angelegt werden, z. B. `mytco@tcolten.ch` | Hauptansprechperson im Vorstand, 03.11.2026 | #10 |
| K-05 | Wer betreut MyTCO mit oder übernimmt, falls der Projektleiter ausfällt? | Vorerst niemand. Im Notfall übernimmt die Hauptansprechperson übergangsweise und sucht eine Nachfolge | Hauptansprechperson im Vorstand, 03.11.2026 | [ADR-003](adr/adr-003-hosting-infomaniak-vps.md) (Reevaluations-Trigger 1), #10 |
| K-06.3 | Hat tcolten.ch schon eine Datenschutzerklärung, an die MyTCO anschliesst? | Nein, weder Seite noch Link, nur ein Impressum (selbst geprüft am 04.11. und 06.11.2026, [Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)) | Projektleiter, 06.11.2026 | Die Datenschutzerklärung von MyTCO steht für sich, ohne Verweis auf eine des Vereins |
| K-06.2 | Wer gibt die Datenschutzerklärung von MyTCO frei? | Der Gesamtvorstand | Hauptansprechperson im Vorstand, 03.11.2026 | [Datenschutzerklärung](datenschutzerklaerung.md) |
| K-07 | Nur Name, Postadresse, E-Mail, Telefon, Geschlecht, Jahrgang, freiwillig Lizenznummer und Klassierung speichern? | Ja, genau diese. Nachtrag 05.12.2026: dazu das Geburtsdatum aus Fairgate (Entscheid Projektleiter, #46; [Datenschutz](datenschutz.md#welche-daten)) | Hauptansprechperson im Vorstand, 03.11.2026 | [Datenschutz](datenschutz.md#welche-daten) |
| K-12.1 | Admin-Bereich höchstens einmal pro Tag mit frischem Mail-Code bestätigen, auch für CM- und Lizenzverantwortliche? | Ja, passt; die günstigste Variante wählen | Hauptansprechperson im Vorstand, 03.11.2026 | SI-08, RR-09 |
| K-16.3 | Neuer Code per E-Mail nach langer Pause oder mit neuem Handy? | Anders: siehe K-02.1 (Passwort). Dazu die Frage, ob es nicht gefährlich ist, wenn das Postfach gehackt wird | Hauptansprechperson im Vorstand, 03.11.2026 | Mail-Code bleibt (A-LOGIN-10). Gegen ein gehacktes Postfach helfen weder ein Passwort noch der freiwillige Passkey, solange sich das Konto per Mail zurückholen lässt; bewusst angenommenes Restrisiko. [Sicherheitskonzept](sicherheitskonzept.md#restrisiken) |
| K-17.1 | Wie kommen die Mitglieder zum Start in MyTCO, und wie werden Ein- und Austritte nachgeführt? | Beides: zum Start erfasst der Projektleiter, danach liest die Mitgliederverwaltung die Liste ein. Anregung: Ausgetretene inaktiv setzen statt löschen | Hauptansprechperson im Vorstand, 03.11.2026 | A-MITGLIED-07 neu (hängt an K-45); Anregung in K-38 |
| K-17.2 | Wie viele Mitglieder hat der Verein etwa? | 300 bis 500 | Hauptansprechperson im Vorstand, 03.11.2026 | [Kosten](kosten.md#szenarien) |
| K-18.1 | Vier Rollen, mehrere pro Person, der Admin vertritt die anderen. Passt das? | Ja; später eventuell weitere Rollen (z. B. Juniorenverantwortliche) | Hauptansprechperson im Vorstand, 03.11.2026 | [Rollen und Rechte](rollen-und-rechte.md) |
| K-18.3 | Wie viele Admins soll es geben? | Zwei | Hauptansprechperson im Vorstand, 03.11.2026 | [Rollen und Rechte](rollen-und-rechte.md) |
| K-40.2 | Reicht für die Alterskategorien der CM der Jahrgang? | Ja (Reglemente Swiss Tennis) | Hauptansprechperson im Vorstand, 03.11.2026 | [Datenschutz](datenschutz.md#welche-daten), [Fachmodell](fachmodell.md) |
| K-46 | Spielen Junioren schon an der CM 2027 mit, und wer meldet sie an? | Ja, sie melden sich selbst an. Junioren sind Mitglieder und erhalten ein Login; ob sie oder die Eltern es führen, bleibt offen. Der CM-Verantwortliche soll ein Mitglied auch selbst einer Kategorie zuteilen können | Hauptansprechperson im Vorstand, 03.11.2026 | Konten für Junioren bis zur CM-Anmeldung ([Datenschutz](datenschutz.md#junioren), [Fachmodell](fachmodell.md)); Anmeldung durch den CM-Verantwortlichen ist A-ANMELDUNG-06; Kontoführung bleibt bei K-08 |
| K-14 | Wer überträgt Ein- und Austritte und Adressänderungen zwischen Fairgate und MyTCO? | Aufgegangen in K-17.1 (Ein- und Austritte liest die Mitgliederverwaltung ein) und K-19.2 (Adressänderungen); gemeinsame Familienadressen löst der Vorschlag K-08 (Elternteil führt das Kind, bis es eine eigene Adresse hat) | Projektleiter, 03.11.2026 | A-MITGLIED-07 |
| K-20.1 | Stellt der Verein eine Testgruppe von 5–10 Mitgliedern, die Brief, Login und Installation vor dem Start ausprobiert? | Der Projektleiter stellt sie selbst zusammen, eine Handvoll hat zugesagt; der Vorstand kann mitmachen | Projektleiter, 04.11.2026 | [Testgruppe](testgruppe.md), Etappe *Pilot* ([Roadmap](roadmap.md)) |
| K-18.4 | Vier Admin-Rollen (MyTCO-, Mitglieder-, CM-, Lizenz-Admin), einzeln vergeben, ohne stille Stellvertretung; wer übernimmt sie zum Start? (K-18.2 geht darin auf) | Ja, wie vorgeschlagen: MyTCO-Admin Projektleiter und Hauptansprechperson, Mitglieder-Admin die Mitgliederverwaltung (eventuell auch die Aktuarin), CM-Admin CM-Leitung und Projektleiter, Lizenz-Admin der Lizenzverantwortliche | Hauptansprechperson im Vorstand, 11.11.2026 | [Rollen und Rechte](rollen-und-rechte.md), [Datenschutz](datenschutz.md), [#43](https://github.com/konstantinniedermann/tco-app/issues/43) |
| K-44 | Liegt der Programmcode der Website auf einer Plattform, und kann der Projektleiter Lesezugang erhalten? | Ja, in einem privaten Repository auf GitLab; Lesezugang richtet der Website-Betreuer ein. Der Projektleiter hat am 12.11.2026 ein GitLab-Konto angelegt und den Benutzernamen über die Hauptansprechperson weitergegeben; seit dem 25.11.2026 hat er Lesezugang zu Code und Projektangaben, nicht zu den Einstellungen der Auslieferung. Damit sind K-48.2 und Teile von K-48 beantwortet ([Recherche Programmcode](recherche/2026-11-25-tcolten-website-code.md)) | Website-Betreuer, 11.11.2026; Projektleiter, 25.11.2026 | N-DESIGN-01, #13, K-48 |
| K-48.2 | Womit ist die Website gebaut, und was braucht sie zum Laufen? | Eigene Programmierung: PHP-Seiten mit einer PHP-Schnittstelle, Datenbank MySQL oder MariaDB, Admin-Bereich und Bestell-Anwendung in Angular. Sie braucht ein Webhosting mit PHP, Datenbank und Apache; Infomaniak bietet das. Ausgeliefert wird über GitLab per FTP ([Recherche Programmcode](recherche/2026-11-25-tcolten-website-code.md)) | Projektleiter, 25.11.2026 (aus dem Code, K-44) | K-48, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md) |
| K-13.1 | Darf MyTCO Logo, Farben und Schriften von tcolten.ch verwenden, und wer liefert die Dateien? | Ja. Die Dateien liegen im Code der Website; das Wappen in MyTCO ist schon dieselbe Zeichnung, das helle Grün derselbe Wert | Projektleiter, 25.11.2026 | N-DESIGN-01, [UI-Leitbild](ui-leitbild.md#herkunft-und-annahmen), [Recherche Programmcode](recherche/2026-11-25-tcolten-website-code.md) |
| K-13.2 | Vorschlag: MyTCO sieht aus wie die Demo (Wappen als App-Symbol, eigenes Grün, Sandplatz-Rot für die Haupttaste, Systemschrift). Passt das? | Ja, MyTCO bleibt wie in der Demo. Das Anforderungsdokument verlangt ein abgeändertes Farbkonzept, die Kontraste sind gemessen | Projektleiter, 25.11.2026 | N-DESIGN-01, #13, [UI-Leitbild](ui-leitbild.md#herkunft-und-annahmen) |
| K-03.1 | Wie viel darf MyTCO pro Jahr höchstens kosten? | Bis CHF 500 pro Jahr. Laut Vorstandssitzung sind die Beträge aus der Kostenschätzung klein genug; auch die teuerste Variante ist bewilligt | Hauptansprechperson im Vorstand, 17.11.2026 | N-KOSTEN-01, [Kosten](kosten.md). Ins Budget der Generalversammlung (Statuten Art. 39, [Recherche tcolten.ch](recherche/2026-11-04-tcolten-website.md)) kommen die laufenden Kosten frühestens an der ordentlichen GV im Februar/März 2027; bis dahin sind die Kosten geklärt (Projektleiter, 18.11.2026) |
| K-03.2 | Wer gibt einzelne Ausgaben für MyTCO frei? | Der Gesamtvorstand; die Anfrage geht über die Hauptansprechperson | Hauptansprechperson im Vorstand, 17.11.2026 | [Kosten](kosten.md) |
| K-03.3 | Wie bezahlt der Verein Online-Dienste? | Im ersten Jahr bis zur Einrichtung zahlt der Projektleiter, der Verein erstattet; alle Belege an die Hauptansprechperson. Danach bespricht der Projektleiter mit der Finanzverantwortlichen einen anderen Weg | Hauptansprechperson im Vorstand, 17.11.2026; vom Projektleiter bestätigt, 18.11.2026 | [Kosten](kosten.md), [Betrieb und Übergabe](betrieb-und-uebergabe.md) |
| K-09.7 | Gibt es mit Metanet einen Vertrag zur Auftragsbearbeitung, der auch die Postfächer von tcolten.ch abdeckt? | Nein, laut Präsident gibt es mit Metanet keinen Vertrag und keine Verpflichtungen | Hauptansprechperson im Vorstand, 17.11.2026 | Entscheid Projektleiter: MyTCO versendet nicht über ein Postfach bei Metanet (DS-02, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md)); nach dem Umzug (K-48) liegen die Postfächer bei Infomaniak |
| K-10.1 | Darf MyTCO unter `my.tcolten.ch` laufen, dazu eine Test-Version unter `test.my.tcolten.ch`? | Ja | Hauptansprechperson im Vorstand, 17.11.2026 | A-LOGIN-04, [ADR-003](adr/adr-003-hosting-infomaniak-vps.md), [CI/CD und Release](ci-cd-und-release.md); wer die Einträge setzt, fragt K-10 |
| K-11.1 | Darf MyTCO E-Mails von einer Adresse @tcolten.ch senden? | Ja, am besten von `mytco@tcolten.ch`, eingerichtet nach dem Umzug der Website (K-48) | Hauptansprechperson im Vorstand, 17.11.2026 | Dieselbe Adresse wie für die Konten (K-04.3); Absender auch beim Versand über Scaleway, dafür braucht es die DNS-Einträge (K-11) |
| K-12.2 | Hat der Verein weitere Vorgaben zur Sicherheit? | Nein | Hauptansprechperson im Vorstand, 17.11.2026 | [Sicherheitskonzept](sicherheitskonzept.md) bleibt, wie es ist |
| K-30 | Stimmt die Zuordnung von Personen zu Aufgaben auf dem Blatt *Wer ist wer*? | Ja. Anfragen an den Präsidenten gehen über die Hauptansprechperson | Hauptansprechperson im Vorstand, 17.11.2026 | Fragen an den Präsidenten über die Hauptansprechperson |
| K-50.1 | Wie melden sich Mitglieder heute zur GV an oder ab, und wer führt die Liste? | Per Mail oder Telefon an den Präsidenten, er führt die Liste. **Entscheid Projektleiter:** Der Präsident erhält die Rolle Mitglieder-Admin und sieht so die Anmeldungen in MyTCO (mit allen Rechten dieser Rolle) | Präsidium, Entscheid Projektleiter, 06.12.2026 | [Rollen und Rechte](rollen-und-rechte.md), [Datenschutz](datenschutz.md), #52 |
| K-50.2 | Passt der Ablauf wie in der Demo (Mitglieder-Admin erfasst die GV mit Anmeldeschluss, Mitglieder melden sich mit zwei Tipps an oder ab, Kalender)? | Ja, mit weiteren Angaben: Anmeldung zum Essen danach gleich mit. **Entscheid Projektleiter:** pro Anlass «Mit Essen danach»; wer zusagt, sagt Essen ja/nein. Keine Begleitperson | Präsidium, Entscheid Projektleiter, 06.12.2026 | FR-61, [Design Essen](superpowers/specs/2026-12-06-anlass-essen-design.md), #52 |
