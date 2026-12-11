import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { eq } from 'drizzle-orm';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import type { EigeneDatenbank } from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeEinsatzAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import {
	fantasyAufstellung,
	fantasyPlatz,
	fantasySpieler,
	fantasyTeilnahme,
	fantasyVorgabe,
	icBegegnung,
	icBericht,
	icEntscheid,
	icPartie,
	icSpieler,
	icTeam,
	mitglied
} from '../db/schema.ts';
import {
	ladeGueltigeAufstellung,
	ladeTeilnahme,
	machMit,
	speichereAufstellung
} from './aufstellung.ts';
import type { Platz } from './aufstellung.ts';
import { schreibeFest } from './festschreiben.ts';
import { ladeRunden } from './runde.ts';
import { legeSchluesselAn } from './spieler.ts';
import type { Runde } from './runde.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasyfest');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

const S = 2027;
const db = () => eigene.db;
const VOR = new Date('2027-04-01T10:00:00Z');
let r1: Runde;
let r2: Runde;
let r3: Runde;
const sp = (t: number, k: number) => 910000 + t * 100 + k;
const nach = (r: Runde) => new Date(r.stichtag.getTime() + 1000);

async function spielplan() {
	await db().delete(fantasyAufstellung);
	await db().delete(fantasyTeilnahme);
	await db().delete(fantasyVorgabe);
	await db().delete(icSpieler);
	await db().delete(icPartie);
	await db().delete(icBericht);
	await db().delete(icEntscheid);
	await db().delete(icBegegnung);
	await db().delete(icTeam);
	await db().delete(fantasySpieler);
	for (let t = 1; t <= 2; t++) {
		await legeTeamAn(db(), { saison: S - 1, teamId: t });
		await legeTeamAn(db(), { saison: S, teamId: t });
		await legeBegegnungAn(db(), {
			saison: S - 1,
			teamId: t,
			begegnungId: 1,
			runde: 1,
			datum: '2026-05-02'
		});
		for (let k = 1; k <= 3; k++) {
			await legeEinsatzAn(db(), {
				saison: S - 1,
				teamId: t,
				begegnungId: 1,
				stId: sp(t, k),
				position: k
			});
		}
		for (const [runde, datum] of [
			[1, '2027-05-08'],
			[2, '2027-05-15'],
			[3, '2027-05-22']
		] as const) {
			await legeBegegnungAn(db(), {
				saison: S,
				teamId: t,
				begegnungId: 10 + runde,
				runde,
				datum
			});
		}
	}
	// Schlüssel legt sonst der stündliche Lauf an.
	await legeSchluesselAn(db());
	const runden = await ladeRunden(db(), S);
	r1 = runden.find((r) => r.nummer === 1)!;
	r2 = runden.find((r) => r.nummer === 2)!;
	r3 = runden.find((r) => r.nummer === 3)!;
}

const zwei = (): Platz[] =>
	[1, 2].map((t) => ({ teamId: t, prio1: sp(t, 1), prio2: sp(t, 2), captain: t === 1 }));

async function mitEigenerRunde1(teil: Parameters<typeof legeMitgliedAn>[1] = {}) {
	const { mitgliedId } = await legeMitgliedAn(db(), teil);
	expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
	expect(await speichereAufstellung(db(), mitgliedId, zwei(), VOR)).toBe('ok');
	const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
	return { mitgliedId, teilnahmeId: t.id };
}

const zeilen = (teilnahmeId: number) =>
	db()
		.select({
			runde: fantasyAufstellung.runde,
			uebernommenAus: fantasyAufstellung.uebernommenAus,
			id: fantasyAufstellung.id
		})
		.from(fantasyAufstellung)
		.where(eq(fantasyAufstellung.teilnahmeId, teilnahmeId))
		.orderBy(fantasyAufstellung.runde);

beforeEach(async () => {
	await spielplan();
});

