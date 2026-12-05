import { describe, expect, it } from 'vitest';
import {
	LIZENZ_TEILE,
	lizenznummerInForm,
	setzeTeil,
	verteile,
	zerlege,
	zusammen
} from './lizenznummer.ts';

describe('lizenznummerInForm', () => {
	it('nimmt neun Ziffern mit Punkten, Leerzeichen, Strichen oder ohne an und schreibt sie wie Swiss Tennis', () => {
		for (const roh of [
			'123.45.678.9',
			'123456789',
			'123 45 678 9',
			' 123.45 678.9 ',
			'12.345.6789',
			'123-45-678-9'
		]) {
			expect(lizenznummerInForm(roh)).toBe('123.45.678.9');
		}
	});

	it('behält führende Nullen', () => {
		expect(lizenznummerInForm('012345670')).toBe('012.34.567.0');
	});

	it('weist alles ab, was nicht genau neun Ziffern sind', () => {
		for (const roh of ['', '12345678', '1234567890', '123.45.678.X', 'AB1234567']) {
			expect(lizenznummerInForm(roh)).toBeNull();
		}
	});
});

describe('Kästchen der Lizenznummer', () => {
	it('teilt in 3, 2, 3 und 1 Ziffer', () => {
		expect(LIZENZ_TEILE).toEqual([3, 2, 3, 1]);
		expect(zerlege('123.45.678.9')).toEqual(['123', '45', '678', '9']);
		expect(zerlege('')).toEqual(['', '', '', '']);
		expect(zerlege('12345')).toEqual(['123', '45', '', '']);
	});

	it('setzt wieder zusammen: leer bleibt leer, sonst mit Punkten', () => {
		expect(zusammen(['', '', '', ''])).toBe('');
		expect(zusammen(['123', '45', '678', '9'])).toBe('123.45.678.9');
		expect(zusammen(['123', '4', '', ''])).toBe('123.4');
	});

	it('Tippen: nur Ziffern, ein volles Kästchen gibt den Fokus ans nächste', () => {
		expect(setzeTeil(['', '', '', ''], 0, '12')).toEqual({ teile: ['12', '', '', ''], fokus: 0 });
		expect(setzeTeil(['12', '', '', ''], 0, '12a3')).toEqual({
			teile: ['123', '', '', ''],
			fokus: 1
		});
		expect(setzeTeil(['123', '45', '678', ''], 3, '9')).toEqual({
			teile: ['123', '45', '678', '9'],
			fokus: 3
		});
	});

	it('zu viele Ziffern in einem Kästchen laufen ins nächste über', () => {
		expect(setzeTeil(['123', '', '', ''], 1, '456')).toEqual({
			teile: ['123', '45', '6', ''],
			fokus: 2
		});
	});

	it('Einfügen: eine ganze Nummer füllt alle vier, egal wo, sonst ab dem Kästchen', () => {
		expect(verteile(['', '', '', ''], 2, ' 123.45.678.9 ')).toEqual({
			teile: ['123', '45', '678', '9'],
			fokus: 3
		});
		expect(verteile(['123', '', '', ''], 1, '45')).toEqual({
			teile: ['123', '45', '', ''],
			fokus: 2
		});
	});
});
