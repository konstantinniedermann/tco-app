// Hilfen der E2E-Tests für TCO Fantasy: eine Teilnahme mit einer Aufstellung, direkt in der
// Datenbank. Ohne `ic_*`-Zeilen: Schon ein einziges Team würde `hatInterclub` für alle Tests kippen,
// darum nennt die Auskunft das Team nur mit Nummer und die Spieler als «unbekannter Spieler».
import {
	fantasyAufstellung,
	fantasyPlatz,
	fantasyTeilnahme
} from '../../../src/lib/server/db/schema.ts';
import { hole } from './verbindung.ts';

/** Teilnahme für `saison` mit einer Aufstellung der Runde 1 mit einem Platz (Captain). */
export async function legeFantasyAn(
	mitgliedId: number,
	saison: number,
	teamId: number
): Promise<void> {
	const { db } = hole();
	const [teilnahme] = await db
		.insert(fantasyTeilnahme)
		.values({ mitgliedId, saison, seit: new Date('2026-12-01T08:00:00Z') })
		.returning({ id: fantasyTeilnahme.id });
	const [aufstellung] = await db
		.insert(fantasyAufstellung)
		.values({
			teilnahmeId: teilnahme.id,
			runde: 1,
			gespeichertAm: new Date('2026-12-02T09:00:00Z')
		})
		.returning({ id: fantasyAufstellung.id });
	await db
		.insert(fantasyPlatz)
		.values({ aufstellungId: aufstellung.id, teamId, prio1: 910001, prio2: 910002, captain: true });
}
