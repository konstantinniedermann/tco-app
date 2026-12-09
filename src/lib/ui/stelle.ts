// Stelle halten beim Blättern (UI-Leitbild, «Wischen»): Der zuletzt geöffnete oder angetippte
// Bereich (Anker) bleibt an derselben Höhe im Bildschirm; fehlt er auf der neuen Seite, bleibt die
// Rundenwahl sichtbar. Alle Höhen sind Abstände zur Oberkante des Fensters.

export type Stelle = {
	/** Die Scrollhöhe des Rollbereichs nach dem Wechsel. */
	scrollTop: number;
	/** Der Anker vor dem Wechsel; `null` ohne Anker. */
	vorher: number | null;
	/** Der Anker nach dem Wechsel; `null`, wenn er jetzt fehlt. */
	nachher: number | null;
	/** Oberkante der Rundenwahl nach dem Wechsel. */
	rundenwahlOben: number;
	/** Oberkante des sichtbaren Rollbereichs. */
	flaecheOben: number;
};

/** Die Scrollhöhe, bei der die Stelle hält. */
export function neueScrollhoehe(e: Stelle): number {
	if (e.vorher === null) return e.scrollTop;
	if (e.nachher !== null) return e.scrollTop + (e.nachher - e.vorher);
	return e.scrollTop + Math.min(0, e.rundenwahlOben - e.flaecheOben);
}

/**
 * Misst den Anker `name` vor und nach `wechsel`, beide Male denselben, auch wenn inzwischen ein
 * anderer Bereich angetippt wurde; ohne Anker misst es nichts. Scheitert der Wechsel, `null`: Die
 * Seite bleibt, wie sie ist, und es gibt keine Stelle zu halten.
 */
export async function messeUmWechsel(
	name: string | null,
	oben: (name: string) => number | null,
	wechsel: () => unknown
): Promise<{ vorher: number | null; nachher: number | null } | null> {
	const messe = () => (name === null ? null : oben(name));
	const vorher = messe();
	try {
		await wechsel();
	} catch {
		return null;
	}
	return { vorher, nachher: messe() };
}
