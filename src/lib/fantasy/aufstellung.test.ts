import { describe, expect, test } from 'vitest';
import type { Aufstellung } from './api.ts';
import type { PlatzEntwurf } from './anzeige.ts';
import {
	fehlt,
	geaendert,
	hinweisText,
	MELDUNG,
	nimmTeamRaus,
	setzeCaptain,
	startPlaetze,
	waehleSpieler,
	zumSpeichern,
	zuViele
} from './aufstellung.ts';
import { MAX_TEAMS } from './grenzen.ts';

const platz = (
	teamId: number,
	prio1: number | null,
	prio2: number | null,
	captain = false
): PlatzEntwurf => ({ teamId, prio1, prio2, captain });

const NEUN = [1, 2, 3, 4, 5, 6, 7, 8, 9];

describe('Spieler wählen', () => {
	test('Prio 1 an B nimmt sie A', () => {
		const vorher = [platz(1, 11, 12)];
		expect(waehleSpieler(vorher, 1, 1, 13)).toEqual([platz(1, 13, 12)]);
		// Der Stand vorher bleibt unverändert.
		expect(vorher).toEqual([platz(1, 11, 12)]);
	});

	test('derselbe Spieler als Prio 2 entfernt seine Prio 1', () => {
		expect(waehleSpieler([platz(1, 11, 12)], 1, 2, 11)).toEqual([platz(1, null, 11)]);
	});

	test('ein Team ohne Platz bekommt einen; nochmals antippen nimmt die Prio weg', () => {
		const eins = waehleSpieler([], 3, 1, 31);
		expect(eins).toEqual([platz(3, 31, null)]);
		// Ohne Spieler und ohne Captain fällt der Platz weg.
		expect(waehleSpieler(eins, 3, 1, 31)).toEqual([]);
	});

	test('Prios anderer Teams bleiben', () => {
		expect(waehleSpieler([platz(1, 11, 12), platz(2, 21, 22)], 2, 1, 23)).toEqual([
			platz(1, 11, 12),
			platz(2, 23, 22)
		]);
	});
});

describe('Captain und Team herausnehmen', () => {
	test('setzeCaptain auf Team 2 entfernt den Captain bei Team 1', () => {
		expect(setzeCaptain([platz(1, 11, 12, true), platz(2, 21, 22)], 2)).toEqual([
			platz(1, 11, 12),
			platz(2, 21, 22, true)
		]);
	});

	test('Captain für ein Team ohne Platz legt einen an, wegnehmen räumt ihn wieder weg', () => {
		const mit = setzeCaptain([platz(1, 11, 12, true)], 4);
		expect(mit).toEqual([platz(1, 11, 12), platz(4, null, null, true)]);
		expect(setzeCaptain(mit, 4, false)).toEqual([platz(1, 11, 12)]);
	});

	test('nimmTeamRaus entfernt nur diesen Platz', () => {
		expect(nimmTeamRaus([platz(1, 11, 12, true), platz(2, 21, 22)], 1)).toEqual([platz(2, 21, 22)]);
	});
});

describe('Was noch fehlt', () => {
	test('fehlt zählt bis sechs Teams, Teams mit weniger als zwei Spielern zählen nicht', () => {
		const vier = [1, 2, 3, 4].map((t) => platz(t, t * 10 + 1, t * 10 + 2));
		// 9 Teams spielen, 4 vollständig, eines mit nur einer Prio: noch 2 Teams.
		expect(fehlt([...vier, platz(5, 51, null)], NEUN)).toBe(2);
		expect(fehlt([], NEUN)).toBe(MAX_TEAMS);
		// Spielen nur 4 Teams, wählt man alle 4.
		expect(fehlt(vier.slice(0, 2), [1, 2, 3, 4])).toBe(2);
		expect(fehlt(vier, [1, 2, 3, 4])).toBe(0);
	});

	test('zuViele: mehr Plätze als zu wählen', () => {
		const sechs = [1, 2, 3, 4, 5, 6].map((t) => platz(t, t * 10 + 1, t * 10 + 2));
		expect(zuViele(sechs, NEUN)).toBe(false);
		expect(zuViele([...sechs, platz(7, 71, null)], NEUN)).toBe(true);
	});
});

