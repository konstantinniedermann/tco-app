import { describe, expect, it } from 'vitest';
import { wischRichtung } from './wischen.ts';

describe('Wisch auf der Wischfläche (UI-Leitbild, Wischen)', () => {
	const breite = 390;

	it('nach links blättert vor, nach rechts zurück', () => {
		expect(wischRichtung({ x: 200, y: 300 }, { x: 120, y: 310 }, breite)).toBe('vor');
		expect(wischRichtung({ x: 120, y: 300 }, { x: 200, y: 310 }, breite)).toBe('zurueck');
	});

	it('zählt erst ab 50 px', () => {
		expect(wischRichtung({ x: 200, y: 300 }, { x: 151, y: 300 }, breite)).toBeNull();
	});

	it('zählt nur, wenn waagrecht mindestens doppelt so weit wie senkrecht', () => {
		expect(wischRichtung({ x: 200, y: 300 }, { x: 140, y: 340 }, breite)).toBeNull();
	});

	it('zählt an den Grenzen: genau 50 px, genau doppelt so weit, Beginn genau 24 px vom Rand', () => {
		expect(wischRichtung({ x: 200, y: 300 }, { x: 150, y: 300 }, breite)).toBe('vor');
		expect(wischRichtung({ x: 200, y: 300 }, { x: 140, y: 330 }, breite)).toBe('vor');
		expect(wischRichtung({ x: 24, y: 300 }, { x: 150, y: 300 }, breite)).toBe('zurueck');
		expect(wischRichtung({ x: 366, y: 300 }, { x: 250, y: 300 }, breite)).toBe('vor');
		expect(wischRichtung({ x: 23, y: 300 }, { x: 150, y: 300 }, breite)).toBeNull();
		expect(wischRichtung({ x: 367, y: 300 }, { x: 250, y: 300 }, breite)).toBeNull();
	});

	it('zählt nicht, wenn er in den äussersten 24 px beginnt', () => {
		expect(wischRichtung({ x: 10, y: 300 }, { x: 150, y: 300 }, breite)).toBeNull();
		expect(wischRichtung({ x: 375, y: 300 }, { x: 250, y: 300 }, breite)).toBeNull();
	});
});
