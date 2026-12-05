import { describe, expect, it } from 'vitest';
import { dateiFehlerText, zeilenFehlerText } from './einlesen.ts';

describe('Texte beim Einlesen', () => {
	it('A-MITGLIED-07: Kodierung nennt den Weg in Excel', () => {
		expect(dateiFehlerText({ grund: 'kodierung' })).toContain('«CSV UTF-8»');
	});

	it('#46: fehlende Spalten mit Fairgate-Namen und dem Weg in Fairgate', () => {
		expect(
			dateiFehlerText({ grund: 'spalten', fehlend: ['Strasse (Rg.)', 'PLZ (Rg.)'], doppelt: [] })
		).toBe(
			'Im Fairgate-Export fehlen Spalten: Strasse (Rg.), PLZ (Rg.). In Fairgate die Spalten in der Kontakttabelle einblenden und neu exportieren.'
		);
		expect(dateiFehlerText({ grund: 'spalten', fehlend: [], doppelt: ['Vorname'] })).toBe(
			'Im Fairgate-Export kommen Spalten mehrfach vor: Vorname.'
		);
	});

	it('A-MITGLIED-07, #46: Zeilenfehler mit Fairgate-Spalte, Feldzahl ohne', () => {
		expect(zeilenFehlerText({ plz: '4 Ziffern', email: 'fehlt' })).toBe(
			'PLZ (Rg.): 4 Ziffern · Primäre E-Mail: fehlt'
		);
		expect(zeilenFehlerText({ jahrgang: 'x' })).toBe('Jahrgang: x');
		expect(zeilenFehlerText({ zeile: '3 Felder statt 7' })).toBe('3 Felder statt 7');
	});
});
