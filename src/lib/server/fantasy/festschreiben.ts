// TCO Fantasy: Am Stichtag einer Runde wird die geltende Aufstellung als eigene Zeile der Runde
// festgeschrieben (FR-59). Wer danach austritt oder gelöscht wird, behält so seine Punkte.
// Keine HTTP-Kenntnis; Datenbank und Zeit kommen hinein.
import { and, eq } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import { fantasyAufstellung, fantasyPlatz, fantasyTeilnahme } from '../db/schema.ts';
import { ladeGueltigeAufstellung } from './aufstellung.ts';
import { ladeFantasySaison, ladeRunden } from './runde.ts';

// Gibt die Zahl der neuen Kopien zurück. Ein zweiter Lauf kopiert nichts mehr.
export async function schreibeFest(db: Db, jetzt: Date): Promise<number> {
	const saison = await ladeFantasySaison(db);
	if (saison === null) return 0;
	const runden = (await ladeRunden(db, saison)).filter((r) => r.stichtag <= jetzt);
	const teilnahmen = await db
		.select({ id: fantasyTeilnahme.id })
		.from(fantasyTeilnahme)
		.where(eq(fantasyTeilnahme.saison, saison));

	let neu = 0;
	// Aufsteigend: Die Kopie der Runde n steht, wenn Runde n + 1 sie als Vorrunde braucht.
	for (const runde of runden) {
		for (const t of teilnahmen) {
			const [vorhanden] = await db
				.select({ id: fantasyAufstellung.id })
				.from(fantasyAufstellung)
				.where(
					and(eq(fantasyAufstellung.teilnahmeId, t.id), eq(fantasyAufstellung.runde, runde.nummer))
				);
			if (vorhanden) continue;
			const gueltig = await ladeGueltigeAufstellung(db, t.id, runde);
			if (!gueltig || gueltig.herkunft !== 'vorrunde') continue;
			if (gueltig.plaetze.length === 0) continue;
			const kopiert = await db.transaction(async (tx) => {
				const [auf] = await tx
					.insert(fantasyAufstellung)
					.values({
						teilnahmeId: t.id,
						runde: runde.nummer,
						gespeichertAm: jetzt,
						uebernommenAus: gueltig.runde
					})
					.onConflictDoNothing()
					.returning({ id: fantasyAufstellung.id });
				if (!auf) return false;
				await tx
					.insert(fantasyPlatz)
					.values(gueltig.plaetze.map((p) => ({ aufstellungId: auf.id, ...p })));
				return true;
			});
			if (kopiert) neu++;
		}
	}
	return neu;
}
