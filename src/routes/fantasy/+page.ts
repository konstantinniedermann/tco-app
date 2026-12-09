import { error, redirect } from '@sveltejs/kit';
import { holeFantasy, holeFantasyEinstieg, holeFantasyRangliste } from '../../lib/fantasy/api.ts';
import { leiteUmBeimLaden } from '../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// Reiter «Aufstellung» von TCO Fantasy. Je nach Stand: Aufstellung (dabei, Runde offen), Zuschauen
// (nicht dabei, Runde offen) oder Saison vorbei (keine offene Runde). Die Rangliste liefert den
// Punktestand der Vorrunde, die eigene Teilnahme-Nummer und den ersten Rang; der Einstieg die Zahl
// der Mitspielenden und die Auszeichnung. Beide braucht es erst ab Runde 2; fehlen sie, entfallen
// nur die Karten dazu.
export const load: PageLoad = async ({ fetch }) => {
	const r = await holeFantasy(fetch);
	leiteUmBeimLaden(r, 'mitglied');
	// Bereich aus oder keine Saison: Den Bereich gibt es nicht.
	if (r.art === 'nicht-gefunden') redirect(307, '/');
	if (r.art === 'stoerung') error(503, 'TCO Fantasy lässt sich gerade nicht laden.');
	const fantasy = r.daten;
	const ersteRunde = fantasy.runde?.nummer === 1;
	const mitEinstieg = !fantasy.dabei || fantasy.runde === null;
	const [rangliste, einstieg] = ersteRunde
		? [null, null]
		: await Promise.all([
				holeFantasyRangliste(fetch),
				mitEinstieg ? holeFantasyEinstieg(fetch) : Promise.resolve(null)
			]);
	return {
		fantasy,
		rangliste: rangliste?.art === 'ok' ? rangliste.daten : null,
		einstieg: einstieg?.art === 'ok' ? einstieg.daten : null
	};
};
