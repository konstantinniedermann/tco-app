// Die Seite «Spieler» von TCO Fantasy: die Antwort des Servers wird je Team gruppiert und die
// Spielerin und der Spieler der Runde werden herausgesucht. Reine Rechnung, ohne Anzeige.
import type { Spieler } from './api.ts';
import type { Wahl } from './rundenwahl.ts';

export type SpielerZeile = {
	schluessel: number;
	name: string;
	klassierung: string;
	/** `null`: in dieser Runde nicht gespielt. */
	punkte: number | null;
};

export type TeamBlock = { teamId: number; liga: string; zeilen: SpielerZeile[] };

export type AuszeichnungKarte = {
	titel: 'Spielerin der Runde' | 'Spieler der Runde';
	name: string;
	klassierung: string;
	liga: string;
	punkte: number;
};

const runde1 = (x: number) => Math.round(x * 10) / 10;

/** Die Runden, in denen jemand gespielt hat, aufsteigend. */
export function rundenMitPunkten(d: Spieler): number[] {
	return [...new Set(d.spieler.flatMap((s) => s.runden.map((r) => r.nummer)))].sort(
		(a, b) => a - b
	);
}

/**
 * Je Team die Spieler: unter einer Runde zuerst, wer gespielt hat (Punkte absteigend, dann nach
 * Name), dann wer in der Runde nicht gespielt hat. Wer in der Runde für ein anderes Team spielte,
 * fehlt in diesem. Unter *Gesamt* steht die Summe je Team. Teams ohne Zeile entfallen.
 */
export function teamBloecke(d: Spieler, wahl: Wahl): TeamBlock[] {
	const proTeam = new Map<number, SpielerZeile[]>();
	const lege = (teamId: number, z: SpielerZeile) => {
		proTeam.set(teamId, [...(proTeam.get(teamId) ?? []), z]);
	};
	for (const s of d.spieler) {
		if (wahl.art === 'runde') {
			const lauf = s.runden.find((r) => r.nummer === wahl.nummer);
			if (lauf) {
				lege(lauf.teamId, {
					schluessel: s.schluessel,
					name: s.name,
					klassierung: lauf.klassierung,
					punkte: lauf.punkte
				});
			} else {
				const letzte = s.runden.at(-1);
				for (const teamId of s.teams) {
					lege(teamId, {
						schluessel: s.schluessel,
						name: s.name,
						klassierung: letzte?.klassierung ?? '',
						punkte: null
					});
				}
			}
		} else {
			for (const teamId of new Set(s.runden.map((r) => r.teamId))) {
				const seine = s.runden.filter((r) => r.teamId === teamId);
				lege(teamId, {
					schluessel: s.schluessel,
					name: s.name,
					klassierung: seine[seine.length - 1].klassierung,
					punkte: runde1(seine.reduce((summe, r) => summe + r.punkte, 0))
				});
			}
		}
	}
	const reihenfolge = (a: SpielerZeile, b: SpielerZeile) =>
		(a.punkte === null ? 1 : 0) - (b.punkte === null ? 1 : 0) ||
		(b.punkte ?? 0) - (a.punkte ?? 0) ||
		a.name.localeCompare(b.name, 'de');
	return d.teams
		.filter((t) => proTeam.has(t.teamId))
		.map((t) => ({
			teamId: t.teamId,
			liga: t.liga,
			zeilen: [...proTeam.get(t.teamId)!].sort(reihenfolge)
		}));
}

/** Spielerin und Spieler der Runde, bei Gleichstand je Person eine Karte. */
export function auszeichnungenDerRunde(d: Spieler, nummer: number): AuszeichnungKarte[] {
	const runde = d.runden.find((r) => r.nummer === nummer);
	if (!runde) return [];
	const karten = (schluessel: number[], titel: AuszeichnungKarte['titel']) =>
		schluessel.flatMap((k) => {
			const s = d.spieler.find((x) => x.schluessel === k);
			const lauf = s?.runden.find((r) => r.nummer === nummer);
			if (!s || !lauf) return [];
			const liga = d.teams.find((t) => t.teamId === lauf.teamId)?.liga ?? '';
			return [{ titel, name: s.name, klassierung: lauf.klassierung, liga, punkte: lauf.punkte }];
		});
	return [
		...karten(runde.spielerinnen, 'Spielerin der Runde'),
		...karten(runde.spieler, 'Spieler der Runde')
	];
}
