import { error, redirect } from '@sveltejs/kit';
import { ladeSitzung } from '../../lib/login/sitzung.ts';
import { leiteUmBeimLaden } from '../../lib/login/waechter.ts';
import { leseWeiter } from '../../lib/login/weiter.ts';
import { ladeAngaben } from '../../lib/profil/angaben.ts';
import type { PageLoad } from './$types';

// «Stimmen deine Angaben?» (FR-02), einmal nach dem ersten Login. Hierher leitet das Wurzel-Layout;
// wer schon bestätigt hat, geht gleich weiter zum Ziel, sonst zur Startseite.
export const load: PageLoad = async ({ fetch, url }) => {
	const sitzung = await ladeSitzung(fetch, 'wurf');
	leiteUmBeimLaden(sitzung, 'mitglied');
	if (sitzung.art !== 'ok') error(503, 'Die Anmeldung lässt sich gerade nicht prüfen.');
	const weiter = leseWeiter(url);
	if (!sitzung.daten.angabenOffen) redirect(307, weiter);
	const angaben = await ladeAngaben(fetch);
	if (!angaben) error(503, 'Deine Angaben lassen sich gerade nicht laden.');
	return { name: sitzung.daten.rufname ?? sitzung.daten.vorname, angaben, weiter };
};
