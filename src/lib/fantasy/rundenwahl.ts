// Die Wahl auf der Rangliste: eine Runde oder das Gesamt. Die Pfeile der Rundenwahl blättern
// zwischen den Runden mit Punkten (aufsteigend); `null` heisst, der Pfeil kann nichts tun.

export type Wahl = { art: 'runde'; nummer: number } | { art: 'gesamt' };

/** Beginn: die neueste Runde mit Punkten; ohne Runden gibt es keine Wahl. */
export function startWahl(rundenMitPunkten: number[]): Wahl | null {
	const neueste = Math.max(...rundenMitPunkten);
	return rundenMitPunkten.length === 0 ? null : { art: 'runde', nummer: neueste };
}

function nachbar(w: Wahl, runden: number[], richtung: -1 | 1): Wahl | null {
	if (w.art !== 'runde') return null;
	const sortiert = [...runden].sort((a, b) => a - b);
	const i = sortiert.indexOf(w.nummer);
	const n = i < 0 ? undefined : sortiert[i + richtung];
	return n === undefined ? null : { art: 'runde', nummer: n };
}

/** Eine Runde zurück; `null` bei der ersten Runde und unter *Gesamt*. */
export const zurueck = (w: Wahl, runden: number[]): Wahl | null => nachbar(w, runden, -1);

/** Eine Runde vor; `null` bei der neuesten Runde und unter *Gesamt*. */
export const vor = (w: Wahl, runden: number[]): Wahl | null => nachbar(w, runden, 1);
