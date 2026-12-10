import { describe, expect, test } from 'vitest';
import { abschnittOben } from './regeln.ts';

describe('#112: abschnittOben', () => {
	test('der letzte Abschnitt, dessen Oberkante die Linie erreicht hat', () => {
		expect(abschnittOben([10, 200, 400], 250)).toBe(1);
		expect(abschnittOben([-500, -100, 30], 50)).toBe(2);
	});
	test('genau auf der Linie zählt schon', () => {
		expect(abschnittOben([0, 100, 300], 100)).toBe(1);
	});
	test('vorher der erste', () => {
		expect(abschnittOben([120, 300], 50)).toBe(0);
	});
	test('ohne Abschnitte: null', () => {
		expect(abschnittOben([], 50)).toBeNull();
	});
});
