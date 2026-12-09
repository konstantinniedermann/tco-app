import { error, redirect } from '@sveltejs/kit';
import { holeFantasyEinstieg, holeFantasyRangliste } from '../../../lib/fantasy/api.ts';
import { leiteUmBeimLaden } from '../../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// Reiter «Rangliste» von TCO Fantasy. Der Einstieg liefert die Zahl der Mitspielenden (nach dem
// Jahr der Saison zeigt das Gesamt nur noch die Spitze) und den ersten Stichtag für die Zeit vor
// Runde 1; fehlt er, entfallen nur diese Angaben. `?wahl=gesamt` beginnt beim Gesamt.
export const load: PageLoad = async ({ fetch, url }) => {
	const [r, einstieg] = await Promise.all([
		holeFantasyRangliste(fetch),
		holeFantasyEinstieg(fetch)
	]);
	leiteUmBeimLaden(r, 'mitglied');
	if (r.art === 'nicht-gefunden') redirect(307, '/');
	if (r.art === 'stoerung') error(503, 'TCO Fantasy lässt sich gerade nicht laden.');
	return {
		rangliste: r.daten,
		einstieg: einstieg.art === 'ok' ? einstieg.daten : null,
		startGesamt: url.searchParams.get('wahl') === 'gesamt'
	};
};
