import { describe, expect, test } from 'vitest';
import { partieRechnung, partieZehntel } from './partie.ts';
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
		// R6 gegen R4: 2 Stufen stärker, 1.15 × 1.15 = 1.3225 → × 1.32: 28 × 1.32 = 36.96 → 37.0
		expect(partieZehntel(p({ saetze, gegner: ['R4'] }))).toBe(370);
		expect(partieZehntel(p({ saetze, tco: ['N1'], gegner: ['R9'] }))).toBe(112);
		expect(partieZehntel(p({ saetze, tco: ['R9'], gegner: ['N1'] }))).toBe(560);
	});
	test('Faktor multipliziert je Stufe: stärker × 1.15, schwächer × 0.85, auf zwei Stellen', () => {
		const faktor = (tco: string[], gegner: string[], art: 'einzel' | 'doppel' = 'einzel') =>
			partieRechnung(p({ art, tco, gegner, saetze: ['6:3', '6:4'] })).faktor;
		expect(faktor(['R6'], ['R5'])).toBe(1150);
		expect(faktor(['R6'], ['R4'])).toBe(1320);
		expect(faktor(['R6'], ['R3'])).toBe(1520);
		expect(faktor(['R6'], ['R2'])).toBe(1750);
		expect(faktor(['R6'], ['R1'])).toBe(2000); // 2.01 → Obergrenze
		expect(faktor(['R6'], ['R7'])).toBe(850);
		expect(faktor(['R6'], ['R8'])).toBe(720);
		expect(faktor(['R6'], ['R9'])).toBe(610);
		expect(faktor(['R1'], ['R6'])).toBe(440);
		expect(faktor(['R1'], ['R7'])).toBe(400); // 0.38 → Untergrenze
		// Doppel: Durchschnitt jedes Paars, eine halbe Stufe 1.15^0.5 = 1.072 → 1.07
		expect(faktor(['R6', 'R6'], ['R5', 'R6'], 'doppel')).toBe(1070);
		expect(faktor(['R5', 'R6'], ['R6', 'R6'], 'doppel')).toBe(920);
		expect(faktor(['R6', 'R7'], ['R5', 'R5'], 'doppel')).toBe(1230);
	});
	test('Rundung auf Zehntel: 33,35 wird 334', () => {
		expect(partieZehntel(p({ saetze: ['7:5', '6:4'], gegner: ['R5'] }))).toBe(334);
	});
	test('Doppel: Durchschnitt der Paare, halbe Punkte', () => {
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

const FAELLE: PartieDaten[] = [
	p({ saetze: ['6:3', '6:4'] }),
	p({ saetze: ['3:6', '4:6'] }),
	p({ saetze: ['6:4', '4:6', '10:8'] }),
	p({ saetze: ['7:6', '6:7', '8:10'] }),
	p({ saetze: [], aufgabe: 'gegner' }),
	p({ saetze: [], aufgabe: 'tco' }),
	p({ saetze: ['6:3', '2:1'], aufgabe: 'gegner' }),
	p({ saetze: ['3:6', '1:2'], aufgabe: 'tco' }),
	p({ saetze: ['6:3', '2:4'], aufgabe: 'tco' }),
	p({ saetze: ['4:6', '6:4', '2:0'], aufgabe: 'gegner', nla: false }),
	p({ saetze: ['4:6', '6:4', '2:0'], aufgabe: 'gegner', nla: true }),
	p({ saetze: ['4:6', '6:4', '6:3'], aufgabe: 'gegner', nla: false }),
	p({ saetze: ['4:6', '6:4', '6:3'], aufgabe: 'gegner', nla: true }),
	p({ art: 'doppel', saetze: ['4:6', '6:4', '6:3'], aufgabe: 'gegner' }),
	p({ saetze: ['6:4', '4:6', '6:3'], aufgabe: 'tco', nla: false }),
	p({ saetze: ['6:4', '4:6', '6:3'], aufgabe: 'tco', nla: true }),
	p({ saetze: ['4:6', '6:4', '6:4'] }),
	p({ saetze: ['6:3', '6:4'], gegner: ['R4'] }),
	p({ saetze: ['6:3', '6:4'], tco: ['N1'], gegner: ['R9'] }),
	p({ saetze: ['6:3', '6:4'], tco: ['R9'], gegner: ['N1'] }),
	p({ saetze: ['7:5', '6:4'], gegner: ['R5'] }),
	p({ art: 'doppel', tco: ['R6', 'R7'], gegner: ['R5', 'R5'], saetze: ['6:3', '6:4'] }),
	p({ saetze: ['6:3', '6:4'], gegner: [''] }),
	p({ art: 'doppel', tco: ['R6', 'R7'], gegner: ['R1'], saetze: ['6:3', '6:4'] }),
	p({ saetze: ['0:6', '0:6'] }),
	p({ saetze: ['0:6', '0:6'], gegner: ['R9'], tco: ['N1'] })
];

describe('#111: partieRechnung', () => {
	test('#111: jede bisherige Partie hat dieselben Zehntel und eine aufgehende Rechnung', () => {
		for (const d of FAELLE) {
			const r = partieRechnung(d);
			expect(r.zehntel).toBe(partieZehntel(d));
			expect(r.grund).toBe(
				r.wo ? (d.aufgabe === 'gegner' ? 5 : 0) : r.games + 3 * r.saetze + (r.sieg ? 10 : 0)
			);
			expect(r.zehntel).toBe(Math.floor((r.grund * r.faktor * (r.halb ? 5 : 10) + 500) / 1000));
		}
	});
	test('#111: verlorene Partie gegen Stärkeren: Teile und Faktor', () => {
		expect(partieRechnung(p({ saetze: ['1:6', '6:3', '2:6'], gegner: ['R5'] }))).toMatchObject({
			games: 9,
			saetze: 1,
			sieg: false,
			wo: false,
			grund: 12,
			faktor: 1150,
			klassierungFehlt: false,
			halb: false,
			zehntel: 138
		});
	});
	test('#111: Doppel mit Match-Tiebreak: halbe Punkte', () => {
		expect(
			partieRechnung(
				p({
					art: 'doppel',
					tco: ['R1', 'R4'],
					gegner: ['R4', 'R1'],
					saetze: ['6:3', '6:7', '10:7']
				})
			)
		).toMatchObject({
			games: 12,
			saetze: 2,
			sieg: true,
			grund: 28,
			faktor: 1000,
			halb: true,
			zehntel: 140
		});
	});
	test('#111: Aufgabe des Gegners zählt immer zwei Sätze', () => {
		expect(
			partieRechnung(
				p({
					art: 'doppel',
					tco: ['R7', 'R9'],
					gegner: ['R8', 'R8'],
					saetze: ['6:0', '4:3'],
					aufgabe: 'gegner'
				})
			)
		).toMatchObject({ games: 10, saetze: 2, sieg: true, grund: 26, zehntel: 130 });
	});
	test('#111: Aufgabe des TCO: kein Sieg, angefangener 3. Satz ohne Games', () => {
		expect(partieRechnung(p({ saetze: ['6:3', '3:6', '0:3'], aufgabe: 'tco' }))).toMatchObject({
			games: 9,
			saetze: 1,
			sieg: false,
			aufgabe: 'tco',
			grund: 12,
			zehntel: 120
		});
	});
	test('#111: w.o. nennt Sieg bzw. Niederlage ohne Sätze', () => {
		expect(partieRechnung(p({ saetze: [], aufgabe: 'gegner' }))).toMatchObject({
			wo: true,
			sieg: true,
			grund: 5,
			zehntel: 50
		});
		expect(partieRechnung(p({ saetze: [], aufgabe: 'tco' }))).toMatchObject({
			wo: true,
			sieg: false,
			grund: 0
		});
	});
	test('#111: unbekannte Klassierung oder fehlender Gegner meldet klassierungFehlt', () => {
		expect(partieRechnung(p({ saetze: ['6:3', '6:4'], gegner: [''] }))).toMatchObject({
			klassierungFehlt: true,
			faktor: 1000
		});
		expect(
			partieRechnung(
				p({ art: 'doppel', tco: ['R6', 'R7'], gegner: ['R1'], saetze: ['6:3', '6:4'] })
			)
		).toMatchObject({ klassierungFehlt: true });
	});
});
