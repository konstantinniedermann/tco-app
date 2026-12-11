import { error } from '@sveltejs/kit';
import { holeFantasyAufstellung } from '../../../../../lib/fantasy/api.ts';
import { leiteUmBeimLaden } from '../../../../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// Eine Aufstellung einer Runde, die eigene oder die einer anderen Person. Name, Rang, Stand der
// Runde und Plätze kommen aus der Aufstellung selbst. `eigene` liest auch der Reiter. Gibt es die
// Aufstellung nicht oder darf das Konto sie nicht sehen (`nicht-gefunden`), zeigt die Seite das
// als Text, keine Fehlerseite.
export const load: PageLoad = async ({ fetch, params }) => {
	const teilnahme = Number(params.teilnahme);
	const runde = Number(params.runde);
	const a = await holeFantasyAufstellung(teilnahme, runde, fetch);
	leiteUmBeimLaden(a, 'mitglied');
	if (a.art === 'stoerung') error(503, 'TCO Fantasy lässt sich gerade nicht laden.');
	return {
		teilnahme,
		runde,
		aufstellung: a.art === 'ok' ? a.daten : null,
		eigene: a.art === 'ok' && a.daten.person.eigene
	};
};