describe('Aufstellung am Stichtag festschreiben', () => {
	test('vor dem ersten Stichtag kopiert nichts', async () => {
		const { teilnahmeId } = await mitEigenerRunde1();
		expect(await schreibeFest(db(), VOR)).toBe(0);
		expect(await zeilen(teilnahmeId)).toHaveLength(1);
	});

	test('nach dem Stichtag von Runde 2 steht eine Kopie der Vorrunde mit gleichen Plätzen', async () => {
		const { teilnahmeId } = await mitEigenerRunde1();
		expect(await schreibeFest(db(), nach(r2))).toBe(1);
		const z = await zeilen(teilnahmeId);
		expect(z.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, 1]
		]);
		const plaetze = await db()
			.select()
			.from(fantasyPlatz)
			.where(eq(fantasyPlatz.aufstellungId, z[1].id));
		expect(plaetze.map((p) => [p.teamId, p.prio1, p.prio2, p.captain]).sort()).toEqual([
			[1, sp(1, 1), sp(1, 2), true],
			[2, sp(2, 1), sp(2, 2), false]
		]);
	});

	test('eine eigene Aufstellung der Runde bleibt unberührt, ein zweiter Lauf kopiert nichts', async () => {
		const { teilnahmeId, mitgliedId } = await mitEigenerRunde1();
		const mitte = new Date(r1.stichtag.getTime() + 60_000);
		const eigen2 = zwei();
		eigen2[0] = { ...eigen2[0], prio1: sp(1, 3), prio2: sp(1, 1) };
		expect(await speichereAufstellung(db(), mitgliedId, eigen2, mitte)).toBe('ok');
		expect(await schreibeFest(db(), nach(r2))).toBe(0);
		const z = await zeilen(teilnahmeId);
		expect(z.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, null]
		]);

		expect(await schreibeFest(db(), nach(r3))).toBe(1);
		expect(await schreibeFest(db(), nach(r3))).toBe(0);
	});

	test('Kette: Runde 2 und 3 verweisen auf Runde 1', async () => {
		const { teilnahmeId } = await mitEigenerRunde1();
		expect(await schreibeFest(db(), nach(r3))).toBe(2);
		const z = await zeilen(teilnahmeId);
		expect(z.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, 1],
			[3, 1]
		]);
		const g = await ladeGueltigeAufstellung(db(), teilnahmeId, r3);
		expect(g?.herkunft).toBe('vorrunde');
		expect(g?.runde).toBe(1);
	});

	test('nach dem Festschreiben ausgetreten oder gelöscht: die Kopie gilt weiter', async () => {
		for (const status of ['ausgetreten', 'geloescht']) {
			await spielplan();
			const { mitgliedId, teilnahmeId } = await mitEigenerRunde1();
			await schreibeFest(db(), nach(r2));
			await db()
				.update(mitglied)
				.set({ status, austrittAm: nach(r2) })
				.where(eq(mitglied.id, mitgliedId));
			const g = await ladeGueltigeAufstellung(db(), teilnahmeId, r2);
			expect(g?.herkunft).toBe('vorrunde');
			expect(g?.runde).toBe(1);
			expect(g?.plaetze).toHaveLength(2);
		}
	});

	test('ohne Festschreiben und ausgetreten gilt keine Aufstellung', async () => {
		const { mitgliedId, teilnahmeId } = await mitEigenerRunde1();
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date(r1.stichtag.getTime() + 1000) })
			.where(eq(mitglied.id, mitgliedId));
		expect(await ladeGueltigeAufstellung(db(), teilnahmeId, r2)).toBeNull();
	});

	test('wer vor dem Stichtag der Runde 2 ausgetreten ist, bekommt keine Kopie', async () => {
		const { mitgliedId, teilnahmeId } = await mitEigenerRunde1();
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date(r1.stichtag.getTime() + 1000) })
			.where(eq(mitglied.id, mitgliedId));
		// Entscheid 1: keine Kopie, aber der Lauf hält «keine Aufstellung» als leere Zeile fest.
		expect(await schreibeFest(db(), nach(r2))).toBe(1);
		const z = await zeilen(teilnahmeId);
		expect(z.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, null]
		]);
	});

	test('Austritt nach dem Stichtag, vor dem Lauf: die Kopie entsteht trotzdem', async () => {
		const { mitgliedId, teilnahmeId } = await mitEigenerRunde1();
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: nach(r2) })
			.where(eq(mitglied.id, mitgliedId));
		expect(await schreibeFest(db(), nach(r2))).toBe(1);
		const z = await zeilen(teilnahmeId);
		expect(z.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, 1]
		]);
	});

	test('eine Aufstellung ohne Plätze bricht den Lauf nicht ab und wird nicht kopiert', async () => {
		const { teilnahmeId } = await mitEigenerRunde1();
		await db().delete(fantasyPlatz);
		expect(await schreibeFest(db(), nach(r2))).toBe(0);
		expect(await zeilen(teilnahmeId)).toHaveLength(1);
	});
});

