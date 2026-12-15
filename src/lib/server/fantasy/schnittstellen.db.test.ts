import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { ereignis } from '../../../../tests/hilfen/anfrage.ts';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB,
	type EigeneDatenbank
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import {
	legeBegegnungAn,
	legeEinsatzAn,
	legeTeamAn,
	legeZaehlTeilnahmenAn
} from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { zaehlendeDb } from '../../../../tests/hilfen/zaehlen.ts';
import {
	fantasyAufstellung,
	fantasyPlatz,
	fantasySpieler,
	fantasyTeilnahme
} from '../db/schema.ts';
import { erstelleSitzung, pruefeSitzung, type AngemeldetesKonto } from '../login/sitzung.ts';
import { ladeGueltigeAufstellung } from './aufstellung.ts';
import { ladeRunden } from './runde.ts';
import { legeSchluesselAn } from './spieler.ts';
import {
	FANTASY_SCHNITTSTELLEN,
	getFantasy,
	getFantasyAufstellung,
	getFantasyEinstieg,
	getFantasyRangliste,
	getFantasySpieler,
	postFantasyAufstellung,
	postFantasyTeilnahme
} from './schnittstellen.ts';
import type { FantasyDienste } from './typen.ts';

const logs = [
	vi.spyOn(console, 'error').mockImplementation(() => {}),
	vi.spyOn(console, 'warn').mockImplementation(() => {}),
	vi.spyOn(console, 'log').mockImplementation(() => {})
];
// SI-05: Die Schnittstellen loggen nichts.
afterEach(() => {
	try {
		for (const l of logs) expect(l).not.toHaveBeenCalled();
	} finally {
		for (const l of logs) l.mockClear();
	}
});

const S = 2027;
const VOR = new Date('2027-04-01T10:00:00Z');
// Runde 1 spielt am 2027-05-08, Runde 2 (nur Teams 1 bis 4) am 2027-05-15.
const sp = (t: number, k: number) => 910000 + t * 100 + k;

let e: EigeneDatenbank;
let zeit = VOR;
let d: FantasyDienste;
let stichtag1: Date;
beforeAll(async () => {
	e = await legeEigeneDatenbankAn('fantasyschnittstellen');
	d = { db: e.db, jetzt: () => zeit, an: true };
	for (let t = 1; t <= 7; t++) {
		await legeTeamAn(e.db, { saison: S - 1, teamId: t });
		await legeTeamAn(e.db, { saison: S, teamId: t });
		await legeBegegnungAn(e.db, {
			saison: S - 1,
			teamId: t,
			begegnungId: 1,
			runde: 1,
			datum: '2026-05-02'
		});
		for (let k = 1; k <= 3; k++) {
			await legeEinsatzAn(e.db, {
				saison: S - 1,
				teamId: t,
				begegnungId: 1,
				stId: sp(t, k),
				name: `Gast ${String.fromCharCode(64 + t)}${k}`,
				position: k
			});
		}
		await legeBegegnungAn(e.db, {
			saison: S,
			teamId: t,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-08'
		});
		if (t <= 4) {
			await legeBegegnungAn(e.db, {
				saison: S,
				teamId: t,
				begegnungId: 20,
				runde: 2,
				datum: '2027-05-15'
			});
		}
	}
	stichtag1 = (await ladeRunden(e.db, S)).find((r) => r.nummer === 1)!.stichtag;
	// Schlüssel legt sonst der stündliche Lauf an.
	await legeSchluesselAn(e.db);
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await e.abbauen();
});

async function einloggen(): Promise<AngemeldetesKonto> {
	const m = await legeMitgliedAn(e.db, { vorname: 'Vreni', nachname: `Muster-${randomUUID()}` });
	const kennung = await erstelleSitzung(e.db, m.kontoId, VOR);
	return (await pruefeSitzung(e.db, kennung, VOR))!.konto;
}

const get = (konto?: AngemeldetesKonto) => ereignis({ method: 'GET', konto });
const post = (konto: AngemeldetesKonto | undefined, body: unknown) =>
	ereignis({ method: 'POST', konto, body });

type Teams = {
	teamId: number;
	spieler: { schluessel: number; name: string }[];
}[];
const lade = async (konto: AngemeldetesKonto) => {
	const a = await getFantasy(d, get(konto));
	return { status: a.status, json: await a.json() };
};
// Sechs Plätze mit den ersten zwei Spielern jedes Teams (Prio als Schlüssel).
const sechsPlaetze = (teams: Teams) =>
	teams.slice(0, 6).map((t, i) => ({
		teamId: t.teamId,
		prio1: t.spieler[0].schluessel,
		prio2: t.spieler[1].schluessel,
		captain: i === 0
	}));
// Die Antwort nennt je Platz die Namen der Prios (aus den Teams der Runde, in der gewählt wurde).
const mitNamen = (plaetze: ReturnType<typeof sechsPlaetze>, teams: Teams) => {
	const namen = new Map(teams.flatMap((t) => t.spieler.map((s) => [s.schluessel, s.name])));
	return plaetze.map((p) => ({
		...p,
		prio1Name: namen.get(p.prio1),
		prio2Name: namen.get(p.prio2)
	}));
};

