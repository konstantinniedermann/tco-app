// TCO Fantasy: Handliste für neue Teams. Die Projektleitung legt per Befehl fest, welche bekannten
// Interclub-Spieler ein Team ohne Vorsaison zur Wahl hat (Spieler-Seite von FR-57).
import { and, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import { fantasyVorgabe, icSpieler, icTeam } from '../db/schema.ts';
import { ordneTeams } from '../../interclub/reihenfolge.ts';
import { juenger, mitBegegnung } from './spieler.ts';

export type TeamOhneVorsaison = { teamId: number; teamName: string; liga: string; vorgabe: number };
export type Kandidat = {
	stId: number;
	name: string;
	klassierung: string;
	saison: number;
	teamName: string;
};

// Teams der Saison im Wettbewerb `ic`, für die die Vorsaison keinen TCO-Einsatz unter derselben
// Team-Nummer kennt, mit der Zahl ihrer Handliste-Spieler.
export async function ladeTeamsOhneVorsaison(db: Db, saison: number): Promise<TeamOhneVorsaison[]> {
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
					sql`not exists (select 1 from ${icSpieler} where ${icSpieler.saison} = ${saison - 1} and ${icSpieler.teamId} = ${icTeam.teamId} and ${icSpieler.seite} = 'tco' and ${icSpieler.stId} is not null)`
				)
			)
	);
	const vorgaben = await db
		.select({ teamId: fantasyVorgabe.teamId, anzahl: sql<number>`count(*)::int` })
		.from(fantasyVorgabe)
		.where(eq(fantasyVorgabe.saison, saison))
		.groupBy(fantasyVorgabe.teamId);
	const proTeam = new Map(vorgaben.map((v) => [v.teamId, v.anzahl]));
	return teams.map((t) => ({
		teamId: t.teamId,
		teamName: t.teamName,
		liga: t.liga,
		vorgabe: proTeam.get(t.teamId) ?? 0
	}));
}

// Alle TCO-Spieler mit bekannter Personennummer, je Person der neueste Einsatz.
export async function ladeKandidaten(db: Db): Promise<Kandidat[]> {
	const eintraege = await mitBegegnung(db).where(
		and(eq(icSpieler.seite, 'tco'), isNotNull(icSpieler.stId))
	);
	const neuester = new Map<number, (typeof eintraege)[number]>();
	for (const e of eintraege) {
		if (e.stId === null) continue;
		const b = neuester.get(e.stId);
		if (!b || juenger(e, b)) neuester.set(e.stId, e);
	}
	const teams = await db
		.select({ saison: icTeam.saison, teamId: icTeam.teamId, teamName: icTeam.teamName })
		.from(icTeam);
	const teamName = new Map(teams.map((t) => [`${t.saison}/${t.teamId}`, t.teamName]));
	return [...neuester.values()]
		.map((e) => ({
			stId: e.stId!,
			name: e.name,
			klassierung: e.klassierung,
			saison: e.saison,
			teamName: teamName.get(`${e.saison}/${e.teamId}`) ?? `Team ${e.teamId}`
		}))
		.sort((a, b) => a.name.localeCompare(b.name, 'de') || a.stId - b.stId);
}

// Ersetzt die Handliste eines Teams ganz; eine leere Liste löscht sie. Alles oder nichts.
export async function setzeVorgabe(
	db: Db,
	saison: number,
	teamId: number,
	stIds: number[]
): Promise<'ok' | 'nicht-gefunden' | 'unbekannt'> {
	const [team] = await db
		.select({ teamId: icTeam.teamId })
		.from(icTeam)
		.where(and(eq(icTeam.saison, saison), eq(icTeam.teamId, teamId), eq(icTeam.wettbewerb, 'ic')));
	if (!team) return 'nicht-gefunden';
	const eindeutig = [...new Set(stIds)];
	if (eindeutig.length > 0) {
		const bekannt = await db
			.selectDistinct({ stId: icSpieler.stId })
			.from(icSpieler)
			.where(and(eq(icSpieler.seite, 'tco'), inArray(icSpieler.stId, eindeutig)));
		if (bekannt.length !== eindeutig.length) return 'unbekannt';
	}
	await db.transaction(async (tx) => {
		await tx
			.delete(fantasyVorgabe)
			.where(and(eq(fantasyVorgabe.saison, saison), eq(fantasyVorgabe.teamId, teamId)));
		if (eindeutig.length > 0) {
			await tx.insert(fantasyVorgabe).values(eindeutig.map((stId) => ({ saison, teamId, stId })));
		}
	});
	return 'ok';
}
