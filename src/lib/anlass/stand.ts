import type { AnlassAnsicht } from './api.ts';
import { formatiereTag } from './zeit.ts';

/** Was die Kachel und die Seite eines Anlasses zum eigenen Stand sagen. */
export function standText(a: AnlassAnsicht): string {
	if (a.zuPruefen) return 'Datum oder Ort geändert, bitte prüfe deine Antwort';
	if (a.antwort === 'kommt') {
		// FR-61: Ist das Essen noch offen, fragt der Stand nach, solange man antworten kann.
		if (!a.mitEssen) return 'Du kommst';
		if (a.essen === null) return a.offen ? 'Bitte sag noch, ob du zum Essen kommst' : 'Du kommst';
		return a.essen ? 'Du kommst, mit Essen' : 'Du kommst, ohne Essen';
	}
	if (a.antwort === 'kommt-nicht') return 'Du kommst nicht';
	if (!a.offen) return 'Anmeldung geschlossen';
	return `Bitte bis ${formatiereTag(a.anmeldeschluss)} an- oder abmelden`;
}
