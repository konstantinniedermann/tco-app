import { inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import type { EigeneDatenbank } from '../../../../tests/hilfen/eigene-datenbank.ts';
import {
	legeBegegnungAn,
	legeEinsatzAn,
	legeEntscheidAn,
	legeTeamAn
} from '../../../../tests/hilfen/fantasy.ts';
import {
	fantasySpieler,
	fantasyVorgabe,
	icBegegnung,
	icBericht,
	icEntscheid,
	icPartie,
	icSpieler,
	icTeam
} from '../db/schema.ts';
import type { Runde } from './runde.ts';
import {
	ladeSchluessel,
	ladeWaehlbareTeams,
	legeSchluesselAn,
	stIdsFuer,
	stufe
} from './spieler.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasyspieler');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

const S = 2027;
const runde = (nummer: number, teams: number[]): Runde => ({
	nummer,
	stichtag: new Date('2027-05-01T00:00:00Z'),
	teams
});

async function leere() {
	await eigene.db.delete(fantasyVorgabe);
	await eigene.db.delete(icSpieler);
	await eigene.db.delete(icPartie);
	await eigene.db.delete(icBericht);
	await eigene.db.delete(icEntscheid);
	await eigene.db.delete(icBegegnung);
	await eigene.db.delete(icTeam);
	await eigene.db.delete(fantasySpieler);
}

// Eine Vorsaison-Begegnung mit Einsatz je Spieler.
async function vorsaison(teamId: number, stIds: number[], klassierung = 'R6') {
	await legeTeamAn(eigene.db, { saison: S - 1, teamId });
	await legeBegegnungAn(eigene.db, {
		saison: S - 1,
		teamId,
		begegnungId: 1,
		runde: 1,
		datum: '2026-05-02'
	});
	let position = 1;
	for (const stId of stIds) {
		await legeEinsatzAn(eigene.db, {
			saison: S - 1,
			teamId,
			begegnungId: 1,
			stId,
			klassierung,
			position: position++
		});
	}
}

// Schlüssel legt nur der stündliche Lauf an; die Tests rufen ihn vor dem Lesen selbst auf.
async function waehlbar(saison: number, r: Runde) {
	await legeSchluesselAn(eigene.db);
	return ladeWaehlbareTeams(eigene.db, saison, r);
}

const stIdsVon = (t: { spieler: { name: string }[] }) => t.spieler.map((s) => s.name);

describe('stufe', () => {
	test('Skala und leer', () => {
		expect(stufe('N1')).toBe(13);
		expect(stufe('R9')).toBe(1);
		expect(stufe(null)).toBe(0);
		expect(stufe('keine')).toBe(0);
	});
});

