import { describe, expect, it } from 'vitest';
import { pruefeDatei } from '../src/lib/server/admin/einlesen.ts';
import { SPALTEN } from '../src/lib/verwaltung/einlesen.ts';
import { wandleUm, zielErlaubt } from './fairgate-vorlage.ts';

// Erfundener Fairgate-Export in der Form des CSV-Exports «Aktualisierungsexport Privatpersonen».
const KOPF =
	'Kontakt-ID;Vorname;Nachname;Geschlecht;Primäre E-Mail;Handy;Geburtsdatum;Mitgliedschaft;PLZ (Rg.);Ort (Rg.);Strasse (Rg.);Lizenzen [2/2]';
const zeile = (ersetzt: Partial<Record<string, string>> = {}): string => {
	const werte: Record<string, string> = {
		'Kontakt-ID': '1234567',
		Vorname: 'Erika',
		Nachname: 'Muster',
		Geschlecht: '1',
		'Primäre E-Mail': 'erika@example.org',
		Handy: '000 123 45 67',
		Geburtsdatum: '05.03.1980',
		Mitgliedschaft: 'Aktive',
		'PLZ (Rg.)': '4600',
		'Ort (Rg.)': 'Olten',
		'Strasse (Rg.)': 'Erfundenweg 1',
		'Lizenzen [2/2]': 'Lizenz Aktive',
		...ersetzt
	};
	return KOPF.split(';')
		.map((s) => werte[s])
		.join(';');
};
const exportDatei = (...zeilen: string[]): string => `\uFEFF${[KOPF, ...zeilen].join('\n')}\n`;
const VORLAGE_KOPF = SPALTEN.map((s) => s.spalte).join(';');

describe('Fairgate-Export in die Einlese-Vorlage', () => {
	it('wandelt eine Zeile in die Vorlage', () => {
		const r = wandleUm(exportDatei(zeile()));
		expect(r).toMatchObject({ ok: true, zeilen: 1, telefonLeer: 0 });
		if (!r.ok) return;
		expect(r.csv.split('\n').slice(0, 2)).toEqual([
			VORLAGE_KOPF,
			'1234567;Erika;Muster;Erfundenweg 1;4600;Olten;erika@example.org;000 123 45 67;m;1980;'
		]);
		const p = pruefeDatei(r.csv, 2026);
		expect(p.ok && p.gueltig.length).toBe(1);
	});

	it('liest CRLF und Export ohne BOM gleich', () => {
		const mitBom = wandleUm(exportDatei(zeile()));
		const ohneBom = wandleUm(`${KOPF}\r\n${zeile()}\r\n`);
		expect(ohneBom).toEqual(mitBom);
	});

	it.each([
		['000/123-45-67', '0001234567', 0],
		['+41 (0)00 123 45 67', '+41 00 123 45 67', 0],
		['12', '', 1]
	])('bereinigt das Handy %j', (handy, erwartet, leer) => {
		const r = wandleUm(exportDatei(zeile({ Handy: handy })));
		expect(r).toMatchObject({ ok: true, telefonLeer: leer });
		if (!r.ok) return;
		expect(r.csv.split('\n')[1].split(';')[7]).toBe(erwartet);
	});

	it('bricht bei anderem Geschlechtscode ab, ohne Wert', () => {
		const r = wandleUm(exportDatei(zeile({ Geschlecht: '2' })));
		expect(r).toEqual({ ok: false, fehler: 'Zeile 2: Geschlecht hat einen unbekannten Code' });
	});

	it('bricht bei PLZ ohne 4 Ziffern ab', () => {
		const r = wandleUm(exportDatei(zeile({ 'PLZ (Rg.)': '460' })));
		expect(r).toEqual({ ok: false, fehler: 'Zeile 2: PLZ (Rg.) hat nicht 4 Ziffern' });
	});

	it('bricht bei Datum in anderer Form ab', () => {
		const r = wandleUm(exportDatei(zeile({ Geburtsdatum: '1980-03-05' })));
		expect(r).toEqual({ ok: false, fehler: 'Zeile 2: Geburtsdatum nicht in der Form TT.MM.JJJJ' });
	});

	it('bricht bei fehlender Spalte ab', () => {
		const ohneHandy = (z: string) =>
			z
				.split(';')
				.filter((_, i) => i !== 5)
				.join(';');
		const r = wandleUm(`${ohneHandy(KOPF)}\n${ohneHandy(zeile())}\n`);
		expect(r).toEqual({ ok: false, fehler: 'Spalte fehlt: Handy' });
	});

	it('setzt Felder mit Semikolon in Anführungszeichen', () => {
		const r = wandleUm(exportDatei(zeile({ 'Strasse (Rg.)': '"Weg; 1"' })));
		expect(r.ok && r.csv.split('\n')[1].split(';').slice(3, 5).join(';')).toBe('"Weg; 1"');
	});
});

describe('Ziel nur unter intern/', () => {
	it.each([
		['intern/fairgate/vorlage.csv', true],
		['/repo/intern/vorlage.csv', true],
		['docs/vorlage.csv', false],
		['intern-kopie/vorlage.csv', false],
		['intern/../docs/vorlage.csv', false],
		['/anderswo/intern/vorlage.csv', false]
	])('%j → %s', (ziel, erwartet) => {
		expect(zielErlaubt(ziel, '/repo')).toBe(erwartet);
	});
});
