import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import type { EigeneDatenbank } from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeEinsatzAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import {
	fantasyVorgabe,
	icBegegnung,
	icBericht,
	icPartie,
	icSpieler,
	icTeam
} from '../db/schema.ts';
import { ladeKandidaten, ladeTeamsOhneVorsaison, setzeVorgabe } from './vorgabe.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasyvorgabe');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

const S = 2027;

async function leere() {
	await eigene.db.delete(fantasyVorgabe);
	await eigene.db.delete(icSpieler);
	await eigene.db.delete(icPartie);
	await eigene.db.delete(icBericht);
	await eigene.db.delete(icBegegnung);
	await eigene.db.delete(icTeam);
}

async function einsatz(
	saison: number,
	teamId: number,
	begegnungId: number,
	stId: number,
	k = 'R6'
) {
	await legeBegegnungAn(eigene.db, {
		saison,
		teamId,
		begegnungId,
		runde: 1,
		datum: `${saison}-05-02`
	}).catch(() => {});
	await legeEinsatzAn(eigene.db, {
		saison,
		teamId,
		begegnungId,
		stId,
		klassierung: k,
		name: `Testperson ${stId}`
	});
}

const vorgabeVon = async (teamId: number) =>
	(await eigene.db.select().from(fantasyVorgabe)).filter((v) => v.teamId === teamId).length;

describe('ladeTeamsOhneVorsaison', () => {
	test('#111: Teams in der Team-Reihenfolge', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1, liga: '3L Herren 1', reihenfolge: 1 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2, liga: '2L Damen', reihenfolge: 2 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 3, liga: '35+ NLA Herren', reihenfolge: 3 });
		await legeTeamAn(eigene.db, {
			saison: S,
			teamId: 4,
			wettbewerb: 'jic',
			liga: 'Kids 10&U',
			reihenfolge: 0
		});
		const teams = await ladeTeamsOhneVorsaison(eigene.db, S);
		expect(teams.map((t) => t.teamId)).toEqual([2, 3, 1]);
	});

	test('neues Team mit Vorgabe 0, danach 2; Team mit Vorsaison fehlt; jic fehlt', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 7396 });
		await legeTeamAn(eigene.db, { saison: S, teamId: 7397, wettbewerb: 'jic' });
		await legeTeamAn(eigene.db, { saison: S - 1, teamId: 7396 });
		await einsatz(S - 1, 7396, 1, 910001);

		let teams = await ladeTeamsOhneVorsaison(eigene.db, S);
		expect(teams.map((t) => [t.teamId, t.vorgabe])).toEqual([[7395, 0]]);

		await einsatz(S - 1, 7396, 2, 910002);
		await einsatz(S - 1, 7396, 3, 910003);
		expect(await setzeVorgabe(eigene.db, S, 7395, [910002, 910003])).toBe('ok');
		teams = await ladeTeamsOhneVorsaison(eigene.db, S);
		expect(teams.map((t) => [t.teamId, t.vorgabe])).toEqual([[7395, 2]]);
	});
});

describe('ladeKandidaten', () => {
	test('je Person der neueste Einsatz', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S - 2, teamId: 7396 });
		await legeTeamAn(eigene.db, { saison: S - 1, teamId: 7398, teamName: 'TC Olten Neu' });
		await einsatz(S - 2, 7396, 1, 910001, 'R7');
		await einsatz(S - 1, 7398, 2, 910001, 'R5');
		const k = await ladeKandidaten(eigene.db);
		expect(k).toEqual([
			{
				stId: 910001,
				name: 'Testperson 910001',
				klassierung: 'R5',
				saison: S - 1,
				teamName: 'TC Olten Neu'
			}
		]);
	});
});

describe('setzeVorgabe', () => {
	test('unbekannte st_id: unbekannt, nichts geändert', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await legeTeamAn(eigene.db, { saison: S - 1, teamId: 7396 });
		await einsatz(S - 1, 7396, 1, 910001);
		expect(await setzeVorgabe(eigene.db, S, 7395, [910001])).toBe('ok');
		expect(await setzeVorgabe(eigene.db, S, 7395, [910001, 910099])).toBe('unbekannt');
		expect(await vorgabeVon(7395)).toBe(1);
	});

	test('jic-Team oder fehlendes Team: nicht-gefunden', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7397, wettbewerb: 'jic' });
		await legeTeamAn(eigene.db, { saison: S - 1, teamId: 7396 });
		await einsatz(S - 1, 7396, 1, 910001);
		expect(await setzeVorgabe(eigene.db, S, 7397, [910001])).toBe('nicht-gefunden');
		expect(await setzeVorgabe(eigene.db, S, 7555, [910001])).toBe('nicht-gefunden');
		expect(await vorgabeVon(7397)).toBe(0);
	});

	test('zweimal setzen ersetzt, leere Liste löscht', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 7395 });
		await legeTeamAn(eigene.db, { saison: S - 1, teamId: 7396 });
		for (const [i, st] of [910001, 910002, 910003].entries()) await einsatz(S - 1, 7396, i + 1, st);
		await setzeVorgabe(eigene.db, S, 7395, [910001, 910002]);
		await setzeVorgabe(eigene.db, S, 7395, [910003, 910003]);
		const zeilen = await eigene.db.select().from(fantasyVorgabe);
		expect(zeilen.map((z) => z.stId)).toEqual([910003]);
		expect(await setzeVorgabe(eigene.db, S, 7395, [])).toBe('ok');
		expect(await vorgabeVon(7395)).toBe(0);
	});
});
