// TCO Fantasy: Punkte eines Platzes und einer Aufstellung je Runde (FR-59), rein, ohne Datenbank.
import type { Platz } from './aufstellung.ts';
import type { Einsatz, Partie } from './einsatz.ts';

/** Eine gezählte Partie samt Klassierung des gezählten Spielers. */
export type GezaehltePartie = Partie & { klassierung: string };

export type PlatzPunkte = {
	teamId: number;
	captain: boolean;
	einzel: 1 | 2 | null; // welche Prio zählt; null = keiner hat gespielt
	doppel: 1 | 2 | null;
	einzelZehntel: number; // Punkte des Einzels vor dem Verdoppeln
	doppelZehntel: number;
	einzelPartien: GezaehltePartie[]; // der zählenden Prio, nach Datum und Position
	doppelPartien: GezaehltePartie[];
	prio1Gespielt: boolean; // irgendeine Partie für das Team in der Runde
	prio2Gespielt: boolean;
	zehntel: number; // inkl. Captain-Verdopplung
	captainZehntel: number; // Punkte des Captain-Platzes vor dem Verdoppeln, sonst 0
};

// Prio 1 zählt, wenn sie die Art für das Team gespielt hat, sonst Prio 2.
function ausArt(
	platz: Platz,
	einsaetze: Einsatz[],
	art: Einsatz['art']
): { prio: 1 | 2 | null; zehntel: number; partien: GezaehltePartie[] } {
	for (const [prio, stId] of [
		[1, platz.prio1],
		[2, platz.prio2]
	] as const) {
		const treffer = einsaetze.filter(
			(x) => x.teamId === platz.teamId && x.stId === stId && x.art === art
		);
		if (treffer.length > 0) {
			const partien = treffer
				.map((x) => ({ ...x.partie, klassierung: x.klassierung }))
				.sort((a, b) => a.datum.localeCompare(b.datum) || a.position - b.position);
			return { prio, zehntel: treffer.reduce((s, x) => s + x.zehntel, 0), partien };
		}
	}
	return { prio: null, zehntel: 0, partien: [] };
}

export function platzPunkte(platz: Platz, einsaetzeDerRunde: Einsatz[]): PlatzPunkte {
	const einzel = ausArt(platz, einsaetzeDerRunde, 'einzel');
	const doppel = ausArt(platz, einsaetzeDerRunde, 'doppel');
	const gespielt = (stId: number) =>
		einsaetzeDerRunde.some((x) => x.teamId === platz.teamId && x.stId === stId);
	const einfach = einzel.zehntel + doppel.zehntel;
	return {
		teamId: platz.teamId,
		captain: platz.captain,
		einzel: einzel.prio,
		doppel: doppel.prio,
		einzelZehntel: einzel.zehntel,
		doppelZehntel: doppel.zehntel,
		einzelPartien: einzel.partien,
		doppelPartien: doppel.partien,
		prio1Gespielt: gespielt(platz.prio1),
		prio2Gespielt: gespielt(platz.prio2),
		zehntel: platz.captain ? einfach * 2 : einfach,
		captainZehntel: platz.captain ? einfach : 0
	};
}

export function aufstellungPunkte(
	plaetze: Platz[],
	einsaetzeDerRunde: Einsatz[]
): { zehntel: number; captainZehntel: number; plaetze: PlatzPunkte[] } {
	const punkte = plaetze.map((p) => platzPunkte(p, einsaetzeDerRunde));
	return {
		zehntel: punkte.reduce((s, p) => s + p.zehntel, 0),
		captainZehntel: punkte.reduce((s, p) => s + p.captainZehntel, 0),
		plaetze: punkte
	};
}
