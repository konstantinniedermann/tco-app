// «Nein, danke» zu TCO Fantasy: Das Gerät merkt sich die Saison, für die es gewählt wurde; in der
// nächsten Saison kommt der Hinweis einmal wieder. Nur im Gerätespeicher (Datenschutz).
import type { Speicher } from '../login/mailanfrage.ts';

export const FANTASY_MERKER = 'mytco-fantasy-nein';

export function fantasyAbgelehnt(s: Speicher, saison: number): boolean {
	try {
		return s.getItem(FANTASY_MERKER) === String(saison);
	} catch {
		return false;
	}
}

export function lehneFantasyAb(s: Speicher, saison: number): void {
	try {
		s.setItem(FANTASY_MERKER, String(saison));
	} catch {
		// Gesperrter Speicher (privates Fenster): Der Hinweis kommt dann beim nächsten Start wieder.
	}
}