describe('Schnittstellen für TCO Fantasy (Mitglied)', () => {
	test('aus: alle 404, auch mit Sitzung', async () => {
		const konto = await einloggen();
		const aus = { ...d, an: false };
		for (const a of [
			await getFantasy(aus, get(konto)),
			await postFantasyTeilnahme(aus, post(konto, {})),
			await postFantasyAufstellung(aus, post(konto, { plaetze: [] }))
		]) {
			expect([a.status, await a.json()]).toEqual([404, { fehler: 'nicht-gefunden' }]);
		}
		expect(Object.keys(FANTASY_SCHNITTSTELLEN)).toHaveLength(7);
		for (const a of [
			await getFantasyRangliste(aus, get(konto)),
			await getFantasySpieler(aus, get(konto)),
			await getFantasyEinstieg(aus, get(konto)),
			await getFantasyAufstellung(
				aus,
				ereignis({ method: 'GET', konto, params: { teilnahme: '1', runde: '1' } })
			)
		]) {
			expect([a.status, await a.json()]).toEqual([404, { fehler: 'nicht-gefunden' }]);
		}
	});

	test('GET vor der Teilnahme: Teams mit Schlüsseln, keine Personennummer in der Antwort', async () => {
		const konto = await einloggen();
		const a = await getFantasy(d, get(konto));
		const text = await a.text();
		const j = JSON.parse(text);
		expect(a.status).toBe(200);
		expect(j).toMatchObject({
			saison: S,
			runde: { nummer: 1, stichtag: stichtag1.toISOString() },
			dabei: false,
			aufstellung: null
		});
		expect(j.teams).toHaveLength(7);
		expect(Object.keys(j.teams[0].spieler[0]).sort()).toEqual([
			'klassierung',
			'name',
			'schluessel',
			'schnitt'
		]);
		expect(text).not.toMatch(/9\d{5}/);
	});

	test('Ablauf: Teilnahme, Aufstellung speichern, GET zeigt sie mit Schlüsseln', async () => {
		const konto = await einloggen();
		const t = await postFantasyTeilnahme(d, post(konto, {}));
		expect([t.status, await t.json()]).toEqual([200, { dabei: true }]);
		const vorher = await lade(konto);
		expect(vorher.json).toMatchObject({ dabei: true, aufstellung: null });

		const plaetze = sechsPlaetze(vorher.json.teams);
		const a = await postFantasyAufstellung(d, post(konto, { plaetze }));
		const text = await a.text();
		expect(a.status).toBe(200);
		const erwartet = {
			herkunft: 'eigene',
			runde: 1,
			plaetze: mitNamen(plaetze, vorher.json.teams)
		};
		expect(JSON.parse(text)).toEqual(erwartet);
		expect(text).not.toMatch(/9\d{5}/);

		const danach = await lade(konto);
		expect(danach.json.aufstellung).toEqual(erwartet);
		expect(JSON.stringify(danach.json)).not.toMatch(/9\d{5}/);
	});

	test('Einstieg: dabei und angepasst werden mit Teilnahme und Aufstellung wahr, Rang vor dem Stichtag null', async () => {
		const konto = await einloggen();
		const einstieg = async () => {
			const a = await getFantasyEinstieg(d, get(konto));
			return { status: a.status, json: await a.json() };
		};
		const erst = await einstieg();
		expect(erst.status).toBe(200);
		expect(erst.json).toEqual({
			saison: S,
			phase: 'vor',
			dabei: false,
			runde: { nummer: 1, stichtag: stichtag1.toISOString() },
			ersteRunde: { stichtag: stichtag1.toISOString() },
			angepasst: false,
			gilt: null,
			auszeichnung: null,
			rang: null,
			teilnehmende: erst.json.teilnehmende
		});
		await postFantasyTeilnahme(d, post(konto, {}));
		expect((await einstieg()).json).toMatchObject({ dabei: true, angepasst: false, rang: null });
		const plaetze = sechsPlaetze((await lade(konto)).json.teams);
		await postFantasyAufstellung(d, post(konto, { plaetze }));
		const nachher = (await einstieg()).json;
		expect(nachher).toMatchObject({ dabei: true, angepasst: true, rang: null });
		expect(nachher.teilnehmende).toBeGreaterThanOrEqual(1);

		// Runde 2: die Aufstellung ist nur übernommen, nicht angepasst.
		zeit = new Date(stichtag1.getTime() + 1000);
		try {
			const r2 = (await einstieg()).json;
			expect(r2).toMatchObject({ phase: 'laeuft', dabei: true, angepasst: false, gilt: 1 });
			expect(r2.runde.nummer).toBe(2);
			expect(r2.ersteRunde.stichtag).toBe(stichtag1.toISOString());
		} finally {
			zeit = VOR;
		}
	});

	test('Eingaben: falsche Form 400, unbekannter Schlüssel 409 passt-nicht, nicht dabei 409', async () => {
		const konto = await einloggen();
		const teams: Teams = (await lade(konto)).json.teams;
		const ok = sechsPlaetze(teams);
		const faelle: unknown[] = [
			{ plaetze: 'x' },
			{ plaetze: [] },
			{ plaetze: [...ok, ok[0]] },
			{ plaetze: [{ ...ok[0], prio1: '1' }] },
			{ plaetze: [{ ...ok[0], prio2: 1.5 }] },
			{ plaetze: [{ ...ok[0], teamId: 0 }] },
			{ plaetze: [{ ...ok[0], prio1: 99999999999 }] },
			{ plaetze: [{ ...ok[0], prio2: 2147483648 }] },
			{ plaetze: [{ ...ok[0], teamId: 2147483648 }] },
			{ plaetze: [{ teamId: ok[0].teamId, prio1: ok[0].prio1, prio2: ok[0].prio2 }] },
			{ plaetze: [null] },
			{}
		];
		for (const body of faelle) {
			const a = await postFantasyAufstellung(d, post(konto, body));
			expect([JSON.stringify(body), a.status, await a.json()]).toEqual([
				JSON.stringify(body),
				400,
				{ fehler: 'eingabe' }
			]);
		}
		// Gültige Form, aber noch nicht dabei.
		const nicht = await postFantasyAufstellung(d, post(konto, { plaetze: ok }));
		expect([nicht.status, await nicht.json()]).toEqual([409, { fehler: 'nicht-dabei' }]);

		await postFantasyTeilnahme(d, post(konto, {}));
		const fremd = [{ ...ok[0], prio1: 999999 }, ...ok.slice(1)];
		const u = await postFantasyAufstellung(d, post(konto, { plaetze: fremd }));
		expect([u.status, await u.json()]).toEqual([409, { fehler: 'passt-nicht' }]);
		const falsch = ok.map((p) => ({ ...p, captain: false }));
		const u2 = await postFantasyAufstellung(d, post(konto, { plaetze: falsch }));
		expect([u2.status, await u2.json()]).toEqual([409, { fehler: 'passt-nicht' }]);
	});

	test('übernommene Aufstellung zeigt Schlüssel auch für Spieler ausserhalb der neuen Teams', async () => {
		const konto = await einloggen();
		await postFantasyTeilnahme(d, post(konto, {}));
		const teams1 = (await lade(konto)).json.teams;
		const plaetze = sechsPlaetze(teams1);
		expect((await postFantasyAufstellung(d, post(konto, { plaetze }))).status).toBe(200);

		zeit = new Date(stichtag1.getTime() + 1000);
		try {
			const j = (await lade(konto)).json;
			expect(j.runde.nummer).toBe(2);
			expect(j.teams).toHaveLength(4);
			// Auch für Spieler, die in Runde 2 nicht mehr wählbar sind, steht der Name da.
			expect(j.aufstellung).toEqual({
				herkunft: 'vorrunde',
				runde: 1,
				plaetze: mitNamen(plaetze, teams1)
			});
			expect(j.aufstellung.plaetze[5].prio1Name).toMatch(/^Gast F/);
			const text = JSON.stringify(j);
			expect(text).not.toMatch(/9\d{5}/);
			// Teams 5 und 6 gibt es in Runde 2 nicht; ihre Schlüssel stehen trotzdem da.
			const inTeams = new Set(
				(j.teams as Teams).flatMap((t) => t.spieler.map((s) => s.schluessel))
			);
			expect(inTeams.has(plaetze[5].prio1)).toBe(false);
			expect(j.aufstellung.plaetze[5].prio1).toBe(plaetze[5].prio1);
		} finally {
			zeit = VOR;
		}
	});

	test('nach der letzten Runde: runde null, Teilnahme geschlossen', async () => {
		const konto = await einloggen();
		await postFantasyTeilnahme(d, post(konto, {}));
		const plaetze = sechsPlaetze((await lade(konto)).json.teams);
		zeit = new Date('2027-06-01T10:00:00Z');
		try {
			const j = (await lade(konto)).json;
			expect(j).toMatchObject({ saison: S, runde: null, dabei: true, aufstellung: null });
			expect(j.teams).toEqual([]);
			const t = await postFantasyTeilnahme(d, post(konto, {}));
			expect([t.status, await t.json()]).toEqual([409, { fehler: 'frist-abgelaufen' }]);
			const a = await postFantasyAufstellung(d, post(konto, { plaetze: [] }));
			expect(a.status).toBe(400);
			const g = await postFantasyAufstellung(d, post(konto, { plaetze }));
			expect([g.status, await g.json()]).toEqual([409, { fehler: 'frist-abgelaufen' }]);
		} finally {
			zeit = VOR;
		}
	});
});