describe('Geändert und Startstand', () => {
	test('geaendert erkennt einen Wechsel des Captains, nicht die Reihenfolge', () => {
		const a = [platz(1, 11, 12, true), platz(2, 21, 22)];
		expect(geaendert(a, [platz(2, 21, 22), platz(1, 11, 12, true)])).toBe(false);
		expect(geaendert(a, [platz(1, 11, 12), platz(2, 21, 22, true)])).toBe(true);
		expect(geaendert(a, [platz(1, 11, 12, true)])).toBe(true);
		expect(geaendert(a, [platz(1, 12, 11, true), platz(2, 21, 22)])).toBe(true);
	});

	test('startPlaetze lässt Teams weg, die in der Runde nicht spielen', () => {
		const gespeichert: Aufstellung = {
			herkunft: 'vorrunde',
			runde: 4,
			plaetze: [
				{ teamId: 1, prio1: 11, prio2: 12, captain: true, prio1Name: 'A', prio2Name: 'B' },
				{ teamId: 8, prio1: 81, prio2: 82, captain: false, prio1Name: 'C', prio2Name: 'D' }
			]
		};
		expect(startPlaetze(gespeichert, [1, 2, 3, 4])).toEqual([platz(1, 11, 12, true)]);
		expect(startPlaetze(null, [1, 2])).toEqual([]);
	});
});

describe('Speichern', () => {
	const sechs = [1, 2, 3, 4, 5, 6].map((t) => platz(t, t * 10 + 1, t * 10 + 2, t === 3));

	test('vollständig: die Plätze als Wahl für den Server', () => {
		expect(zumSpeichern(sechs, NEUN)).toEqual({
			art: 'ok',
			plaetze: sechs.map((p) => ({ ...p }))
		});
	});

	test('es fehlen Teams oder der Captain', () => {
		expect(zumSpeichern(sechs.slice(0, 5), NEUN)).toEqual({ art: 'fehlt', anzahl: 1 });
		expect(zumSpeichern([...sechs.slice(0, 5), platz(6, 61, null)], NEUN)).toEqual({
			art: 'fehlt',
			anzahl: 1
		});
		const ohneCaptain = sechs.map((p) => ({ ...p, captain: false }));
		expect(zumSpeichern(ohneCaptain, NEUN)).toEqual({ art: 'kein-captain' });
	});
});

describe('Leise Zeile unter dem Kartenkopf', () => {
	const basis = { runde: 3, teams: 9, fehlt: 2, captain: true, gespeichert: false, vorrunde: 2 };

	test('was noch fehlt und welche Aufstellung sonst gilt', () => {
		expect(hinweisText(basis)).toBe(
			'Tippe auf ein Team und wähle 2 Spieler. Noch 2 Teams. Trägst du nichts ein, gilt deine Aufstellung aus Runde 2.'
		);
		expect(hinweisText({ ...basis, runde: 1, fehlt: 1, vorrunde: null })).toBe(
			'Tippe auf ein Team und wähle 2 Spieler. Noch 1 Team.'
		);
		expect(hinweisText({ ...basis, fehlt: 0, captain: false, vorrunde: null })).toBe(
			'Tippe auf ein Team und wähle 2 Spieler. Noch kein Captain.'
		);
	});

	test('gespeichert und nichts geändert', () => {
		expect(hinweisText({ ...basis, gespeichert: true })).toBe(
			'Ändern bis zum Stichtag: Tippe auf ein Team.'
		);
	});

	test('weniger als sechs Teams', () => {
		expect(hinweisText({ ...basis, runde: 5, teams: 4, vorrunde: 4 })).toBe(
			'In Runde 5 spielen nur noch 4 Teams. Du wählst alle 4, also 8 Spieler. Trägst du nichts ein, gilt deine Aufstellung aus Runde 4; Teams, die nicht mehr spielen, geben 0 Punkte.'
		);
	});
});

describe('Meldungen', () => {
	test('nach abgelaufenem Stichtag nennt die Meldung die Runde, die fest ist', () => {
		// Nach dem Neuladen steht die Meldung über der nächsten Runde: Sie darf nicht «diese Runde» sagen.
		expect(MELDUNG.fristAbgelaufen(3)).toBe(
			'Runde 3 ist schon fest. Deine Änderung ist nicht gespeichert.'
		);
	});
});
