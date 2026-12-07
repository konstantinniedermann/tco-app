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
import { icBegegnung, icBericht, icEntscheid, icTeam } from '../db/schema.ts';
import { ladeEinsaetze, ladeRundenStand } from './einsatz.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasyeinsatz');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

async function leere() {
	await eigene.db.delete(icBericht);
	await eigene.db.delete(icEntscheid);
	await eigene.db.delete(icBegegnung);
	await eigene.db.delete(icTeam);
}

const S = 2027;

describe('FR-60: ladeEinsaetze', () => {
	test('Einzel-Sieg: ein Einsatz mit 280 Zehnteln in der Runde der Begegnung', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 3,
			datum: '2027-05-08'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			stId: 501,
			name: 'Anna Muster',
			klassierung: 'R6'
		});
		expect(await ladeEinsaetze(eigene.db, S)).toEqual([
			{
				runde: 3,
				teamId: 1,
				stId: 501,
				name: 'Anna Muster',
				klassierung: 'R6',
				art: 'einzel',
				zehntel: 280,
				damen: false
			}
		]);
	});

	test('Doppel: zwei Einsätze mit denselben Zehnteln', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-01'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			stId: 501,
			art: 'doppel'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			stId: 502,
			art: 'doppel',
			nr: 2
		});
		const e = await ladeEinsaetze(eigene.db, S);
		expect(e.map((x) => x.stId).sort()).toEqual([501, 502]);
		expect(e.every((x) => x.art === 'doppel' && x.zehntel === 140)).toBe(true);
	});

	test('Gegner-Klassierungen fliessen ins Gewicht', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-01'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			stId: 501,
			klassierung: 'R6',
			gegner: ['R4']
		});
		const [e] = await ladeEinsaetze(eigene.db, S);
		expect(e.zehntel).toBeGreaterThan(280);
	});

	test('Auf-/Abstiegsspiel liefert seine Runde', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 20,
			runde: 9,
			datum: '2027-06-20'
		});
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 1, begegnungId: 20, stId: 501 });
		const e = await ladeEinsaetze(eigene.db, S);
		expect(e.map((x) => x.runde)).toEqual([9]);
	});

	test('Juniorinnen-Team jic und fremde Begegnungen liefern nichts', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1, wettbewerb: 'jic' });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-01'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 11,
			runde: 1,
			datum: '2027-05-01',
			eigen: false
		});
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 1, begegnungId: 10, stId: 501 });
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 2, begegnungId: 11, stId: 502 });
		expect(await ladeEinsaetze(eigene.db, S)).toEqual([]);
	});

	test('Liga «2L Damen» setzt damen', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1, liga: '2L Damen' });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-01'
		});
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 1, begegnungId: 10, stId: 501 });
		expect((await ladeEinsaetze(eigene.db, S))[0].damen).toBe(true);
	});

	test('Liga mit NLA: Aufgabe im 3. Satz zählt den Satz als gespielt', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1, liga: '35+ NLA Herren' });
		await legeTeamAn(eigene.db, { saison: S, teamId: 2, liga: 'NLC' });
		for (const t of [1, 2]) {
			await legeBegegnungAn(eigene.db, {
				saison: S,
				teamId: t,
				begegnungId: 10 + t,
				runde: 1,
				datum: '2027-05-01'
			});
			await legeEinsatzAn(eigene.db, {
				saison: S,
				teamId: t,
				begegnungId: 10 + t,
				stId: 500 + t,
				saetze: ['6:4', '3:6', '2:1'],
				aufgabe: 'gegner'
			});
		}
		const e = await ladeEinsaetze(eigene.db, S);
		const nla = e.find((x) => x.teamId === 1)!;
		const sonst = e.find((x) => x.teamId === 2)!;
		expect(nla.zehntel).toBeGreaterThan(sonst.zehntel);
	});
});

describe('ladeRundenStand', () => {
	test('zwei eigene Begegnungen, eine mit Bericht; fremdes Spiel zählt nicht', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 2,
			datum: '2027-05-08'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 11,
			runde: 2,
			datum: '2027-05-09'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 12,
			runde: 2,
			datum: '2027-05-09',
			eigen: false
		});
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 1, begegnungId: 10, stId: 501 });
		const stand = await ladeRundenStand(eigene.db, S);
		expect(stand.get(2)).toEqual({ begegnungen: 2, fehlend: 1 });
	});
});