describe('Schnittstellen für TCO Fantasy ohne Fantasy-Saison', () => {
	test(
		'keine Interclub-Teams: alle drei 404 nicht-gefunden, mit Sitzung und Schalter an',
		async () => {
			const leer = await legeEigeneDatenbankAn('fantasyohnesaison');
			try {
				const m = await legeMitgliedAn(leer.db, { vorname: 'Vreni', nachname: 'Ohnesaison' });
				const kennung = await erstelleSitzung(leer.db, m.kontoId, VOR);
				const konto = (await pruefeSitzung(leer.db, kennung, VOR))!.konto;
				const form = { teamId: 1, prio1: 1, prio2: 2, captain: true };
				const dl: FantasyDienste = { db: leer.db, jetzt: () => VOR, an: true };
				for (const a of [
					await getFantasy(dl, get(konto)),
					await postFantasyTeilnahme(dl, post(konto, {})),
					await postFantasyAufstellung(dl, post(konto, { plaetze: [form] }))
				]) {
					expect([a.status, await a.json()]).toEqual([404, { fehler: 'nicht-gefunden' }]);
				}
			} finally {
				await leer.abbauen();
			}
		},
		ZEIT_EIGENE_DB.timeout
	);
});

// Schnitt je Spieler: drei Runden; A spielt in Runde 1 und 2 (und in der noch offenen Runde 3 schon
// einen Bericht, der nicht zählt), B nie.
describe('Schnittstellen für TCO Fantasy: Schnitt je Spieler', () => {
	const ST = 2027;
	let s: EigeneDatenbank;
	let ds: FantasyDienste;
	let stichtage: Date[];
	beforeAll(async () => {
		s = await legeEigeneDatenbankAn('fantasyschnitt');
		for (const saison of [ST - 1, ST]) await legeTeamAn(s.db, { saison, teamId: 1 });
		await legeBegegnungAn(s.db, {
			saison: ST - 1,
			teamId: 1,
			begegnungId: 1,
			runde: 1,
			datum: '2026-05-02'
		});
		await legeEinsatzAn(s.db, {
			saison: ST - 1,
			teamId: 1,
			begegnungId: 1,
			stId: 930002,
			name: 'Bauer Beat',
			position: 1
		});
		const tage = ['2027-05-08', '2027-05-15', '2027-05-22'];
		for (const [i, datum] of tage.entries()) {
			await legeBegegnungAn(s.db, {
				saison: ST,
				teamId: 1,
				begegnungId: 10 + i,
				runde: i + 1,
				datum
			});
		}
		// A: Runde 1 Sieg gegen N4 (56,0), Runde 2 Sieg gegen R5 (32,2), Runde 3 Sieg gegen N4.
		for (const [i, gegner] of ['N4', 'R5', 'N4'].entries()) {
			await legeEinsatzAn(s.db, {
				saison: ST,
				teamId: 1,
				begegnungId: 10 + i,
				stId: 930001,
				name: 'Aebi Anton',
				klassierung: 'R6',
				saetze: ['6:4', '6:4'],
				gegner: [gegner]
			});
		}
		stichtage = (await ladeRunden(s.db, ST)).map((r) => r.stichtag);
		ds = { db: s.db, jetzt: () => new Date(stichtage[1].getTime() + 1000), an: true };
		// Schlüssel legt sonst der stündliche Lauf an.
		await legeSchluesselAn(s.db);
	}, ZEIT_EIGENE_DB.timeout);
	afterAll(async () => {
		await s.abbauen();
	});

	test('getFantasy: Punkte durch Runden mit Einsatz, null ohne Einsatz, offene Runde zählt nicht', async () => {
		const m = await legeMitgliedAn(s.db, { vorname: 'Vreni', nachname: 'Schnitt' });
		const kennung = await erstelleSitzung(s.db, m.kontoId, VOR);
		const konto = (await pruefeSitzung(s.db, kennung, VOR))!.konto;
		const a = await getFantasy(ds, get(konto));
		const j = await a.json();
		expect(j.runde.nummer).toBe(3);
		const spieler = j.teams[0].spieler as { name: string; schnitt: number | null }[];
		expect(spieler.find((x) => x.name === 'Aebi Anton')!.schnitt).toBe(44.1);
		expect(spieler.find((x) => x.name === 'Bauer Beat')!.schnitt).toBeNull();
	});
});

describe('#111: Spieler-Seite in der Team-Reihenfolge', () => {
	const ST = 2027;
	let s: EigeneDatenbank;
	let ds: FantasyDienste;
	beforeAll(async () => {
		s = await legeEigeneDatenbankAn('fantasyspielerteams');
		await legeTeamAn(s.db, { saison: ST, teamId: 1, liga: '3L Herren 1', reihenfolge: 1 });
		await legeTeamAn(s.db, { saison: ST, teamId: 2, liga: '2L Damen', reihenfolge: 2 });
		await legeTeamAn(s.db, { saison: ST, teamId: 3, liga: '35+ NLA Herren', reihenfolge: 3 });
		await legeTeamAn(s.db, {
			saison: ST,
			teamId: 4,
			wettbewerb: 'jic',
			liga: 'Kids 10&U',
			reihenfolge: 0
		});
		// Eine Person spielt in Runde 1 im Team 1, in Runde 2 im Team 3.
		for (const [i, teamId] of [1, 3].entries()) {
			await legeBegegnungAn(s.db, {
				saison: ST,
				teamId,
				begegnungId: 10 + i,
				runde: i + 1,
				datum: i === 0 ? '2027-05-08' : '2027-05-15'
			});
			await legeEinsatzAn(s.db, {
				saison: ST,
				teamId,
				begegnungId: 10 + i,
				stId: 930001,
				name: 'Aebi Anton',
				saetze: ['6:4', '6:4'],
				gegner: ['R6']
			});
		}
		ds = { db: s.db, jetzt: () => new Date('2027-08-01T10:00:00Z'), an: true };
		// Schlüssel legt sonst der stündliche Lauf an.
		await legeSchluesselAn(s.db);
	}, ZEIT_EIGENE_DB.timeout);
	afterAll(async () => {
		await s.abbauen();
	});

	test('Teams und Teams je Spieler nicht nach Nummer, sondern in der Regel', async () => {
		const m = await legeMitgliedAn(s.db, { vorname: 'Vreni', nachname: 'Folge' });
		const kennung = await erstelleSitzung(s.db, m.kontoId, VOR);
		const konto = (await pruefeSitzung(s.db, kennung, VOR))!.konto;
		const j = await (await getFantasySpieler(ds, get(konto))).json();
		expect(j.teams.map((t: { teamId: number }) => t.teamId)).toEqual([2, 3, 1]);
		expect(j.spieler[0].teams).toEqual([3, 1]);
	});
});

