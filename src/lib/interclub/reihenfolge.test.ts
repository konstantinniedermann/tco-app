import { describe, expect, test } from 'vitest';
import { ordneTeams, type TeamOrdnung } from './reihenfolge';

const IC = [
	'40+ 1L Damen',
	'2L Damen',
	'30+ 2L Damen',
	'35+ NLA Herren',
	'35+ NLB Herren',
	'35+ NLC Herren',
	'35+ 1L Herren 1',
	'35+ 1L Herren 2',
	'55+ 1L Herren',
	'60+ 1L Herren',
	'65+ 1L Herren',
	'2L Herren 1',
	'2L Herren 2',
	'35+ 2L Herren',
	'3L Herren 1',
	'3L Herren 2',
	'3L Herren 3'
];

function team(
	teamId: number,
	liga: string,
	wettbewerb: 'ic' | 'jic' = 'ic',
	reihenfolge = 0
): TeamOrdnung {
	return { teamId, liga, wettbewerb, reihenfolge };
}

function ligen(teams: TeamOrdnung[]): string[] {
	return ordneTeams(teams).map((t) => t.liga);
}

describe('ordneTeams', () => {
	test('#111: alle IC-Ligen 2021–2026 in der Regel des PL', () => {
		// reihenfolge und teamId laufen absichtlich rückwärts, die Eingabe ist gemischt
		const rueckwaerts = IC.map((liga, i) => team(100 - i, liga, 'ic', 100 - i));
		const gemischt = [...rueckwaerts].sort((a, b) => ((a.teamId * 7) % 11) - ((b.teamId * 7) % 11));
		expect(ligen(gemischt)).toEqual(IC);
	});

	test('#111: Junioren zuunterst in der Reihenfolge von Swiss Tennis, Team 1 vor Team 2', () => {
		const teams = [
			team(1, '15&U Boys Liga B 2', 'jic', 16),
			team(2, '15&U Boys Liga B 1', 'jic', 16),
			team(3, 'Kids 10&U', 'jic', 35),
			team(4, '12&U Girls Liga B', 'jic', 31),
			team(5, '3L Herren 3', 'ic', 99)
		];
		expect(ligen(teams)).toEqual([
			'3L Herren 3',
			'15&U Boys Liga B 1',
			'15&U Boys Liga B 2',
			'12&U Girls Liga B',
			'Kids 10&U'
		]);
	});

	test('#111: Team ohne Nummer gilt als Team 1', () => {
		expect(ligen([team(1, '2L Herren 2'), team(2, '2L Herren')])).toEqual([
			'2L Herren',
			'2L Herren 2'
		]);
	});

	test('#111: unbekannte Liga-Texte nach den bekannten, dann nach Reihenfolge und Nummer', () => {
		const teams = [
			team(5, '15&U Boys Liga B', 'jic', 1),
			team(2, 'Team 123'),
			team(1, 'NLC'),
			team(3, '3L Herren 1')
		];
		expect(ligen(teams)).toEqual(['3L Herren 1', 'NLC', 'Team 123', '15&U Boys Liga B']);
		const gleich = [team(9, 'Sonstiges', 'ic', 4), team(8, 'Sonstiges', 'ic', 4)];
		expect(ordneTeams(gleich).map((t) => t.teamId)).toEqual([8, 9]);
	});

	test('#111: gibt eine neue Liste zurück und lässt die Eingabe unverändert', () => {
		const eingabe = [team(2, '3L Herren 1'), team(1, '2L Damen')];
		const ergebnis = ordneTeams(eingabe);
		expect(ergebnis).not.toBe(eingabe);
		expect(eingabe.map((t) => t.teamId)).toEqual([2, 1]);
	});
});
