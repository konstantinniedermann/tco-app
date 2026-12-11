// TCO Fantasy: welche Teams und Spieler für eine Runde wählbar sind (FR-57), und die
// Spieler-Schlüssel, die die Oberfläche statt der Personennummer bekommt.
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import {
	fantasySpieler,
	fantasyVorgabe,
	icBegegnung,
	icEntscheid,
	icSpieler,
	icTeam
} from '../db/schema.ts';
import { BEREICH } from '../../turnier/klassierung.ts';
import { ordneTeams } from '../../interclub/reihenfolge.ts';
import { ladeFantasySaison, type Runde } from './runde.ts';

// Stärke einer Klassierung: N1 = 13 … R9 = 1; unbekannt oder «keine» = 0.
export function stufe(klassierung: string | null): number {
	const i = BEREICH.findIndex((k) => k === klassierung);
	return i < 0 ? 0 : BEREICH.length - i;
}

export type WaehlbarerSpieler = {
	stId: number;
	schluessel: number;
	name: string;
	klassierung: string;
};
export type WaehlbaresTeam = {
	teamId: number;
	teamName: string;
	liga: string;
	spieler: WaehlbarerSpieler[];
};

// Runde und Datum einer Begegnung, egal ob Gruppenspiel oder Auf-/Abstiegsspiel.
const rundeVon = sql<number | null>`coalesce(${icBegegnung.runde}, ${icEntscheid.runde})`;
const datumVon = sql<string | null>`coalesce(${icBegegnung.datum}, ${icEntscheid.datum})`;

export function mitBegegnung(db: Db) {
	return db
		.select({
			saison: icSpieler.saison,
			teamId: icSpieler.teamId,
			begegnungId: icSpieler.begegnungId,
			stId: icSpieler.stId,
			name: icSpieler.name,
			klassierung: icSpieler.klassierung,
			runde: rundeVon,
			datum: datumVon
		})
		.from(icSpieler)
		.leftJoin(
			icBegegnung,
			and(
				eq(icBegegnung.saison, icSpieler.saison),
				eq(icBegegnung.teamId, icSpieler.teamId),
				eq(icBegegnung.begegnungId, icSpieler.begegnungId)
			)
		)
		.leftJoin(
			icEntscheid,
			and(
				eq(icEntscheid.saison, icSpieler.saison),
				eq(icEntscheid.teamId, icSpieler.teamId),
				eq(icEntscheid.begegnungId, icSpieler.begegnungId)
			)
		);
}

type Eintrag = { saison: number; begegnungId: number; datum: string | null };
export const juenger = (a: Eintrag, b: Eintrag): boolean =>
	(a.saison - b.saison ||
		(a.datum ?? '').localeCompare(b.datum ?? '') ||
		a.begegnungId - b.begegnungId) > 0;

// Neuester Eintrag je Person: höchste Saison, dann spätestes Datum, dann höchste Begegnung.
export async function neuesteEintraege(db: Db, stIds: number[]) {
	const neuester = new Map<number, Awaited<ReturnType<typeof mitBegegnung>>[number]>();
	if (stIds.length === 0) return neuester;
	const eintraege = await mitBegegnung(db).where(
		and(eq(icSpieler.seite, 'tco'), inArray(icSpieler.stId, stIds))
	);
	for (const e of eintraege) {
		if (e.stId === null) continue;
		const b = neuester.get(e.stId);
		if (!b || juenger(e, b)) neuester.set(e.stId, e);
	}
	return neuester;
}

