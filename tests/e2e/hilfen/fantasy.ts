// Hilfen der E2E-Tests für TCO Fantasy: Teilnahmen mit Aufstellung, direkt in der Datenbank.
// `legeFantasyAn` schreibt in eine Saison ohne `ic_*`-Zeilen (die Auskunft nennt das Team nur mit
// Nummer und die Spieler als «unbekannter Spieler»); `spieltBeispielSaisonMit` nimmt die
// Beispiel-Saison, die jeder E2E-Lauf einspielt (scripts/beispiel-fantasy.ts).
import {
	fantasyAufstellung,
	fantasyPlatz,
	fantasyTeilnahme
} from '../../../src/lib/server/db/schema.ts';
import { MAX_PLAETZE } from '../../../src/lib/server/fantasy/aufstellung.ts';
import { ladeRunden } from '../../../src/lib/server/fantasy/runde.ts';
import { ladeWaehlbareTeams } from '../../../src/lib/server/fantasy/spieler.ts';
import { hole } from './verbindung.ts';

const STUNDE = 3_600_000;

/**
 * Saison der Beispiel-Saison im E2E: die Kopie der Beispieldaten 2026 (scripts/beispiel-interclub.ts)
 * als nächste Saison. Sie hängt nicht am Kalender, auch nach Neujahr nicht (scripts/beispiel-fantasy.ts).
 */
export const BEISPIEL_SAISON = 2027;

/**
 * Das Mitglied spielt in der Beispiel-Saison (`BEISPIEL_SAISON`) seit Runde `ab` (Standard 1) mit und
 * hat für diese Runde eine eigene Aufstellung: je Team die ersten beiden wählbaren Spieler, Captain im
 * ersten Team. Die Runden danach bis zur offenen Runde 3 übernehmen sie; die Runden davor haben keine.
 * Gibt die Nummer der Teilnahme zurück.
 */
export async function spieltBeispielSaisonMit(mitgliedId: number, ab = 1): Promise<number> {
	const { db } = hole();
	const saison = BEISPIEL_SAISON;
	const runde = (await ladeRunden(db, saison)).find((r) => r.nummer === ab);
	if (!runde) throw new Error('Beispiel-Saison ohne diese Runde');
	const teams = (await ladeWaehlbareTeams(db, saison, runde))
		.filter((t) => t.spieler.length >= 2)
		.slice(0, MAX_PLAETZE);
	const [teilnahme] = await db
		.insert(fantasyTeilnahme)
		.values({ mitgliedId, saison, seit: new Date(runde.stichtag.getTime() - 24 * STUNDE) })
		.returning({ id: fantasyTeilnahme.id });
	const [aufstellung] = await db
		.insert(fantasyAufstellung)
		.values({
			teilnahmeId: teilnahme.id,
			runde: ab,
			gespeichertAm: new Date(runde.stichtag.getTime() - 12 * STUNDE)
		})
		.returning({ id: fantasyAufstellung.id });
	await db.insert(fantasyPlatz).values(
		teams.map((t, k) => ({
			aufstellungId: aufstellung.id,
			teamId: t.teamId,
			prio1: t.spieler[0].stId,
			prio2: t.spieler[1].stId,
			captain: k === 0
		}))
	);
	return teilnahme.id;
}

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