// Auszeichnung im Einstieg: Team 1 Herren, Team 2 Damen.
describe('Schnittstellen für TCO Fantasy: Auszeichnung im Einstieg', () => {
	const ST = 2027;
	let a: EigeneDatenbank;
	let stichtage: Date[];
	let konto: AngemeldetesKonto;
	beforeAll(async () => {
		a = await legeEigeneDatenbankAn('fantasyauszeichnung');
		await legeTeamAn(a.db, { saison: ST, teamId: 1, liga: 'NLC' });
		await legeTeamAn(a.db, { saison: ST, teamId: 2, liga: 'NLC Damen' });
		const runden = [
			['2027-05-08', 1],
			['2027-05-15', 2],
			['2027-05-22', 3]
		] as const;
		for (const [datum, runde] of runden) {
			for (const t of [1, 2]) {
				await legeBegegnungAn(a.db, {
					saison: ST,
					teamId: t,
					begegnungId: 10 * t + runde,
					runde,
					datum
				});
			}
		}
		const einsatz = (
			teamId: number,
			runde: number,
			stId: number,
			name: string,
			gegner: string,
			art: 'einzel' | 'doppel' = 'einzel'
		) =>
			legeEinsatzAn(a.db, {
				saison: ST,
				teamId,
				begegnungId: 10 * teamId + runde,
				stId,
				name,
				klassierung: 'R6',
				art,
				position: art === 'doppel' ? 2 : 1,
				saetze: ['6:4', '6:4'],
				gegner: art === 'doppel' ? [gegner, gegner] : [gegner]
			});
		// Runde 1: die Dame gewinnt Einzel (56,0) und Doppel, der Herr nur das Einzel.
		await einsatz(1, 1, 940001, 'Zeller Hans', 'N4');
		await einsatz(2, 1, 940002, 'Aebi Anna', 'N4');
		await einsatz(2, 1, 940002, 'Aebi Anna', 'R6', 'doppel');
		// Runde 2: gleich viele Punkte; der erste Name gewinnt.
		await einsatz(1, 2, 940001, 'Zeller Hans', 'N4');
		await einsatz(2, 2, 940003, 'Muster Berta', 'N4');
		stichtage = (await ladeRunden(a.db, ST)).map((r) => r.stichtag);
		const m = await legeMitgliedAn(a.db, { vorname: 'Vreni', nachname: 'Auszeichnung' });
		await a.db.insert(fantasyTeilnahme).values({ mitgliedId: m.mitgliedId, saison: ST, seit: VOR });
		const kennung = await erstelleSitzung(a.db, m.kontoId, VOR);
		konto = (await pruefeSitzung(a.db, kennung, VOR))!.konto;
	}, ZEIT_EIGENE_DB.timeout);
	afterAll(async () => {
		await a.abbauen();
	});

	const am = async (t: Date) => {
		const r = await getFantasyEinstieg({ db: a.db, jetzt: () => t, an: true }, get(konto));
		return { status: r.status, json: await r.json() };
	};
	const nach = (i: number) => new Date(stichtage[i].getTime() + 1000);

	test('Spielerin der Runde, wenn sie mehr Punkte hat als der Spieler', async () => {
		const r = await am(nach(0));
		expect(r.status).toBe(200);
		expect(r.json.auszeichnung).toEqual({
			titel: 'Spielerin der Runde',
			name: 'Aebi Anna',
			runde: 1
		});
		expect(r.json.rang).toBe(1);
	});

	test('Gleichstand: der erste Name nach Alphabet, neueste Runde', async () => {
		const r = await am(nach(1));
		expect(r.json.auszeichnung).toEqual({
			titel: 'Spielerin der Runde',
			name: 'Muster Berta',
			runde: 2
		});
	});

	test('Runde ohne Punkte: keine Auszeichnung', async () => {
		const r = await am(nach(2));
		expect(r.json.auszeichnung).toBeNull();
		expect(r.json.phase).toBe('vorbei');
		expect(r.json.runde).toBeNull();
	});
});

