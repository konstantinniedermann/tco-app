import { describe, expect, test } from 'vitest';
import type { Spieler } from './api.ts';
import { auszeichnungenDerRunde, rundenMitPunkten, teamBloecke } from './spielerliste.ts';

const lauf = (nummer: number, teamId: number, klassierung: string, punkte: number) => ({
	nummer,
	teamId,
	klassierung,
	einzel: punkte,
	doppel: null,
	punkte
});

const DATEN: Spieler = {
	saison: 2027,
	teams: [
		{ teamId: 1, teamName: 'TC Olten 1', liga: '2L Herren 1' },
		{ teamId: 2, teamName: 'TC Olten 2', liga: '2L Damen' },
		{ teamId: 3, teamName: 'TC Olten 3', liga: '3L Herren 1' }
	],
	runden: [
		{ nummer: 1, fertig: true, spieler: [11], spielerinnen: [21] },
		{ nummer: 2, fertig: true, spieler: [11, 12], spielerinnen: [] }
	],
	spieler: [
		{
			schluessel: 11,
			name: 'Aebi Anton',
			teams: [1],
			runden: [lauf(1, 1, 'R6', 40), lauf(2, 1, 'R6', 30)],
			total: 70
		},
		{ schluessel: 12, name: 'Bauer Beat', teams: [1], runden: [lauf(2, 1, 'R5', 30)], total: 30 },
		{
			schluessel: 13,
			name: 'Christen Carl',
			teams: [1],
			runden: [lauf(1, 1, 'R7', 10)],
			total: 10
		},
		{
			schluessel: 21,
			name: 'Dubach Dora',
			teams: [2],
			runden: [lauf(1, 2, 'R5', 41.5)],
			total: 41.5
		},
		// Spielt in zwei Teams: Runde 1 für Team 1, Runde 2 für Team 3.
		{
			schluessel: 14,
			name: 'Egger Emil',
			teams: [1, 3],
			runden: [lauf(1, 1, 'R6', 5), lauf(2, 3, 'R6', 7)],
			total: 12
		}
	]
};

describe('Spielerliste', () => {
	test('Runden mit Punkten sind die mit mindestens einem Spieler, aufsteigend', () => {
		expect(rundenMitPunkten(DATEN)).toEqual([1, 2]);
	});

	test('Runde: Spieler mit Punkten zuerst (absteigend, bei Gleichstand nach Name), dann «nicht gespielt»', () => {
		const b = teamBloecke(DATEN, { art: 'runde', nummer: 2 });
		expect(b.map((x) => x.liga)).toEqual(['2L Herren 1', '2L Damen', '3L Herren 1']);
		expect(b[0].zeilen.map((z) => [z.name, z.punkte])).toEqual([
			['Aebi Anton', 30],
			['Bauer Beat', 30],
			['Christen Carl', null]
		]);
		// Egger spielte in Runde 2 für Team 3, in Team 1 fehlt er deshalb.
		expect(b[2].zeilen.map((z) => [z.name, z.punkte])).toEqual([['Egger Emil', 7]]);
	});

	test('Runde: Teams ohne Zeile entfallen, wer für ein Team spielte, fehlt im anderen', () => {
		const b = teamBloecke(DATEN, { art: 'runde', nummer: 1 });
		expect(b.find((x) => x.teamId === 2)?.zeilen.map((z) => z.name)).toEqual(['Dubach Dora']);
		// Egger hat in Runde 1 für Team 1 gespielt; Team 3 hat damit keine Zeile.
		expect(b.map((x) => x.teamId)).toEqual([1, 2]);
	});

	test('Gesamt: Summe je Team, jüngste Klassierung des Teams', () => {
		const b = teamBloecke(DATEN, { art: 'gesamt' });
		expect(b[0].zeilen.map((z) => [z.name, z.klassierung, z.punkte])).toEqual([
			['Aebi Anton', 'R6', 70],
			['Bauer Beat', 'R5', 30],
			['Christen Carl', 'R7', 10],
			['Egger Emil', 'R6', 5]
		]);
		expect(b.find((x) => x.teamId === 3)?.zeilen).toEqual([
			{ schluessel: 14, name: 'Egger Emil', klassierung: 'R6', punkte: 7 }
		]);
	});

	test('Auszeichnungen: Spielerin vor Spieler, bei Gleichstand eine Karte je Person', () => {
		const a1 = auszeichnungenDerRunde(DATEN, 1);
		expect(a1.map((x) => [x.titel, x.name, x.klassierung, x.liga, x.punkte])).toEqual([
			['Spielerin der Runde', 'Dubach Dora', 'R5', '2L Damen', 41.5],
			['Spieler der Runde', 'Aebi Anton', 'R6', '2L Herren 1', 40]
		]);
		expect(auszeichnungenDerRunde(DATEN, 2).map((x) => x.name)).toEqual([
			'Aebi Anton',
			'Bauer Beat'
		]);
		expect(auszeichnungenDerRunde(DATEN, 9)).toEqual([]);
	});
});
