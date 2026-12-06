// TCO Fantasy: offene Runde und ihr Stichtag aus dem gespeicherten Interclub-Spielplan (FR-58).
import { and, desc, eq, or, sql } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import { icBegegnung, icEntscheid, icTeam } from '../db/schema.ts';
import { beginnDesTagesInZuerich } from '../datum.ts';

// `teams`: Team-Nummern mit einer eigenen Begegnung in dieser Runde, sortiert.
export type Runde = { nummer: number; stichtag: Date; teams: number[] };

export async function ladeFantasySaison(db: Db): Promise<number | null> {
	const [zeile] = await db
		.select({ saison: icTeam.saison })
		.from(icTeam)
		.where(eq(icTeam.wettbewerb, 'ic'))
		.orderBy(desc(icTeam.saison))
		.limit(1);
	return zeile?.saison ?? null;
}

// Stichtag einer Runde: Beginn des Tages (Zürich) des frühesten eigenen Spiels, also Freitag 24 Uhr
// bei Spielen ab Samstag und Montag 24 Uhr bei 65+ dienstags. Spiele anderer Vereine zählen nicht.
export async function ladeRunden(db: Db, saison: number): Promise<Runde[]> {
	const gruppe = await db
		.select({ teamId: icBegegnung.teamId, runde: icBegegnung.runde, datum: icBegegnung.datum })
		.from(icBegegnung)
		.innerJoin(
			icTeam,
			and(eq(icTeam.saison, icBegegnung.saison), eq(icTeam.teamId, icBegegnung.teamId))
		)
		.where(
			and(
				eq(icBegegnung.saison, saison),
				eq(icTeam.wettbewerb, 'ic'),
				or(eq(icBegegnung.heim, icTeam.teamName), eq(icBegegnung.gast, icTeam.teamName))
			)
		);
	const entscheide = await db
		.select({ teamId: icEntscheid.teamId, runde: icEntscheid.runde, datum: icEntscheid.datum })
		.from(icEntscheid)
		.innerJoin(
			icTeam,
			and(eq(icTeam.saison, icEntscheid.saison), eq(icTeam.teamId, icEntscheid.teamId))
		)
		.where(
			and(
				eq(icEntscheid.saison, saison),
				eq(icTeam.wettbewerb, 'ic'),
				sql`(${icEntscheid.heimId} = ${icEntscheid.teamId} or ${icEntscheid.gastId} = ${icEntscheid.teamId})`
			)
		);

	const frueh = new Map<number, string>();
	const teams = new Map<number, Set<number>>();
	for (const z of [...gruppe, ...entscheide]) {
		const bisher = frueh.get(z.runde);
		if (bisher === undefined || z.datum < bisher) frueh.set(z.runde, z.datum);
		const menge = teams.get(z.runde) ?? new Set<number>();
		menge.add(z.teamId);
		teams.set(z.runde, menge);
	}

	const runden: Runde[] = [];
	for (const [nummer, datum] of frueh) {
		const stichtag = beginnDesTagesInZuerich(datum);
		if (stichtag === null) continue;
		runden.push({ nummer, stichtag, teams: [...teams.get(nummer)!].sort((a, b) => a - b) });
	}
	return runden.sort((a, b) => a.nummer - b.nummer);
}

// Die kleinste Runde, deren Stichtag noch nicht erreicht ist.
export function offeneRunde(runden: Runde[], jetzt: Date): Runde | null {
	return runden.find((r) => jetzt < r.stichtag) ?? null;
}
