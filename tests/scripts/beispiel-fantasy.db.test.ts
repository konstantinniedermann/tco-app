import { and, count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { legeBeispielFantasyAn, entferneBeispielFantasy } from '../../scripts/beispiel-fantasy.ts';
import { legeBeispielInterclubAn } from '../../scripts/beispiel-interclub.ts';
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

const wochentag = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

describe('Beispiel-Saison für TCO Fantasy', () => {
	test('A-FANTASY-BEISPIEL-01: Runde 3 ist offen, Runde 1 und 2 haben Punkte, Wochentage bleiben', async () => {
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

		const ziel = await db.select().from(icBegegnung).where(eq(icBegegnung.saison, 2027));
		expect(ziel).toHaveLength(quelleZeilen.length);
		for (const z of ziel) {
			const q = quelleZeilen.find((x) => x.teamId === z.teamId && x.begegnungId === z.begegnungId)!;
			expect(wochentag(z.datum)).toBe(wochentag(q.datum));
		}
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
			.where(and(eq(fantasyTeilnahme.saison, 2027)));
		expect(rest[0].n).toBe(0);
		expect(
			(await db.select({ n: count() }).from(icBegegnung).where(eq(icBegegnung.saison, 2027)))[0].n
		).toBe(0);
	});

	test('A-FANTASY-BEISPIEL-05: passt für jeden Wochentag', async () => {
		const { db } = eigene;
		for (let tag = 0; tag < 14; tag++) {
			const jetzt = new Date(Date.UTC(2026, 11, 1 + tag, 10));
			await legeBeispielFantasyAn(db, jetzt, { mitspielende: false });
			const runden = await ladeRunden(db, 2027);
			expect(offeneRunde(runden, jetzt)?.nummer).toBe(3);
		}
	}, 120_000);
});
