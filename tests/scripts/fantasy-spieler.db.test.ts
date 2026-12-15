import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { fantasySpieler } from '../../scripts/fantasy-spieler.ts';
import {
	fantasySpieler as fantasySchluessel,
	fantasyVorgabe
} from '../../src/lib/server/db/schema.ts';
import type { Db } from '../../src/lib/server/db/index.ts';
import {
	ZEIT_EIGENE_DB,
	legeEigeneDatenbankAn,
	type EigeneDatenbank
} from '../hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeEinsatzAn, legeTeamAn } from '../hilfen/fantasy.ts';

let eigene: EigeneDatenbank | undefined;
let db: Db;

const S = 2027;

beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasybefehl');
	db = eigene.db;
	// Team 7395 ist neu (keine Vorsaison); 910001 und 910002 haben im Vorjahr für Team 7396 gespielt.
	await legeTeamAn(db, { saison: S, teamId: 7395 });
	await legeTeamAn(db, { saison: S - 1, teamId: 7396 });
	await legeBegegnungAn(db, {
		saison: S - 1,
		teamId: 7396,
		begegnungId: 1,
		runde: 1,
		datum: '2026-05-02'
	});
	for (const [k, stId] of [910001, 910002].entries()) {
		await legeEinsatzAn(db, { saison: S - 1, teamId: 7396, begegnungId: 1, stId, position: k + 1 });
	}
	// 910003 hat zuletzt vor zwei Saisons für den TCO gespielt: keinen Schlüssel aus den Einsätzen.
	await legeTeamAn(db, { saison: S - 2, teamId: 7397 });
	await legeBegegnungAn(db, {
		saison: S - 2,
		teamId: 7397,
		begegnungId: 1,
		runde: 1,
		datum: '2025-05-03'
	});
	await legeEinsatzAn(db, { saison: S - 2, teamId: 7397, begegnungId: 1, stId: 910003 });
}, ZEIT_EIGENE_DB.timeout);

afterAll(async () => {
	await eigene?.abbauen();
});

let ausgabe: string[];

beforeEach(() => {
	ausgabe = [];
	process.exitCode = undefined;
	const merke = (...teile: unknown[]) => void ausgabe.push(teile.join(' '));
	vi.spyOn(console, 'log').mockImplementation(merke);
	vi.spyOn(console, 'error').mockImplementation(merke);
});

afterEach(() => {
	vi.restoreAllMocks();
	process.exitCode = undefined;
});

const handliste = async () => (await db.select().from(fantasyVorgabe)).map((z) => z.stId).sort();
const mitSchluessel = async () =>
	new Set((await db.select().from(fantasySchluessel)).map((z) => z.stId));

describe('Befehl fantasy-spieler', () => {
	test('ungültige Angaben: fester Text ohne die übergebenen Werte, Exit 1', async () => {
		for (const args of [
			['--geheimwert-xyz', 'Wertqq123'],
			['--team', '7395'],
			['--liste', '--team', '7395', '--spieler', '910001'],
			['--team', 'abc123xyz', '--spieler', '910001'],
			['--team', '7395', '--spieler', '9100x7q']
		]) {
			ausgabe = [];
			process.exitCode = undefined;
			await fantasySpieler(args, db);
			expect(process.exitCode).toBe(1);
			expect(ausgabe).toHaveLength(1);
			expect(ausgabe[0]).toMatch(/^fantasy-spieler: /);
			for (const wert of ['geheimwert-xyz', 'Wertqq123', 'abc123xyz', '9100x7q']) {
				expect(ausgabe[0]).not.toContain(wert);
			}
		}
		expect(await handliste()).toEqual([]);
	});

	test('--team und --spieler setzen die Handliste, --liste zeigt Team und Spieler', async () => {
		await fantasySpieler(['--team', '7395', '--spieler', '910001,910002'], db);
		expect(process.exitCode).toBeUndefined();
		expect(ausgabe).toEqual(['fantasy-spieler: Handliste gesetzt (2 Spieler)']);
		expect(await handliste()).toEqual([910001, 910002]);

		ausgabe = [];
		await fantasySpieler(['--liste'], db);
		expect(process.exitCode).toBeUndefined();
		const text = ausgabe.join('\n');
		expect(text).toContain(`Teams ohne Vorsaison, Saison ${S}`);
		expect(text).toContain('7395');
		expect(text).toContain('Handliste: 2 Spieler');
		expect(text).toContain('910001');
	});

	test('unbekannte Personennummer: Exit 1, Handliste unverändert, Nummer nicht in der Meldung', async () => {
		await fantasySpieler(['--team', '7395', '--spieler', '910001,910099'], db);
		expect(process.exitCode).toBe(1);
		expect(ausgabe.join('\n')).not.toContain('910099');
		expect(await handliste()).toEqual([910001, 910002]);
	});

	test('#118: Handliste legt den Fantasy-Schlüssel gleich an, nur wenn sie gesetzt ist', async () => {
		expect((await mitSchluessel()).has(910003)).toBe(false);
		await fantasySpieler(['--team', '9999', '--spieler', '910003'], db);
		expect(process.exitCode).toBe(1);
		expect((await mitSchluessel()).has(910003)).toBe(false);

		ausgabe = [];
		process.exitCode = undefined;
		await fantasySpieler(['--team', '7395', '--spieler', '910001,910003'], db);
		expect(process.exitCode).toBeUndefined();
		expect(ausgabe).toEqual(['fantasy-spieler: Handliste gesetzt (2 Spieler)']);
		expect((await mitSchluessel()).has(910003)).toBe(true);
	});

	test('#118: scheitern nur die Schlüssel, ist die Handliste gesetzt: fester Text, kein Abbruch', async () => {
		// Die Datenbank wirft nur beim Anlegen der Schlüssel (`execute`), sonst die echte.
		const ohneSchluessel = new Proxy(db, {
			get: (ziel, name) =>
				name === 'execute'
					? () => Promise.reject(new Error('Schlüssel 910002 geheim'))
					: Reflect.get(ziel, name)
		});
		await fantasySpieler(['--team', '7395', '--spieler', '910002'], ohneSchluessel);
		expect(process.exitCode).toBeUndefined();
		expect(ausgabe).toEqual([
			'fantasy-spieler: Handliste gesetzt, Schlüssel folgen mit dem stündlichen Lauf'
		]);
		expect(await handliste()).toEqual([910002]);
	});
});
