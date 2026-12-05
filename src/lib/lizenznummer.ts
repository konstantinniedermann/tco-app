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

/**
 * Schreibt Ziffern ab Kästchen `ab` und läuft dabei in die folgenden über. Eine ganze Nummer
 * (neun Ziffern) beginnt immer im ersten. `fokus` ist das Kästchen für die nächste Ziffer.
 */
export function verteile(teile: readonly string[], ab: number, text: string): Kaestchen {
	const ziffern = nurZiffern(text).slice(0, 9);
	const neu = [...teile];
	let rest = ziffern;
	let i = ziffern.length === 9 ? 0 : ab;
	let zuletzt = i;
	if (rest === '') neu[i] = '';
	while (rest !== '' && i < LIZENZ_TEILE.length) {
		neu[i] = rest.slice(0, LIZENZ_TEILE[i]);
		rest = rest.slice(LIZENZ_TEILE[i]);
		zuletzt = i;
		i++;
	}
	const voll = neu[zuletzt].length === LIZENZ_TEILE[zuletzt];
	return { teile: neu, fokus: voll && zuletzt < LIZENZ_TEILE.length - 1 ? zuletzt + 1 : zuletzt };
}

/** Neuer Inhalt eines Kästchens nach einer Eingabe; zu viele Ziffern laufen ins nächste über. */
export function setzeTeil(teile: readonly string[], i: number, eingabe: string): Kaestchen {
	return verteile(teile, i, eingabe);
}
