import { describe, expect, test } from 'vitest';
import {
	countdownKopf,
	aendernBisText,
	einstiegInterclub,
	einstiegProfil,
	einstiegStart,
	festZeilen,
	namensteile,
	plaetzeFuerAnzeige,
	punkteText,
	ranglisteHinweis,
	spieleFehlenText,
	spieltagText,
	tageBis
} from './anzeige.ts';
import type { Aufstellung, AufstellungDetail, Einstieg, Fantasy } from './api.ts';

// Runde 1: Spieltag So 14.03.2027, Stichtag = 0 Uhr am Spieltag (Zürich, Winterzeit).
const STICHTAG = '2027-03-13T23:00:00.000Z';
const STICHTAG_2 = '2027-03-20T23:00:00.000Z';
const JETZT = new Date('2027-03-11T12:00:00Z');

const einstieg = (teil: Partial<Einstieg>): Einstieg => ({
	saison: 2027,
	phase: 'vor',
	dabei: false,
	runde: { nummer: 1, stichtag: STICHTAG },
	ersteRunde: { stichtag: STICHTAG },
	angepasst: false,
	auszeichnung: null,
	rang: null,
	teilnehmende: 3,
	...teil
});

describe('Kalendertage in Zürich', () => {
	test('zählt Tage in Zürich, nicht in UTC und nicht auf dem Gerät', () => {
		// Sa 23:30 in Zürich: noch ein Tag bis So.
		expect(tageBis(STICHTAG, new Date('2027-03-13T22:30:00Z'))).toBe(1);
		// Sa 00:30 in Zürich, in UTC noch Freitag.
		expect(tageBis(STICHTAG, new Date('2027-03-12T23:30:00Z'))).toBe(1);
		expect(tageBis(STICHTAG, JETZT)).toBe(3);
	});

	test('über die Umstellung auf Sommerzeit hinweg', () => {
		// Spieltag Mo 29.03.2027 (Sommerzeit seit 28.03.); Stichtag 0 Uhr = 28.03. 22:00 UTC.
		expect(tageBis('2027-03-28T22:00:00.000Z', new Date('2027-03-26T23:30:00Z'))).toBe(2);
		expect(tageBis('2027-03-28T22:00:00.000Z', new Date('2027-03-27T22:30:00Z'))).toBe(2);
	});

	test('Spieltag und letzter Tag zum Ändern', () => {
		expect(spieltagText(STICHTAG)).toBe('So 14.03.');
		expect(aendernBisText(STICHTAG)).toBe('Sa 13.03., 24 Uhr');
	});
});

describe('Einstieg auf der Startseite', () => {
	test('vor der ersten Runde zählt der Hinweis die Tage, nach «Nein, danke» fehlt er', () => {
		expect(einstiegStart(einstieg({}), false, JETZT)).toEqual({
			art: 'countdown',
			tage: 3,
			spieltag: 'So 14.03.'
		});
		expect(einstiegStart(einstieg({}), true, JETZT)).toBeNull();
	});

	test('Kachel nur, wenn für die nächste Runde nichts gespeichert ist', () => {
		const laeuft = einstieg({
			phase: 'laeuft',
			dabei: true,
			runde: { nummer: 2, stichtag: STICHTAG_2 }
		});
		expect(einstiegStart(laeuft, false, JETZT)).toEqual({
			art: 'kachel',
			text: 'Runde 2: noch nicht angepasst, sonst gilt Runde 1 · bis Sa 20.03., 24 Uhr'
		});
		// «Nein, danke» betrifft nur Hinweise, nicht die eigene Kachel.
		expect(einstiegStart(laeuft, true, JETZT)).not.toBeNull();
		expect(einstiegStart({ ...laeuft, angepasst: true }, false, JETZT)).toBeNull();
		expect(einstiegStart(einstieg({ dabei: true }), false, JETZT)).toEqual({
			art: 'kachel',
			text: 'Runde 1: noch nicht aufgestellt · bis Sa 13.03., 24 Uhr'
		});
	});

	test('nicht dabei während der Saison, nach der Saison und ohne Saison: nichts', () => {
		expect(einstiegStart(einstieg({ phase: 'laeuft' }), false, JETZT)).toBeNull();
		expect(
			einstiegStart(einstieg({ phase: 'vorbei', runde: null, dabei: true }), false)
		).toBeNull();
		expect(einstiegStart(einstieg({ phase: 'rueckblick', dabei: true }), false)).toBeNull();
		expect(einstiegStart(null, false)).toBeNull();
	});
});

