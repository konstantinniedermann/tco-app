[← Übersicht](index.md)

# Betrieb und Übergabe

Wem die Konten von MyTCO gehören, wo die Geheimnisse liegen, wie Sicherung und Überwachung
gedacht sind und wie der Projektleiter MyTCO an eine Nachfolge übergibt. Geschrieben für eine
**geplante Übergabe** an jemanden, der wie der Projektleiter mit Claude Code arbeitet: Die
Arbeitsweise steckt zum grössten Teil im Repo (`CLAUDE.md`, `.claude/`, `make help`); was nur
auf dem Rechner des Projektleiters liegt, nennt Schritt 1 der Checkliste. Hier steht, was nicht
im Code steht. Die Befehle auf dem Server stehen in [`betrieb/README.md`](../betrieb/README.md),
Auslieferung und Geheimnisse im Einzelnen in [CI/CD und Release](ci-cd-und-release.md).

Personen sind mit ihrer Rolle genannt. Wer die Rollen heute innehat, steht in der
Fragen-Tabelle (Blatt *Wer ist wer*), nicht im Repo.

## Konten

Ziel für die Konten des Betriebs ist die Vereinsadresse (z. B. `mytco@tcolten.ch`); den
zweiten Zugang erhält die Hauptansprechperson im Vorstand (K-04.1 bis K-04.3). **Abweichend
von K-04.1** bleibt der Programmcode (GitHub) bis zu einer Übergabe auf dem Privatkonto des
Projektleiters (Entscheid des Projektleiters, 04.11.2026). Alle Konten für Betrieb und Code
haben Zwei-Faktor-Login (SI-15). Store-Konten und Signierschlüssel gibt es erst mit einer
Store-App ([ADR-001](adr/adr-001-web-app-zuerst.md), K-22).

