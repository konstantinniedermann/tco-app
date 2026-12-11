import { describe, expect, test } from 'vitest';
import {
	captainZeile,
	countdownKopf,
	aendernBisText,
	einstiegInterclub,
	einstiegProfil,
	einstiegStart,
	faktorZahl,
	faktorZeile,
	gruendeDerArt,
	namensteile,
	nullGruende,
	partieZeile,
	plaetzeFuerAnzeige,
	punkteText,
	ranglisteHinweis,
	rechnungZeile,
	saetzeText,
	spieleFehlenText,
	spieltagText,
	tageBis
} from './anzeige.ts';
import type { Aufstellung, AufstellungDetail, Einstieg, Fantasy, PartieDetail } from './api.ts';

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
	gilt: null,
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
			runde: { nummer: 2, stichtag: STICHTAG_2 },
			gilt: 1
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

	test('Kachel nennt die Runde, aus der die Aufstellung stammt, nicht die davor', () => {
		const r3 = einstieg({
			phase: 'laeuft',
			dabei: true,
			runde: { nummer: 3, stichtag: STICHTAG_2 },
			gilt: 1
		});
		expect(einstiegStart(r3, false, JETZT)).toEqual({
			art: 'kachel',
			text: 'Runde 3: noch nicht angepasst, sonst gilt Runde 1 · bis Sa 20.03., 24 Uhr'
		});
		expect(einstiegStart({ ...r3, gilt: null }, false, JETZT)).toEqual({
			art: 'kachel',
			text: 'Runde 3: noch nicht aufgestellt · bis Sa 20.03., 24 Uhr'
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

	const partie = (teil: Partial<PartieDetail>): PartieDetail => ({
		position: 1,
		klassierung: 'R6',
		saetze: ['6:3', '6:4'],
		aufgabe: null,
		partner: null,
		gegner: ['R5'],
		games: 12,
		gewonneneSaetze: 2,
		sieg: true,
		wo: false,
		grund: 28,
		faktor: 1000,
		klassierungFehlt: false,
		halb: false,
		punkte: 28,
		...teil
	});

	test('#111: faktorZahl schreibt Tausendstel ohne überflüssige Nullen', () => {
		expect(faktorZahl(1150)).toBe('1.15');
		expect(faktorZahl(1000)).toBe('1');
		expect(faktorZahl(925)).toBe('0.925');
		expect(faktorZahl(850)).toBe('0.85');
		expect(faktorZahl(2000)).toBe('2');
		expect(faktorZahl(400)).toBe('0.4');
	});

	test('#111: rechnungZeile nennt Games, Sätze und Sieg, bei w.o. die Punkte', () => {
		expect(rechnungZeile(partie({ games: 9, gewonneneSaetze: 1, sieg: false, grund: 12 }))).toBe(
			'9 Games · 1 Satz · ohne Sieg = 12'
		);
		expect(rechnungZeile(partie({ games: 3, gewonneneSaetze: 0, sieg: false, grund: 3 }))).toBe(
			'3 Games · 0 Sätze · ohne Sieg = 3'
		);
		expect(rechnungZeile(partie({}))).toBe('12 Games · 2 Sätze · Sieg = 28');
		// Die Punkte der w.o. kommen vom Server (`grund`).
		expect(rechnungZeile(partie({ wo: true, sieg: true, grund: 5 }))).toBe('w.o.: 5 Punkte');
		expect(rechnungZeile(partie({ wo: true, sieg: false, grund: 0 }))).toBe('w.o.: 0 Punkte');
	});

	test('#111: faktorZeile nennt Faktor, halbe Wertung und Ergebnis', () => {
		expect(faktorZeile(partie({ faktor: 1150, punkte: 13.8 }))).toBe(
			'Gegner stärker × 1.15 = 13.8'
		);
		expect(faktorZeile(partie({ faktor: 925, halb: true, punkte: 1.4 }))).toBe(
			'Gegner schwächer × 0.925 · halb = 1.4'
		);
		expect(faktorZeile(partie({ faktor: 1000, halb: true, punkte: 14 }))).toBe(
			'Gegner gleich stark × 1 · halb = 14.0'
		);
		expect(faktorZeile(partie({ klassierungFehlt: true, faktor: 1000, punkte: 28 }))).toBe(
			'Klassierung fehlt × 1 = 28.0'
		);
	});

	test('#111: faktorZeile nennt bei w.o. ohne gemeldeten Gegner «Gegner unbekannt»', () => {
		expect(
			faktorZeile(
				partie({
					saetze: [],
					wo: true,
					gegner: [],
					klassierungFehlt: true,
					faktor: 1000,
					punkte: 5
				})
			)
		).toBe('Gegner unbekannt × 1 = 5.0');
	});

	test('#111: partieZeile nennt Art, Position und Gegner; « / » bricht nicht allein um', () => {
		expect(partieZeile('einzel', partie({ position: 1, gegner: ['R5'] }))).toBe(
			'Einzel 1 gegen R5'
		);
		expect(partieZeile('doppel', partie({ position: 2, gegner: ['R7', 'R8'] }))).toBe(
			'Doppel 2 gegen R7\u00a0/ R8'
		);
		expect(partieZeile('doppel', partie({ position: 2, gegner: ['', 'R8'] }))).toBe(
			'Doppel 2 gegen ?\u00a0/ R8'
		);
		expect(partieZeile('einzel', partie({ position: 1, gegner: [] }))).toBe('Einzel 1');
	});

	test('#111: saetzeText zeigt Sätze, Aufgabe und w.o.', () => {
		expect(saetzeText(partie({ saetze: ['1:6', '6:3', '2:6'] }))).toBe('1:6 6:3 2:6');
		expect(saetzeText(partie({ saetze: ['6:0', '4:3'], aufgabe: 'gegner' }))).toBe(
			'6:0 4:3 Aufgabe'
		);
		expect(saetzeText(partie({ saetze: [], wo: true }))).toBe('w.o.');
	});

	test('#111: gruendeDerArt erklärt, warum Prio 2 zählt und wer aufgab', () => {
		expect(
			gruendeDerArt(platz({ einzel: 2, prio1Gespielt: true }), 'einzel', 'Muster Hans')
		).toEqual(['Prio 1 ohne Einzel → Prio 2']);
		expect(
			gruendeDerArt(platz({ doppel: 2, prio1Gespielt: false }), 'doppel', 'Muster Hans')
		).toEqual(['Prio 1 spielte nicht → Prio 2']);
		expect(gruendeDerArt(platz({ doppel: null }), 'doppel', 'Muster Hans')).toEqual([
			'Prio 1 und Prio 2 ohne Doppel'
		]);
		expect(
			gruendeDerArt(
				platz({
					einzel: 1,
					rechnung: {
						einzel: [partie({ saetze: ['6:3', '3:6', '1:2'], aufgabe: 'tco' })],
						doppel: []
					}
				}),
				'einzel',
				'Muster Hans'
			)
		).toContain('Muster Hans gab im 3. Satz auf');
		expect(
			gruendeDerArt(
				platz({
					doppel: 1,
					rechnung: { einzel: [], doppel: [partie({ saetze: ['6:3', '1:2'], aufgabe: 'tco' })] }
				}),
				'doppel',
				'Muster Hans'
			)
		).toEqual(['Doppel gab im 2. Satz auf']);
	});

	test('#111: gruendeDerArt nennt bei w.o. keine Aufgabe (die Partie zeigt «w.o.»)', () => {
		const wo = partie({ saetze: [], wo: true, aufgabe: 'tco', sieg: false, grund: 0, punkte: 0 });
		expect(
			gruendeDerArt(
				platz({ einzel: 1, rechnung: { einzel: [wo], doppel: [] } }),
				'einzel',
				'Muster Hans'
			)
		).toEqual([]);
		expect(
			gruendeDerArt(
				platz({ doppel: 1, rechnung: { einzel: [], doppel: [wo] } }),
				'doppel',
				'Muster Hans'
			)
		).toEqual([]);
	});

	test('#111: nullGruende sagt, warum der Platz null Punkte hat', () => {
		const prios = {
			prio1: { schluessel: 1, name: 'Muster Hans' },
			prio2: { schluessel: 2, name: 'Beispiel Paul' }
		};
		expect(
			nullGruende(
				platz({ ...prios, spiel: { datum: '2027-05-03', gegner: 'Zollikofen' } }),
				2,
				null
			)
		).toEqual([
			'Team spielte: Mo 03.05. gegen Zollikofen',
			'Muster Hans (Prio 1) nicht eingesetzt',
			'Beispiel Paul (Prio 2) nicht eingesetzt'
		]);
		expect(nullGruende(platz({ teamName: 'Olten 2' }), 2, 1)).toEqual([
			'Olten 2 ist in Runde 2 spielfrei.',
			'Aufstellung aus Runde 1 galt weiter.',
			'Team ohne Spiel: 0 Punkte'
		]);
		expect(nullGruende(platz({ teamName: 'Olten 2' }), 2, null)).toEqual([
			'Olten 2 ist in Runde 2 spielfrei.',
			'Team ohne Spiel: 0 Punkte'
		]);
		expect(nullGruende(platz({ spielFehlt: true }), 2, null)).toEqual([]);
		expect(nullGruende(platz({ einzel: 1, einzelPunkte: 5 }), 2, null)).toEqual([]);
	});

	test('#111: ohne Punkte (Runde offen) gibt es keine Gründe', () => {
		const offen = platz({
			punkte: null,
			spiel: { datum: '2027-05-03', gegner: 'Zollikofen' }
		});
		expect(nullGruende(offen, 2, null)).toEqual([]);
		expect(gruendeDerArt(offen, 'einzel', 'Muster Hans')).toEqual([]);
		expect(gruendeDerArt(offen, 'doppel', 'Muster Hans')).toEqual([]);
		expect(
			nullGruende(
				platz({ spielFehlt: true, spiel: { datum: '2027-05-03', gegner: 'Zollikofen' } }),
				2,
				null
			)
		).toEqual([]);
	});

	test('#111: captainZeile zeigt die Verdopplung nur mit Captain und Punkten', () => {
		expect(
			captainZeile(platz({ captain: true, einzelPunkte: 13.8, doppelPunkte: 1.4, punkte: 30.4 }))
		).toBe('Captain: (13.8 + 1.4) × 2 = 30.4');
		expect(captainZeile(platz({ captain: true, einzelPunkte: 13.8, punkte: 27.6 }))).toBe(
			'Captain: 13.8 × 2 = 27.6'
		);
		expect(captainZeile(platz({ captain: false, einzelPunkte: 13.8, punkte: 13.8 }))).toBeNull();
		expect(captainZeile(platz({ captain: true, punkte: 0 }))).toBeNull();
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
