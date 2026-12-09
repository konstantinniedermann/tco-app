// TCO Fantasy: Teilnahme, Aufstellung der offenen Runde speichern und die für eine Runde
// gültige Aufstellung bestimmen (FR-59, FR-62). Keine HTTP-Kenntnis; Zeit kommt hinein.
import { and, asc, desc, eq, lt } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import {
	fantasyAufstellung,
	fantasyPlatz,
	fantasyTeilnahme,
	konto,
	mitglied
} from '../db/schema.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from './runde.ts';
import type { Runde } from './runde.ts';
import { ladeWaehlbareTeams } from './spieler.ts';

// Prio1 und Prio2 sind Personennummern (st_id), nie für die Oberfläche.
export type Platz = { teamId: number; prio1: number; prio2: number; captain: boolean };

export const MAX_PLAETZE = 6;

export async function ladeTeilnahme(
	db: Db,
	mitgliedId: number,
	saison: number
): Promise<{ id: number; seit: Date } | null> {
	const [z] = await db
		.select({ id: fantasyTeilnahme.id, seit: fantasyTeilnahme.seit })
		.from(fantasyTeilnahme)
		.where(and(eq(fantasyTeilnahme.mitgliedId, mitgliedId), eq(fantasyTeilnahme.saison, saison)));
	return z ?? null;
}

// Teilnahme einer Saison nach ihrer Nummer, mit dem Mitglied.
export async function ladeTeilnahmeNachId(
	db: Db,
	id: number,
	saison: number
): Promise<{ id: number; mitgliedId: number } | null> {
	const [z] = await db
		.select({ id: fantasyTeilnahme.id, mitgliedId: fantasyTeilnahme.mitgliedId })
		.from(fantasyTeilnahme)
		.where(and(eq(fantasyTeilnahme.id, id), eq(fantasyTeilnahme.saison, saison)));
	return z ?? null;
}

// Saison und offene Runde; sonst das passende Ergebnis-Wort.
async function offen(
	db: Db,
	jetzt: Date
): Promise<{ saison: number; runde: Runde } | 'keine-saison' | 'geschlossen'> {
	const saison = await ladeFantasySaison(db);
	if (saison === null) return 'keine-saison';
	const runde = offeneRunde(await ladeRunden(db, saison), jetzt);
	return runde === null ? 'geschlossen' : { saison, runde };
}

export async function machMit(
	db: Db,
	mitgliedId: number,
	jetzt: Date
): Promise<'ok' | 'keine-saison' | 'geschlossen'> {
	const o = await offen(db, jetzt);
	if (typeof o === 'string') return o;
	const neu = await db
		.insert(fantasyTeilnahme)
		.values({ mitgliedId, saison: o.saison, seit: jetzt })
		.onConflictDoNothing()
		.returning({ id: fantasyTeilnahme.id });
	// Das Thema «Fantasy» geht nur beim ersten Beitritt an (#108); ein abgestelltes bleibt aus.
	if (neu.length > 0)
		await db.update(konto).set({ themaFantasy: true }).where(eq(konto.mitgliedId, mitgliedId));
	return 'ok';
}

export async function speichereAufstellung(
	db: Db,
	mitgliedId: number,
	plaetze: Platz[],
	jetzt: Date
): Promise<'ok' | 'keine-saison' | 'geschlossen' | 'nicht-dabei' | 'unpassend'> {
	const o = await offen(db, jetzt);
	if (typeof o === 'string') return o;
	const teilnahme = await ladeTeilnahme(db, mitgliedId, o.saison);
	if (!teilnahme) return 'nicht-dabei';

	const teams = await ladeWaehlbareTeams(db, o.saison, o.runde);
	if (plaetze.length !== Math.min(MAX_PLAETZE, teams.length)) return 'unpassend';
	if (plaetze.filter((p) => p.captain).length !== 1) return 'unpassend';
	const gesehen = new Set<number>();
	for (const p of plaetze) {
		const team = teams.find((t) => t.teamId === p.teamId);
		if (!team || gesehen.has(p.teamId)) return 'unpassend';
		gesehen.add(p.teamId);
		const erlaubt = new Set(team.spieler.map((s) => s.stId));
		if (p.prio1 === p.prio2 || !erlaubt.has(p.prio1) || !erlaubt.has(p.prio2)) return 'unpassend';
	}

	await db.transaction(async (tx) => {
		const [auf] = await tx
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: teilnahme.id, runde: o.runde.nummer, gespeichertAm: jetzt })
			.onConflictDoUpdate({
				target: [fantasyAufstellung.teilnahmeId, fantasyAufstellung.runde],
				set: { gespeichertAm: jetzt, uebernommenAus: null }
			})
			.returning({ id: fantasyAufstellung.id });
		await tx.delete(fantasyPlatz).where(eq(fantasyPlatz.aufstellungId, auf.id));
		await tx.insert(fantasyPlatz).values(
			plaetze.map((p) => ({
				aufstellungId: auf.id,
				teamId: p.teamId,
				prio1: p.prio1,
				prio2: p.prio2,
				captain: p.captain
			}))
		);
	});
	return 'ok';
}

