// Seite «Stimmen deine Angaben?» nach dem ersten Login (FR-02): welche Teile gleich offen sind, die
// Texte am Feld und die Anfrage, die alles auf einmal speichert und bestätigt. Läuft nur im Browser.
import { rufeAb, woerterAus, type Holen, type Vertrag } from '../abruf.ts';
import { jsonPost } from '../json-post.ts';
import { feldMeldung } from '../verwaltung/anzeige.ts';
import type { EigeneAngaben, EigenesFeld } from './angaben.ts';

export type Teil = 'adresse' | 'telefon' | 'lizenznummer';

/** Die Teile in der Reihenfolge der Karte, je mit ihren Feldern. */
export const FELDER: Readonly<Record<Teil, readonly EigenesFeld[]>> = {
	adresse: ['strasse', 'plz', 'ort'],
	telefon: ['telefon'],
	lizenznummer: ['lizenznummer']
};
export const TEILE = Object.keys(FELDER) as Teil[];

export const teilVon = (feld: EigenesFeld): Teil =>
	TEILE.find((t) => FELDER[t].includes(feld)) as Teil;

/** Teile, in denen etwas fehlt: Sie stehen gleich als Felder da. */
export const fehlendeTeile = (a: EigeneAngaben): Teil[] =>
	TEILE.filter((t) => FELDER[t].some((f) => !a[f]));

/** Meldung am Feld; `nummerDa`: Eine Lizenznummer ist gespeichert und lässt sich hier nicht löschen. */
export function fehlerText(feld: EigenesFeld, text: string, nummerDa: boolean): string {
	if (text === 'fehlt' && feld === 'telefon') return 'Trag deine Telefonnummer ein.';
	if (text === 'fehlt' && feld === 'lizenznummer')
		return nummerDa
			? 'Trag die Nummer ein. Löschen kannst du sie im Profil.'
			: 'Trag die Nummer ein oder wähl «Später im Profil angeben».';
	return feldMeldung(text);
}

type Wort = 'veraltet' | 'eingabe' | 'abgemeldet';
const VERTRAG: Vertrag<Wort> = {
	woerter: woerterAus<Wort>({ veraltet: true, eingabe: true, abgemeldet: true }),
	koerper: 'nachsichtig'
};

export type Bestaetigung =
	| { art: 'ok' | 'veraltet' | 'abgemeldet' | 'stoerung' }
	| { art: 'eingabe'; felder: Partial<Record<EigenesFeld, string>> };

/** `vorher`: die Angaben, wie die Seite sie geladen hat; `spaeter`: «Später im Profil angeben». */
export async function bestaetigeAngaben(
	neu: Partial<Record<EigenesFeld, string>>,
	vorher: EigeneAngaben,
	spaeter: boolean,
	holen: Holen = fetch
): Promise<Bestaetigung> {
	const r = await rufeAb<unknown, Wort>(
		'/api/profil/bestaetigen',
		jsonPost({ angaben: neu, vorher, spaeter }),
		holen,
		VERTRAG
	);
	if (r.art !== 'eingabe') return { art: r.art };
	const felder = r.koerper.felder;
	return {
		art: 'eingabe',
		felder: typeof felder === 'object' && felder !== null ? { ...felder } : {}
	};
}
