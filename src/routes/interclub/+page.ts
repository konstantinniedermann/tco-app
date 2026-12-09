import { error } from '@sveltejs/kit';
import { holeFantasyEinstieg } from '../../lib/fantasy/api.ts';
import { holeInterclub } from '../../lib/interclub/api.ts';
import { leiteUmBeimLaden } from '../../lib/login/waechter.ts';
import type { PageLoad } from './$types';

// Oberste Seite des Reiters IC (UI-Leitbild, Reiter IC). Läuft nur im Browser (ssr = false).
// `uebersicht: null` heisst: Es gibt keine Interclub-Daten (die Seite wurde direkt aufgerufen).
// Nicht `interclub` nennen: Das Layout meldet unter diesem Namen, ob der Reiter IC steht.
// `fantasy`: der Einstieg in TCO Fantasy, `null` bei ausgeschaltetem Bereich oder bei einer Störung.
export const load: PageLoad = async ({ fetch, parent }) => {
	const [r, layout] = await Promise.all([holeInterclub(fetch), parent()]);
	leiteUmBeimLaden(r, 'mitglied');
	if (r.art === 'stoerung') error(503, 'Die Interclub-Resultate lassen sich gerade nicht laden.');
	const einstieg = layout.fantasy ? await holeFantasyEinstieg(fetch) : null;
	return {
		uebersicht: r.art === 'ok' ? r.daten : null,
		fantasy: einstieg?.art === 'ok' ? einstieg.daten : null
	};
};
