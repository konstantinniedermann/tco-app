// Regeln (UI-Leitbild, Rahmen «Fantasy», Titel in der Kopfleiste): Welcher Abschnitt steht oben an
// der Kopfleiste?

/**
 * Index des letzten Abschnitts, dessen Oberkante (`oberkanten`, von oben nach unten) die `linie`
 * erreicht hat; hat noch keiner sie erreicht, der erste. Ohne Abschnitte `null`.
 */
export function abschnittOben(oberkanten: number[], linie: number): number | null {
	if (oberkanten.length === 0) return null;
	let index = 0;
	for (const [i, oben] of oberkanten.entries()) if (oben <= linie) index = i;
	return index;
}