export async function ladeWaehlbareTeams(
	db: Db,
	saison: number,
	runde: Runde
): Promise<WaehlbaresTeam[]> {
	if (runde.teams.length === 0) return [];
	const teams = ordneTeams(
		await db
			.select({
				teamId: icTeam.teamId,
				teamName: icTeam.teamName,
				liga: icTeam.liga,
				wettbewerb: icTeam.wettbewerb,
				reihenfolge: icTeam.reihenfolge
			})
			.from(icTeam)
			.where(
				and(
					eq(icTeam.saison, saison),
					eq(icTeam.wettbewerb, 'ic'),
					inArray(icTeam.teamId, runde.teams)
				)
			)
	);

	// Einsätze der Vorsaison und früherer Runden dieser Saison, Vorgaben der PL.
	const einsaetze = await mitBegegnung(db).where(
		and(
			eq(icSpieler.seite, 'tco'),
			inArray(icSpieler.teamId, runde.teams),
			sql`(${icSpieler.saison} = ${saison - 1} or (${icSpieler.saison} = ${saison} and ${rundeVon} < ${runde.nummer}))`
		)
	);
	const vorgaben = await db
		.select({ teamId: fantasyVorgabe.teamId, stId: fantasyVorgabe.stId })
		.from(fantasyVorgabe)
		.where(and(eq(fantasyVorgabe.saison, saison), inArray(fantasyVorgabe.teamId, runde.teams)));

	const proTeam = new Map<number, Set<number>>();
	const merke = (teamId: number, stId: number | null) => {
		if (stId === null) return;
		const menge = proTeam.get(teamId) ?? new Set<number>();
		menge.add(stId);
		proTeam.set(teamId, menge);
	};
	for (const e of einsaetze) merke(e.teamId, e.stId);
	for (const v of vorgaben) merke(v.teamId, v.stId);

	const alleStIds = [...new Set([...proTeam.values()].flatMap((m) => [...m]))];
	if (alleStIds.length === 0) return [];

	const neuester = await neuesteEintraege(db, alleStIds);

	// Wer nie im Interclub gespielt hat (nur in einer Vorgabe), hat keinen Namen und fällt weg; wer
	// noch keinen Schlüssel hat, ebenfalls.
	const schluessel = await ladeSchluessel(db, [...neuester.keys()]);

	const ergebnis: WaehlbaresTeam[] = [];
	for (const t of teams) {
		const spieler: WaehlbarerSpieler[] = [];
		for (const stId of proTeam.get(t.teamId) ?? []) {
			const n = neuester.get(stId);
			const key = schluessel.get(stId);
			if (!n || key === undefined) continue;
			spieler.push({
				stId,
				schluessel: key,
				name: n.name,
				klassierung: n.klassierung
			});
		}
		if (spieler.length < 2) continue;
		spieler.sort(
			(a, b) => stufe(b.klassierung) - stufe(a.klassierung) || a.name.localeCompare(b.name, 'de')
		);
		ergebnis.push({ teamId: t.teamId, teamName: t.teamName, liga: t.liga, spieler });
	}
	return ergebnis;
}

// Namen und Ligen der Interclub-Teams (Wettbewerb `ic`) einer Saison, in der Team-Reihenfolge
// (Einfügereihenfolge der Map).
export async function ladeTeamNamen(
	db: Db,
	saison: number
): Promise<
	Map<number, { teamName: string; liga: string; wettbewerb: 'ic' | 'jic'; reihenfolge: number }>
> {
	const zeilen = await db
		.select({
			teamId: icTeam.teamId,
			teamName: icTeam.teamName,
			liga: icTeam.liga,
			wettbewerb: icTeam.wettbewerb,
			reihenfolge: icTeam.reihenfolge
		})
		.from(icTeam)
		.where(and(eq(icTeam.saison, saison), eq(icTeam.wettbewerb, 'ic')));
	return new Map(
		ordneTeams(zeilen).map((z) => [
			z.teamId,
			{
				teamName: z.teamName,
				liga: z.liga,
				wettbewerb: z.wettbewerb,
				reihenfolge: z.reihenfolge
			}
		])
	);
}

// Schlüssel der Personennummern, nur lesen: Wer keinen hat, fehlt in der Antwort. Angelegt werden
// Schlüssel nur im stündlichen Lauf (`legeSchluesselAn`), nie beim Lesen einer Seite.
export async function ladeSchluessel(db: Db, stIds: number[]): Promise<Map<number, number>> {
	const eindeutig = [...new Set(stIds)];
	if (eindeutig.length === 0) return new Map();
	const zeilen = await db
		.select({ id: fantasySpieler.id, stId: fantasySpieler.stId })
		.from(fantasySpieler)
		.where(inArray(fantasySpieler.stId, eindeutig));
	return new Map(zeilen.map((z) => [z.stId, z.id]));
}

// Legt den Schlüssel für alle an, die für TCO Fantasy wählbar sein oder zählen können: Spieler des
// Vereins in der Fantasy-Saison und der Vorsaison, dazu die Vorgaben der Saison. Ein Statement;
// ein zweiter Lauf ändert nichts.
export async function legeSchluesselAn(db: Db): Promise<void> {
	const saison = await ladeFantasySaison(db);
	if (saison === null) return;
	await db.execute(sql`
		insert into ${fantasySpieler} (st_id)
		select ${icSpieler.stId} from ${icSpieler}
			where ${icSpieler.seite} = 'tco' and ${icSpieler.stId} is not null
				and ${icSpieler.saison} in (${saison}, ${saison - 1})
		union
		select ${fantasyVorgabe.stId} from ${fantasyVorgabe} where ${fantasyVorgabe.saison} = ${saison}
		order by 1
		on conflict do nothing
	`);
}

export async function stIdsFuer(db: Db, schluessel: number[]): Promise<Map<number, number>> {
	if (schluessel.length === 0) return new Map();
	const zeilen = await db
		.select({ id: fantasySpieler.id, stId: fantasySpieler.stId })
		.from(fantasySpieler)
		.where(inArray(fantasySpieler.id, schluessel));
	return new Map(zeilen.map((z) => [z.id, z.stId]));
}
