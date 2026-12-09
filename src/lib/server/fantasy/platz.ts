// TCO Fantasy: Punkte eines Platzes und einer Aufstellung je Runde (FR-59), rein, ohne Datenbank.
import type { Platz } from './aufstellung.ts';
import type { Einsatz } from './einsatz.ts';

export type PlatzPunkte = {
	teamId: number;
	captain: boolean;
	einzel: 1 | 2 | null; // welche Prio zählt; null = keiner hat gespielt
	doppel: 1 | 2 | null;
	einzelZehntel: number; // Punkte des Einzels vor dem Verdoppeln
	doppelZehntel: number;
	zehntel: number; // inkl. Captain-Verdopplung
	captainZehntel: number; // Punkte des Captain-Platzes vor dem Verdoppeln, sonst 0
};

// Prio 1 zählt, wenn sie die Art für das Team gespielt hat, sonst Prio 2.
function ausArt(
	platz: Platz,
	einsaetze: Einsatz[],
	art: Einsatz['art']
): { prio: 1 | 2 | null; zehntel: number } {
	for (const [prio, stId] of [
		[1, platz.prio1],
		[2, platz.prio2]
	] as const) {
		const treffer = einsaetze.filter(
			(x) => x.teamId === platz.teamId && x.stId === stId && x.art === art
		);
		if (treffer.length > 0) return { prio, zehntel: treffer.reduce((s, x) => s + x.zehntel, 0) };
	}
	return { prio: null, zehntel: 0 };
}

export function platzPunkte(platz: Platz, einsaetzeDerRunde: Einsatz[]): PlatzPunkte {
	const einzel = ausArt(platz, einsaetzeDerRunde, 'einzel');
	const doppel = ausArt(platz, einsaetzeDerRunde, 'doppel');
	const einfach = einzel.zehntel + doppel.zehntel;
	return {
		teamId: platz.teamId,
		captain: platz.captain,
		einzel: einzel.prio,
		doppel: doppel.prio,
		einzelZehntel: einzel.zehntel,
		doppelZehntel: doppel.zehntel,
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
