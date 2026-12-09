import { redirect } from '@sveltejs/kit';
import { ladeSitzung } from '../../lib/login/sitzung.ts';
import { leiteUmBeimLaden } from '../../lib/login/waechter.ts';
import type { LayoutLoad } from './$types';

// Bereich TCO Fantasy (UI-Leitbild, Rahmen «Fantasy»). Läuft nur im Browser (ssr = false im
// Wurzel-Layout). Ohne Sitzung führt der Wächter zum Login; ist TCO Fantasy ausgeschaltet
// (`fantasy: false`), gibt es den Bereich nicht und der Aufruf geht zur Startseite.
export const load: LayoutLoad = async ({ fetch }) => {
	const r = await ladeSitzung(fetch);
	leiteUmBeimLaden(r, 'mitglied');
	if (r.art === 'ok' && r.daten?.fantasy === false) redirect(307, '/');
	return {};
};
