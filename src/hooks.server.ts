import { building } from '$app/env';
import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit/hooks';
import { riegel } from './lib/server/admin/ansicht.ts';
import { raeumeAuf } from './lib/server/admin/loeschung.ts';
import { holeDb } from './lib/server/db/index.ts';
import {
	holeFantasyMelder,
	holeInterclubAbruf,
	holeLoginDienst,
	holeUhr
} from './lib/server/dienste.ts';
import { leseEinstellungen } from './lib/server/einstellungen.ts';
import { behandleFehler, ladeSitzungSicher } from './lib/server/login/schnittstellen.ts';
import { fuehreAbrufAus } from './lib/server/interclub/abruf.ts';
import { schreibeFest } from './lib/server/fantasy/festschreiben.ts';
import { meldeFantasy } from './lib/server/fantasy/melden.ts';
import { legeSchluesselAn } from './lib/server/fantasy/spieler.ts';
import { meldeEndstaende } from './lib/server/interclub/melden.ts';
import { starteZeitgeber, STUNDE } from './lib/server/zeitgeber.ts';

// Die App startet nicht ohne Schlüssel und Mail-Einstellungen. Beim Bauen läuft `init` mit
// (z. B. für die SPA-Rückfallseite), dort gibt es die Einstellungen nicht.
// `ZEITGEBER=aus` schaltet den täglichen Löschlauf, den Interclub-Abruf und den Fantasy-Lauf
// (Schlüssel anlegen `legeSchluesselAn`, Festschreiben samt leerer Zeilen, Melden) ab (E2E). Den
// Abruf gibt es nur mit `IC_ABRUF=an` (Test, Live), lokal nie (DS-08).
export const init: ServerInit = () => {
	if (building) return;
	leseEinstellungen();
	if (process.env.ZEITGEBER === 'aus') return;
	// Die Zeit kommt aus der einen Uhr von dienste.ts, je Lauf neu gelesen.
	starteZeitgeber(() => raeumeAuf(holeDb(), holeUhr()()));
	const ic = holeInterclubAbruf();
	if (ic)
		starteZeitgeber(
			async () => {
				// Melden und Abruf bleiben unabhängig: Scheitert der Abruf, läuft das Melden trotzdem.
				try {
					await fuehreAbrufAus(ic.dienste, ic.verein);
				} finally {
					await meldeEndstaende(ic.melder);
				}
			},
			{ start: 2 * 60_000, abstand: STUNDE },
			{ name: 'interclub', melde: () => console.error('Interclub-Abruf fehlgeschlagen') }
		);
	if (leseEinstellungen().fantasy)
		starteZeitgeber(
			async () => {
				// Erst Schlüssel, dann festschreiben, dann melden (#108); jeder Schritt läuft auch, wenn der
				// vorige scheitert. Die Schlüssel legen nur dieser Lauf und `make fantasy-spieler` (scripts/fantasy-spieler.ts) an, nie das Lesen einer Seite.
				try {
					await legeSchluesselAn(holeDb());
				} catch {
					console.error('Fantasy-Schlüssel fehlgeschlagen');
				}
				try {
					await schreibeFest(holeDb(), holeUhr()());
				} finally {
					await meldeFantasy(holeFantasyMelder());
				}
			},
			{ start: 2 * 60_000, abstand: STUNDE },
			{ name: 'fantasy', melde: () => console.error('Fantasy-Festschreiben fehlgeschlagen') }
		);
};

// SvelteKits Standard loggt den Stack samt Meldung; die kann Adressen und Codes enthalten.
export const handleError: HandleServerError = ({ kind, error }) => behandleFehler(kind, error);

function mitKoepfen(response: Response): Response {
	response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'same-origin');
	return response;
}

export const handle: Handle = async ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/api/')) {
		await ladeSitzungSicher(holeLoginDienst, event);
		// «Ansicht als …» ist nur ansehen: Speichern weist der Server ab, bevor eine Schnittstelle läuft.
		const absage = riegel(
			event.request.method,
			event.url.pathname,
			event.locals.konto?.ansicht ?? null
		);
		if (absage) return mitKoepfen(absage);
	}
	return mitKoepfen(await resolve(event));
};