| Konto | Wofür | Eigentümer heute | Ziel | Zweiter Zugang | Wiederherstellung |
|-------|-------|------------------|------|----------------|-------------------|
| GitHub | Code, Issues, CI, Container-Ablage (`ghcr.io`), Geheimnisse der Auslieferung | Privatkonto des Projektleiters | bleibt dort bis zur Übergabe, dann Transfer an die Nachfolge (Checkliste unten) | Hauptansprechperson als Mitarbeitende mit Schreibrecht, nutzt es nur zum Lesen ([CI/CD und Release](ci-cd-und-release.md#schutz-des-auslieferungswegs)); verwalten kann nur der Projektleiter | Wiederherstellungscodes für den Zwei-Faktor-Login im Tresor (K-49) |
| Infomaniak | Server (VPS), Sicherungsablage (Object Storage) | eigene Organisation «TC Olten – MyTCO», bestellt am 18.11.2026 mit [#39](https://github.com/konstantinniedermann/tco-app/issues/39), vorerst auf den Projektleiter ([ADR-003](adr/adr-003-hosting-infomaniak-vps.md)) | Vereinsadresse (Umzug siehe unten) | Hauptansprechperson als Benutzer im Konto | über die Vereinsadresse und die Wiederherstellungscodes im Tresor; Zugriff auf den Server ohne SSH über die VNC-Konsole im Infomaniak-Manager (Schnellaktionen; Anmeldung als Admin-Benutzer mit Passwort, von Hand getippt, US-Tastenbelegung; belegt 18.11.2026), sonst Rescue-Modus |
| Mailversand | Code-Mails und Benachrichtigungen | für Live noch keines; Test versendet für die [Testgruppe](testgruppe.md#ständige-testgruppe) über eine Gratis-Adresse bei Infomaniak (my kSuite), angelegt vom Projektleiter, Zugang in seinem Passwortmanager; sie wird mit der Testgruppe aufgelöst. Anbieter für Live hängt an K-11.2 (Scaleway oder nach dem Website-Umzug ein Postfach bei Infomaniak) | Vereinsadresse | Hauptansprechperson | über die Vereinsadresse |
| Vereinsadresse `mytco@tcolten.ch` | Anmeldung bei allen Konten, Empfänger der Überwachung | noch nicht eingerichtet; der Vorstand lässt sie nach dem Umzug der Website anlegen (K-04.3, K-11) | Postfach bei Infomaniak nach dem Umzug (K-48) | Hauptansprechperson | über die Person, die nach dem Umzug die Postfächer verwaltet (hängt an K-48.1) |
| Metanet | Website, DNS-Einträge und Postfächer von `tcolten.ch` | Verein, betreut vom Website-Betreuer | Umzug zu Infomaniak bewilligt (K-48) | — | über den Verein |
| hosttech | Registrierung der Domain `tcolten.ch` | Inhaber unbekannt (K-48) | Verein | — | über den Inhaber |
| Google Drive | Fragen-Tabelle an den Verein | Privatkonto des Projektleiters | bleibt; bei der Übergabe Besitz an die Nachfolge übertragen | — | über das Google-Konto des Projektleiters |
| Überwachung | Prüfung von aussen und Wächter für die Sicherung | kommt mit [#39](https://github.com/konstantinniedermann/tco-app/issues/39) | Vereinsadresse | Hauptansprechperson | über die Vereinsadresse |

**Umzug auf den Verein ohne Neuaufbau:** Server und Object Storage liegen in einer eigenen
Organisation, getrennt von privaten Produkten des Projektleiters. Zwei Wege:

1. **Organisation übergeben:** Die Vereinsadresse wird Benutzerin und Administratorin der
   Organisation, Zahlungsweg und Rechnungsadresse wechseln, der Projektleiter tritt aus.
2. **Produkte übertragen:** an die Organisation des Vereins, die mit dem Umzug der Website (K-48)
   entsteht. Ein Admin der abgebenden Organisation startet den Transfer, einer der empfangenden
   bestätigt; ohne Unterbruch, Rechnungen bleiben zurück, Benutzer und Gruppen ziehen nicht mit
   (B: [Infomaniak-FAQ](https://www.infomaniak.com/en/support/faq/2024/transferring-a-product-from-one-organization-to-another),
   «fast alle Produkte»; VPS Lite und Object Storage nennt die Seite nicht, V).

Lässt sich der Server nicht übertragen, kommt der Umzug zum Vertragsende: neuer Server auf den
Verein, `betrieb/server/einrichten.sh`, Daten aus der Sicherung (ca. ein halber Tag, S).

**Restrisiko plötzlicher Ausfall:** Bis K-49 beantwortet ist und die Konten auf der
Vereinsadresse laufen, hängt alles am Projektleiter. Fällt er plötzlich aus, läuft MyTCO
weiter, aber niemand kann das Repo übertragen, die Geheimnisse der Auslieferung ändern oder
den Server verwalten; die Hauptansprechperson kann nur ins Repo schreiben. Im Notfall
übernimmt sie übergangsweise (K-05). Seit das Repo öffentlich ist, deckt es die
Nachfolger-Einstellung des GitHub-Kontos ab (B: [GitHub Deceased User Policy](https://docs.github.com/en/site-policy/other-site-policies/github-deceased-user-policy),
Beispiel «transfer public repositories»); ob ein Nachfolger eingetragen ist, prüft der
Projektleiter. Geheimnisse und Server deckt sie nicht ab.

## Geheimnisse

Welche Geheimnisse es gibt und wo sie wirken, steht in
[CI/CD und Release](ci-cd-und-release.md#geheimnisse). Für die Übergabe zählt, ob sie sich
ersetzen lassen:

| Geheimnis | Verloren heisst | Ausserhalb des Servers aufbewahren |
|-----------|-----------------|-----------------------------------|
| Passwort der Sicherung (`RESTIC_PASSWORD`) und Zugang zur Sicherungsablage | alle Sicherungen sind wertlos | **ja, zwingend** |
| Wiederherstellungscodes der Konten | Konto bei Verlust des zweiten Faktors gesperrt | **ja, zwingend** |
| Zugangsdaten der Konten | Wiederherstellung über die Vereinsadresse | ja |
| Schlüssel für die Codes (`MYTCO_CODE_SCHLUESSEL`) | neu setzen; alle offenen Codes werden ungültig, auch die in verschickten Briefen | ja |
| VAPID-Schlüsselpaar für Push (`MYTCO_VAPID_OEFFENTLICH`, `MYTCO_VAPID_PRIVAT`) | neu erzeugen und eintragen, danach auf dieser Umgebung `DELETE FROM push_abo;`; alle Push-Anmeldungen werden ungültig, die Mitglieder schalten Push neu ein (der Hinweis auf der Startseite erscheint wieder) | nein |
| Datenbank-Passwort, Test-Passwort, SSH-Schlüssel der CI und des Projektleiters | neu erzeugen und eintragen | nein |

**Wo:** hängt an K-49. Annahme K-49: bis zur Antwort im Passwortmanager des Projektleiters.

## Sicherung

Technik und Befehle: [CI/CD und Release](ci-cd-und-release.md#auslieferung) (Absatz *Sicherung und Probe*).

- Verschlüsselt mit restic, bevor die Daten den Server verlassen; das Passwort liegt nicht nur auf dem Server (siehe oben).
- Jede Nacht und vor jeder Auslieferung auf Live; aufbewahrt 30 Tage.
- Jede nächtliche Sicherung wird gleich danach in eine Wegwerf-Datenbank eingespielt und mit
  der Zählung verglichen (Probe). Eine Sicherung gilt erst als gelungen, wenn die Probe gelingt.
- Ablage nur in der Schweiz ([ADR-003](adr/adr-003-hosting-infomaniak-vps.md); der Datenschutz
  liesse auch EU/EWR zu, DS-01).
- **Ablage:** Infomaniak Object Storage, festgelegt vom Projektleiter am 18.11.2026 (ADR-003).
  S3-kompatibel, Daten in der Schweiz, nach Verbrauch: CHF 0.000016 pro GB und Stunde, ca.
  CHF 0.14 pro GB und Jahr (B: [Produktseite](https://www.infomaniak.com/en/hosting/public-cloud/object-storage),
  18.11.2026; [Kosten](kosten.md)). Restrisiko: Server und Sicherungen hängen am selben Konto.

## Überwachung

Grundsätze; das Werkzeug wird mit [#39](https://github.com/konstantinniedermann/tco-app/issues/39) gewählt.

1. **Von aussen das Ergebnis prüfen:** Ein Dienst ausserhalb des Servers fragt regelmässig
   `/api/status` ab. «ok» heisst: App erreichbar, Datenbank antwortet. Das ist, was Mitglieder
   erleben, nicht ein Zwischenschritt wie «Container läuft».
2. **Ausbleiben melden:** Nach jeder gelungenen Probe meldet sich der Server bei einem Wächter.
   Bleibt die Meldung länger als 25 Stunden aus, kommt eine Mail. So fällt auch eine Sicherung
   auf, die gar nicht erst startet.
3. **An die Vereinsadresse:** Meldungen gehen an die Vereinsadresse, damit sie bei einer
   Übergabe mitwandern.
4. **Löschlauf:** Der Zeitgeber der App löscht täglich nach den Fristen
   ([ADR-008](adr/adr-008-zeitgeber-in-der-app.md)). Ein Fehlschlag steht nur als «Löschlauf
   fehlgeschlagen» im Log des App-Containers (`src/lib/server/zeitgeber.ts`); die Überwachung
   meldet ihn noch nicht.
5. **Interclub-Abruf:** Der Zeitgeber holt die Interclub-Daten selbst (#81, nur mit
   `IC_ABRUF=an`). Ein frisch aufgesetztes Test holt die laufende Saison beim ersten Schlag und die
   älteren Saisons ab 2021 nach, eine Saison und einen Wettbewerb pro Tag, also gut zehn Tage bis
   alles da ist. Ob er läuft, zeigt während der Saison «Stand: …» oben auf der Seite
   *Interclub*, sonst der letzte Versuch der laufenden Saison in der Tabelle `ic_abruf`. Fehlschläge stehen
   nur mit festem Text im Log («Interclub-Abruf gestört» u. ä.). Nach jedem Abruf schickt derselbe
   Takt den Push an die Mitglieder, die einem Team folgen; scheitert das, steht «Interclub-Melden
   fehlgeschlagen» im Log.

## Übergabe-Checkliste

Für eine geplante Übergabe vom Projektleiter an eine Nachfolge. Der Vorstand bestimmt die
Nachfolge (K-05).

1. **Arbeitsumgebung:** Die Nachfolge installiert Claude Code, klont das Repo und startet mit
   `make help`, [`README.md`](../README.md) und dieser Datei. Im Repo liegen die
   Projekt-`CLAUDE.md`, der Skill `tco-branching`, die Hooks der Versionsverwaltung
   (`.githooks/`), der Eintrag für den Svelte-MCP-Server (`.mcp.json`) und ein Claude-Hook
   (`.claude/settings.json`, `.claude/hooks/`), der nach Änderungen an Seiten der Verwaltung
   daran erinnert, die Seiteninfo zu prüfen; er braucht `jq` und schweigt ohne. Nur auf dem Rechner
   des Projektleiters (unter `~/.claude/` bzw. eine Ebene über dem Repo) liegen und gehen sonst
   verloren: die übergeordnete `CLAUDE.md` (Workflow, Dependencies, Commit-Konvention, Umgang
   mit Befunden), die Skills `session-start`, `session-wrap-up`, `beobachtungen-auswerten` und
   `doku-audit`, der Agent `merge-reviewer`, die Hooks `dep-guard` (blockt unbekannte Pakete) und
   `ps_hooks` (Lagebild und Schutz der Worktrees bei parallelen Sessions), das Plugin
   *superpowers* und die Memories mit den bekannten Fallen. Vor der Übergabe entscheiden, was davon ins Repo kommt.
2. **Tresor:** Die Nachfolge erhält Zugang zu den Geheimnissen (K-49).
3. **Infomaniak und Mailversand:** Die Nachfolge wird Benutzer in den Konten; der
   Projektleiter wird entfernt. Die Vereinsadresse bleibt Inhaberin.
4. **Server:** Die Nachfolge hinterlegt ihren eigenen SSH-Schlüssel; der Schlüssel des
   Projektleiters wird entfernt. Die beiden Schlüssel der CI werden immer neu erzeugt, auf dem
   Server und in GitHub eingetragen und die alten entfernt: Sie reichen bis root auf dem
   Server, und eine Kopie beim Projektleiter liesse ihn weiter ausliefern.
5. **GitHub-Transfer:** Das Repo geht an das Konto der Nachfolge (Settings → Transfer).
   - Alte Links leiten weiter; Issues, Labels und Milestones ziehen mit.
   - Die Rechte am bisherigen Code bleiben beim Projektleiter; die Nachfolge nutzt ihn unter der
     MIT-Lizenz ([ADR-014](adr/adr-014-lizenz-mit.md)). Für neuen Code der Nachfolge die Lizenz
     klären (Reevaluations-Trigger dort).
   - Die Container-Ablage heisst danach `ghcr.io/<neues-konto>/tco-app`. Alle Stellen mit dem
     alten Kontonamen anpassen (`git grep konstantinniedermann`), auch die `-R`-Angaben in den
     Skills und `MYTCO_REPO_STANDARD` in `betrieb/bin/lib.sh`. Dann `bin/lib.sh` und
     `bin/ausliefern-ssh` als root auf dem Server neu einspielen (von Hand eingerichtet, siehe
     [`betrieb/README.md`](../betrieb/README.md)), sonst holt der Türsteher weiter aus der alten
     Ablage. Erst danach neu bauen und auf Test ausliefern.
   - Ob Geheimnisse, Variablen und Container-Images beim Transfer mitkommen, beim Transfer
     prüfen und sonst neu eintragen (Vermutung: Images bleiben im alten Konto).
   - Mitarbeitende im Repo prüfen: Die Hauptansprechperson bleibt, der Projektleiter geht.
   - Sichtbarkeit und Regel «main schützen» prüfen: Wird das Repo privat (auf einem Konto ohne
     GitHub Pro), fallen der Schutz von `main` und die Gratisminuten weg
     ([CI/CD und Release](ci-cd-und-release.md#actions-minuten)).
6. **Geheimnisse wechseln, die nur der Projektleiter kannte:** neues Passwort für die
   Sicherung (restic kann einen Schlüssel hinzufügen und den alten entfernen), neues
   Test-Passwort. Den Schlüssel für die Codes nur wechseln, wenn keine Briefe mit offenen
   Codes unterwegs sind.
7. **Adressen umstellen:** Mail-Empfänger auf Test (`MAIL_NUR_AN`), Kontakt in der App
   (`MYTCO_KONTAKT`), falls er auf den Projektleiter lautet.
8. **Rollen in MyTCO:** Die Nachfolge erhält MyTCO-Admin; die übrigen Rollen des Projektleiters vergibt der
   Vorstand neu ([Rollen und Rechte](rollen-und-rechte.md)).
9. **Fragen-Tabelle:** Besitz im Google Drive an die Nachfolge übertragen.
10. **Abschluss:** Die Nachfolge liefert einmal selbst auf Test und Live aus, und die Probe der
    nächsten Nacht gelingt. Erst dann gibt der Projektleiter seine letzten Zugänge ab und
    bestätigt es dem Vorstand.

## Offen beim Verein

- K-49: Wo werden die Zugangsdaten aufbewahrt?
- K-04.1: Dem Vorstand mitteilen, dass der Programmcode abweichend von seiner Antwort bis zu
  einer Übergabe auf dem Privatkonto des Projektleiters bleibt.
- K-04.3: Die Vereinsadresse ist noch nicht eingerichtet; der Vorstand legt sie erst nach dem
  Umzug der Website an (K-11, K-48). Bis dahin laufen Konten und Überwachung auf den
  Projektleiter.
- K-48: Wer ist Inhaber der Domain bei hosttech?
- K-05: Eine Stellvertretung neben der Hauptansprechperson fehlt.
