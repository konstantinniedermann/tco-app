import { count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { legeBeispielFantasyAn, entferneBeispielFantasy } from '../../scripts/beispiel-fantasy.ts';
import { legeBeispielInterclubAn } from '../../scripts/beispiel-interclub.ts';
import { beginnDesTagesInZuerich, heuteInZuerich, plusTage } from '../../src/lib/server/datum.ts';
import { fantasyTeilnahme, icBegegnung, icTeam } from '../../src/lib/server/db/schema.ts';
import { ladeFantasyStand } from '../../src/lib/server/fantasy/einstieg.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from '../../src/lib/server/fantasy/runde.ts';
import { ladeWertung } from '../../src/lib/server/fantasy/wertung.ts';
import { legeEigeneDatenbankAn, type EigeneDatenbank } from '../hilfen/eigene-datenbank.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('beispielfantasy');
	await legeBeispielInterclubAn(eigene.db, new Date('2026-12-09T10:00:00Z'));
}, 60_000);
afterAll(async () => {
	await eigene.abbauen();
});

// Beginn des Tages heute + 4 in Zürich: Hierhin liegt der Stichtag der offenen Runde 3.
const stichtagRunde3 = (jetzt: Date) => beginnDesTagesInZuerich(plusTage(heuteInZuerich(jetzt), 4));

describe('Beispiel-Saison für TCO Fantasy', () => {
	test('A-FANTASY-BEISPIEL-01: Runde 3 ist offen, Runde 1 und 2 haben Punkte, Stichtag Runde 3 = heute + 4', async () => {
		const { db } = eigene;
		const jetzt = new Date('2026-12-09T10:00:00Z');
		const quelleZeilen = await db.select().from(icBegegnung).where(eq(icBegegnung.saison, 2026));
		const { saison } = await legeBeispielFantasyAn(db, jetzt);
		expect(saison).toBe(2027);
		expect(await ladeFantasySaison(db)).toBe(2027);

		const runden = await ladeRunden(db, 2027);
		expect(offeneRunde(runden, jetzt)?.nummer).toBe(3);

		const wertung = await ladeWertung(db, 2027, jetzt);
		for (const nummer of [1, 2]) {
			const r = wertung.runden.find((x) => x.nummer === nummer);
			expect(r?.rangliste.some((z) => z.zehntel > 0)).toBe(true);
		}

		expect(runden.find((r) => r.nummer === 3)?.stichtag).toEqual(stichtagRunde3(jetzt));
		// Auf Mitglieder-Ebene: Alle sechs haben in Runde 1 Punkte.
		const eins = wertung.runden.find((x) => x.nummer === 1)!.rangliste;
		expect(eins).toHaveLength(6);
		expect(eins.every((z) => z.zehntel > 0)).toBe(true);
		const ziel = await db.select().from(icBegegnung).where(eq(icBegegnung.saison, 2027));
		expect(ziel).toHaveLength(quelleZeilen.length);
	});

	test('A-FANTASY-BEISPIEL-02: sechs Mitspielende, ein zweiter Lauf ersetzt die Kopie', async () => {
		const { db } = eigene;
		const jetzt = new Date('2026-12-09T10:00:00Z');
		await legeBeispielFantasyAn(db, jetzt);
		expect((await ladeFantasyStand(db, jetzt))?.teilnehmende).toBe(6);
		const teamsErst = await db.select({ n: count() }).from(icTeam).where(eq(icTeam.saison, 2027));

		await legeBeispielFantasyAn(db, jetzt);
		expect((await ladeFantasyStand(db, jetzt))?.teilnehmende).toBe(6);
		const teamsZweit = await db.select({ n: count() }).from(icTeam).where(eq(icTeam.saison, 2027));
		expect(teamsZweit[0].n).toBe(teamsErst[0].n);
		expect(teamsZweit[0].n).toBe(
			(await db.select({ n: count() }).from(icTeam).where(eq(icTeam.saison, 2026)))[0].n
		);
	});

	test('A-FANTASY-BEISPIEL-03: ohne Mitspielende gibt es keine Teilnahme', async () => {
		const { db } = eigene;
		const jetzt = new Date('2026-12-09T10:00:00Z');
		await legeBeispielFantasyAn(db, jetzt, { mitspielende: false });
		expect((await ladeFantasyStand(db, jetzt))?.teilnehmende).toBe(0);
	});

	test('A-FANTASY-BEISPIEL-04: entfernen stellt die Quelle wieder her', async () => {
		const { db } = eigene;
		const jetzt = new Date('2026-12-09T10:00:00Z');
		await legeBeispielFantasyAn(db, jetzt);
		await entferneBeispielFantasy(db, 2027);
		expect(await ladeFantasySaison(db)).toBe(2026);
		const rest = await db
			.select({ n: count() })
			.from(fantasyTeilnahme)
			.where(eq(fantasyTeilnahme.saison, 2027));
		expect(rest[0].n).toBe(0);
		expect(
			(await db.select({ n: count() }).from(icBegegnung).where(eq(icBegegnung.saison, 2027)))[0].n
		).toBe(0);
	});

	test('A-FANTASY-BEISPIEL-05: Runde 3 ist offen mit Stichtag heute + 4, an 14 Tagen in Folge', async () => {
		const { db } = eigene;
		for (let tag = 0; tag < 14; tag++) {
			const jetzt = new Date(Date.UTC(2026, 11, 1 + tag, 10));
			await legeBeispielFantasyAn(db, jetzt, { mitspielende: false });
			const runden = await ladeRunden(db, 2027);
			expect(offeneRunde(runden, jetzt)?.nummer).toBe(3);
			expect(runden.find((r) => r.nummer === 3)?.stichtag).toEqual(stichtagRunde3(jetzt));
		}
	}, 120_000);
});
