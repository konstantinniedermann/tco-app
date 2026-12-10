// Blättern mit Bewegung (UI-Leitbild, Bewegung und Bedienung, «Wischen»): Beim Wechsel der Seite
// unter der Rundenwahl gleitet nur die Wischfläche, in Blätterrichtung. Die Bewegung steht in
// uebergaenge.css und hängt am Attribut html[data-blaettern]. Ohne View Transitions, bei
// «Bewegung reduzieren» oder ohne Richtung wechselt der Inhalt sofort.
import type { Richtung } from './wischen.ts';

let laufend: ViewTransition | null = null;

/**
 * Führt `wechsel` aus und lässt die Wischfläche dabei in `richtung` gleiten. Das Versprechen
 * endet, wenn `wechsel` fertig ist (nicht erst nach der Bewegung); wird `wechsel` abgewiesen,
 * wird es auch dieses.
 */
export async function blaettereMitBewegung(
	richtung: Richtung | null,
	wechsel: () => Promise<void>
): Promise<void> {
	const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (richtung === null || ruhig || !('startViewTransition' in document)) {
		await wechsel();
		return;
	}
	const wurzel = document.documentElement;
	wurzel.dataset.blaettern = richtung;
	const uebergang = document.startViewTransition(wechsel);
	laufend = uebergang;
	// Wird die Bewegung übersprungen (neuer Wechsel, Seitenwechsel), ist das kein Fehler.
	uebergang.ready.catch(() => {});
	void uebergang.finished
		.catch(() => {})
		.finally(() => {
			if (laufend !== uebergang) return;
			laufend = null;
			delete wurzel.dataset.blaettern;
		});
	await uebergang.updateCallbackDone;
}
