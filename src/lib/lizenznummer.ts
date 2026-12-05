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
