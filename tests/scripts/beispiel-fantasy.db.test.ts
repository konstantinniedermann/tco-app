import { spawnSync } from 'node:child_process';
import { and, count, eq, ne } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
	entferneBeispielFantasy,
	istBeispielKopie,
	legeBeispielFantasyAn
} from '../../scripts/beispiel-fantasy.ts';
import { legeBeispielInterclubAn } from '../../scripts/beispiel-interclub.ts';
import { beginnDesTagesInZuerich, heuteInZuerich, plusTage } from '../../src/lib/server/datum.ts';
import type { Db } from '../../src/lib/server/db/index.ts';
import {
	fantasyGemeldet,
	fantasySpieler,
	fantasyTeilnahme,
	fantasyVorgabe,
	icBegegnung,
	icPartie,
	icStand,
	icTeam
} from '../../src/lib/server/db/schema.ts';
import { ladeFantasyStand } from '../../src/lib/server/fantasy/einstieg.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from '../../src/lib/server/fantasy/runde.ts';
import { ladeWaehlbareTeams } from '../../src/lib/server/fantasy/spieler.ts';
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
		// Die Spieler-Schlüssel legt das Skript an, nicht erst das Lesen einer Seite.
		expect((await db.select().from(fantasySpieler)).length).toBeGreaterThan(0);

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
		expect(await entferneBeispielFantasy(db)).toBe(2027);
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

	test('A-FANTASY-BEISPIEL-11: neuer Lauf und entfernen löschen die Merker der Fantasy-Pushes der Kopie (#108)', async () => {
		const { db } = eigene;
		const jetzt = new Date('2026-12-09T10:00:00Z');
		const merker = (saison: number) => ({
			saison,
			runde: 1,
			art: 'resultat' as const,
			gemeldetAm: jetzt
		});
		const merkerVon = async (saison: number) =>
			(
				await db
					.select({ n: count() })
					.from(fantasyGemeldet)
					.where(eq(fantasyGemeldet.saison, saison))
			)[0].n;
		await legeBeispielFantasyAn(db, jetzt);
		await db.insert(fantasyGemeldet).values([merker(2026), merker(2027)]);
		await legeBeispielFantasyAn(db, jetzt);
		expect(await merkerVon(2027)).toBe(0);
		await db.insert(fantasyGemeldet).values(merker(2027));
		expect(await entferneBeispielFantasy(db)).toBe(2027);
		expect(await merkerVon(2027)).toBe(0);
		expect(await merkerVon(2026)).toBe(1);
		await db.delete(fantasyGemeldet);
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

// Nur die Beispieldaten 2026 bleiben stehen, wie in einer frischen Datenbank.
async function nurDieQuelle(db: Db): Promise<void> {
	await db.delete(fantasyTeilnahme).where(ne(fantasyTeilnahme.saison, 2026));
	await db.delete(fantasyVorgabe).where(ne(fantasyVorgabe.saison, 2026));
	await db.delete(icStand).where(ne(icStand.saison, 2026));
	await db.delete(icTeam).where(ne(icTeam.saison, 2026));
}

const anzahl = async (db: Db, tabelle: typeof icTeam | typeof icBegegnung, saison: number) =>
	(await db.select({ n: count() }).from(tabelle).where(eq(tabelle.saison, saison)))[0].n;

describe('Beispiel-Saison über den Jahreswechsel: die Kopie steht in den Daten, nicht im Kalender', () => {
	for (const [wann, jetzt] of [
		['Ende Dezember', new Date('2026-12-28T10:00:00Z')],
		['Mitte Januar', new Date('2027-01-15T10:00:00Z')]
	] as const) {
		test(`A-FANTASY-BEISPIEL-06: ${wann}: frische Datenbank → Kopie 2027 mit wählbaren Teams in Runde 1; ein zweiter Lauf ersetzt sie`, async () => {
			const { db } = eigene;
			await nurDieQuelle(db);
			const { saison } = await legeBeispielFantasyAn(db, jetzt);
			expect(saison).toBe(2027);
			const runden = await ladeRunden(db, 2027);
			const runde1 = runden.find((r) => r.nummer === 1)!;
			expect((await ladeWaehlbareTeams(db, 2027, runde1)).length).toBeGreaterThan(0);
			expect(offeneRunde(runden, jetzt)?.nummer).toBe(3);
			// Die erfundenen Aufstellungen gibt es nur mit Vorsaison: alle sechs haben in Runde 1 Punkte.
			const eins = (await ladeWertung(db, 2027, jetzt)).runden.find((r) => r.nummer === 1)!;
			expect(eins.rangliste).toHaveLength(6);
			expect(eins.rangliste.every((z) => z.zehntel > 0)).toBe(true);
			expect(await istBeispielKopie(db, 2027)).toBe(true);

			expect((await legeBeispielFantasyAn(db, jetzt)).saison).toBe(2027);
			expect((await ladeFantasyStand(db, jetzt))?.teilnehmende).toBe(6);
			expect(await anzahl(db, icTeam, 2028)).toBe(0);
			expect(await anzahl(db, icTeam, 2027)).toBe(await anzahl(db, icTeam, 2026));
		}, 60_000);
	}

	test('A-FANTASY-BEISPIEL-07: eine im Januar angelegte Kopie: entfernen trifft die Kopie samt Vorgaben, die Quelle bleibt', async () => {
		const { db } = eigene;
		await nurDieQuelle(db);
		await legeBeispielFantasyAn(db, new Date('2027-01-15T10:00:00Z'));
		await db.insert(fantasyVorgabe).values({ saison: 2027, teamId: 1, stId: 1 });
		const begegnungen2026 = await anzahl(db, icBegegnung, 2026);

		expect(await entferneBeispielFantasy(db)).toBe(2027);
		expect(await anzahl(db, icTeam, 2027)).toBe(0);
		expect(await anzahl(db, icBegegnung, 2026)).toBe(begegnungen2026);
		const vorgaben = await db
			.select({ n: count() })
			.from(fantasyVorgabe)
			.where(eq(fantasyVorgabe.saison, 2027));
		expect(vorgaben[0].n).toBe(0);
		const teilnahmen = await db
			.select({ n: count() })
			.from(fantasyTeilnahme)
			.where(eq(fantasyTeilnahme.saison, 2027));
		expect(teilnahmen[0].n).toBe(0);
	}, 60_000);

	test('A-FANTASY-BEISPIEL-08: ohne Kopie löscht entfernen nichts', async () => {
		const { db } = eigene;
		await nurDieQuelle(db);
		const vorher = await anzahl(db, icBegegnung, 2026);
		expect(await istBeispielKopie(db, 2026)).toBe(false);
		expect(await entferneBeispielFantasy(db)).toBeNull();
		expect(await anzahl(db, icBegegnung, 2026)).toBe(vorher);
	});

	test('A-FANTASY-BEISPIEL-09: weicht eine Partie ab, ist die Saison echt: nicht entfernen, die Kopie kommt danach', async () => {
		const { db } = eigene;
		await nurDieQuelle(db);
		await legeBeispielFantasyAn(db, new Date('2026-12-28T10:00:00Z'), { mitspielende: false });
		const [partie] = await db.select().from(icPartie).where(eq(icPartie.saison, 2027)).limit(1);
		await db
			.update(icPartie)
			.set({ saetze: [...partie.saetze, '6:0'] })
			.where(
				and(
					eq(icPartie.saison, 2027),
					eq(icPartie.teamId, partie.teamId),
					eq(icPartie.begegnungId, partie.begegnungId),
					eq(icPartie.art, partie.art),
					eq(icPartie.position, partie.position)
				)
			);
		const vorher = await anzahl(db, icBegegnung, 2027);
		expect(await istBeispielKopie(db, 2027)).toBe(false);
		expect(await entferneBeispielFantasy(db)).toBeNull();
		expect(await anzahl(db, icBegegnung, 2027)).toBe(vorher);

		const jetzt = new Date('2027-01-15T10:00:00Z');
		expect((await legeBeispielFantasyAn(db, jetzt, { mitspielende: false })).saison).toBe(2028);
		expect(await anzahl(db, icBegegnung, 2027)).toBe(vorher);
		expect(await istBeispielKopie(db, 2028)).toBe(true);
	}, 60_000);

	test('A-FANTASY-BEISPIEL-10: `--weg` ohne Kopie endet mit Fehlercode und festem Text', async () => {
		const { db, url } = eigene;
		await nurDieQuelle(db);
		const lauf = spawnSync(process.execPath, ['scripts/beispiel-fantasy.ts', '--weg'], {
			encoding: 'utf8',
			env: { ...process.env, DATABASE_URL: url }
		});
		expect(lauf.status).toBe(1);
		expect(lauf.stderr.trim()).toBe(
			'beispiel-fantasy: keine Beispiel-Saison gefunden, nichts entfernt'
		);
		expect(await anzahl(db, icTeam, 2026)).toBeGreaterThan(0);
	}, 60_000);
});
