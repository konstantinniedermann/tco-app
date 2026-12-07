import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { ereignis } from '../../../../tests/hilfen/anfrage.ts';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB,
	type EigeneDatenbank
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeEinsatzAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { fantasyAufstellung, fantasyPlatz, fantasyTeilnahme } from '../db/schema.ts';
import { erstelleSitzung, pruefeSitzung, type AngemeldetesKonto } from '../login/sitzung.ts';
import { ladeRunden } from './runde.ts';
import {
	FANTASY_SCHNITTSTELLEN,
	getFantasy,
	getFantasyAufstellung,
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

describe('Schnittstellen für TCO Fantasy (Mitglied)', () => {
	test('aus: alle drei 404, auch mit Sitzung', async () => {
		const konto = await einloggen();
		const aus = { ...d, an: false };
		for (const a of [
			await getFantasy(aus, get(konto)),
			await postFantasyTeilnahme(aus, post(konto, {})),
			await postFantasyAufstellung(aus, post(konto, { plaetze: [] }))
		]) {
			expect([a.status, await a.json()]).toEqual([404, { fehler: 'nicht-gefunden' }]);
		}
		expect(Object.keys(FANTASY_SCHNITTSTELLEN)).toHaveLength(6);
		for (const a of [
			await getFantasyRangliste(aus, get(konto)),
			await getFantasySpieler(aus, get(konto)),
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
			'schluessel'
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
		const erwartet = { herkunft: 'eigene', runde: 1, plaetze };
		expect(JSON.parse(text)).toEqual(erwartet);
		expect(text).not.toMatch(/9\d{5}/);

		const danach = await lade(konto);
		expect(danach.json.aufstellung).toEqual(erwartet);
		expect(JSON.stringify(danach.json)).not.toMatch(/9\d{5}/);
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
		const plaetze = sechsPlaetze((await lade(konto)).json.teams);
		expect((await postFantasyAufstellung(d, post(konto, { plaetze }))).status).toBe(200);

		zeit = new Date(stichtag1.getTime() + 1000);
		try {
			const j = (await lade(konto)).json;
			expect(j.runde.nummer).toBe(2);
			expect(j.teams).toHaveLength(4);
			expect(j.aufstellung).toEqual({ herkunft: 'vorrunde', runde: 1, plaetze });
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
				saetze: k === 12 ? ['4:6', '4:6'] : ['6:4', '6:4'],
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
		// Spieler 1: Sieg gegen N4 (Stufe 10 gegen R6 = 4): 28 * 1,9 = 53,2; als Captain doppelt.
		const erster = j.gesamt[0];
		expect(erster).toMatchObject({
			rang: 1,
			name: 'Vreni Rang01',
			eigene: true,
			punkte: 106.4,
			captainPunkte: 53.2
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
			runden: [{ nummer: 1, klassierung: 'R6', einzel: 32.2, doppel: null, punkte: 32.2 }]
		});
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
		expect(j).toMatchObject({ herkunft: 'eigene', runde: 1, punkte: 64.4 });
		expect(j.plaetze).toEqual([
			{
				teamId: 1,
				teamName: 'TC Olten 1',
				captain: true,
				prio1: { schluessel: expect.any(Number), name: 'Spieler F' },
				prio2: { schluessel: expect.any(Number), name: 'Rest Reserve' },
				einzel: 1,
				doppel: null,
				punkte: 64.4
			}
		]);
		expect(nach.text).not.toMatch(/9\d{5}/);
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