// Punkte und Ranglisten: eigene Datenbank, zwölf Mitglieder mit je einem Platz in Team 1.
// Spieler k spielt in Runde 1 (2027-05-08) einen Einzelsieg 6:4 6:4 gegen eine Klassierung, die k
// von oben nach unten schwächer wird; so sind die Punkte der Spieler 1 bis 9 verschieden, 10 und 11
// gleich, 12 am tiefsten (Rang 1 bis 9, 10, 10, 12).
describe('Schnittstellen für TCO Fantasy: Punkte', () => {
	const ST = 2027;
	const sp = (k: number) => 920000 + k;
	const REST = 920099; // zweite Prio, ohne Einsatz in Runde 1
	const GEGNER = ['N4', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R9', 'R9'];
	const NACH = new Date('2027-05-20T10:00:00Z');
	const SILVESTER_DANACH = new Date('2028-01-05T10:00:00Z');
	let p: EigeneDatenbank;
	let dp: FantasyDienste;
	let st1: Date;
	const mitglieder: { konto: AngemeldetesKonto; teilnahmeId: number }[] = [];

	beforeAll(async () => {
		p = await legeEigeneDatenbankAn('fantasypunkte');
		dp = { db: p.db, jetzt: () => NACH, an: true };
		for (const saison of [ST - 1, ST]) await legeTeamAn(p.db, { saison, teamId: 1 });
		await legeBegegnungAn(p.db, {
			saison: ST - 1,
			teamId: 1,
			begegnungId: 1,
			runde: 1,
			datum: '2026-05-02'
		});
		await legeEinsatzAn(p.db, {
			saison: ST - 1,
			teamId: 1,
			begegnungId: 1,
			stId: REST,
			name: 'Rest Reserve',
			position: 1
		});
		await legeBegegnungAn(p.db, {
			saison: ST,
			teamId: 1,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-08'
		});
		for (let k = 1; k <= 12; k++) {
			await legeEinsatzAn(p.db, {
				saison: ST,
				teamId: 1,
				begegnungId: 10,
				stId: sp(k),
				name: `Spieler ${String.fromCharCode(64 + k)}`,
				klassierung: 'R6',
				position: k,
				// Spieler 1 mit einem Game mehr: N4 und R1 geben beide die Obergrenze 2,0.
				saetze: k === 12 ? ['4:6', '4:6'] : k === 1 ? ['7:5', '6:4'] : ['6:4', '6:4'],
				gegner: [GEGNER[k - 1]]
			});
		}
		st1 = (await ladeRunden(p.db, ST)).find((r) => r.nummer === 1)!.stichtag;
		for (let k = 1; k <= 12; k++) {
			const m = await legeMitgliedAn(p.db, {
				vorname: 'Vreni',
				nachname: `Rang${String(k).padStart(2, '0')}`
			});
			const [t] = await p.db
				.insert(fantasyTeilnahme)
				.values({ mitgliedId: m.mitgliedId, saison: ST, seit: VOR })
				.returning({ id: fantasyTeilnahme.id });
			const [a] = await p.db
				.insert(fantasyAufstellung)
				.values({ teilnahmeId: t.id, runde: 1, gespeichertAm: VOR })
				.returning({ id: fantasyAufstellung.id });
			await p.db
				.insert(fantasyPlatz)
				.values({ aufstellungId: a.id, teamId: 1, prio1: sp(k), prio2: REST, captain: true });
			const kennung = await erstelleSitzung(p.db, m.kontoId, VOR);
			mitglieder.push({
				konto: (await pruefeSitzung(p.db, kennung, VOR))!.konto,
				teilnahmeId: t.id
			});
		}
		// Schlüssel legt sonst der stündliche Lauf an.
		await legeSchluesselAn(p.db);
	}, ZEIT_EIGENE_DB.timeout);
	afterAll(async () => {
		await p.abbauen();
	});

	const rangliste = async (konto: AngemeldetesKonto, dienste = dp) => {
		const a = await getFantasyRangliste(dienste, get(konto));
		return { status: a.status, text: await a.text() };
	};
	const aufstellung = async (
		konto: AngemeldetesKonto,
		teilnahme: number,
		runde: number,
		dienste = dp
	) => {
		const a = await getFantasyAufstellung(
			dienste,
			ereignis({
				method: 'GET',
				konto,
				params: { teilnahme: String(teilnahme), runde: String(runde) }
			})
		);
		return { status: a.status, text: await a.text() };
	};

	test('Rangliste: Punkte als Zahl mit Nachkommastelle, Captain verdoppelt, eigene gesetzt', async () => {
		const r = await rangliste(mitglieder[0].konto);
		expect(r.status).toBe(200);
		const j = JSON.parse(r.text);
		expect(j).toMatchObject({ saison: ST, voll: true });
		expect(j.runden).toHaveLength(1);
		expect(j.runden[0]).toMatchObject({ nummer: 1, stichtag: st1.toISOString(), fertig: true });
		// Spieler 1: Sieg 7:5 6:4 gegen N4 (6 Stufen stärker, Obergrenze 2,0): 29 * 2 = 58; als Captain
		// doppelt.
		const erster = j.gesamt[0];
		expect(erster).toMatchObject({
			rang: 1,
			name: 'Vreni Rang01',
			eigene: true,
			punkte: 116,
			captainPunkte: 58
		});
		expect(j.eigene).toEqual(erster);
		expect(j.runden[0].rangliste).toHaveLength(12);
		// Eine Zahl mit Nachkommastelle (Spieler 6: Sieg gegen R5, 28 * 1,15 = 32,2; Captain doppelt).
		const sechster = j.gesamt.find((z: { rang: number }) => z.rang === 6);
		expect(sechster).toMatchObject({ captainPunkte: 32.2, punkte: 64.4, eigene: false });
		expect(Object.keys(erster).sort()).toEqual([
			'captainPunkte',
			'eigene',
			'name',
			'punkte',
			'rang',
			'rufname',
			'teilnahme'
		]);
	});

	test('Rangliste vor dem ersten Stichtag: kein Gesamt, keine eigene Zeile', async () => {
		const frueh: FantasyDienste = { ...dp, jetzt: () => new Date(st1.getTime() - 1000) };
		const j = JSON.parse((await rangliste(mitglieder[0].konto, frueh)).text);
		expect(j.runden).toEqual([]);
		expect(j.gesamt).toEqual([]);
		expect(j.eigene).toBeNull();
	});

	test('Rangliste nach dem 31.12.: nur Rang 10 und besser (geteilter Rang 10), Runden leer, eigene gesetzt', async () => {
		const danach: FantasyDienste = { ...dp, jetzt: () => SILVESTER_DANACH };
		const tief = mitglieder[11].konto;
		const j = JSON.parse((await rangliste(tief, danach)).text);
		expect(j.voll).toBe(false);
		expect(j.runden).toHaveLength(1);
		expect(j.runden[0].rangliste).toEqual([]);
		expect(j.gesamt.map((z: { rang: number }) => z.rang)).toEqual([
			1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10
		]);
		expect(j.eigene).toMatchObject({ rang: 12, name: 'Vreni Rang12', eigene: true });
		expect(j.gesamt.some((z: { eigene: boolean }) => z.eigene)).toBe(false);
	});

	test('Spieler: alle mit Einsatz, Schlüssel auch ohne Zeile in fantasy_spieler, keine Personennummer', async () => {
		const a = await getFantasySpieler(dp, get(mitglieder[0].konto));
		const text = await a.text();
		const j = JSON.parse(text);
		expect(a.status).toBe(200);
		expect(j.saison).toBe(ST);
		expect(j.runden).toHaveLength(1);
		expect(j.runden[0]).toMatchObject({ nummer: 1, fertig: true });
		expect(j.spieler).toHaveLength(12);
		const s6 = j.spieler.find((s: { name: string }) => s.name === 'Spieler F');
		expect(s6).toMatchObject({
			teams: [1],
			total: 32.2,
			runden: [
				{ nummer: 1, teamId: 1, klassierung: 'R6', einzel: 32.2, doppel: null, punkte: 32.2 }
			]
		});
		// Alle Teams der Saison mit ihrem Titel, damit die Seite die Spieler je Team gruppieren kann.
		expect(j.teams).toContainEqual({ teamId: 1, teamName: expect.any(String), liga: 'NLC' });
		expect(typeof s6.schluessel).toBe('number');
		expect(j.runden[0].spieler).toContain(j.spieler[0].schluessel);
		expect(text).not.toMatch(/9\d{5}/);
	});

	test('Spieler und Rangliste sind nach dem 31.12. weiter sichtbar (Spielerpunkte immer)', async () => {
		const danach: FantasyDienste = { ...dp, jetzt: () => SILVESTER_DANACH };
		const a = await getFantasySpieler(danach, get(mitglieder[3].konto));
		expect(a.status).toBe(200);
		expect((await a.json()).spieler).toHaveLength(12);
	});

	test('Aufstellung: fremde vor dem Stichtag 404, danach mit einzel, doppel, punkte; keine Personennummer', async () => {
		const vor: FantasyDienste = { ...dp, jetzt: () => new Date(st1.getTime() - 1000) };
		const f = await aufstellung(mitglieder[0].konto, mitglieder[5].teilnahmeId, 1, vor);
		expect([f.status, JSON.parse(f.text)]).toEqual([404, { fehler: 'nicht-gefunden' }]);

		const nach = await aufstellung(mitglieder[0].konto, mitglieder[5].teilnahmeId, 1);
		expect(nach.status).toBe(200);
		const j = JSON.parse(nach.text);
		expect(j).toMatchObject({ herkunft: 'eigene', runde: 1, punkte: 64.4, runden: [1] });
		expect(j.plaetze).toEqual([
			{
				teamId: 1,
				teamName: 'TC Olten 1',
				liga: 'NLC',
				captain: true,
				prio1: { schluessel: expect.any(Number), name: 'Spieler F' },
				prio2: { schluessel: expect.any(Number), name: 'Rest Reserve' },
				einzel: 1,
				doppel: null,
				// Spieler 6: Sieg gegen R5, 28 * 1,15 = 32,2 (vor der Captain-Verdopplung).
				einzelPunkte: 32.2,
				doppelPunkte: null,
				einzelSpalte: 64.4,
				doppelSpalte: null,
				prio1Gespielt: true,
				prio2Gespielt: false,
				spiel: { datum: expect.any(String), gegner: 'TC Gegner' },
				rechnung: { einzel: [expect.objectContaining({ punkte: 32.2, faktor: 1150 })], doppel: [] },
				spielFehlt: false,
				punkte: 64.4
			}
		]);
		expect(nach.text).not.toMatch(/9\d{5}/);
	});

	test('Aufstellung: person und rundeStand gleich den Angaben der Rangliste (eigene, fremde, voll, nicht voll)', async () => {
		const danach: FantasyDienste = { ...dp, jetzt: () => SILVESTER_DANACH };
		for (const dienste of [dp, danach]) {
			const voll = dienste === dp;
			const konto = mitglieder[11].konto;
			const r = JSON.parse((await rangliste(konto, dienste)).text);
			const lauf = voll ? [0, 5, 11] : [11];
			for (const i of lauf) {
				const a = JSON.parse(
					(await aufstellung(konto, mitglieder[i].teilnahmeId, 1, dienste)).text
				);
				const runde = r.runden[0];
				const z =
					runde.rangliste.find(
						(x: { teilnahme: number }) => x.teilnahme === mitglieder[i].teilnahmeId
					) ?? null;
				expect(a.person).toEqual({
					eigene: i === 11,
					name: z?.name ?? r.eigene.name,
					rang: z?.rang ?? null,
					von: voll ? runde.rangliste.length : null
				});
				expect(a.rundeStand).toEqual({
					stichtag: runde.stichtag,
					fertig: runde.fertig,
					fehlend: runde.fehlend
				});
			}
		}
		const vor: FantasyDienste = { ...dp, jetzt: () => new Date(st1.getTime() - 1000) };
		const e = JSON.parse(
			(await aufstellung(mitglieder[2].konto, mitglieder[2].teilnahmeId, 1, vor)).text
		);
		expect(e.person).toMatchObject({ eigene: true, rang: null });
		expect(e.rundeStand).toBeNull();
	});

	test('Aufstellung: eigene vor dem Stichtag sichtbar mit punkte null', async () => {
		const vor: FantasyDienste = { ...dp, jetzt: () => new Date(st1.getTime() - 1000) };
		const r = await aufstellung(mitglieder[2].konto, mitglieder[2].teilnahmeId, 1, vor);
		expect(r.status).toBe(200);
		const j = JSON.parse(r.text);
		expect(j.punkte).toBeNull();
		expect(j.plaetze[0]).toMatchObject({ punkte: null, einzel: null, doppel: null, captain: true });
	});

	test('Aufstellung nach dem 1.1.: fremde 404, eigene sichtbar; unbekannte Teilnahme und Runde 404', async () => {
		const danach: FantasyDienste = { ...dp, jetzt: () => SILVESTER_DANACH };
		const f = await aufstellung(mitglieder[0].konto, mitglieder[5].teilnahmeId, 1, danach);
		expect(f.status).toBe(404);
		const e = await aufstellung(mitglieder[5].konto, mitglieder[5].teilnahmeId, 1, danach);
		expect(e.status).toBe(200);
		for (const [t, r] of [
			[999999, 1],
			[mitglieder[0].teilnahmeId, 7],
			[mitglieder[0].teilnahmeId, 0]
		]) {
			expect((await aufstellung(mitglieder[0].konto, t, r)).status).toBe(404);
		}
		const roh = await getFantasyAufstellung(
			dp,
			ereignis({
				method: 'GET',
				konto: mitglieder[0].konto,
				params: { teilnahme: 'x', runde: '1' }
			})
		);
		expect(roh.status).toBe(404);
	});
});

// Punkte je Einzel und Doppel und «Spiel fehlt»: Team 1 hat einen Bericht, bei Team 2 fehlt er.
describe('Schnittstellen für TCO Fantasy: Aufstellung mit Einzel, Doppel und fehlendem Spiel', () => {
	const ST = 2027;
	const SPIELER = 921001;
	const VORHER = new Date('2027-05-07T10:00:00Z');
	const NACH = new Date('2027-05-20T10:00:00Z');
	let q: EigeneDatenbank;
	let dq: FantasyDienste;
	let konto: AngemeldetesKonto;
	let teilnahmeId: number;

	beforeAll(async () => {
		q = await legeEigeneDatenbankAn('fantasyspielfehlt');
		dq = { db: q.db, jetzt: () => NACH, an: true };
		for (const saison of [ST - 1, ST]) {
			await legeTeamAn(q.db, { saison, teamId: 1 });
			await legeTeamAn(q.db, { saison, teamId: 2 });
		}
		for (const t of [1, 2]) {
			await legeBegegnungAn(q.db, {
				saison: ST,
				teamId: t,
				begegnungId: 10 * t,
				runde: 1,
				datum: '2027-05-08'
			});
		}
		// Nur Team 1 hat einen Bericht: Einzelsieg 6:4 6:4 gegen N4 (Obergrenze 2,0: 28 * 2 = 56).
		await legeEinsatzAn(q.db, {
			saison: ST,
			teamId: 1,
			begegnungId: 10,
			stId: SPIELER,
			name: 'Spieler Eins',
			klassierung: 'R6',
			saetze: ['6:4', '6:4'],
			gegner: ['N4']
		});
		const st1 = (await ladeRunden(q.db, ST)).find((r) => r.nummer === 1)!.stichtag;
		const m = await legeMitgliedAn(q.db, { vorname: 'Vreni', nachname: 'Fehlt' });
		const [t] = await q.db
			.insert(fantasyTeilnahme)
			.values({ mitgliedId: m.mitgliedId, saison: ST, seit: VORHER })
			.returning({ id: fantasyTeilnahme.id });
		teilnahmeId = t.id;
		const [a] = await q.db
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: t.id, runde: 1, gespeichertAm: VORHER })
			.returning({ id: fantasyAufstellung.id });
		await q.db.insert(fantasyPlatz).values([
			{ aufstellungId: a.id, teamId: 1, prio1: SPIELER, prio2: SPIELER + 1, captain: false },
			{ aufstellungId: a.id, teamId: 2, prio1: SPIELER + 2, prio2: SPIELER + 3, captain: false }
		]);
		expect(st1.getTime()).toBeLessThan(NACH.getTime());
		const kennung = await erstelleSitzung(q.db, m.kontoId, VORHER);
		konto = (await pruefeSitzung(q.db, kennung, VORHER))!.konto;
		// Schlüssel legt sonst der stündliche Lauf an.
		await legeSchluesselAn(q.db);
		// Prios ohne Einsatz haben ihren Schlüssel aus einer früheren Wahl.
		await q.db
			.insert(fantasySpieler)
			.values([0, 1, 2, 3].map((k) => ({ stId: SPIELER + k })))
			.onConflictDoNothing();
	}, ZEIT_EIGENE_DB.timeout);
	afterAll(async () => {
		await q.abbauen();
	});

	const lade = async (dienste: FantasyDienste) => {
		const a = await getFantasyAufstellung(
			dienste,
			ereignis({
				method: 'GET',
				konto,
				params: { teilnahme: String(teilnahmeId), runde: '1' }
			})
		);
		return JSON.parse(await a.text());
	};

	test('Punkte je Einzel und Doppel (ohne Captain-Verdopplung), spielFehlt je Team', async () => {
		const j = await lade(dq);
		const eins = j.plaetze.find((p: { teamId: number }) => p.teamId === 1);
		const zwei = j.plaetze.find((p: { teamId: number }) => p.teamId === 2);
		expect(eins).toMatchObject({
			einzelPunkte: 56,
			doppelPunkte: null,
			punkte: 56,
			spielFehlt: false
		});
		expect(zwei).toMatchObject({
			einzelPunkte: null,
			doppelPunkte: null,
			punkte: 0,
			spielFehlt: true
		});
	});

	test('Vor dem Stichtag: keine Punkte je Art, kein spielFehlt', async () => {
		const j = await lade({ ...dq, jetzt: () => VORHER });
		for (const p of j.plaetze) {
			expect(p).toMatchObject({ einzelPunkte: null, doppelPunkte: null, spielFehlt: false });
		}
	});
});

