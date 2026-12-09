// Testhilfe für TCO Fantasy (#105): legt Interclub-Daten knapp per direktem Insert an.
import type { Db } from '../../src/lib/server/db/index.ts';
import {
	icBegegnung,
	icBericht,
	icEntscheid,
	icPartie,
	icSpieler,
	icTeam
} from '../../src/lib/server/db/schema.ts';

const teamNameVon = (teamId: number) => `TC Olten ${teamId}`;

export async function legeTeamAn(
	db: Db,
	t: {
		saison: number;
		teamId: number;
		teamName?: string;
		wettbewerb?: 'ic' | 'jic';
		liga?: string;
		reihenfolge?: number;
	}
): Promise<void> {
	await db.insert(icTeam).values({
		saison: t.saison,
		teamId: t.teamId,
		wettbewerb: t.wettbewerb ?? 'ic',
		teamName: t.teamName ?? teamNameVon(t.teamId),
		liga: t.liga ?? 'NLC',
		gruppe: 1,
		reihenfolge: t.reihenfolge ?? t.teamId
	});
}

// Gruppenspiel. `eigen: false` setzt zwei andere Vereine ein; die Gruppe enthält alle Spiele.
export async function legeBegegnungAn(
	db: Db,
	b: {
		saison: number;
		teamId: number;
		begegnungId: number;
		runde: number;
		datum: string;
		eigen?: boolean;
		tcoHeim?: boolean;
		gegnerName?: string; // Name des Gegners, Standard «TC Gegner»
	}
): Promise<void> {
	const eigen = b.eigen ?? true;
	const heim = b.tcoHeim ?? true;
	await db.insert(icBegegnung).values({
		saison: b.saison,
		teamId: b.teamId,
		begegnungId: b.begegnungId,
		runde: b.runde,
		datum: b.datum,
		heim: !eigen ? 'TC Fremd A' : heim ? teamNameVon(b.teamId) : (b.gegnerName ?? 'TC Gegner'),
		gast: !eigen ? 'TC Fremd B' : heim ? (b.gegnerName ?? 'TC Gegner') : teamNameVon(b.teamId)
	});
}

// Auf-/Abstiegsspiel. Eigen heisst `heimId` = Team-Nummer.
export async function legeEntscheidAn(
	db: Db,
	e: {
		saison: number;
		teamId: number;
		begegnungId: number;
		runde: number;
		datum: string;
		eigen?: boolean;
		tcoHeim?: boolean;
		gegnerName?: string; // Name des Gegners, Standard «TC Gegner»
	}
): Promise<void> {
	const eigen = e.eigen ?? true;
	const heim = e.tcoHeim ?? true;
	await db.insert(icEntscheid).values({
		saison: e.saison,
		teamId: e.teamId,
		begegnungId: e.begegnungId,
		art: 'aufstieg',
		runde: e.runde,
		datum: e.datum,
		heimId: eigen && heim ? e.teamId : 990001,
		heimName: !eigen ? 'TC Fremd A' : heim ? teamNameVon(e.teamId) : (e.gegnerName ?? 'TC Gegner'),
		heimMarkiert: false,
		gastId: eigen && !heim ? e.teamId : 990002,
		gastName: !eigen ? 'TC Fremd B' : heim ? (e.gegnerName ?? 'TC Gegner') : teamNameVon(e.teamId),
		gastMarkiert: false
	});
}

// Ein TCO-Einsatz: Bericht (falls fehlend), Partie und TCO-Spieler. Gilt für Gruppe und Entscheid.
export async function legeEinsatzAn(
	db: Db,
	s: {
		saison: number;
		teamId: number;
		begegnungId: number;
		stId: number;
		name?: string;
		klassierung?: string;
		art?: 'einzel' | 'doppel';
		position?: number;
		nr?: number; // 2 für den zweiten Doppelspieler
		saetze?: string[];
		aufgabe?: 'tco' | 'gegner';
		gegner?: string[]; // Klassierungen der Gegner; legt Gegnerzeilen mit erfundenen Namen an
	}
): Promise<void> {
	const art = s.art ?? 'einzel';
	const position = s.position ?? 1;
	const schluessel = { saison: s.saison, teamId: s.teamId, begegnungId: s.begegnungId };
	await db
		.insert(icBericht)
		.values({
			...schluessel,
			tcoHeim: true,
			tcoSaetze: 2,
			gegnerSaetze: 1,
			tcoGames: 12,
			gegnerGames: 10
		})
		.onConflictDoNothing();
	await db
		.insert(icPartie)
		.values({
			...schluessel,
			art,
			position,
			saetze: s.saetze ?? ['6:4', '6:3'],
			aufgabe: s.aufgabe ?? null
		})
		.onConflictDoNothing();
	await db.insert(icSpieler).values({
		...schluessel,
		art,
		position,
		seite: 'tco',
		nr: s.nr ?? 1,
		stId: s.stId,
		name: s.name ?? `Spieler ${s.stId}`,
		klassierung: s.klassierung ?? 'R6',
		rangliste: s.stId
	});
	for (const [i, klassierung] of (s.gegner ?? []).entries()) {
		await db
			.insert(icSpieler)
			.values({
				...schluessel,
				art,
				position,
				seite: 'gegner',
				nr: i + 1,
				name: `Gegner ${position}-${i + 1}`,
				klassierung
			})
			.onConflictDoNothing();
	}
}