const plaetzeZahl = async (aufstellungId: number) =>
	(await db().select().from(fantasyPlatz).where(eq(fantasyPlatz.aufstellungId, aufstellungId)))
		.length;

describe('leere Zeilen für Stichtage ohne Mitgliedschaft', () => {
	test('ausgetreten vor dem Stichtag: der Lauf schreibt eine leere Zeile', async () => {
		const { mitgliedId, teilnahmeId } = await mitEigenerRunde1();
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date(r1.stichtag.getTime() + 1000) })
			.where(eq(mitglied.id, mitgliedId));
		expect(await schreibeFest(db(), nach(r2))).toBe(1);
		const z = await zeilen(teilnahmeId);
		expect(z.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, null]
		]);
		expect(await plaetzeZahl(z[1].id)).toBe(0);
		expect(await schreibeFest(db(), nach(r2))).toBe(0);
		expect(await zeilen(teilnahmeId)).toHaveLength(2);
	});

	test('vorgemerkt vor dem Stichtag: leere Zeile; vorgemerkt danach: Kopie', async () => {
		const davor = await mitEigenerRunde1();
		const danach = await mitEigenerRunde1();
		await db()
			.update(mitglied)
			.set({
				status: 'vorgemerkt',
				statusVorher: 'aktiv',
				vorgemerktAm: new Date(r1.stichtag.getTime() + 1000)
			})
			.where(eq(mitglied.id, davor.mitgliedId));
		await db()
			.update(mitglied)
			.set({ status: 'vorgemerkt', statusVorher: 'aktiv', vorgemerktAm: nach(r2) })
			.where(eq(mitglied.id, danach.mitgliedId));
		expect(await schreibeFest(db(), nach(r2))).toBe(2);
		const zd = await zeilen(davor.teilnahmeId);
		expect(zd.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, null]
		]);
		expect(await plaetzeZahl(zd[1].id)).toBe(0);
		const zn = await zeilen(danach.teilnahmeId);
		expect(zn.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, 1]
		]);
		expect(await plaetzeZahl(zn[1].id)).toBe(2);
	});

	test('nie aufgestellt und aktiv: keine Zeile', async () => {
		const { mitgliedId } = await legeMitgliedAn(db());
		expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		expect(await schreibeFest(db(), nach(r2))).toBe(0);
		expect(await zeilen(t.id)).toHaveLength(0);
	});

	test('bestehende Zeile bleibt, auch nach rückwirkendem Austritt', async () => {
		const { mitgliedId, teilnahmeId } = await mitEigenerRunde1();
		expect(await schreibeFest(db(), nach(r2))).toBe(1);
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date(r1.stichtag.getTime() + 1000) })
			.where(eq(mitglied.id, mitgliedId));
		expect(await schreibeFest(db(), nach(r2))).toBe(0);
		const z = await zeilen(teilnahmeId);
		expect(z.map((x) => [x.runde, x.uebernommenAus])).toEqual([
			[1, null],
			[2, 1]
		]);
		expect(await plaetzeZahl(z[1].id)).toBe(2);
	});
});
