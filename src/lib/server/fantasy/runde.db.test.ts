import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import type { EigeneDatenbank } from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeEntscheidAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import { icBegegnung, icEntscheid, icTeam } from '../db/schema.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from './runde.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasyrunde');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

async function leere() {
	await eigene.db.delete(icEntscheid);
	await eigene.db.delete(icBegegnung);
	await eigene.db.delete(icTeam);
}

describe('ladeFantasySaison', () => {
	test('neueste Saison mit Teams ic, jic zählt nicht; ohne ic null', async () => {
		await leere();
		expect(await ladeFantasySaison(eigene.db)).toBeNull();
		await legeTeamAn(eigene.db, { saison: 2025, teamId: 1 });
		await legeTeamAn(eigene.db, { saison: 2026, teamId: 1 });
		await legeTeamAn(eigene.db, { saison: 2027, teamId: 2, wettbewerb: 'jic' });
		expect(await ladeFantasySaison(eigene.db)).toBe(2026);
	});
});

describe('FR-58: ladeRunden', () => {
	const S = 2027;
	test('Wochenende: Stichtag ist Freitag 24 Uhr', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeTeamAn(eigene.db, { saison: S, teamId: 2 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 2,
			runde: 1,
			datum: '2027-05-09'
		});
		const runden = await ladeRunden(eigene.db, S);
		expect(runden).toHaveLength(1);
		expect(runden[0].stichtag.toISOString()).toBe('2027-05-07T22:00:00.000Z');
		expect(runden[0].teams).toEqual([1, 2]);
	});

	test('65+ dienstags zieht den Stichtag der Runde vor', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 2,
			datum: '2027-05-15'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 2,
			runde: 2,
			datum: '2027-05-11'
		});
		const [r] = await ladeRunden(eigene.db, S);
		expect(r.nummer).toBe(2);
		expect(r.stichtag.toISOString()).toBe('2027-05-10T22:00:00.000Z');
	});

	test('verschobenes Spiel ändert keinen Stichtag', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 2,
			runde: 1,
			datum: '2027-05-23'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 3,
			runde: 2,
			datum: '2027-05-15'
		});
		const runden = await ladeRunden(eigene.db, S);
		expect(runden.map((r) => r.stichtag.toISOString())).toEqual([
			'2027-05-07T22:00:00.000Z',
			'2027-05-14T22:00:00.000Z'
		]);
	});

	test('fremdes Spiel zählt weder für den Stichtag noch für teams', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 2,
			runde: 1,
			datum: '2027-05-04',
			eigen: false
		});
		const [r] = await ladeRunden(eigene.db, S);
		expect(r.stichtag.toISOString()).toBe('2027-05-07T22:00:00.000Z');
		expect(r.teams).toEqual([1]);
	});

	test('Auf-/Abstieg und Gruppe bilden zusammen eine Runde', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2 });
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 5,
			datum: '2027-06-12'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 2,
			runde: 5,
			datum: '2027-06-13'
		});
		const runden = await ladeRunden(eigene.db, S);
		expect(runden).toHaveLength(1);
		expect(runden[0].nummer).toBe(5);
		expect(runden[0].teams).toEqual([1, 2]);
	});

	test('eigenes Team als Gast zählt (Gruppe und Entscheid)', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 3,
			datum: '2027-05-22',
			tcoHeim: false
		});
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 2,
			runde: 3,
			datum: '2027-05-21',
			tcoHeim: false
		});
		const [r] = await ladeRunden(eigene.db, S);
		expect(r.teams).toEqual([1, 2]);
		expect(r.stichtag.toISOString()).toBe('2027-05-20T22:00:00.000Z');
	});

	test('fremdes Entscheidungsspiel ändert weder Stichtag noch teams', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 5,
			datum: '2027-06-12'
		});
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 2,
			runde: 5,
			datum: '2027-06-01',
			eigen: false
		});
		const [r] = await ladeRunden(eigene.db, S);
		expect(r.teams).toEqual([1]);
		expect(r.stichtag.toISOString()).toBe('2027-06-11T22:00:00.000Z');
	});

	test('Winterzeit: Stichtag Freitag 24 Uhr ist 23:00 UTC', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 1,
			datum: '2027-11-06'
		});
		const [r] = await ladeRunden(eigene.db, S);
		expect(r.stichtag.toISOString()).toBe('2027-11-05T23:00:00.000Z');
	});

	test('jic-Team erscheint nicht', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1, wettbewerb: 'jic' });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 1,
			runde: 1,
			datum: '2027-05-08'
		});
		expect(await ladeRunden(eigene.db, S)).toEqual([]);
	});
});

describe('FR-58: offeneRunde', () => {
	const runden = [
		{ nummer: 1, stichtag: new Date('2027-05-07T22:00:00Z'), teams: [1] },
		{ nummer: 2, stichtag: new Date('2027-05-14T22:00:00Z'), teams: [1] }
	];
	test('kleinste Runde mit jetzt vor dem Stichtag', () => {
		expect(offeneRunde(runden, new Date('2027-05-07T21:59:59.999Z'))?.nummer).toBe(1);
		expect(offeneRunde(runden, new Date('2027-05-07T22:00:00Z'))?.nummer).toBe(2);
		expect(offeneRunde(runden, new Date('2027-05-14T22:00:00Z'))).toBeNull();
	});
});
