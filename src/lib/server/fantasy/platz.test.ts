import { describe, expect, it } from 'vitest';
import type { Einsatz } from './einsatz.ts';
import { aufstellungPunkte, platzPunkte } from './platz.ts';

const e = (
	stId: number,
	art: 'einzel' | 'doppel',
	zehntel: number,
	teamId = 1,
	runde = 1,
	position = 1
): Einsatz =>
	({
		runde,
		teamId,
		stId,
		name: `Spieler ${stId}`,
		klassierung: 'R5',
		art,
		zehntel,
		damen: false,
		partie: { begegnungId: 1, datum: '2027-05-08', position }
	}) as Einsatz; // von der Partie braucht die Platz-Rechnung nur Datum und Position
const platz = (prio1 = 10, prio2 = 20, captain = false, teamId = 1) => ({
	teamId,
	prio1,
	prio2,
	captain
});

describe('platzPunkte', () => {
	it('Prio 1 zählt für Einzel und Doppel', () => {
		const p = platzPunkte(platz(), [
			e(10, 'einzel', 280),
			e(10, 'doppel', 140),
			e(20, 'einzel', 90)
		]);
		expect(p).toMatchObject({
			einzel: 1,
			doppel: 1,
			einzelZehntel: 280,
			doppelZehntel: 140,
			zehntel: 420,
			captainZehntel: 0
		});
	});
	it('Doppel von Prio 2, wenn Prio 1 nur Einzel spielte', () => {
		const p = platzPunkte(platz(), [e(10, 'einzel', 280), e(20, 'doppel', 100)]);
		expect(p).toMatchObject({ einzel: 1, doppel: 2, zehntel: 380 });
	});
	it('Einzel von Prio 2, wenn Prio 1 nur Doppel spielte', () => {
		const p = platzPunkte(platz(), [e(10, 'doppel', 140), e(20, 'einzel', 60)]);
		expect(p).toMatchObject({ einzel: 2, doppel: 1, zehntel: 200 });
	});
	it('alles von Prio 2, wenn Prio 1 nicht spielte', () => {
		const p = platzPunkte(platz(), [e(20, 'einzel', 60), e(20, 'doppel', 50)]);
		expect(p).toMatchObject({ einzel: 2, doppel: 2, zehntel: 110 });
	});
	it('gleiches Doppel von Prio 1 und 2 zählt einmal', () => {
		const p = platzPunkte(platz(), [e(10, 'doppel', 140), e(20, 'doppel', 140)]);
		expect(p).toMatchObject({ einzel: null, doppel: 1, zehntel: 140 });
	});
	it('Captain verdoppelt, captainZehntel einfach (Punkte von Prio 2)', () => {
		const p = platzPunkte(platz(10, 20, true), [e(20, 'einzel', 60)]);
		expect(p).toMatchObject({
			einzel: 2,
			einzelZehntel: 60,
			doppelZehntel: 0,
			zehntel: 120,
			captainZehntel: 60,
			captain: true
		});
	});
	it('Team spielt nicht: 0 und null', () => {
		const p = platzPunkte(platz(), [e(10, 'einzel', 280, 2)]);
		expect(p).toMatchObject({ einzel: null, doppel: null, zehntel: 0, captainZehntel: 0 });
	});
	it('zählt nur Einsätze des Teams des Platzes', () => {
		const p = platzPunkte(platz(10, 20, false, 1), [
			e(10, 'einzel', 280, 2),
			e(10, 'einzel', 50, 1)
		]);
		expect(p).toMatchObject({ einzel: 1, zehntel: 50 });
	});
	it('mehrere Einzel derselben Prio werden summiert', () => {
		const p = platzPunkte(platz(), [e(10, 'einzel', 280), e(10, 'einzel', 30)]);
		expect(p).toMatchObject({ einzel: 1, zehntel: 310 });
	});
});

describe('platzPunkte: Partien', () => {
	it('#111: Prio 2 zählt im Doppel, Prio 1 hat gespielt; Partien der zählenden Prio', () => {
		const p = platzPunkte(platz(), [e(10, 'einzel', 280), e(20, 'doppel', 100)]);
		expect(p).toMatchObject({
			einzel: 1,
			doppel: 2,
			prio1Gespielt: true,
			prio2Gespielt: true
		});
		expect(p.doppelPartien).toHaveLength(1);
		expect(p.doppelPartien[0].klassierung).toBe('R5');
		expect(p.einzelPartien).toHaveLength(1);
	});
	it('#111: zwei Einzel derselben Prio, nach Datum und Position', () => {
		const spaet = e(10, 'einzel', 30, 1, 1, 2);
		const frueh = e(10, 'einzel', 280, 1, 1, 1);
		const p = platzPunkte(platz(), [spaet, frueh]);
		expect(p.einzelPartien.map((x) => x.position)).toEqual([1, 2]);
		expect(p.einzelZehntel).toBe(310);
	});
	it('#111: nur für das Team des Platzes gespielt', () => {
		const p = platzPunkte(platz(), [e(10, 'einzel', 280, 2)]);
		expect(p).toMatchObject({ prio1Gespielt: false, prio2Gespielt: false, einzelPartien: [] });
	});
});

describe('aufstellungPunkte', () => {
	it('summiert Plätze und nimmt captainZehntel des Captain-Platzes', () => {
		const r = aufstellungPunkte(
			[platz(10, 20, true, 1), platz(30, 40, false, 2)],
			[e(10, 'einzel', 100, 1), e(30, 'einzel', 70, 2)]
		);
		expect(r.zehntel).toBe(270);
		expect(r.captainZehntel).toBe(100);
		expect(r.plaetze).toHaveLength(2);
	});
});
