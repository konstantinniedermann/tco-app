import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { ereignis } from '../../../../tests/hilfen/anfrage.ts';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB,
	type EigeneDatenbank
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { fantasyTeilnahme } from '../db/schema.ts';
import { erstelleSitzung, pruefeSitzung, type AngemeldetesKonto } from '../login/sitzung.ts';
import { getSitzung } from './schnittstellen.ts';

// Ob eine Saison da ist, ändert sich mit den Daten: eine Datenbank je Fall. Spielplan 2027:
// Runde 1 am 08.05., Runde 2 am 15.05. (Stichtag 0 Uhr am Spieltag).
let laufend: EigeneDatenbank;
let ohneTeilnahme: EigeneDatenbank;
const VOR = new Date('2027-05-01T10:00:00Z');
const NACH = new Date('2027-06-01T10:00:00Z');

async function spielplan(e: EigeneDatenbank): Promise<void> {
	await legeTeamAn(e.db, { saison: 2027, teamId: 1 });
	for (const [id, runde, datum] of [
		[10, 1, '2027-05-08'],
		[20, 2, '2027-05-15']
	] as const) {
		await legeBegegnungAn(e.db, { saison: 2027, teamId: 1, begegnungId: id, runde, datum });
	}
}

beforeAll(async () => {
	laufend = await legeEigeneDatenbankAn('sitzungfantasylaeuft');
	ohneTeilnahme = await legeEigeneDatenbankAn('sitzungfantasyohne');
	await spielplan(laufend);
	await spielplan(ohneTeilnahme);
	const m = await legeMitgliedAn(laufend.db, { vorname: 'Vreni', nachname: 'Sitzung' });
	await laufend.db
		.insert(fantasyTeilnahme)
		.values({ mitgliedId: m.mitgliedId, saison: 2027, seit: new Date('2027-04-01T10:00:00Z') });
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await laufend.abbauen();
	await ohneTeilnahme.abbauen();
});

async function konto(e: EigeneDatenbank, jetzt: Date): Promise<AngemeldetesKonto> {
	const m = await legeMitgliedAn(e.db, { vorname: 'Vreni', nachname: `Muster-${randomUUID()}` });
	const kennung = await erstelleSitzung(e.db, m.kontoId, jetzt);
	return (await pruefeSitzung(e.db, kennung, jetzt))!.konto;
}

async function fantasy(e: EigeneDatenbank, jetzt: Date, an?: boolean): Promise<unknown> {
	const k = await konto(e, jetzt);
	const r = await getSitzung(ereignis({ method: 'GET', konto: k }), {
		db: e.db,
		jetzt: () => jetzt,
		fantasyAn: an ?? false
	});
	return (await r.json()).fantasy;
}

describe('Sitzung: fantasy', () => {
	test('falsch, solange der Schalter aus ist (auch mit laufender Saison)', async () => {
		expect(await fantasy(laufend, VOR)).toBe(false);
		expect(await fantasy(laufend, VOR, false)).toBe(false);
	});

	test('wahr mit Schalter und Saison vor oder während der Runden', async () => {
		expect(await fantasy(laufend, VOR, true)).toBe(true);
		expect(await fantasy(ohneTeilnahme, VOR, true)).toBe(true);
	});

	test('nach der Saison nur mit Teilnahme', async () => {
		expect(await fantasy(laufend, NACH, true)).toBe(true);
		expect(await fantasy(ohneTeilnahme, NACH, true)).toBe(false);
	});
});
