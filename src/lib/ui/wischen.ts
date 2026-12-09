// Wischen auf der Wischfläche unter der Rundenwahl (UI-Leitbild, Bewegung und Bedienung,
// «Wischen»): nach links zur nächsten, nach rechts zur vorherigen Seite, wie die Pfeile. Nur
// Finger oder Stift; nicht am Rand des Fensters (Zurück-Geste des Browsers) und nicht auf einem
// Bereich, der selbst waagrecht scrollt. Ohne Bewegung: Die Seite wechselt erst beim Loslassen.
import type { Attachment } from 'svelte/attachments';

/** Mindeststrecke und Randbreite in px; waagrecht mindestens `verhaeltnis`-mal so weit wie senkrecht. */
export const WISCH = { strecke: 50, rand: 24, verhaeltnis: 2 } as const;

export type Punkt = { x: number; y: number };
export type Richtung = 'vor' | 'zurueck';

/** Wohin ein Wisch von `start` nach `ende` blättert (nach links = 'vor'); `null`, wenn er nicht zählt. */
export function wischRichtung(start: Punkt, ende: Punkt, breite: number): Richtung | null {
	if (start.x < WISCH.rand || start.x > breite - WISCH.rand) return null;
	const dx = ende.x - start.x;
	const dy = ende.y - start.y;
	if (Math.abs(dx) < WISCH.strecke || Math.abs(dx) < WISCH.verhaeltnis * Math.abs(dy)) return null;
	return dx < 0 ? 'vor' : 'zurueck';
}

/** Ob zwischen `ziel` und `flaeche` ein Bereich liegt, der selbst waagrecht scrollt. */
function scrolltWaagrecht(ziel: EventTarget | null, flaeche: HTMLElement): boolean {
	for (
		let el = ziel instanceof Element ? ziel : null;
		el && el !== flaeche;
		el = el.parentElement
	) {
		const x = getComputedStyle(el).overflowX;
		if ((x === 'auto' || x === 'scroll') && el.scrollWidth > el.clientWidth) return true;
	}
	return false;
}

/** Anhang für die Wischfläche: ruft `aktion` mit der Richtung eines gültigen Wischs. */
export function wischen(aktion: (r: Richtung) => void): Attachment<HTMLElement> {
	return (flaeche) => {
		let start: (Punkt & { id: number }) | null = null;

		const runter = (e: PointerEvent) => {
			const zaehlt = (e.pointerType === 'touch' || e.pointerType === 'pen') && e.isPrimary;
			start =
				zaehlt && !scrolltWaagrecht(e.target, flaeche)
					? { x: e.clientX, y: e.clientY, id: e.pointerId }
					: null;
		};
		const hoch = (e: PointerEvent) => {
			if (!start || e.pointerId !== start.id) return;
			const richtung = wischRichtung(start, { x: e.clientX, y: e.clientY }, window.innerWidth);
			start = null;
			if (richtung) aktion(richtung);
		};
		const abbruch = () => {
			start = null;
		};

		flaeche.addEventListener('pointerdown', runter);
		flaeche.addEventListener('pointerup', hoch);
		flaeche.addEventListener('pointercancel', abbruch);
		return () => {
			flaeche.removeEventListener('pointerdown', runter);
			flaeche.removeEventListener('pointerup', hoch);
			flaeche.removeEventListener('pointercancel', abbruch);
		};
	};
}
