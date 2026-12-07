import { describe, expect, test } from 'vitest';
import { partieZehntel } from './partie.ts';
import type { PartieDaten } from './partie.ts';

function p(teil: Partial<PartieDaten>): PartieDaten {
	return {
		art: 'einzel',
		saetze: [],
		aufgabe: null,
		tco: ['R6'],
		gegner: ['R6'],
		nla: false,
		...teil
	};
}

describe('FR-60: partieZehntel', () => {
	test('Sieg gegen gleich Starke: 10 + 2 Sätze + 12 Games', () => {
		expect(partieZehntel(p({ saetze: ['6:3', '6:4'] }))).toBe(280);
	});
	test('Niederlage zählt nur die eigenen Games', () => {
		expect(partieZehntel(p({ saetze: ['3:6', '4:6'] }))).toBe(70);
	});
	test('Match-Tiebreak bringt den Satz, aber keine Games', () => {
		expect(partieZehntel(p({ saetze: ['6:4', '4:6', '10:8'] }))).toBe(260);
		expect(partieZehntel(p({ saetze: ['7:6', '6:7', '8:10'] }))).toBe(160);
	});
	test('w.o.: Sieg 5, Niederlage 0', () => {
		expect(partieZehntel(p({ saetze: [], aufgabe: 'gegner' }))).toBe(50);
		expect(partieZehntel(p({ saetze: [], aufgabe: 'tco' }))).toBe(0);
	});
	test('Aufgabe des Gegners: Sieg, zwei Sätze, Games bis zur Aufgabe', () => {
		expect(partieZehntel(p({ saetze: ['6:3', '2:1'], aufgabe: 'gegner' }))).toBe(240);
	});
	test('Aufgabe des TCO: kein Siegbonus, nur fertige Sätze', () => {
		expect(partieZehntel(p({ saetze: ['3:6', '1:2'], aufgabe: 'tco' }))).toBe(40);
		expect(partieZehntel(p({ saetze: ['6:3', '2:4'], aufgabe: 'tco' }))).toBe(110);
	});
	test('angefangener 3. Satz nach Aufgabe: nur in der NLA mit Games', () => {
		const saetze = ['4:6', '6:4', '2:0'];
		expect(partieZehntel(p({ saetze, aufgabe: 'gegner', nla: false }))).toBe(260);
		expect(partieZehntel(p({ saetze, aufgabe: 'gegner', nla: true }))).toBe(280);
	});
	test('gespielter 3. Satz bei Aufgabe gilt immer als angefangen, auch mit Satzergebnis', () => {
		// 4:6, 6:4, 6:3 Aufgabe Gegner, keine NLA: Games 4 + 6 (3. Satz wie Tiebreak ohne Games),
		// Sätze bis 2 = 2 x 3 = 6, Sieg 10 → 26 → 260
		const saetze = ['4:6', '6:4', '6:3'];
		expect(partieZehntel(p({ saetze, aufgabe: 'gegner', nla: false }))).toBe(260);
		// NLA: Games 4 + 6 + 6 = 16, + 6 + 10 → 32 → 320
		expect(partieZehntel(p({ saetze, aufgabe: 'gegner', nla: true }))).toBe(320);
		// Doppel, keine NLA: 26 x 0,5 → 130
		expect(partieZehntel(p({ art: 'doppel', saetze, aufgabe: 'gegner' }))).toBe(130);
		// TCO führt 6:3 im 3. Satz und gibt auf: Games 6 + 4, +3 nur für Satz 1 → 13 → 130
		expect(partieZehntel(p({ saetze: ['6:4', '4:6', '6:3'], aufgabe: 'tco', nla: false }))).toBe(
			130
		);
		// NLA: Games 6 + 4 + 6 = 16, +3 (Satz 3 zählt nicht als fertig) → 19 → 190
		expect(partieZehntel(p({ saetze: ['6:4', '4:6', '6:3'], aufgabe: 'tco', nla: true }))).toBe(
			190
		);
	});
	test('fertiger 3. Satz unter 10 zählt seine Games', () => {
		expect(partieZehntel(p({ saetze: ['4:6', '6:4', '6:4'] }))).toBe(10 * (10 + 6 + 16));
	});
	test('Gewicht nach Stufe des Gegners, begrenzt 0,4 bis 2,0', () => {
		const saetze = ['6:3', '6:4'];
		expect(partieZehntel(p({ saetze, gegner: ['R4'] }))).toBe(364);
		expect(partieZehntel(p({ saetze, tco: ['N1'], gegner: ['R9'] }))).toBe(112);
		expect(partieZehntel(p({ saetze, tco: ['R9'], gegner: ['N1'] }))).toBe(560);
	});
	test('Rundung auf Zehntel: 33,35 wird 334', () => {
		expect(partieZehntel(p({ saetze: ['7:5', '6:4'], gegner: ['R5'] }))).toBe(334);
	});
	test('Doppel: Summe der Stufen, halbe Punkte', () => {
		expect(
			partieZehntel(
				p({ art: 'doppel', tco: ['R6', 'R7'], gegner: ['R5', 'R5'], saetze: ['6:3', '6:4'] })
			)
		).toBe(172);
	});
	test('fehlende Klassierung: Gewicht 1', () => {
		const saetze = ['6:3', '6:4'];
		expect(partieZehntel(p({ saetze, gegner: [''] }))).toBe(280);
		expect(partieZehntel(p({ art: 'doppel', tco: ['R6', 'R7'], gegner: ['R1'], saetze }))).toBe(
			140
		);
	});
	test('nie negativ', () => {
		expect(partieZehntel(p({ saetze: ['0:6', '0:6'] }))).toBe(0);
		expect(partieZehntel(p({ saetze: ['0:6', '0:6'], gegner: ['R9'], tco: ['N1'] }))).toBe(0);
	});
});