describe('Einstieg auf der Interclub-Seite', () => {
	const laeuft = (teil: Partial<Einstieg>) =>
		einstieg({ phase: 'laeuft', runde: { nummer: 3, stichtag: STICHTAG_2 }, ...teil });

	test('nicht dabei: Hinweis, nach «Nein, danke» die stille Zeile', () => {
		expect(einstiegInterclub(einstieg({}), false)).toEqual({ art: 'hinweis' });
		expect(einstiegInterclub(einstieg({}), true)).toBeNull();
		expect(einstiegInterclub(laeuft({}), false)).toEqual({ art: 'hinweis' });
		expect(
			einstiegInterclub(
				laeuft({ auszeichnung: { titel: 'Spieler der Runde', name: 'Muster Max', runde: 2 } }),
				true
			)
		).toEqual({ art: 'zeile', text: 'Spieler der Runde: Muster Max', ziel: 'zuschauen' });
		expect(
			einstiegInterclub(
				laeuft({ auszeichnung: { titel: 'Spielerin der Runde', name: 'Beispiel Eva', runde: 2 } }),
				true
			)
		).toEqual({ art: 'zeile', text: 'Spielerin der Runde: Beispiel Eva', ziel: 'zuschauen' });
		// Ohne Auszeichnung: die letzte Runde mit erreichtem Stichtag.
		expect(einstiegInterclub(laeuft({}), true)).toEqual({
			art: 'zeile',
			text: 'Runde 2 läuft',
			ziel: 'zuschauen'
		});
	});

	test('nach der letzten Runde: Endrangliste, ohne Hinweis', () => {
		const vorbei = einstieg({ phase: 'vorbei', runde: null });
		for (const abgelehnt of [false, true]) {
			expect(einstiegInterclub(vorbei, abgelehnt)).toEqual({
				art: 'zeile',
				text: 'Endrangliste',
				ziel: 'gesamt'
			});
		}
	});

	test('dabei: Kachel mit Runde und Frist, nach der Saison mit Rang', () => {
		expect(einstiegInterclub(laeuft({ dabei: true }), false)).toEqual({
			art: 'kachel',
			text: 'Runde 3 · ändern bis Sa 20.03., 24 Uhr'
		});
		expect(
			einstiegInterclub(einstieg({ phase: 'vorbei', runde: null, dabei: true, rang: 4 }), false)
		).toEqual({ art: 'kachel', text: 'Endrangliste · Rang 4' });
	});

	test('ab dem 1.1. und ohne Saison: nichts', () => {
		expect(einstiegInterclub(einstieg({ phase: 'rueckblick', dabei: true }), false)).toBeNull();
		expect(einstiegInterclub(einstieg({ phase: 'rueckblick' }), false)).toBeNull();
		expect(einstiegInterclub(null, false)).toBeNull();
	});
});

describe('Platzzeilen der offenen Runde', () => {
	const teams: Fantasy['teams'] = [
		{
			teamId: 2,
			teamName: 'TCO Herren 35+',
			liga: '2. Liga',
			spieler: [
				{ schluessel: 21, name: 'Muster Max', klassierung: 'R4', schnitt: 12.5 },
				{ schluessel: 22, name: 'Beispiel Urs', klassierung: 'R5', schnitt: null }
			]
		},
		{
			teamId: 1,
			teamName: 'TCO Damen',
			liga: '1. Liga',
			spieler: [{ schluessel: 11, name: 'Beispiel Eva', klassierung: 'R3', schnitt: 8 }]
		}
	];
	const platz = (teamId: number, prio1: number | null, prio2: number | null, captain = false) => ({
		teamId,
		prio1,
		prio2,
		captain
	});

	test('Reihenfolge der Teams, leere Plätze ohne Wahl', () => {
		const zeilen = plaetzeFuerAnzeige([], teams, null);
		expect(zeilen.map((z) => [z.teamId, z.prio1, z.prio2, z.captain])).toEqual([
			[2, null, null, false],
			[1, null, null, false]
		]);
	});

	test('gewählte Spieler mit Angaben aus dem Team, eine Prio ohne Wahl bleibt leer', () => {
		const zeilen = plaetzeFuerAnzeige([platz(1, 11, null, true)], teams, null);
		expect(zeilen[1]).toMatchObject({
			teamId: 1,
			teamName: 'TCO Damen',
			captain: true,
			prio1: {
				schluessel: 11,
				name: 'Beispiel Eva',
				klassierung: 'R3',
				schnitt: 8,
				waehlbar: true
			},
			prio2: null
		});
	});

	test('eine nicht mehr wählbare Prio nimmt ihren Namen aus der gespeicherten Aufstellung', () => {
		const gespeichert: Aufstellung = {
			herkunft: 'vorrunde',
			runde: 2,
			plaetze: [
				{
					teamId: 2,
					prio1: 99,
					prio2: 21,
					captain: false,
					prio1Name: 'Fort Hans',
					prio2Name: 'Muster Max'
				}
			]
		};
		const zeilen = plaetzeFuerAnzeige([platz(2, 99, 21)], teams, gespeichert);
		expect(zeilen[0].prio1).toMatchObject({ schluessel: 99, name: 'Fort Hans', waehlbar: false });
		expect(zeilen[0].prio2).toMatchObject({ schluessel: 21, name: 'Muster Max', waehlbar: true });
	});

	test('ein Platz für ein Team, das nicht mehr spielt, erscheint nicht', () => {
		const zeilen = plaetzeFuerAnzeige([platz(7, 1, 2)], teams, null);
		expect(zeilen.map((z) => z.teamId)).toEqual([2, 1]);
	});
});

