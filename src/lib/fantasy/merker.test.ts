import { describe, expect, test } from 'vitest';
import { fantasyAbgelehnt, lehneFantasyAb } from './merker.ts';
import type { Speicher } from '../login/mailanfrage.ts';

const speicher = (): Speicher => {
	const m = new Map<string, string>();
	return {
		getItem: (k) => m.get(k) ?? null,
		setItem: (k, v) => void m.set(k, v),
		removeItem: (k) => void m.delete(k)
	};
};
const gesperrt: Speicher = {
	getItem: () => {
		throw new Error('gesperrt');
	},
	setItem: () => {
		throw new Error('gesperrt');
	},
	removeItem: () => {
		throw new Error('gesperrt');
	}
};

describe('«Nein, danke» zu TCO Fantasy', () => {
	test('gilt für die Saison, in der es gewählt wurde, nicht für die nächste', () => {
		const s = speicher();
		expect(fantasyAbgelehnt(s, 2027)).toBe(false);
		lehneFantasyAb(s, 2027);
		expect(fantasyAbgelehnt(s, 2027)).toBe(true);
		expect(fantasyAbgelehnt(s, 2028)).toBe(false);
	});

	test('mit gesperrtem Speicher bleibt der Hinweis, ohne Fehler', () => {
		expect(() => lehneFantasyAb(gesperrt, 2027)).not.toThrow();
		expect(fantasyAbgelehnt(gesperrt, 2027)).toBe(false);
	});
});
