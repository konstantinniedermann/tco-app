import { describe, expect, test } from 'vitest';
import { blaetterRichtung, startWahl, vor, zurueck } from './rundenwahl.ts';

const RUNDEN = [1, 2, 3];

describe('Rundenwahl', () => {
	test('Start bei der neuesten Runde mit Punkten, ohne Runden gibt es keine Wahl', () => {
		expect(startWahl(RUNDEN)).toEqual({ art: 'runde', nummer: 3 });
		expect(startWahl([])).toBeNull();
	});

	test('vor: von der neuesten Runde führt nichts weiter, sonst zur nächsten', () => {
		expect(vor({ art: 'runde', nummer: 3 }, RUNDEN)).toBeNull();
		expect(vor({ art: 'runde', nummer: 2 }, RUNDEN)).toEqual({ art: 'runde', nummer: 3 });
	});

	test('zurueck: von der ersten Runde führt nichts weiter, sonst zur vorherigen', () => {
		expect(zurueck({ art: 'runde', nummer: 1 }, RUNDEN)).toBeNull();
		expect(zurueck({ art: 'runde', nummer: 3 }, RUNDEN)).toEqual({ art: 'runde', nummer: 2 });
	});

	test('Runden mit Lücke: der Pfeil springt zur nächsten Runde mit Punkten', () => {
		expect(zurueck({ art: 'runde', nummer: 3 }, [1, 3])).toEqual({ art: 'runde', nummer: 1 });
		expect(vor({ art: 'runde', nummer: 1 }, [1, 3])).toEqual({ art: 'runde', nummer: 3 });
	});

	test('Unter Gesamt sind beide Pfeile ohne Wirkung', () => {
		expect(zurueck({ art: 'gesamt' }, RUNDEN)).toBeNull();
		expect(vor({ art: 'gesamt' }, RUNDEN)).toBeNull();
	});

	test('Eine Runde ausserhalb der Liste hat keine Nachbarn', () => {
		expect(zurueck({ art: 'runde', nummer: 9 }, RUNDEN)).toBeNull();
		expect(vor({ art: 'runde', nummer: 9 }, RUNDEN)).toBeNull();
	});

	test('blaetterRichtung: höhere Runde und Gesamt (rechts im Umschalter) vor, sonst zurück', () => {
		const runde = (nummer: number) => ({ art: 'runde', nummer }) as const;
		expect(blaetterRichtung(runde(1), runde(2))).toBe('vor');
		expect(blaetterRichtung(runde(3), runde(1))).toBe('zurueck');
		expect(blaetterRichtung(runde(3), { art: 'gesamt' })).toBe('vor');
		expect(blaetterRichtung({ art: 'gesamt' }, runde(3))).toBe('zurueck');
		expect(blaetterRichtung(runde(2), runde(2))).toBeNull();
		expect(blaetterRichtung({ art: 'gesamt' }, { art: 'gesamt' })).toBeNull();
	});
});
