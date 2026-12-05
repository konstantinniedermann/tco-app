// Form der Lizenznummer von Swiss Tennis. Läuft auch im Browser: keine Importe aus src/lib/server.

/** Fehlertext am Feld, wenn die Eingabe keine Lizenznummer ist. */
export const LIZENZNUMMER_FEHLER = '9 Ziffern, z. B. 123.45.678.9';

/**
 * Die Lizenznummer in der Form von Swiss Tennis (`123.45.678.9`), oder `null`, wenn die Eingabe
 * nicht genau neun Ziffern sind. Punkte, Leerzeichen und Striche dazwischen sind egal.
 */
export function lizenznummerInForm(roh: string): string | null {
	const ziffern = roh.replace(/[\s.-]/g, '');
	if (!/^\d{9}$/.test(ziffern)) return null;
	return `${ziffern.slice(0, 3)}.${ziffern.slice(3, 5)}.${ziffern.slice(5, 8)}.${ziffern.slice(8)}`;
}

/** Ziffern je Kästchen im Feld der Lizenznummer (UI-Leitbild, Baustein Lizenznummer). */
export const LIZENZ_TEILE = [3, 2, 3, 1] as const;

export type Kaestchen = { teile: string[]; fokus: number };

const nurZiffern = (roh: string) => roh.replace(/\D/g, '');

/** Verteilt die Ziffern eines Werts auf die vier Kästchen; andere Zeichen fallen weg. */
export function zerlege(wert: string): string[] {
	return verteile(['', '', '', ''], 0, wert).teile;
}

/** Der Wert aus den Kästchen: leer, wenn alle leer sind, sonst mit Punkten dazwischen. */
export function zusammen(teile: readonly string[]): string {
	if (teile.every((t) => t === '')) return '';
	return teile.join('.').replace(/\.+$/, '');
}

const LETZTES = LIZENZ_TEILE.length - 1;

/** Platz für Ziffern ab Kästchen `ab` bis zum letzten. */
const platzAb = (ab: number) => LIZENZ_TEILE.slice(ab).reduce((a, b) => a + b, 0);

/** Füllt die Kästchen ab `ab` der Reihe nach mit `ziffern`; gibt das zuletzt beschriebene zurück. */
function fuelle(teile: string[], ab: number, ziffern: string): number {
	let rest = ziffern;
	let i = ab;
	let zuletzt = ab;
	while (rest !== '' && i <= LETZTES) {
		teile[i] = rest.slice(0, LIZENZ_TEILE[i]);
		rest = rest.slice(LIZENZ_TEILE[i]);
		zuletzt = i;
		i++;
	}
	return zuletzt;
}

const naechstes = (teile: readonly string[], i: number) =>
	teile[i].length === LIZENZ_TEILE[i] && i < LETZTES ? i + 1 : i;

/**
 * Einfügen ab Kästchen `ab`: Eine ganze Nummer (neun Ziffern) beginnt immer im ersten. Ohne
 * Ziffer, mit mehr als neun oder mit mehr, als ab `ab` Platz hat, ändert sich nichts.
 */
export function verteile(teile: readonly string[], ab: number, text: string): Kaestchen {
	const ziffern = nurZiffern(text);
	const start = ziffern.length === 9 ? 0 : ab;
	if (ziffern === '' || ziffern.length > platzAb(start)) return { teile: [...teile], fokus: ab };
	const neu = [...teile];
	return { teile: neu, fokus: naechstes(neu, fuelle(neu, start, ziffern)) };
}

/**
 * Neuer Inhalt von Kästchen `i` nach einer Eingabe. Ist es übervoll, rücken die Ziffern der
 * folgenden Kästchen nach hinten; passt dann nicht mehr alles, bleibt es, wie es war. Wer am Ende
 * eines vollen Kästchens tippt, schreibt im nächsten weiter.
 */
export function setzeTeil(teile: readonly string[], i: number, eingabe: string): Kaestchen {
	const ziffern = nurZiffern(eingabe);
	const neu = [...teile];
	if (ziffern.length <= LIZENZ_TEILE[i]) {
		neu[i] = ziffern;
		return { teile: neu, fokus: naechstes(neu, i) };
	}
	const alles = ziffern + teile.slice(i + 1).join('');
	if (alles.length > platzAb(i)) return { teile: neu, fokus: i };
	fuelle(neu, i, alles);
	const amEnde = ziffern.startsWith(teile[i]);
	return { teile: neu, fokus: amEnde && i < LETZTES ? i + 1 : i };
}