describe('Punkte und fehlende Spiele', () => {
	test('Punkte mit einer Nachkommastelle, Schweizer Schreibweise', () => {
		expect(punkteText(10)).toBe('10.0');
		expect(punkteText(131)).toBe('131.0');
		expect(punkteText(44.5)).toBe('44.5');
		expect(punkteText(0)).toBe('0.0');
	});

	test('warum ein Stand vorläufig ist', () => {
		expect(spieleFehlenText(1)).toBe('Ein Spiel fehlt noch.');
		expect(spieleFehlenText(3)).toBe('Es fehlen noch 3 Spiele.');
	});
});

describe('Rangliste und fremde Aufstellung', () => {
	test('Hinweis zur vorläufigen Rangliste', () => {
		expect(ranglisteHinweis(1)).toBe(
			'Es fehlt noch ein Spiel, die Rangliste kann sich noch ändern.'
		);
		expect(ranglisteHinweis(3)).toBe(
			'Es fehlen noch 3 Spiele, die Rangliste kann sich noch ändern.'
		);
	});

	test('Namensteile: der amtliche Name wird aufgeteilt, der Rufname bleibt', () => {
		expect(namensteile('Gina Probehof', 'Gigi')).toEqual({
			rufname: 'Gigi',
			vorname: 'Gina',
			nachname: 'Probehof'
		});
		expect(namensteile('Anna Maria Muster', null)).toEqual({
			rufname: null,
			vorname: 'Anna',
			nachname: 'Maria Muster'
		});
	});

	const platz = (teil: Partial<AufstellungDetail['plaetze'][number]>) => ({
		teamId: 1,
		teamName: 'Olten 1',
		liga: '2L Herren 1',
		captain: false,
		prio1: { schluessel: 1, name: 'Punktgewinn Remo' },
		prio2: { schluessel: 2, name: 'Testmann Fabio' },
		einzel: null,
		doppel: null,
		punkte: 0,
		einzelPunkte: null,
		doppelPunkte: null,
		einzelSpalte: null,
		doppelSpalte: null,
		prio1Gespielt: false,
		prio2Gespielt: false,
		rechnung: { einzel: [], doppel: [] },
		spiel: null,
		spielFehlt: false,
		...teil
	});

	test('Einzel und Doppel mit der Prio, die gespielt hat; Captain doppelt', () => {
		expect(
			festZeilen(
				platz({
					einzel: 1,
					doppel: 2,
					einzelPunkte: 22,
					doppelPunkte: 6.5,
					captain: true,
					punkte: 57
				}),
				2
			)
		).toEqual({
			spiele: [
				{ art: 'Einzel', prio: 1, name: 'Punktgewinn Remo', punkte: 22 },
				{ art: 'Doppel', prio: 2, name: 'Testmann Fabio', punkte: 6.5 }
			],
			hinweise: ['Captain: doppelt']
		});
	});

	test('Prio 1 hat nicht gespielt, aber Prio 2 sprang ein', () => {
		expect(festZeilen(platz({ einzel: 2, doppel: 2, punkte: 18.5 }), 2).hinweise).toEqual([
			'Prio 1 hat nicht gespielt'
		]);
	});

	test('Prio 2 muss nicht gespielt haben: kein Hinweis', () => {
		expect(festZeilen(platz({ einzel: 1, punkte: 15.5 }), 2).hinweise).toEqual([]);
	});

	test('Kein Einsatz: der Platz spielt in dieser Runde nicht', () => {
		expect(festZeilen(platz({ captain: true }), 2)).toEqual({
			spiele: [],
			hinweise: ['spielt in Runde 2 nicht']
		});
	});

	test('Fehlt das Spiel noch, steht dafür die Plakette und kein «spielt nicht»', () => {
		expect(festZeilen(platz({ spielFehlt: true }), 2)).toEqual({ spiele: [], hinweise: [] });
	});
});

describe('Kopf des Countdown-Hinweises', () => {
	test('Mehrzahl, «Noch 1 Tag» und nie weniger als einer', () => {
		expect(countdownKopf(12)).toBe('Noch 12 Tage: TCO Fantasy startet.');
		expect(countdownKopf(1)).toBe('Noch 1 Tag: TCO Fantasy startet.');
		expect(countdownKopf(0)).toBe('Noch 1 Tag: TCO Fantasy startet.');
	});
});

describe('Kachel im Profil', () => {
	test('nur wer dabei war, ab dem Rückblick; mit Rang, wenn es einen gibt', () => {
		const rueck = einstieg({ phase: 'rueckblick', dabei: true, runde: null, rang: 4 });
		expect(einstiegProfil(rueck)).toEqual({ saison: 2027, text: 'Rückblick · Rang 4' });
		expect(einstiegProfil({ ...rueck, rang: null })).toEqual({ saison: 2027, text: 'Rückblick' });
		expect(einstiegProfil({ ...rueck, dabei: false })).toBeNull();
		expect(einstiegProfil({ ...rueck, phase: 'vorbei' })).toBeNull();
		expect(einstiegProfil(null)).toBeNull();
	});
});