// #111: Rechnung je Partie, Spiel je Team, Spalten mit Captain und Runden der Rundenwahl.
describe('#111: Aufstellung mit Rechnung', () => {
	const ST = 2027;
	const VOR_R1 = new Date('2027-05-07T10:00:00Z');
	const NACH_R1 = new Date('2027-05-15T10:00:00Z');
	const NACH_R2 = new Date('2027-05-25T10:00:00Z');
	const DANACH = new Date('2028-01-02T10:00:00Z');
	const LIGEN = ['3L Herren 1', '2L Damen', '35+ 1L Herren', '2L Herren 1'];
	let q: EigeneDatenbank;
	let dq: FantasyDienste;
	let frueh: { konto: AngemeldetesKonto; teilnahmeId: number };
	let spaet: { konto: AngemeldetesKonto; teilnahmeId: number };

	const neueTeilnahme = async (vorname: string, runde: number) => {
		const m = await legeMitgliedAn(q.db, { vorname, nachname: 'Rechnung' });
		const [t] = await q.db
			.insert(fantasyTeilnahme)
			.values({ mitgliedId: m.mitgliedId, saison: ST, seit: VOR_R1 })
			.returning({ id: fantasyTeilnahme.id });
		const [a] = await q.db
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: t.id, runde, gespeichertAm: VOR_R1 })
			.returning({ id: fantasyAufstellung.id });
		await q.db.insert(fantasyPlatz).values(
			[1, 2, 3, 4].map((teamId) => ({
				aufstellungId: a.id,
				teamId,
				prio1: 921000 + teamId * 2 - 1,
				prio2: 921000 + teamId * 2,
				captain: teamId === 1
			}))
		);
		const kennung = await erstelleSitzung(q.db, m.kontoId, VOR_R1);
		return {
			konto: (await pruefeSitzung(q.db, kennung, VOR_R1))!.konto,
			teilnahmeId: t.id
		};
	};

	beforeAll(async () => {
		q = await legeEigeneDatenbankAn('fantasyrechnung');
		dq = { db: q.db, jetzt: () => NACH_R2, an: true };
		for (const saison of [ST - 1, ST]) {
			for (const [i, liga] of LIGEN.entries()) {
				await legeTeamAn(q.db, { saison, teamId: i + 1, liga });
			}
		}
		for (const t of [1, 2, 3]) {
			await legeBegegnungAn(q.db, {
				saison: ST,
				teamId: t,
				begegnungId: 10 * t,
				runde: 1,
				datum: '2027-05-08'
			});
		}
		for (const t of [1, 2, 3, 4]) {
			await legeBegegnungAn(q.db, {
				saison: ST,
				teamId: t,
				begegnungId: 100 + t,
				runde: 2,
				datum: '2027-05-22'
			});
		}
		// Team 1: Einzel Prio 1 (6:4 6:4 gegen N4), Doppel Prio 2 mit Partner gegen R7/R8.
		await legeEinsatzAn(q.db, {
			saison: ST,
			teamId: 1,
			begegnungId: 10,
			stId: 921001,
			name: 'Muster Hans',
			klassierung: 'R6',
			saetze: ['6:4', '6:4'],
			gegner: ['N4']
		});
		await legeEinsatzAn(q.db, {
			saison: ST,
			teamId: 1,
			begegnungId: 10,
			stId: 921002,
			name: 'Beispiel Paul',
			klassierung: 'R7',
			art: 'doppel',
			gegner: ['R7', 'R8']
		});
		await legeEinsatzAn(q.db, {
			saison: ST,
			teamId: 1,
			begegnungId: 10,
			stId: 921009,
			name: 'Probe Max',
			klassierung: 'R8',
			art: 'doppel',
			nr: 2
		});
		// Team 2: Bericht vorhanden, aber nicht von den Prios.
		await legeEinsatzAn(q.db, {
			saison: ST,
			teamId: 2,
			begegnungId: 20,
			stId: 921010,
			name: 'Andere Person'
		});
		frueh = await neueTeilnahme('Frueh', 1);
		spaet = await neueTeilnahme('Spaet', 2);
		// Schlüssel legt sonst der stündliche Lauf an.
		await legeSchluesselAn(q.db);
		await q.db
			.insert(fantasySpieler)
			.values([1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ stId: 921000 + k })))
			.onConflictDoNothing();
	}, ZEIT_EIGENE_DB.timeout);
	afterAll(async () => {
		await q.abbauen();
	});

	const lade = async (
		wer: { konto: AngemeldetesKonto; teilnahmeId: number },
		runde: number,
		dienste = dq,
		von = wer
	) => {
		const a = await getFantasyAufstellung(
			dienste,
			ereignis({
				method: 'GET',
				konto: von.konto,
				params: { teilnahme: String(wer.teilnahmeId), runde: String(runde) }
			})
		);
		return { status: a.status, text: await a.text() };
	};
	const platz = (j: { plaetze: { teamId: number }[] }, teamId: number) =>
		j.plaetze.find((p) => p.teamId === teamId) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

	test('#111: Rechnung je Art mit Teilen, Partner und Gegnern; Spalten mit Captain', async () => {
		const j = JSON.parse((await lade(frueh, 1)).text);
		const p = platz(j, 1);
		expect(p.rechnung.einzel[0]).toEqual({
			position: 1,
			klassierung: 'R6',
			saetze: ['6:4', '6:4'],
			aufgabe: null,
			partner: null,
			gegner: ['N4'],
			games: 12,
			gewonneneSaetze: 2,
			sieg: true,
			wo: false,
			grund: 28,
			faktor: 2000,
			klassierungFehlt: false,
			halb: false,
			punkte: 56
		});
		expect(p.rechnung.doppel[0].partner).toEqual({ name: 'Probe Max', klassierung: 'R8' });
		expect(p.rechnung.doppel[0]).toMatchObject({
			halb: true,
			gegner: ['R7', 'R8'],
			punkte: p.doppelPunkte
		});
		const summe = (liste: { punkte: number }[]) => liste.reduce((s, x) => s + x.punkte, 0);
		expect(summe(p.rechnung.einzel)).toBeCloseTo(p.einzelPunkte, 5);
		expect(summe(p.rechnung.doppel)).toBeCloseTo(p.doppelPunkte, 5);
		expect(p.einzelSpalte).toBe(2 * p.einzelPunkte);
		expect(p.doppelSpalte).toBe(2 * p.doppelPunkte);
		expect(p).toMatchObject({ einzel: 1, doppel: 2, prio1Gespielt: true, prio2Gespielt: true });
	});

	test('#111: Spiel, spielfrei und Spiel fehlt je Team', async () => {
		const j = JSON.parse((await lade(frueh, 1)).text);
		expect(platz(j, 2)).toMatchObject({
			spiel: { datum: '2027-05-08', gegner: 'TC Gegner' },
			einzel: null,
			doppel: null,
			prio1Gespielt: false,
			prio2Gespielt: false,
			spielFehlt: false
		});
		expect(platz(j, 3).spielFehlt).toBe(true);
		expect(platz(j, 4).spiel).toBeNull();
	});

	test('#111: Plätze nach Punkten, Gleichstand in der Team-Reihenfolge', async () => {
		const nach = JSON.parse((await lade(frueh, 1)).text);
		expect(nach.plaetze.map((p: { teamId: number }) => p.teamId)).toEqual([1, 2, 3, 4]);
		const vor = JSON.parse((await lade(frueh, 1, { ...dq, jetzt: () => VOR_R1 })).text);
		expect(vor.plaetze.map((p: { teamId: number }) => p.teamId)).toEqual([2, 3, 4, 1]);
		expect(platz(vor, 1)).toMatchObject({
			einzelSpalte: null,
			doppelSpalte: null,
			rechnung: { einzel: [], doppel: [] }
		});
	});

	test('#111: Runden der Rundenwahl; Runde 2 übernommen', async () => {
		const r2 = JSON.parse((await lade(frueh, 2)).text);
		expect(r2).toMatchObject({ runden: [1, 2], herkunft: 'vorrunde', runde: 1 });
		const zwischen = JSON.parse((await lade(frueh, 1, { ...dq, jetzt: () => NACH_R1 })).text);
		expect(zwischen.runden).toEqual([1]);
	});

	test('#111: später Einstieg ohne Runde 1', async () => {
		const r2 = JSON.parse((await lade(spaet, 2)).text);
		expect(r2.runden).toEqual([2]);
	});

	test('#118: eigene Runde ohne Aufstellung: 200 mit keine; fremde bleibt 404 ohne Auskunft', async () => {
		const eigene = await lade(spaet, 1);
		expect([eigene.status, JSON.parse(eigene.text)]).toEqual([200, { keine: true, runde: 1 }]);
		// Fremd nach dem Stichtag, Rangliste voll, und fremd vor dem Stichtag: gleich wie unbekannt.
		const vor = { ...dq, jetzt: () => VOR_R1 };
		for (const dienste of [dq, vor]) {
			const f = await lade(spaet, 1, dienste, frueh);
			expect([f.status, JSON.parse(f.text)]).toEqual([404, { fehler: 'nicht-gefunden' }]);
		}
		// Eine unbekannte Runde bleibt auch für die eigene Teilnahme 404.
		expect((await lade(spaet, 7)).status).toBe(404);
	});

	test('#111: nach dem 1.1. eigene mit Runden, fremde 404', async () => {
		const danach = { ...dq, jetzt: () => DANACH };
		const eigene = await lade(frueh, 1, danach);
		expect(eigene.status).toBe(200);
		expect(JSON.parse(eigene.text).runden).toEqual([1, 2]);
		expect((await lade(frueh, 1, danach, spaet)).status).toBe(404);
	});

	test('#111: keine Personennummer in der Antwort', async () => {
		const a = await lade(frueh, 1);
		expect(a.text).not.toMatch(/92\d{4}/);
		const verboten = new Set(['stId', 'begegnungId', 'prio1Id', 'prio2Id']);
		const gang = (x: unknown): void => {
			if (Array.isArray(x)) return x.forEach(gang);
			if (x === null || typeof x !== 'object') return;
			for (const [k, v] of Object.entries(x)) {
				expect(verboten.has(k)).toBe(false);
				if ((k === 'prio1' || k === 'prio2') && typeof v === 'number') {
					throw new Error(`${k} als Zahl`);
				}
				gang(v);
			}
		};
		gang(JSON.parse(a.text));
	});
});

