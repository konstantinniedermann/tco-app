import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
	legeEigeneDatenbankAn,
	type EigeneDatenbank
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import {
	fantasyAufstellung,
	fantasyPlatz,
	fantasySpieler,
	fantasyTeilnahme,
	fantasyVorgabe
} from '../db/schema.ts';

let e: EigeneDatenbank;

beforeAll(async () => {
	e = await legeEigeneDatenbankAn('fantasytabellen');
});
afterAll(async () => {
	await e.abbauen();
});

const JETZT = new Date('2026-12-06T10:00:00Z');

async function teilnahme(saison = 2027) {
	const { mitgliedId: id } = await legeMitgliedAn(e.db);
	const [t] = await e.db
		.insert(fantasyTeilnahme)
		.values({ mitgliedId: id, saison, seit: JETZT })
		.returning();
	return t;
}

describe('Tabellen von TCO Fantasy', () => {
	test('dasselbe Mitglied nimmt in einer Saison nur einmal teil', async () => {
		const t = await teilnahme();
		await expect(
			e.db.insert(fantasyTeilnahme).values({ mitgliedId: t.mitgliedId, saison: 2027, seit: JETZT })
		).rejects.toMatchObject({ cause: { constraint: 'fantasy_teilnahme_mitglied_saison_unique' } });
		await e.db
			.insert(fantasyTeilnahme)
			.values({ mitgliedId: t.mitgliedId, saison: 2028, seit: JETZT });
	});

	test('eine Teilnahme hat je Runde nur eine Aufstellung', async () => {
		const t = await teilnahme();
		await e.db
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: t.id, runde: 1, gespeichertAm: JETZT });
		await expect(
			e.db.insert(fantasyAufstellung).values({ teilnahmeId: t.id, runde: 1, gespeichertAm: JETZT })
		).rejects.toMatchObject({
			cause: { constraint: 'fantasy_aufstellung_teilnahme_runde_unique' }
		});
	});

	test('ein Platz verlangt zwei verschiedene Spieler', async () => {
		const t = await teilnahme();
		const [a] = await e.db
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: t.id, runde: 1, gespeichertAm: JETZT })
			.returning();
		await expect(
			e.db
				.insert(fantasyPlatz)
				.values({ aufstellungId: a.id, teamId: 1, prio1: 910001, prio2: 910001, captain: false })
		).rejects.toMatchObject({ cause: { constraint: 'fantasy_platz_prio_check' } });
		await e.db
			.insert(fantasyPlatz)
			.values({ aufstellungId: a.id, teamId: 1, prio1: 910001, prio2: 910002, captain: true });
	});

	test('Spieler und Vorgabe sind eindeutig', async () => {
		await e.db.insert(fantasySpieler).values({ stId: 910003 });
		await expect(e.db.insert(fantasySpieler).values({ stId: 910003 })).rejects.toMatchObject({
			cause: { constraint: 'fantasy_spieler_st_id_unique' }
		});
		await e.db.insert(fantasyVorgabe).values({ saison: 2027, teamId: 1, stId: 910003 });
		await expect(
			e.db.insert(fantasyVorgabe).values({ saison: 2027, teamId: 1, stId: 910003 })
		).rejects.toMatchObject({ cause: { constraint: 'fantasy_vorgabe_saison_team_id_st_id_pk' } });
	});
});
