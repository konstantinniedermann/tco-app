// TCO Fantasy: Am Stichtag einer Runde wird die geltende Aufstellung als eigene Zeile der Runde
// festgeschrieben (FR-59). Wer danach austritt oder gelöscht wird, behält so seine Punkte.
// War die Person am Stichtag nicht Mitglied, hält der Lauf «keine Aufstellung» als leere Zeile
// fest: Nach einem Wiedereintritt bleibt die Lücke so ohne Punkte.
// Keine HTTP-Kenntnis; Datenbank und Zeit kommen hinein.
import type { Db } from '../db/index.ts';
import { fantasyAufstellung, fantasyPlatz } from '../db/schema.ts';
import { ladeAufstellungenDerSaison, mitgliedAmStichtag, waehleGueltige } from './aufstellung.ts';
import { ladeFantasySaison, ladeRunden } from './runde.ts';

// Gibt die Zahl der neuen Zeilen zurück (Kopien und leere). Ein zweiter Lauf schreibt nichts mehr.
export async function schreibeFest(db: Db, jetzt: Date): Promise<number> {
	const saison = await ladeFantasySaison(db);
	if (saison === null) return 0;
	const runden = (await ladeRunden(db, saison)).filter((r) => r.stichtag <= jetzt);
	const teilnahmen = await ladeAufstellungenDerSaison(db, saison);

	let neu = 0;
	// Aufsteigend: Die Zeile der Runde n steht (auch im Speicher), wenn Runde n + 1 sie braucht.
	for (const runde of runden) {
		for (const t of teilnahmen) {
			if (t.zeilen.some((z) => z.runde === runde.nummer)) continue;
			const gueltig = waehleGueltige(t.zeilen, t.stand, runde);
			let zeile;
			if (gueltig) {
				if (gueltig.plaetze.length === 0) continue;
				zeile = { uebernommenAus: gueltig.runde, plaetze: gueltig.plaetze };
			} else if (!mitgliedAmStichtag(t.stand, runde.stichtag)) {
				zeile = { uebernommenAus: null, plaetze: [] };
			} else {
				continue;
			}
			const geschrieben = await db.transaction(async (tx) => {
				const [auf] = await tx
					.insert(fantasyAufstellung)
					.values({
						teilnahmeId: t.teilnahmeId,
						runde: runde.nummer,
						gespeichertAm: jetzt,
						uebernommenAus: zeile.uebernommenAus
					})
					.onConflictDoNothing()
					.returning({ id: fantasyAufstellung.id });
				if (!auf) return false;
				if (zeile.plaetze.length > 0)
					await tx
						.insert(fantasyPlatz)
						.values(zeile.plaetze.map((p) => ({ aufstellungId: auf.id, ...p })));
				return true;
			});
			if (!geschrieben) continue;
			neu++;
			t.zeilen.push({ runde: runde.nummer, ...zeile });
		}
	}
	return neu;
}
