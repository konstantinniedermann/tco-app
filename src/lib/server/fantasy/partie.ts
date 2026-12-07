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

// Gewicht in Tausendsteln: Stärke der Gegner gegenüber der eigenen Seite, begrenzt 0,4–2,0.
function gewicht(p: PartieDaten): number {
	const eigene = p.tco.map(stufe);
	const fremde = p.gegner.map(stufe);
	if (fremde.length < eigene.length || [...eigene, ...fremde].some((s) => s === 0)) return 1000;
	const summe = (liste: number[]) => liste.reduce((x, y) => x + y, 0);
	const schritt = p.art === 'doppel' ? 75 : 150;
	const f = 1000 + schritt * (summe(fremde) - summe(eigene));
	return Math.min(2000, Math.max(400, f));
}

function grundpunkte(p: PartieDaten): number {
	if (p.saetze.length === 0) return p.aufgabe === 'gegner' ? 5 : 0;
	const saetze = p.saetze.map(liesSatz);
	if (p.aufgabe === null) {
		const games = saetze.filter((s) => !s.mtb).reduce((x, s) => x + s.a, 0);
		const gewonnen = saetze.filter((s) => s.a > s.b).length;
		const verloren = saetze.filter((s) => s.a < s.b).length;
		return games + 3 * gewonnen + (gewonnen > verloren ? 10 : 0);
	}
	// Mit Aufgabe: ein fertiger dritter Satz hätte die Partie beendet, also war es der Satz der
	// Aufgabe: er gilt immer als angefangen, auch mit Satzergebnis. Angefangen = Match-Tiebreak
	// (keine Games, kein +3), ausser in der NLA (Games, kein +3).
	const dritterAngefangen = (i: number) => i === 2;
	const games = saetze
		.filter((s, i) => !s.mtb && !(dritterAngefangen(i) && !p.nla))
		.reduce((x, s) => x + s.a, 0);
	if (p.aufgabe === 'gegner') return games + 3 * 2 + 10;
	return games + 3 * saetze.filter((s, i) => !dritterAngefangen(i) && s.fertig && s.a > s.b).length;
}

// Punkte der TCO-Seite in Zehnteln, nie negativ.
export function partieZehntel(p: PartieDaten): number {
	const k = p.art === 'doppel' ? 5 : 10;
	return Math.floor((grundpunkte(p) * gewicht(p) * k + 500) / 1000);
}
