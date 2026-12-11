// TCO Fantasy: Teilnahme, Aufstellung der offenen Runde speichern und die für eine Runde
// gültige Aufstellung bestimmen (FR-59, FR-62). Keine HTTP-Kenntnis; Zeit kommt hinein.
import { and, asc, eq, inArray, lte } from 'drizzle-orm';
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
	// Teilnahme und Thema in einem Schritt: scheitert eines, bleibt keines.
	await db.transaction(async (tx) => {
		const neu = await tx
			.insert(fantasyTeilnahme)
			.values({ mitgliedId, saison: o.saison, seit: jetzt })
			.onConflictDoNothing()
			.returning({ id: fantasyTeilnahme.id });
		// Das Thema «Fantasy» geht nur beim ersten Beitritt an (#108); ein abgestelltes bleibt aus.
		if (neu.length > 0)
			await tx.update(konto).set({ themaFantasy: true }).where(eq(konto.mitgliedId, mitgliedId));
	});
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

export type PersonStand = {
	status: string;
	austrittAm: Date | null;
	vorgemerktAm: Date | null;
};

// Eine Zeile ohne Plätze ist die Feststellung «keine Aufstellung» (ein Lauf hat sie geschrieben).
export type AufstellungsZeile = {
	runde: number;
	uebernommenAus: number | null;
	plaetze: Platz[];
};

// War die Person am Stichtag Mitglied? Austritt und Löschvormerkung vor dem Stichtag beenden die
// Übernahme; am Stichtag selbst gilt die Runde noch. Ein Ausgetretener braucht ein Austrittsdatum.
export function mitgliedAmStichtag(p: PersonStand, stichtag: Date): boolean {
	if (p.austrittAm !== null && p.austrittAm < stichtag) return false;
	if (p.vorgemerktAm !== null && p.vorgemerktAm < stichtag) return false;
	if (p.status === 'aktiv') return true;
	if (p.status === 'ausgetreten') return p.austrittAm !== null;
	if (p.status === 'vorgemerkt') return p.vorgemerktAm !== null;
	return false;
}

// Die Zeile der Runde gilt immer (eigene oder am Stichtag festgeschriebene Kopie); ist sie leer,
// gibt es keine Aufstellung. Sonst die jüngste Zeile mit Plätzen einer früheren Runde, solange die
// Person am Stichtag Mitglied war.
export function waehleGueltige(
	zeilen: AufstellungsZeile[],
	p: PersonStand,
	runde: Pick<Runde, 'nummer' | 'stichtag'>
): GueltigeAufstellung | null {
	const eigene = zeilen.find((z) => z.runde === runde.nummer);
	if (eigene) {
		if (eigene.plaetze.length === 0) return null;
		// Eine am Stichtag festgeschriebene Kopie gilt als Aufstellung der Vorrunde.
		return eigene.uebernommenAus === null
			? { herkunft: 'eigene', runde: runde.nummer, plaetze: eigene.plaetze }
			: { herkunft: 'vorrunde', runde: eigene.uebernommenAus, plaetze: eigene.plaetze };
	}
	if (!mitgliedAmStichtag(p, runde.stichtag)) return null;
	const frueher = zeilen
		.filter((z) => z.runde < runde.nummer && z.plaetze.length > 0)
		.sort((a, b) => b.runde - a.runde)[0];
	if (!frueher) return null;
	return {
		herkunft: 'vorrunde',
		runde: frueher.uebernommenAus ?? frueher.runde,
		plaetze: frueher.plaetze
	};
}

