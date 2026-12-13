# Dokumentation MyTCO

Was hier verlinkt ist, existiert; was noch fehlt, ist ein Issue im Milestone seiner Etappe
([Roadmap](roadmap.md)).

## Projekt

| Dokument | Inhalt |
|----------|--------|
| [Roadmap](roadmap.md) | Etappen mit Termin und Umfang |
| [Anforderungen](anforderungen/README.md) | Anforderungsdokument des Vereins, Zielsetzung, Änderungen |
| [Anforderungen mit IDs](anforderungen/anforderungen.md) | Jede Anforderung mit ID, Quelle, Etappe und Status |
| [Abklärungen beim Verein](abklaerungen.md) | Offene Fragen an Vorstand, Website-Betreuer, Hoster und Verantwortliche, nach Fälligkeit |
| [Kosten](kosten.md) | Laufende und einmalige Kosten mit Quelle, Szenarien nach Mitgliederzahl, jährliche Überprüfung |
| [Glossar](glossar.md) | Fachbegriffe von TCO und Swiss Tennis und wie MyTCO sie nennt |
| [Recherche Systemlandschaft](recherche/README.md) | Bestehende Systeme des Vereins, Kosten, kaufen oder bauen (Stand 29.10.2026) |
| [App-Varianten für den Vorstand](recherche/2026-10-29-app-varianten-vorstand.html) | Web-App oder Store-App: Kosten, Budget, offene Fragen an den Vorstand (Stand 29.10.2026) |
| [Präsentationen](praesentation/README.md) | Material für den Verein, u. a. das Launchvideo für die ao. GV (Stand 23.11.2026) |

## Architektur

| Dokument | Inhalt |
|----------|--------|
| [arc42](arc42.md) | Gesamtbild: Ziele, Kontext mit Nachbarsystemen, Bausteine von Oberfläche und Server, Verteilung auf den Server, Querschnittskonzepte, Risiken — mit Verweisen auf die Einzeldokumente |
| [ADR-Index](adr/adr-index.md) | Architektur-Entscheidungen mit Begründung |
| [Fachmodell](fachmodell.md) | Objekte, Beziehungen, Fachregeln `FR-NN` und Lebenszyklen bis zur Etappe *Lizenzanträge*; Grundlage für Datenbank und Code |
| [Datenschutzkonzept](datenschutz.md) | Was MyTCO mit Personendaten tut, nach nDSG; Vorgaben `DS-NN` für Technik und Hosting; Grundlage für jede neue Funktion |
| [Rollen und Rechte](rollen-und-rechte.md) | Rollen bis zur Etappe *Lizenzanträge*, Grundsätze `RR-NN` und Matrix, wer was sehen und ändern darf |
| [Datenschutzerklärung (Entwurf)](datenschutzerklaerung.md) | Text für die Mitglieder in der App und in den Login-Briefen |
| [CI/CD und Release](ci-cd-und-release.md) | Test- und Live-Umgebung, Ablauf bis live, Prüfungen in der CI und Hilfsbefehle, Versionen, alte App-Versionen, Actions-Minuten |
| [Betrieb und Übergabe](betrieb-und-uebergabe.md) | Konten und Eigentum, Geheimnisse, Grundsätze für Sicherung und Überwachung, Übergabe-Checkliste |
| [Sicherheitskonzept](sicherheitskonzept.md) | Bedrohungen und Massnahmen, Login mit Einmal-Code, Vorgaben `SI-NN`, Restrisiken |
| [Testkonzept](testkonzept.md) | Testebenen und Werkzeuge, Vertragstests der Schnittstellen, Hilfen der Tests, Abdeckung, Zuordnung Anforderung → Test, Testdaten, Checkliste vor dem Release |
| [Testgruppe](testgruppe.md) | Ständige Testgruppe auf Test; Probelauf vom Dezember 2026: Rollen, Kalender, Drehbuch, Einsatzliste, Chat-Texte, Formular, Auswertung |
| [Rollenbücher der Testgruppe](testgruppe-rollenbuecher.md) | Ein Rollenbuch pro Person für den Probelauf, nach Datum, zum Verschicken als PDF |
| [UI-Leitbild](ui-leitbild.md) | Corporate Design: Farben, Schrift, Bausteine, Navigation, Sprache, Barrierefreiheit `UI-NN`; Mockups |

## Arbeitsweise

| Dokument | Inhalt |
|----------|--------|
| [Issue-Konventionen](issue-konventionen.md) | Labels, Milestones, Definition of Done |
| [Context-Scopes](context-scopes.md) | Welche Pfade bei welcher Aufgabe relevant sind |
| [Beobachtungen](beobachtungen.md) | Posteingang für Befunde ausserhalb des Scopes |
| [Beobachtungen — Archiv](beobachtungen-archiv.md) | Ausgewertete Beobachtungen mit Ausgang, Einträge bis 18.11.2026 (abgeschlossen) |
| [Versionen](versionen.md) | Versionshistorie |
| [Refactoring-Analyse](refactoring-analyse.md) | Geschichte: Befunde, Plan und Entscheide des abgeschlossenen Refactorings (11. bis 15.11.2026) mit den Protokollen der Etappen, nicht nachgeführt und kein Lesestoff; was davon gilt, steht in `CLAUDE.md`, arc42, den ADRs und den Beobachtungen |
| [Specs und Pläne](superpowers/README.md) | Geschichte: Entwürfe und Umsetzungspläne früherer Vorgänge, nicht nachgeführt und nicht die geltende Beschreibung (`docs/superpowers/`) |
| [UI-Mockups](ui-mockups/) | HTML-Mockups zum UI-Leitbild (`docs/ui-mockups/`) |
