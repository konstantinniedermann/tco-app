// TCO Fantasy: Einsätze der TCO-Spieler je Runde aus den gespeicherten Spielberichten (FR-60).
import { and, eq, or, sql } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import { icBegegnung, icBericht, icEntscheid, icPartie, icSpieler, icTeam } from '../db/schema.ts';
import { partieZehntel } from './partie.ts';

export type Einsatz = {
	runde: number;
	teamId: number;
	stId: number;
	name: string;
	klassierung: string;
	art: 'einzel' | 'doppel';
	zehntel: number;
	damen: boolean; // Liga enthält «Damen»
};

type Eigene = { teamId: number; runde: number; liga: string };

const schluessel = (teamId: number, begegnungId: number) => `${teamId}:${begegnungId}`;

// Eigene Begegnungen einer Saison (Gruppe und Auf-/Abstieg) mit Runde und Liga; nur Teams `ic`.
async function ladeEigene(db: Db, saison: number): Promise<Map<string, Eigene>> {
	const gruppe = await db
		.select({
			teamId: icBegegnung.teamId,
			begegnungId: icBegegnung.begegnungId,
			runde: icBegegnung.runde,
			liga: icTeam.liga
		})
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
		.select({
			teamId: icEntscheid.teamId,
			begegnungId: icEntscheid.begegnungId,
			runde: icEntscheid.runde,
			liga: icTeam.liga
		})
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
	const eigene = new Map<string, Eigene>();
	for (const z of [...gruppe, ...entscheide]) {
		eigene.set(schluessel(z.teamId, z.begegnungId), {
			teamId: z.teamId,
			runde: z.runde,
			liga: z.liga
		});
	}
	return eigene;
}

export async function ladeEinsaetze(db: Db, saison: number): Promise<Einsatz[]> {
	const eigene = await ladeEigene(db, saison);
	const partien = await db
		.select({
			teamId: icPartie.teamId,
			begegnungId: icPartie.begegnungId,
			art: icPartie.art,
			position: icPartie.position,
			saetze: icPartie.saetze,
			aufgabe: icPartie.aufgabe
		})
		.from(icPartie)
		.where(eq(icPartie.saison, saison));
	const spieler = await db
		.select({
			teamId: icSpieler.teamId,
			begegnungId: icSpieler.begegnungId,
			art: icSpieler.art,
			position: icSpieler.position,
			seite: icSpieler.seite,
			nr: icSpieler.nr,
			stId: icSpieler.stId,
			name: icSpieler.name,
			klassierung: icSpieler.klassierung
		})
		.from(icSpieler)
		.where(eq(icSpieler.saison, saison))
		.orderBy(icSpieler.nr);

	const jePartie = new Map<string, typeof spieler>();
	for (const s of spieler) {
		const k = `${schluessel(s.teamId, s.begegnungId)}:${s.art}:${s.position}`;
		jePartie.set(k, [...(jePartie.get(k) ?? []), s]);
	}

	const einsaetze: Einsatz[] = [];
	for (const p of partien) {
		const b = eigene.get(schluessel(p.teamId, p.begegnungId));
		if (!b) continue;
		const zeilen =
			jePartie.get(`${schluessel(p.teamId, p.begegnungId)}:${p.art}:${p.position}`) ?? [];
		const tco = zeilen.filter((s) => s.seite === 'tco');
		const gegner = zeilen.filter((s) => s.seite === 'gegner');
		const zehntel = partieZehntel({
			art: p.art,
			saetze: p.saetze,
			aufgabe: p.aufgabe,
			tco: tco.map((s) => s.klassierung),
			gegner: gegner.map((s) => s.klassierung),
			nla: b.liga.includes('NLA')
		});
		for (const s of tco) {
			if (s.stId === null) continue;
			einsaetze.push({
				runde: b.runde,
				teamId: p.teamId,
				stId: s.stId,
				name: s.name,
				klassierung: s.klassierung,
				art: p.art,
				zehntel,
				damen: b.liga.includes('Damen')
			});
		}
	}
	return einsaetze;
}

// Eigene Begegnungen einer Saison mit Runde, Team und ob schon ein Bericht gespeichert ist.
async function ladeBegegnungenMitBericht(
	db: Db,
	saison: number
): Promise<{ teamId: number; runde: number; hatBericht: boolean }[]> {
	const eigene = await ladeEigene(db, saison);
	const berichte = await db
		.select({ teamId: icBericht.teamId, begegnungId: icBericht.begegnungId })
		.from(icBericht)
		.where(eq(icBericht.saison, saison));
	const mitBericht = new Set(berichte.map((b) => schluessel(b.teamId, b.begegnungId)));
	return [...eigene].map(([k, b]) => ({
		teamId: b.teamId,
		runde: b.runde,
		hatBericht: mitBericht.has(k)
	}));
}

// Je Runde: eigene Begegnungen und wie viele davon noch keinen Bericht haben.
export async function ladeRundenStand(
	db: Db,
	saison: number
): Promise<Map<number, { begegnungen: number; fehlend: number }>> {
	const stand = new Map<number, { begegnungen: number; fehlend: number }>();
	for (const b of await ladeBegegnungenMitBericht(db, saison)) {
		const z = stand.get(b.runde) ?? { begegnungen: 0, fehlend: 0 };
		z.begegnungen += 1;
		if (!b.hatBericht) z.fehlend += 1;
		stand.set(b.runde, z);
	}
	return stand;
}

// Je Runde die Teams, deren eigene Begegnung noch keinen Bericht hat («Spiel fehlt»).
export async function ladeTeamsOhneBericht(
	db: Db,
	saison: number
): Promise<Map<number, Set<number>>> {
	const ergebnis = new Map<number, Set<number>>();
	for (const b of await ladeBegegnungenMitBericht(db, saison)) {
		if (b.hatBericht) continue;
		ergebnis.set(b.runde, (ergebnis.get(b.runde) ?? new Set<number>()).add(b.teamId));
	}
	return ergebnis;
}
