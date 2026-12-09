import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import type { EigeneDatenbank } from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { fantasyTeilnahme } from '../db/schema.ts';
import { ladeFantasyStand } from './einstieg.ts';
import { ladeRunden } from './runde.ts';

// Spielplan 2027: Runde 1 am 08.05., Runde 2 am 15.05. Zwei Datenbanken: «mit» hat eine Teilnahme,
// «ohne» nicht.
async function spielplan(db: EigeneDatenbank['db']) {
	await legeTeamAn(db, { saison: 2027, teamId: 1 });
	for (const [id, runde, datum] of [
		[10, 1, '2027-05-08'],
		[20, 2, '2027-05-15']
	] as const) {
		await legeBegegnungAn(db, { saison: 2027, teamId: 1, begegnungId: id, runde, datum });
	}
	return (await ladeRunden(db, 2027)).map((r) => r.stichtag);
}

let mit: EigeneDatenbank;
let ohne: EigeneDatenbank;
let stichtag1: Date;
let stichtag2: Date;
beforeAll(async () => {
	mit = await legeEigeneDatenbankAn('fantasyeinstiegmit');
	ohne = await legeEigeneDatenbankAn('fantasyeinstiegohne');
	await spielplan(ohne.db);
	[stichtag1, stichtag2] = await spielplan(mit.db);
	const m = await legeMitgliedAn(mit.db, { vorname: 'Vreni', nachname: 'Einstieg' });
	await mit.db
		.insert(fantasyTeilnahme)
		.values({ mitgliedId: m.mitgliedId, saison: 2027, seit: new Date('2027-04-01T10:00:00Z') });
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await mit.abbauen();
	await ohne.abbauen();
});

const sek = (d: Date, s: number) => new Date(d.getTime() + s * 1000);

describe('ladeFantasyStand', () => {
	test('Phase: vor, läuft, vorbei, Rückblick', async () => {
		const phase = async (t: Date) => (await ladeFantasyStand(mit.db, t))?.phase;
		expect(await phase(sek(stichtag1, -1))).toBe('vor');
		expect(await phase(sek(stichtag1, 1))).toBe('laeuft');
		expect(await phase(sek(stichtag2, -1))).toBe('laeuft');
		expect(await phase(sek(stichtag2, 1))).toBe('vorbei');
		expect(await phase(new Date('2027-12-31T22:00:00Z'))).toBe('vorbei');
		expect(await phase(new Date('2027-12-31T23:30:00Z'))).toBe('rueckblick');
		expect(await phase(new Date('2028-03-01T10:00:00Z'))).toBe('rueckblick');
	});

	test('liefert Saison, Runden und Zahl der Teilnehmenden', async () => {
		const s = await ladeFantasyStand(mit.db, sek(stichtag1, -1));
		expect(s).toMatchObject({ saison: 2027, teilnehmende: 1 });
		expect(s!.runden.map((r) => r.nummer)).toEqual([1, 2]);
	});

	test('ohne Teilnahme: vorbei und Rückblick null, laufend nicht null', async () => {
		const nachher = sek(stichtag2, 1);
		const spaeter = new Date('2028-03-01T10:00:00Z');
		expect(await ladeFantasyStand(ohne.db, nachher)).toBeNull();
		expect(await ladeFantasyStand(ohne.db, spaeter)).toBeNull();
		expect(await ladeFantasyStand(ohne.db, sek(stichtag1, -1))).toMatchObject({
			phase: 'vor',
			teilnehmende: 0
		});
		expect(await ladeFantasyStand(ohne.db, sek(stichtag1, 1))).toMatchObject({ phase: 'laeuft' });
	});

	test('mit Teilnahme bleibt die vorbeie Saison sichtbar', async () => {
		expect(await ladeFantasyStand(mit.db, sek(stichtag2, 1))).toMatchObject({
			phase: 'vorbei',
			teilnehmende: 1
		});
	});

	test(
		'ohne Saison oder ohne Runde: null',
		async () => {
			const leer = await legeEigeneDatenbankAn('fantasyeinstiegleer');
			try {
				expect(await ladeFantasyStand(leer.db, new Date('2027-04-01T10:00:00Z'))).toBeNull();
				await legeTeamAn(leer.db, { saison: 2027, teamId: 1 });
				expect(await ladeFantasyStand(leer.db, new Date('2027-04-01T10:00:00Z'))).toBeNull();
			} finally {
				await leer.abbauen();
			}
		},
		ZEIT_EIGENE_DB.timeout
	);
});