describe('Abfragen der Schnittstellen (#116)', () => {
	// Sechs Runden; mitten in der Saison, Runde 5 ist die offene.
	const MITTE = new Date('2027-07-20T10:00:00Z');
	let konto: AngemeldetesKonto;
	let teilnahmeId: number;

	beforeAll(async () => {
		for (let t = 1; t <= 2; t++) {
			for (let runde = 3; runde <= 6; runde++) {
				await legeBegegnungAn(e.db, {
					saison: S,
					teamId: t,
					begegnungId: 30 + runde,
					runde,
					datum: `2027-0${runde + 3}-12`
				});
			}
		}
		konto = await einloggen();
		[teilnahmeId] = await legeZaehlTeilnahmenAn(e.db, {
			saison: S,
			von: 1000,
			bis: 1001,
			seit: VOR,
			spieler: sp
		});
	});

	const schnittstellen = {
		getFantasy: (db: FantasyDienste['db']) =>
			getFantasy({ ...d, db, jetzt: () => MITTE }, get(konto)),
		getFantasySpieler: (db: FantasyDienste['db']) =>
			getFantasySpieler({ ...d, db, jetzt: () => MITTE }, get(konto)),
		getFantasyRangliste: (db: FantasyDienste['db']) =>
			getFantasyRangliste({ ...d, db, jetzt: () => MITTE }, get(konto)),
		getFantasyEinstieg: (db: FantasyDienste['db']) =>
			getFantasyEinstieg({ ...d, db, jetzt: () => MITTE }, get(konto)),
		getFantasyAufstellung: (db: FantasyDienste['db']) =>
			getFantasyAufstellung(
				{ ...d, db, jetzt: () => MITTE },
				ereignis({
					method: 'GET',
					konto,
					params: { teilnahme: String(teilnahmeId), runde: '4' }
				})
			)
	};

	test('Aufstellung der eigenen Teilnahme: Abfragen hängen nicht von den Runden ab', async () => {
		const eigenes = await einloggen();
		const [t] = await e.db
			.insert(fantasyTeilnahme)
			.values({ mitgliedId: eigenes.mitgliedId, saison: S, seit: VOR })
			.returning({ id: fantasyTeilnahme.id });
		const legeRundeAn = async (runde: number) => {
			const [a] = await e.db
				.insert(fantasyAufstellung)
				.values({ teilnahmeId: t.id, runde, gespeichertAm: VOR })
				.returning({ id: fantasyAufstellung.id });
			await e.db.insert(fantasyPlatz).values(
				[1, 2].map((team) => ({
					aufstellungId: a.id,
					teamId: team,
					prio1: sp(team, 1),
					prio2: sp(team, 2),
					captain: team === 1
				}))
			);
		};
		const offene = (await ladeRunden(e.db, S)).find((r) => r.nummer === 5)!;
		const messe = async () => {
			const z = zaehlendeDb(e.db);
			const a = await getFantasyEinstieg({ ...d, db: z.db, jetzt: () => MITTE }, get(eigenes));
			expect(a.status).toBe(200);
			const einstieg = z.anzahl();
			z.zuruecksetzen();
			expect(await ladeGueltigeAufstellung(z.db, t.id, offene)).not.toBeNull();
			return { einstieg, gueltige: z.anzahl() };
		};
		await legeRundeAn(1);
		const eine = await messe();
		for (let runde = 2; runde <= 6; runde++) await legeRundeAn(runde);
		const sechs = await messe();
		expect(sechs).toEqual(eine);
	});

	async function zaehleAlle(): Promise<Record<string, number>> {
		const anzahl: Record<string, number> = {};
		for (const [name, ruf] of Object.entries(schnittstellen)) {
			const z = zaehlendeDb(e.db);
			expect((await ruf(z.db)).status).toBe(200);
			anzahl[name] = z.anzahl();
		}
		return anzahl;
	}

	test('Abfragen hängen nicht von der Zahl der Teilnahmen ab', async () => {
		await legeZaehlTeilnahmenAn(e.db, { saison: S, von: 1001, bis: 1010, seit: VOR, spieler: sp });
		const bei10 = await zaehleAlle();
		await legeZaehlTeilnahmenAn(e.db, { saison: S, von: 1010, bis: 1100, seit: VOR, spieler: sp });
		const bei100 = await zaehleAlle();
		expect(bei100).toEqual(bei10);
	});
});

