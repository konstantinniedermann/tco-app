import { error, redirect } from '@sveltejs/kit';
import { holeFantasy } from '../../../lib/fantasy/api.ts';
import { leiteUmBeimLaden } from '../../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// «Mitmachen» von TCO Fantasy: für alle, die noch nicht dabei sind. Wer schon mitspielt, landet bei
// der Aufstellung; ohne Saison oder mit ausgeschaltetem Bereich auf der Startseite.
export const load: PageLoad = async ({ fetch }) => {
	const r = await holeFantasy(fetch);
	leiteUmBeimLaden(r, 'mitglied');
	if (r.art === 'nicht-gefunden') redirect(307, '/');
	if (r.art === 'stoerung') error(503, 'TCO Fantasy lässt sich gerade nicht laden.');
	if (r.daten.dabei) redirect(307, '/fantasy');
	return { saison: r.daten.saison };
};