export async function ladeGueltigeAufstellung(
	db: Db,
	teilnahmeId: number,
	runde: Runde
): Promise<GueltigeAufstellung | null> {
	const [m] = await db
		.select({
			status: mitglied.status,
			austrittAm: mitglied.austrittAm,
			vorgemerktAm: mitglied.vorgemerktAm
		})
		.from(fantasyTeilnahme)
		.innerJoin(mitglied, eq(mitglied.id, fantasyTeilnahme.mitgliedId))
		.where(eq(fantasyTeilnahme.id, teilnahmeId));
	if (!m) return null;

	const kopfzeilen = await db
		.select({
			id: fantasyAufstellung.id,
			runde: fantasyAufstellung.runde,
			uebernommenAus: fantasyAufstellung.uebernommenAus
		})
		.from(fantasyAufstellung)
		.where(
			and(
				eq(fantasyAufstellung.teilnahmeId, teilnahmeId),
				lte(fantasyAufstellung.runde, runde.nummer)
			)
		);
	const zeilen: AufstellungsZeile[] = [];
	for (const k of kopfzeilen)
		zeilen.push({
			runde: k.runde,
			uebernommenAus: k.uebernommenAus,
			plaetze: await plaetzeVon(db, k.id)
		});
	return waehleGueltige(zeilen, m, runde);
}

export type TeilnahmeDaten = {
	teilnahmeId: number;
	mitgliedId: number;
	vorname: string;
	nachname: string;
	rufname: string | null;
	stand: PersonStand;
	zeilen: AufstellungsZeile[];
};

// Alle Teilnahmen einer Saison (oder nur eine) mit Person, Stand und allen Aufstellungen, in
// höchstens drei Abfragen, unabhängig von der Zahl der Teilnahmen.
export async function ladeAufstellungenDerSaison(
	db: Db,
	saison: number,
	teilnahmeId?: number
): Promise<TeilnahmeDaten[]> {
	const bedingung =
		teilnahmeId === undefined
			? eq(fantasyTeilnahme.saison, saison)
			: and(eq(fantasyTeilnahme.saison, saison), eq(fantasyTeilnahme.id, teilnahmeId));
	const teilnahmen = await db
		.select({
			teilnahmeId: fantasyTeilnahme.id,
			mitgliedId: fantasyTeilnahme.mitgliedId,
			vorname: mitglied.vorname,
			nachname: mitglied.nachname,
			rufname: mitglied.rufname,
			status: mitglied.status,
			austrittAm: mitglied.austrittAm,
			vorgemerktAm: mitglied.vorgemerktAm
		})
		.from(fantasyTeilnahme)
		.innerJoin(mitglied, eq(mitglied.id, fantasyTeilnahme.mitgliedId))
		.where(bedingung);
	if (teilnahmen.length === 0) return [];

	const kopfzeilen = await db
		.select({
			id: fantasyAufstellung.id,
			teilnahmeId: fantasyAufstellung.teilnahmeId,
			runde: fantasyAufstellung.runde,
			uebernommenAus: fantasyAufstellung.uebernommenAus
		})
		.from(fantasyAufstellung)
		.innerJoin(fantasyTeilnahme, eq(fantasyTeilnahme.id, fantasyAufstellung.teilnahmeId))
		.where(bedingung)
		.orderBy(asc(fantasyAufstellung.runde));
	const plaetze =
		kopfzeilen.length === 0
			? []
			: await db
					.select({
						aufstellungId: fantasyPlatz.aufstellungId,
						teamId: fantasyPlatz.teamId,
						prio1: fantasyPlatz.prio1,
						prio2: fantasyPlatz.prio2,
						captain: fantasyPlatz.captain
					})
					.from(fantasyPlatz)
					.where(
						inArray(
							fantasyPlatz.aufstellungId,
							kopfzeilen.map((k) => k.id)
						)
					)
					.orderBy(asc(fantasyPlatz.teamId));

	const plaetzeJe = new Map<number, Platz[]>();
	for (const { aufstellungId, ...platz } of plaetze)
		plaetzeJe.set(aufstellungId, [...(plaetzeJe.get(aufstellungId) ?? []), platz]);
	const zeilenJe = new Map<number, AufstellungsZeile[]>();
	for (const k of kopfzeilen)
		zeilenJe.set(k.teilnahmeId, [
			...(zeilenJe.get(k.teilnahmeId) ?? []),
			{ runde: k.runde, uebernommenAus: k.uebernommenAus, plaetze: plaetzeJe.get(k.id) ?? [] }
		]);

	return teilnahmen.map(({ status, austrittAm, vorgemerktAm, ...person }) => ({
		...person,
		stand: { status, austrittAm, vorgemerktAm },
		zeilen: zeilenJe.get(person.teilnahmeId) ?? []
	}));
}
