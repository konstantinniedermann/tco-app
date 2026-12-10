// TCO Fantasy: Punkte der TCO-Seite je Partie (FR-60). Rein, ohne Datenbank; Punkte in Zehnteln.
import { stufe } from './spieler.ts';

export type PartieDaten = {
	art: 'einzel' | 'doppel';
	saetze: string[]; // TCO-Sicht, «6:3»
	aufgabe: 'tco' | 'gegner' | null; // wer aufgegeben hat bzw. nicht angetreten ist
	tco: string[]; // Klassierungen der TCO-Seite (1 oder 2)
	gegner: string[]; // Klassierungen der Gegner (0–2, '' = unbekannt)
	nla: boolean; // Liga des Teams enthält «NLA»
};

type Satz = { a: number; b: number; mtb: boolean; fertig: boolean };

function liesSatz(text: string): Satz {
	const [a, b] = text.split(':').map(Number);
	const hoch = Math.max(a, b);
	const tief = Math.min(a, b);
	const mtb = hoch >= 10;
	const fertig = mtb
		? hoch - tief >= 2
		: (hoch === 6 && hoch - tief >= 2) || (hoch === 7 && (tief === 5 || tief === 6));
	return { a, b, mtb, fertig };
}

export type Rechnung = {
	games: number; // gezählte Games (ohne Match-Tiebreak, ohne angefangenen 3. Satz ausser NLA)
	saetze: number; // gezählte Sätze (bei Aufgabe des Gegners immer 2)
	sieg: boolean;
	wo: boolean; // keine Sätze gespielt
	aufgabe: 'tco' | 'gegner' | null;
	grund: number; // wo ? (aufgabe === 'gegner' ? 5 : 0) : games + 3 * saetze + (sieg ? 10 : 0)
	faktor: number; // Tausendstel, 400–2000
	klassierungFehlt: boolean; // eine Klassierung unbekannt oder ein Gegner fehlt → faktor 1000
	halb: boolean; // Doppel
	zehntel: number; // = partieZehntel(p)
};

// Gewicht in Tausendsteln: je Stufe, die der Gegner stärker ist, × 1.15, je Stufe schwächer × 0.85;
// im Doppel zählt der Durchschnitt jedes Paars (auch halbe Stufen). Auf zwei Stellen gerundet, damit
// die Rechnung der Partie nachrechenbar bleibt, begrenzt 0,4–2,0.
function gewicht(p: PartieDaten): { faktor: number; klassierungFehlt: boolean } {
	const eigene = p.tco.map(stufe);
	const fremde = p.gegner.map(stufe);
	if (fremde.length < eigene.length || [...eigene, ...fremde].some((s) => s === 0)) {
		return { faktor: 1000, klassierungFehlt: true };
	}
	const schnitt = (liste: number[]) => liste.reduce((x, y) => x + y, 0) / liste.length;
	const stufen = schnitt(fremde) - schnitt(eigene);
	const f = stufen >= 0 ? 1.15 ** stufen : 0.85 ** -stufen;
	const hundertstel = Math.round(f * 100);
	return { faktor: Math.min(2000, Math.max(400, hundertstel * 10)), klassierungFehlt: false };
}

type Teile = { games: number; saetze: number; sieg: boolean };

function grundteile(p: PartieDaten): Teile {
	if (p.saetze.length === 0) return { games: 0, saetze: 0, sieg: p.aufgabe === 'gegner' };
	const saetze = p.saetze.map(liesSatz);
	if (p.aufgabe === null) {
		const games = saetze.filter((s) => !s.mtb).reduce((x, s) => x + s.a, 0);
		const gewonnen = saetze.filter((s) => s.a > s.b).length;
		const verloren = saetze.filter((s) => s.a < s.b).length;
		return { games, saetze: gewonnen, sieg: gewonnen > verloren };
	}
	// Mit Aufgabe: ein fertiger dritter Satz hätte die Partie beendet, also war es der Satz der
	// Aufgabe: er gilt immer als angefangen, auch mit Satzergebnis. Angefangen = Match-Tiebreak
	// (keine Games, kein +3), ausser in der NLA (Games, kein +3).
	const dritterAngefangen = (i: number) => i === 2;
	const games = saetze
		.filter((s, i) => !s.mtb && !(dritterAngefangen(i) && !p.nla))
		.reduce((x, s) => x + s.a, 0);
	if (p.aufgabe === 'gegner') return { games, saetze: 2, sieg: true };
	return {
		games,
		saetze: saetze.filter((s, i) => !dritterAngefangen(i) && s.fertig && s.a > s.b).length,
		sieg: false
	};
}

// Die Rechnung einer Partie mit ihren Teilen; die Zehntel sind die Punkte der TCO-Seite, nie negativ.
export function partieRechnung(p: PartieDaten): Rechnung {
	const wo = p.saetze.length === 0;
	const { games, saetze, sieg } = grundteile(p);
	const grund = wo ? (p.aufgabe === 'gegner' ? 5 : 0) : games + 3 * saetze + (sieg ? 10 : 0);
	const { faktor, klassierungFehlt } = gewicht(p);
	const halb = p.art === 'doppel';
	const zehntel = Math.floor((grund * faktor * (halb ? 5 : 10) + 500) / 1000);
	return {
		games,
		saetze,
		sieg,
		wo,
		aufgabe: p.aufgabe,
		grund,
		faktor,
		klassierungFehlt,
		halb,
		zehntel
	};
}

// Punkte der TCO-Seite in Zehnteln, nie negativ.
export function partieZehntel(p: PartieDaten): number {
	return partieRechnung(p).zehntel;
}
