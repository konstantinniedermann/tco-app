import { error, redirect } from '@sveltejs/kit';
import { holeFantasySpieler } from '../../../lib/fantasy/api.ts';
import { leiteUmBeimLaden } from '../../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// Reiter «Spieler» von TCO Fantasy: die Punkte der Interclub-Spieler je Runde und Team.
export const load: PageLoad = async ({ fetch }) => {
	const r = await holeFantasySpieler(fetch);
	leiteUmBeimLaden(r, 'mitglied');
	if (r.art === 'nicht-gefunden') redirect(307, '/');
	if (r.art === 'stoerung') error(503, 'TCO Fantasy lässt sich gerade nicht laden.');
	return { spieler: r.daten };
};
