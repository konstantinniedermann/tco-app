[← ADR-Index](adr-index.md)

# ADR-014: MyTCO steht unter der MIT-Lizenz

**Status:** Entschieden · **Datum:** 2026-11-29 · **Issue:** —

## Kontext

Das Repo ist öffentlich ([ADR-010](adr-010-repo-oeffentlich.md)), hatte aber keine Lizenz. Ohne
Lizenz bleiben alle Rechte beim Autor: Der Verein oder eine Nachfolge hätten kein belegtes
Recht, den Code weiter zu nutzen ([Betrieb und Übergabe](../betrieb-und-uebergabe.md)). Dazu
übernimmt die Badibeach-App Bausteine aus MyTCO, zuerst als Kopie
([ADR-003 der bb-app](https://github.com/konstantinniedermann/bb-app/blob/dev/docs/adr/adr-003-verhaeltnis-zur-tco-app.md)).
Die Begründung und die geprüften Optionen stehen in
[ADR-007 der bb-app](https://github.com/konstantinniedermann/bb-app/blob/dev/docs/adr/adr-007-lizenz-mit.md),
die für beide Repos gilt.

## Optionen

| Option | Dafür | Dagegen |
|--------|-------|---------|
| A: keine Lizenz | Nichts zu tun | Nutzung durch Verein, Nachfolge und Badibeach-App rechtlich ungeklärt |
| B: MIT | Kurz und verbreitet; erlaubt alles ausser das Entfernen des Lizenzhinweises | Jeder darf den Code auch für Fremdes nutzen |
| C: GPL oder AGPL | Änderungen Dritter bleiben offen | Pflichten bei jeder Weitergabe, für einen Verein schwer zu überblicken |

## Entscheidung

**MyTCO steht unter der MIT-Lizenz (B), Rechteinhaber ist der Projektleiter als Person.
Das hat der Projektleiter am 29.11.2026 entschieden, gleich wie für die Badibeach-App.** MIT
gibt dem Verein und jeder Nachfolge alle Rechte, ohne dass Rechte abgetreten werden müssen; den
Verein als Rechteinhaber einzusetzen, bräuchte eine Abtretung und brächte unter MIT keinen
zusätzlichen Schutz.

## Konsequenzen

- `LICENSE.md` liegt im Wurzelordner. Die Endung `.md` lässt Hooks und CI die Datei als Doku
  behandeln; die Lizenz wird auch so erkannt. Der Name des Projektleiters dort ist eine benannte
  Ausnahme von der Regel, Personen aus dem Verein nur mit ihrer Rolle zu nennen (`CLAUDE.md`).
- Bei einer Übergabe bleiben die Rechte am bisherigen Code beim Projektleiter; die Nachfolge
  nutzt ihn unter MIT ([Betrieb und Übergabe](../betrieb-und-uebergabe.md), Schritt 5).
- Die Lizenz gilt für Code und eigene Doku, **nicht für Material des Vereins**: das Wappen des
  TCO und die App-Icons, die es zeigen (`static/`, Vorlage des Launch-Videos), und das
  Original-Anforderungsdokument unter `docs/anforderungen/`. Die Rechte daran liegen beim Verein;
  das README sagt das.
- Keine Kosten.

## Reevaluations-Trigger

- Jemand anderes als der Projektleiter trägt Code bei; dann ist zu klären, unter welcher Lizenz.
