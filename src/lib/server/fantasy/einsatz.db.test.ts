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
import { eq } from 'drizzle-orm';
import { icBegegnung, icBericht, icEntscheid, icSpieler, icTeam } from '../db/schema.ts';
import { mitBegegnung } from './spieler.ts';
import { ladeEinsaetze, ladeRundenStand, ladeSpieleDerRunde } from './einsatz.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasyeinsatz');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

async function leere() {
	await eigene.db.delete(icSpieler);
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
		expect(await ladeEinsaetze(eigene.db, S)).toMatchObject([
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

	test('gleiche Begegnungsnummer in Gruppe und Auf-/Abstieg: Runde der Spielerliste = Runde des Einsatzes', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 30,
			runde: 2,
			datum: '2027-05-15'
		});
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 30,
			runde: 9,
			datum: '2027-06-20'
		});
		await legeEinsatzAn(eigene.db, { saison: S, teamId: 1, begegnungId: 30, stId: 501 });
		const einsaetze = await ladeEinsaetze(eigene.db, S);
		const liste = await mitBegegnung(eigene.db).where(eq(icSpieler.stId, 501));
		expect(einsaetze.map((x) => x.runde)).toEqual([2]);
		expect(liste.map((x) => x.runde)).toEqual([2]);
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

describe('#111: Partie-Angaben', () => {
	test('#111: Doppel trägt Partner, Gegner-Klassierungen, Position, Datum und die Rechnung', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			art: 'doppel',
			position: 2,
			stId: 921001,
			name: 'Muster Hans',
			klassierung: 'R6',
			saetze: ['6:3', '6:4'],
			gegner: ['R5', 'R5']
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			art: 'doppel',
			position: 2,
			stId: 921002,
			name: 'Beispiel Paul',
			klassierung: 'R7',
			nr: 2
		});
		const e = (await ladeEinsaetze(eigene.db, S)).find((x) => x.stId === 921001);
		expect(e?.partie).toMatchObject({
			begegnungId: 10,
			datum: '2027-05-08',
			position: 2,
			saetze: ['6:3', '6:4'],
			aufgabe: null,
			partner: { name: 'Beispiel Paul', klassierung: 'R7' },
			gegner: ['R5', 'R5']
		});
		expect(e?.zehntel).toBe(172);
		expect(e?.partie.rechnung.zehntel).toBe(172);
	});

	test('#111: Einzel ohne Partner', async () => {
		await leere();
		await legeTeamAn(eigene.db, { saison: S, teamId: 1 });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-08'
		});
		await legeEinsatzAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			stId: 921001,
			gegner: ['R5']
		});
		const [e] = await ladeEinsaetze(eigene.db, S);
		expect(e.partie.partner).toBeNull();
		expect(e.partie.gegner).toEqual(['R5']);
	});

	test('#111: Spiel der Runde: Gruppe und Auf-/Abstieg, früheste Begegnung, spielfrei fehlt', async () => {
		await leere();
		for (const teamId of [1, 2, 3]) await legeTeamAn(eigene.db, { saison: S, teamId });
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-09'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 11,
			runde: 1,
			datum: '2027-05-08',
			tcoHeim: false
		});
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 20,
			runde: 1,
			datum: '2027-05-10',
			tcoHeim: false
		});
		const spiele = await ladeSpieleDerRunde(eigene.db, S, 1);
		expect(spiele.get(1)).toEqual({ datum: '2027-05-08', gegner: 'TC Gegner' });
		expect(spiele.get(2)).toEqual({ datum: '2027-05-10', gegner: 'TC Gegner' });
		expect(spiele.has(3)).toBe(false);
	});

	test('#111: Spiel der Runde: Heim und Auswärts, gleiches Datum nimmt die kleinere Nummer', async () => {
		await leere();
		for (const teamId of [1, 2, 3, 4]) await legeTeamAn(eigene.db, { saison: S, teamId });
		// Team 1: frühestes Spiel ist ein Heimspiel (Gegner steht in «gast»).
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-08',
			gegnerName: 'TC Heimgast'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 1,
			begegnungId: 11,
			runde: 1,
			datum: '2027-05-09',
			tcoHeim: false,
			gegnerName: 'TC Später'
		});
		// Team 2: Entscheid als Heim (heimId = Team), Gegner steht in «gastName».
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 2,
			begegnungId: 20,
			runde: 1,
			datum: '2027-05-10',
			gegnerName: 'TC Entscheidgast'
		});
		// Team 3: Entscheid auswärts, Gegner steht in «heimName».
		await legeEntscheidAn(eigene.db, {
			saison: S,
			teamId: 3,
			begegnungId: 30,
			runde: 1,
			datum: '2027-05-10',
			tcoHeim: false,
			gegnerName: 'TC Entscheidheim'
		});
		// Team 4: zwei Spiele am selben Tag, die kleinere Nummer gilt (zuerst die grössere angelegt).
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 4,
			begegnungId: 41,
			runde: 1,
			datum: '2027-05-08',
			gegnerName: 'TC Zweiter'
		});
		await legeBegegnungAn(eigene.db, {
			saison: S,
			teamId: 4,
			begegnungId: 40,
			runde: 1,
			datum: '2027-05-08',
			gegnerName: 'TC Erster'
		});
		const spiele = await ladeSpieleDerRunde(eigene.db, S, 1);
		expect(spiele.get(1)).toEqual({ datum: '2027-05-08', gegner: 'TC Heimgast' });
		expect(spiele.get(2)?.gegner).toBe('TC Entscheidgast');
		expect(spiele.get(3)?.gegner).toBe('TC Entscheidheim');
		expect(spiele.get(4)?.gegner).toBe('TC Erster');
	});
});
