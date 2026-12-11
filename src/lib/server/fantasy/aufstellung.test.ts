import { describe, expect, test } from 'vitest';
import { mitgliedAmStichtag, waehleGueltige } from './aufstellung.ts';
import type { AufstellungsZeile, PersonStand, Platz } from './aufstellung.ts';

const STICHTAG = new Date('2027-05-01T00:00:00Z');
const VOR_1S = new Date(STICHTAG.getTime() - 1000);
const NACH_1H = new Date(STICHTAG.getTime() + 3600_000);
const runde = (nummer: number) => ({ nummer, stichtag: STICHTAG });

const platz: Platz = { teamId: 1, prio1: 11, prio2: 12, captain: true };
const mitPlaetzen = (r: number, uebernommenAus: number | null = null): AufstellungsZeile => ({
	runde: r,
	uebernommenAus,
	plaetze: [platz]
});
const leer = (r: number): AufstellungsZeile => ({ runde: r, uebernommenAus: null, plaetze: [] });

const aktiv: PersonStand = { status: 'aktiv', austrittAm: null, vorgemerktAm: null };
const stand = (teil: Partial<PersonStand>): PersonStand => ({ ...aktiv, ...teil });

describe('waehleGueltige', () => {
	test('eigene Zeile der Runde gilt als eigene', () => {
		const g = waehleGueltige([mitPlaetzen(2)], aktiv, runde(2));
		expect(g).toMatchObject({ herkunft: 'eigene', runde: 2, plaetze: [platz] });
	});

	test('Kopie der Runde gilt als Vorrunde mit der Herkunftsrunde', () => {
		const g = waehleGueltige([mitPlaetzen(1), mitPlaetzen(2, 1)], aktiv, runde(2));
		expect(g).toMatchObject({ herkunft: 'vorrunde', runde: 1 });
	});

	test('leere Zeile der Runde: keine Aufstellung, auch mit früherer Zeile', () => {
		expect(waehleGueltige([mitPlaetzen(1), leer(2)], aktiv, runde(2))).toBeNull();
	});

	test('ohne Zeile der Runde: Rückfall auf die frühere Zeile', () => {
		expect(waehleGueltige([mitPlaetzen(1)], aktiv, runde(2))).toMatchObject({
			herkunft: 'vorrunde',
			runde: 1
		});
	});

	test('Rückfall nimmt uebernommenAus der früheren Zeile', () => {
		const g = waehleGueltige([mitPlaetzen(1), mitPlaetzen(2, 1)], aktiv, runde(3));
		expect(g).toMatchObject({ herkunft: 'vorrunde', runde: 1 });
	});

	test('Rückfall überspringt leere Zeilen', () => {
		const g = waehleGueltige([mitPlaetzen(1), leer(2)], aktiv, runde(3));
		expect(g).toMatchObject({ herkunft: 'vorrunde', runde: 1 });
	});

	test('Rückfall ignoriert spätere Zeilen', () => {
		expect(waehleGueltige([mitPlaetzen(3)], aktiv, runde(2))).toBeNull();
	});

	test('ohne Zeilen: null', () => {
		expect(waehleGueltige([], aktiv, runde(1))).toBeNull();
	});

	test('Austritt eine Sekunde vor dem Stichtag: null', () => {
		const p = stand({ status: 'ausgetreten', austrittAm: VOR_1S });
		expect(waehleGueltige([mitPlaetzen(1)], p, runde(2))).toBeNull();
	});

	test('Austritt genau am Stichtag: Übernahme', () => {
		const p = stand({ austrittAm: STICHTAG });
		expect(waehleGueltige([mitPlaetzen(1)], p, runde(2))?.herkunft).toBe('vorrunde');
	});

	test('Vormerkung nach dem Stichtag: Übernahme', () => {
		const p = stand({ status: 'vorgemerkt', vorgemerktAm: NACH_1H });
		expect(waehleGueltige([mitPlaetzen(1)], p, runde(2))?.herkunft).toBe('vorrunde');
	});

	test('Vormerkung eine Sekunde vor dem Stichtag: null', () => {
		const p = stand({ status: 'vorgemerkt', vorgemerktAm: VOR_1S });
		expect(waehleGueltige([mitPlaetzen(1)], p, runde(2))).toBeNull();
	});

	test('Vormerkung genau am Stichtag: Übernahme', () => {
		const p = stand({ status: 'vorgemerkt', vorgemerktAm: STICHTAG });
		expect(waehleGueltige([mitPlaetzen(1)], p, runde(2))?.herkunft).toBe('vorrunde');
	});

	test('ausgetreten ohne Austrittsdatum und gelöscht: null', () => {
		expect(waehleGueltige([mitPlaetzen(1)], stand({ status: 'ausgetreten' }), runde(2))).toBeNull();
		expect(waehleGueltige([mitPlaetzen(1)], stand({ status: 'geloescht' }), runde(2))).toBeNull();
	});
});

describe('mitgliedAmStichtag', () => {
	test('aktiv: ja', () => {
		expect(mitgliedAmStichtag(aktiv, STICHTAG)).toBe(true);
	});

	test('Austritt vor dem Stichtag nein, am Stichtag ja', () => {
		expect(mitgliedAmStichtag(stand({ austrittAm: VOR_1S }), STICHTAG)).toBe(false);
		expect(mitgliedAmStichtag(stand({ austrittAm: STICHTAG }), STICHTAG)).toBe(true);
	});

	test('Vormerkung vor dem Stichtag nein, am Stichtag und danach ja', () => {
		const vorgemerkt = (am: Date) => stand({ status: 'vorgemerkt', vorgemerktAm: am });
		expect(mitgliedAmStichtag(vorgemerkt(VOR_1S), STICHTAG)).toBe(false);
		expect(mitgliedAmStichtag(vorgemerkt(STICHTAG), STICHTAG)).toBe(true);
		expect(mitgliedAmStichtag(vorgemerkt(NACH_1H), STICHTAG)).toBe(true);
	});

	test('ausgetreten ohne Austrittsdatum und gelöscht: nein', () => {
		expect(mitgliedAmStichtag(stand({ status: 'ausgetreten' }), STICHTAG)).toBe(false);
		expect(mitgliedAmStichtag(stand({ status: 'geloescht' }), STICHTAG)).toBe(false);
	});

	test('ausgetreten mit Austrittsdatum ab Stichtag: ja', () => {
		const p = stand({ status: 'ausgetreten', austrittAm: NACH_1H });
		expect(mitgliedAmStichtag(p, STICHTAG)).toBe(true);
	});
});
