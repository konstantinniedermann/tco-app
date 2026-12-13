[← Übersicht](index.md)

# Roadmap

Etappen von MyTCO mit Termin und Umfang. Jede Etappe ist ein GitHub-Milestone; die
einzelnen Aufgaben stehen als Issues darin.

**Grundlage:** Zielsetzung vom 29.10.2026, gestützt auf das Anforderungsdokument v1.2
([`anforderungen/`](anforderungen/README.md)).

**Grundsatz:** MyTCO wird vorerst eigenständig aufgebaut — ohne Anbindung an Fairgate
und ohne Einbindung in tcolten.ch. Mitglieder pflegt der Mitglieder-Admin in MyTCO, von Hand oder per
Datei aus Fairgate (A-MITGLIED-07); warum: [ADR-006](adr/adr-006-eigenstaendig-ohne-fairgate.md).

## Etappen

| Milestone | Fällig | Umfang |
|-----------|--------|--------|
| **Fundament** | 26.11.2026 | Anforderungen mit IDs, Glossar, Fachmodell, Rollen und Rechte, Datenschutz- und Sicherheitskonzept, Technik-ADRs, Kosten, Betrieb und Übergabe, Test- und Release-Konzept, arc42, UI-Leitbild. Danach das leere Code-Gerüst mit CI |
| **Pilot** | — (sobald bereit) | Server und Test in Betrieb, Login per Einmal-Code, freiwilliger Passkey, Hilfe beim Start (Hilfe-Seite, Anleitung zum Startbildschirm), Brief-Code und Brief als PDF aus der Mitgliederverwaltung ([#43](https://github.com/konstantinniedermann/tco-app/issues/43), Etappe 2a gebaut, Druck aus Safari vor dem Release prüfen). Eine [Testgruppe](testgruppe.md) hat die ganze App vom 5. bis 11.12.2026 in einem Probelauf auf Test durchgespielt ([Auswertung](testgruppe.md#auswertung)) und testet dort weiter, was neu dazukommt. Was nur auf Live prüfbar ist, steht in der Checkliste vor 1.0.0 |
| **Mitglieder-Login** | 28.02.2027 | Version 1.0.0 für alle Mitglieder: Befunde aus dem Pilot eingearbeitet, Mitgliederverwaltung für Mitglieder-Admins fertig (Mitglieder von Hand anlegen oder als CSV-Datei einlesen – Einlesen gebaut, #43 Etappe 2b –, bearbeiten, Austritt), Briefversand mit Einmal-Code an alle. Was im Pilot schon läuft: Login ohne Passwort per Einmal-Code, danach eingeloggt bleiben; neuer Code per E-Mail ([#29](https://github.com/konstantinniedermann/tco-app/issues/29)); freiwillig ein Passkey (A-LOGIN-07); beim ersten Login prüft und bestätigt jedes Mitglied seine Angaben (FR-02) |
| **CM-Anmeldung** | 15.04.2027 | Anmeldung zur Clubmeisterschaft ist offen, auch für Junioren (K-46) |
| **CM-Betrieb** | 01.06.2027 | Datenaustausch mit Swiss Tennis in beide Richtungen, Spieler melden ihre Resultate selbst |
| **Interclub** | Saisonstart Interclub, Anfang Mai 2027 | Mitglieder sehen die Interclub-Resultate der TCO-Teams aus Swiss Tennis (Endstände, Spielplan, Tabelle, Einzelpartien); die App holt sie auf Test und Live selbst, in Spielwochen stündlich, und Mitglieder folgen Teams mit Push nach jedem neuen Endstand ([#81](https://github.com/konstantinniedermann/tco-app/issues/81), [ADR-011](adr/adr-011-interclub-schnittstelle-swiss-tennis.md)) |
| **Lizenzanträge** | 01.04.2028 | Mitglieder beantragen eine Lizenz oder deren Storno. Der Lizenzverantwortliche sieht zu einem Stichtag die Liste der Anträge, exportiert sie und trägt sie von Hand bei Swiss Tennis ein |
| **TCO Fantasy** | — (Saison 2027 oder 2028, Entscheid Projektleiter) | Fantasy-Spiel zum Interclub in einem eigenen Bereich: Mitglieder wählen pro Runde Spieler aus 6 TCO-Teams (je Prio 1 und 2, ein Captain); die App rechnet die Punkte aus den Interclub-Resultaten, mit Ranglisten und Push ([Entwurf](superpowers/specs/2026-12-06-tco-fantasy-interclub-design.md)) |
| **Backlog / Optional** | — | Alles ohne festen Termin |

**Termine:** Der Vorstand hat den Fahrplan am 03.11.2026 bestätigt (die Etappe *Pilot* kam
am 04.11.2026 als Vorstufe von *Mitglieder-Login* dazu), mit anderen Terminen
(K-01): Die CM-Anmeldung öffnet Mitte April, die Auslosung ist Anfang Juni, damit vor den
Sommerferien genug Zeit bleibt. *CM-Betrieb* muss deshalb bis zur Auslosung stehen. Die
Lizenzanträge beginnen mit dem Saisonstart 2028, damit der Ablauf über die Saison gleich
bleibt. Zwischen *Mitglieder-Login* und *CM-Anmeldung* liegen damit nur sechs Wochen.
Den genauen Anmeldeschluss klärt K-24.

## Vorerst nicht dabei

Aus dem Anforderungsdokument v1.2, bewusst später: Login-Feld auf tcolten.ch,
Newsfeed, Benachrichtigungen per SMS oder WhatsApp, Zwei-Faktor-Login, allgemeine Anlässe,
Lizenzliste als PDF mit Vorjahresvergleich, Planer für das Finalwochenende,
Anbindung an Fairgate, App in den Stores (N-APP-04; MyTCO startet als Web-App, siehe
[ADR-001](adr/adr-001-web-app-zuerst.md)).
Den Newsfeed automatisch aus der WhatsApp-Gruppe zu füllen, ist nicht machbar
([A-NEWSFEED-02](anforderungen/anforderungen.md#newsfeed)).