describe('#116: Lesen legt keine Spieler-Schlüssel an', () => {
	const MITTE = new Date('2027-07-20T10:00:00Z');
	const zaehle = async () => (await e.db.select().from(fantasySpieler)).length;

	test('GET legt keine Spieler-Schlüssel an; fehlende Schlüssel lassen Spieler weg', async () => {
		const konto = await einloggen();
		const [teilnahmeId] = await legeZaehlTeilnahmenAn(e.db, {
			saison: S,
			von: 2000,
			bis: 2001,
			seit: VOR,
			spieler: sp
		});
		await e.db.delete(fantasySpieler);
		try {
			const dm = { ...d, jetzt: () => MITTE };
			const a = await getFantasy(dm, get(konto));
			const b = await getFantasySpieler(dm, get(konto));
			const c = await getFantasyAufstellung(
				dm,
				ereignis({
					method: 'GET',
					konto,
					params: { teilnahme: String(teilnahmeId), runde: '4' }
				})
			);
			expect([a.status, b.status, c.status]).toEqual([200, 200, 200]);
			expect((await a.json()).teams).toEqual([]);
			expect((await b.json()).spieler).toEqual([]);
			expect((await c.json()).plaetze).toEqual([]);
			expect(await zaehle()).toBe(0);
		} finally {
			await legeSchluesselAn(e.db);
		}
		expect(await zaehle()).toBeGreaterThan(0);
	});
});
