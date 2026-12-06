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
import { erstelleSitzung, pruefeSitzung, type AngemeldetesKonto } from '../login/sitzung.ts';
import { ladeRunden } from './runde.ts';
import {
	FANTASY_SCHNITTSTELLEN,
	getFantasy,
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
		expect(Object.keys(FANTASY_SCHNITTSTELLEN)).toHaveLength(3);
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
