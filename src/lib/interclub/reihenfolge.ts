// Eine Reihenfolge für alle Interclub-Teams (Regel → docs/ui-leitbild.md «Team-Reihenfolge»).
// Reine Funktionen ohne Server-Bezug: Oberfläche und Server dürfen sie beide einbinden.

export type TeamOrdnung = {
	teamId: number;
	liga: string;
	wettbewerb: 'ic' | 'jic';
	reihenfolge: number;
};

const ALTER = /^(\d+)\+\s/;
const LIGA = /\b(NLA|NLB|NLC|[1-5]L)\b/;
const GESCHLECHT = /\b(Damen|Herren)\b/;
const NUMMER = /\s(\d+)$/;

const LIGEN = ['NLA', 'NLB', 'NLC', '1L', '2L', '3L', '4L', '5L'];
const OHNE_LIGA = LIGEN.length;

function geschlecht(liga: string): number {
	const treffer = GESCHLECHT.exec(liga)?.[1];
	return treffer === 'Damen' ? 0 : treffer === 'Herren' ? 1 : 2;
}

function ligaStufe(liga: string): number {
	const treffer = LIGA.exec(liga)?.[1];
	const stufe = treffer === undefined ? -1 : LIGEN.indexOf(treffer);
	return stufe === -1 ? OHNE_LIGA : stufe;
}

function alter(liga: string): number | null {
	const treffer = ALTER.exec(liga)?.[1];
	return treffer === undefined ? null : Number(treffer);
}

function nummer(liga: string): number {
	const treffer = NUMMER.exec(liga)?.[1];
	return treffer === undefined ? 1 : Number(treffer);
}

// Schlüssel in der Rangfolge der Regel; zuletzt immer reihenfolge, dann teamId.
function schluessel(t: TeamOrdnung): number[] {
	if (t.wettbewerb === 'jic') {
		return [1, t.reihenfolge, nummer(t.liga), t.reihenfolge, t.teamId];
	}
	const a = alter(t.liga);
	return [
		0,
		geschlecht(t.liga),
		ligaStufe(t.liga),
		a === null ? 0 : 1,
		a ?? 0,
		nummer(t.liga),
		t.reihenfolge,
		t.teamId
	];
}

export function vergleicheTeams(a: TeamOrdnung, b: TeamOrdnung): number {
	const x = schluessel(a);
	const y = schluessel(b);
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		if (x[i] !== y[i]) return x[i] - y[i];
	}
	return 0;
}

export function ordneTeams<T extends TeamOrdnung>(teams: readonly T[]): T[] {
	return [...teams].sort(vergleicheTeams);
}
