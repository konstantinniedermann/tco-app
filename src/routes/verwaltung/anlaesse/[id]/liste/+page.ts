import { error } from '@sveltejs/kit';
import { leiteUmBeimLaden } from '../../../../../lib/login/waechter.ts';
import { ladeAnlassAdmin } from '../../../../../lib/verwaltung/anlass-api.ts';
import type { PageLoad } from './$types';

// Läuft nur im Browser (ssr = false). Druckansicht der Antworten (#109): dieselben Daten wie die
// Seite des Anlasses; der Stand ist der Zeitpunkt des Ladens.
export const load: PageLoad = async ({ fetch, params }) => {
	const a = await ladeAnlassAdmin(Number(params.id), fetch);
	if (a.art === 'ok') return { detail: a.daten, stand: new Date().toISOString() };
	leiteUmBeimLaden(a, 'verwaltung');
	if (a.art === 'nicht-gefunden') error(404, 'Diesen Anlass gibt es nicht.');
	error(503, 'Der Anlass lässt sich gerade nicht laden.');
};
