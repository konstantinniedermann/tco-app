import { error, redirect } from '@sveltejs/kit';
import { holeFantasyAufstellung, holeFantasyRangliste } from '../../../../../lib/fantasy/api.ts';
import { leiteUmBeimLaden } from '../../../../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// Eine Aufstellung einer Runde, die eigene oder die einer anderen Person. Name, Rang und Punkte
// stehen in der Rangliste, die Plätze in der Aufstellung. Gibt es die Aufstellung nicht oder darf
// das Konto sie nicht sehen (`nicht-gefunden`), zeigt die Seite das als Text, keine Fehlerseite.
export const load: PageLoad = async ({ fetch, params }) => {
	const teilnahme = Number(params.teilnahme);
	const runde = Number(params.runde);
	const [a, r] = await Promise.all([
		holeFantasyAufstellung(teilnahme, runde, fetch),
		holeFantasyRangliste(fetch)
	]);
	leiteUmBeimLaden(r, 'mitglied');
	leiteUmBeimLaden(a, 'mitglied');
	if (r.art === 'nicht-gefunden') redirect(307, '/');
	if (r.art === 'stoerung' || a.art === 'stoerung') {
		error(503, 'TCO Fantasy lässt sich gerade nicht laden.');
	}
	return {
		teilnahme,
		runde,
		aufstellung: a.art === 'ok' ? a.daten : null,
		rangliste: r.daten
	};
};
