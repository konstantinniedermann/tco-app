import { describe, expect, test } from 'vitest';
import { bestaetigeAngaben, fehlendeTeile, fehlerText, teilVon } from './bestaetigen.ts';
import type { EigeneAngaben } from './angaben.ts';

const VOLL: EigeneAngaben = {
	mitgliedernummer: null,
	vorname: 'Lea',
	nachname: 'Beispiel',
	strasse: 'Erfundenweg 1',
	plz: '4600',
	ort: 'Olten',
	email: 'lea@example.org',
	telefon: '+41 00 000 00 01',
	geschlecht: null,
	geburtsdatum: null,
	jahrgang: null,
	lizenznummer: '123.45.678.9'
};

describe('welche Teile gleich offen sind (FR-02)', () => {
	test('vollständig: keiner', () => expect(fehlendeTeile(VOLL)).toEqual([]));

	test('nur was fehlt; bei der Adresse genügt ein leeres Feld', () => {
		expect(fehlendeTeile({ ...VOLL, telefon: null })).toEqual(['telefon']);
		expect(fehlendeTeile({ ...VOLL, plz: '', lizenznummer: null })).toEqual([
			'adresse',
			'lizenznummer'
		]);
	});

	test('jedes Feld gehört zu einem Teil', () => {
		expect(teilVon('ort')).toBe('adresse');
		expect(teilVon('telefon')).toBe('telefon');
		expect(teilVon('lizenznummer')).toBe('lizenznummer');
	});
});

describe('Fehler am Feld', () => {
	test('fehlendes Telefon und fehlende Nummer sagen, was zu tun ist', () => {
		expect(fehlerText('telefon', 'fehlt', false)).toBe('Trag deine Telefonnummer ein.');
		expect(fehlerText('lizenznummer', 'fehlt', false)).toBe(
			'Trag die Nummer ein oder wähl «Später im Profil angeben».'
		);
		expect(fehlerText('lizenznummer', 'fehlt', true)).toBe(
			'Trag die Nummer ein. Löschen kannst du sie im Profil.'
		);
	});

	test('sonst der Text des Profils', () => {
		expect(fehlerText('strasse', 'fehlt', false)).toBe('Fehlt.');
		expect(fehlerText('lizenznummer', '9 Ziffern, z. B. 123.45.678.9', false)).toBe(
			'9 Ziffern, z. B. 123.45.678.9.'
		);
	});
});

describe('bestaetigeAngaben', () => {
	const mit = (status: number, koerper: unknown) => {
		const aufrufe: { pfad: string; body: unknown }[] = [];
		const holen = async (pfad: string, init: RequestInit) => {
			aufrufe.push({ pfad, body: JSON.parse(String(init.body)) });
			return new Response(JSON.stringify(koerper), { status });
		};
		return { aufrufe, r: bestaetigeAngaben({ telefon: '1' }, VOLL, true, holen) };
	};

	test('schickt neue Werte, geladenen Stand und «später»', async () => {
		const { aufrufe, r } = mit(200, {});
		expect(await r).toEqual({ art: 'ok' });
		expect(aufrufe).toEqual([
			{
				pfad: '/api/profil/bestaetigen',
				body: { angaben: { telefon: '1' }, vorher: VOLL, spaeter: true }
			}
		]);
	});

	test('Fehler beim Feld, veraltet, abgemeldet, Störung', async () => {
		expect(await mit(400, { fehler: 'eingabe', felder: { telefon: 'fehlt' } }).r).toEqual({
			art: 'eingabe',
			felder: { telefon: 'fehlt' }
		});
		expect(await mit(400, { fehler: 'eingabe' }).r).toEqual({ art: 'eingabe', felder: {} });
		expect(await mit(409, { fehler: 'veraltet' }).r).toEqual({ art: 'veraltet' });
		expect(await mit(401, { fehler: 'abgemeldet' }).r).toEqual({ art: 'abgemeldet' });
		expect(await mit(503, {}).r).toEqual({ art: 'stoerung' });
	});
});
