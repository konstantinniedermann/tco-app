import { error } from '@sveltejs/kit';
import { holeFantasyAufstellung } from '../../../../../lib/fantasy/api.ts';
import { leiteUmBeimLaden } from '../../../../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// Eine Aufstellung einer Runde, die eigene oder die einer anderen Person. Name, Rang, Stand der
// Runde und Plätze kommen aus der Aufstellung selbst. `eigene` liest auch der Reiter. Hat die eigene
// Teilnahme für die Runde keine Aufstellung (`keine`), bleibt die Seite bei den eigenen Reitern.
// Gibt es eine Aufstellung nicht oder darf das Konto sie nicht sehen (`nicht-gefunden`), zeigt die
// Seite das als Text, keine Fehlerseite.
export const load: PageLoad = async ({ fetch, params }) => {
	const teilnahme = Number(params.teilnahme);
	const runde = Number(params.runde);
	const a = await holeFantasyAufstellung(teilnahme, runde, fetch);
	leiteUmBeimLaden(a, 'mitglied');
	if (a.art === 'stoerung') error(503, 'TCO Fantasy lässt sich gerade nicht laden.');
	const daten = a.art === 'ok' ? a.daten : null;
	const keine = daten !== null && 'keine' in daten;
	const aufstellung = daten === null || 'keine' in daten ? null : daten;
	return {
		teilnahme,
		runde,
		aufstellung,
		eigene: keine || (aufstellung?.person.eigene ?? false),
		keine
	};
};