export type GueltigeAufstellung = {
	herkunft: 'eigene' | 'vorrunde';
	runde: number;
	plaetze: Platz[];
};

async function plaetzeVon(db: Db, aufstellungId: number): Promise<Platz[]> {
	return db
		.select({
			teamId: fantasyPlatz.teamId,
			prio1: fantasyPlatz.prio1,
			prio2: fantasyPlatz.prio2,
			captain: fantasyPlatz.captain
		})
		.from(fantasyPlatz)
		.where(eq(fantasyPlatz.aufstellungId, aufstellungId))
		.orderBy(asc(fantasyPlatz.teamId));
}

// Die Zeile der Runde gilt immer (eigene oder am Stichtag festgeschriebene Kopie). Sonst die
// jüngste eigene einer früheren Runde, solange das Mitglied aktiv ist und nicht vor dem Stichtag
// der Runde ausgetreten war; ein ausgetretenes Mitglied gilt nur für Stichtage bis zum Austritt.
export async function ladeGueltigeAufstellung(
	db: Db,
	teilnahmeId: number,
	runde: Runde
): Promise<GueltigeAufstellung | null> {
	const [eigene] = await db
		.select({ id: fantasyAufstellung.id, uebernommenAus: fantasyAufstellung.uebernommenAus })
		.from(fantasyAufstellung)
		.where(
			and(
				eq(fantasyAufstellung.teilnahmeId, teilnahmeId),
				eq(fantasyAufstellung.runde, runde.nummer)
			)
		);
	if (eigene) {
		// Eine am Stichtag festgeschriebene Kopie gilt als Aufstellung der Vorrunde.
		return eigene.uebernommenAus === null
			? { herkunft: 'eigene', runde: runde.nummer, plaetze: await plaetzeVon(db, eigene.id) }
			: {
					herkunft: 'vorrunde',
					runde: eigene.uebernommenAus,
					plaetze: await plaetzeVon(db, eigene.id)
				};
	}

	const [m] = await db
		.select({ status: mitglied.status, austrittAm: mitglied.austrittAm })
		.from(fantasyTeilnahme)
		.innerJoin(mitglied, eq(mitglied.id, fantasyTeilnahme.mitgliedId))
		.where(eq(fantasyTeilnahme.id, teilnahmeId));
	if (!m) return null;
	// Wer vor dem Stichtag austrat, zählt nicht mehr; ein Ausgetretener braucht ein Austrittsdatum.
	if (m.austrittAm !== null && m.austrittAm < runde.stichtag) return null;
	if (m.status === 'ausgetreten' ? m.austrittAm === null : m.status !== 'aktiv') return null;

	const [frueher] = await db
		.select({
			id: fantasyAufstellung.id,
			runde: fantasyAufstellung.runde,
			uebernommenAus: fantasyAufstellung.uebernommenAus
		})
		.from(fantasyAufstellung)
		.where(
			and(
				eq(fantasyAufstellung.teilnahmeId, teilnahmeId),
				lt(fantasyAufstellung.runde, runde.nummer)
			)
		)
		.orderBy(desc(fantasyAufstellung.runde))
		.limit(1);
	if (!frueher) return null;
	return {
		herkunft: 'vorrunde',
		runde: frueher.uebernommenAus ?? frueher.runde,
		plaetze: await plaetzeVon(db, frueher.id)
	};
}