describe('FR-57: ladeWaehlbareTeams', () => {
	test('#111: Teams in der Team-Reihenfolge', async () => {
		await leere();
		const team = (teamId: number, liga: string, reihenfolge: number, wettbewerb?: 'jic') =>
			legeTeamAn(eigene.db, { saison: S, teamId, liga, reihenfolge, wettbewerb });
		await team(1, '3L Herren 1', 1);
		await team(2, '2L Damen', 2);
		await team(3, '35+ NLA Herren', 3);
		await team(4, 'Kids 10&U', 0, 'jic');
		for (const t of [1, 2, 3, 4]) await vorsaison(t, [910000 + t * 10, 910001 + t * 10]);
		const teams = await waehlbar(S, runde(1, [1, 2, 3, 4]));
		expect(teams.map((t) => t.teamId)).toEqual([2, 3, 1]);
	});

	test('Vorsaison gilt nur für dieselbe Team-Nummer', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 7396 });
		await vorsaison(7395, [910001, 910002]);
		await vorsaison(7396, [910003, 910004]);
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 11,
			runde: 1,
			datum: '2027-05-08'
		});
		const teams = await waehlbar(S, runde(1, [7395]));
		expect(teams.map((t) => t.teamId)).toEqual([7395]);
		expect(stIdsVon(teams[0]).sort()).toEqual(['Spieler 910001', 'Spieler 910002']);
	});

	test('Einsatz zählt ab der Runde danach, auch im Auf-/Abstieg', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await vorsaison(7395, [910001, 910002]);
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 12,
			runde: 2,
			datum: '2027-05-15'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 12,
			stId: 910005,
			name: 'Neu Zwei'
		});
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 15,
			runde: 5,
			datum: '2027-06-20'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 15,
			stId: 910006,
			name: 'Neu Fuenf'
		});
		const namen = async (n: number) => stIdsVon((await waehlbar(S, runde(n, [7395])))[0]);
		expect(await namen(2)).not.toContain('Neu Zwei');
		expect(await namen(3)).toContain('Neu Zwei');
		expect(await namen(5)).not.toContain('Neu Fuenf');
		expect(await namen(6)).toContain('Neu Fuenf');
	});

	test('Handliste macht ein Team ohne Vorsaison wählbar', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7400 });
		await vorsaison(7399, [910001, 910002, 910003]);
		expect(await waehlbar(S, runde(1, [7400]))).toEqual([]);
		await eigene.db.insert(fantasyVorgabe).values([
			{ saison: S, teamId: 7400, stId: 910001 },
			{ saison: S, teamId: 7400, stId: 910002 }
		]);
		const teams = await waehlbar(S, runde(1, [7400]));
		expect(teams.map((t) => t.teamId)).toEqual([7400]);
		expect(teams[0].spieler).toHaveLength(2);
	});

	test('Team mit einem Spieler fehlt; Spieler zählt je Team einmal', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await vorsaison(7395, [910001]);
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 11,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 7395, begegnungId: 11, stId: 910001 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 12,
			runde: 2,
			datum: '2027-05-15'
		});
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 7395, begegnungId: 12, stId: 910001 });
		expect(await waehlbar(S, runde(3, [7395]))).toEqual([]);
	});

	test('neueste Klassierung, Sortierung stark vor schwach, dann Name', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await legeTeamAn(eigene.db, { saison: S - 1, teamId: 7395 });
		await legeBegegnungAn(eigene.db, {
			saison: S - 1,
			teamId: 7395,
			begegnungId: 1,
			runde: 1,
			datum: '2026-05-02'
		});
		const alt = (stId: number, name: string, klassierung: string, position: number) =>
			legeEinsatzAn(eigene.db, {
				saison: S - 1,
				teamId: 7395,
				begegnungId: 1,
				stId,
				name,
				klassierung,
				position
			});
		await alt(910001, 'Zora', 'R7', 1);
		await alt(910002, 'Anna', 'R7', 2);
		await alt(910003, 'Berta', 'R5', 3);
		await alt(910004, 'Clara', 'R6', 4);
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 11,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 11,
			stId: 910001,
			name: 'Zora',
			klassierung: 'R6'
		});
		const [team] = await waehlbar(S, runde(2, [7395]));
		expect(team.spieler.map((s) => `${s.name} ${s.klassierung}`)).toEqual([
			'Berta R5',
			'Clara R6',
			'Zora R6',
			'Anna R7'
		]);
	});

	test('Schlüssel bleiben stabil und lassen sich zurückbilden', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await vorsaison(7395, [910001, 910002]);
		const r = runde(1, [7395]);
		const a = (await waehlbar(S, r))[0].spieler;
		const b = (await waehlbar(S, r))[0].spieler;
		expect(a.map((s) => s.schluessel).sort()).toEqual(b.map((s) => s.schluessel).sort());
		expect(new Set(a.map((s) => s.schluessel)).size).toBe(2);
		const zurueck = await stIdsFuer(
			eigene.db,
			a.map((s) => s.schluessel)
		);
		expect([...zurueck.values()].sort()).toEqual([910001, 910002]);
		expect((await stIdsFuer(eigene.db, [999999])).size).toBe(0);
		const direkt = await ladeSchluessel(eigene.db, [910001, 910002]);
		expect(direkt.get(910001)).toBe(a.find((s) => s.name === 'Spieler 910001')!.schluessel);
	});
});

describe('#116: Schlüssel nur im stündlichen Lauf', () => {
	const zaehle = async () => (await eigene.db.select().from(fantasySpieler)).length;

	test('legeSchluesselAn: Saison, Vorsaison und Vorgaben, zweiter Lauf ändert nichts', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await vorsaison(7395, [910001, 910002]);
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 11,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 7395,
			begegnungId: 11,
			stId: 910003,
			position: 1
		});
		// Einsätze älterer Saisons bekommen keinen Schlüssel.
		await legeTeamAn(eigene.db, { saison: S - 2, teamId: 7395 });
		await legeBegegnungAn(eigene.db, {
			saison: S - 2,
			teamId: 7395,
			begegnungId: 1,
			runde: 1,
			datum: '2025-05-02'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S - 2,
			teamId: 7395,
			begegnungId: 1,
			stId: 910005,
			position: 1
		});
		await eigene.db.insert(fantasyVorgabe).values({ saison: S, teamId: 7395, stId: 910006 });
		expect(await zaehle()).toBe(0);

		await legeSchluesselAn(eigene.db);
		const erste = await ladeSchluessel(eigene.db, [910001, 910002, 910003, 910005, 910006]);
		expect([...erste.keys()].sort()).toEqual([910001, 910002, 910003, 910006]);

		await legeSchluesselAn(eigene.db);
		expect(await ladeSchluessel(eigene.db, [...erste.keys()])).toEqual(erste);
		expect(await zaehle()).toBe(4);
	});

	test('ladeSchluessel legt nichts an', async () => {
		await leere();
		expect((await ladeSchluessel(eigene.db, [910001, 910002])).size).toBe(0);
		expect(await zaehle()).toBe(0);
	});

	test('Spieler ohne Schlüssel fehlt in der Antwort, statt zu scheitern', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 7396 });
		await vorsaison(7395, [910001, 910002, 910003]);
		await vorsaison(7396, [910004, 910005]);
		await legeSchluesselAn(eigene.db);
		// Nur 910001 und 910004 verlieren ihren Schlüssel: Team 7395 behält zwei, Team 7396 nur einen.
		await eigene.db.delete(fantasySpieler).where(inArray(fantasySpieler.stId, [910001, 910004]));
		const teams = await ladeWaehlbareTeams(eigene.db, S, runde(1, [7395, 7396]));
		expect(teams.map((t) => t.teamId)).toEqual([7395]);
		expect(stIdsVon(teams[0]).sort()).toEqual(['Spieler 910002', 'Spieler 910003']);
	});
});
