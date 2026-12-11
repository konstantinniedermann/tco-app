import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { eq } from 'drizzle-orm';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import type { EigeneDatenbank } from '../../../../tests/hilfen/eigene-datenbank.ts';
import {
	legeBegegnungAn,
	legeEinsatzAn,
	legeEntscheidAn,
	legeTeamAn
} from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { zaehlendeDb } from '../../../../tests/hilfen/zaehlen.ts';
import {
	fantasyAufstellung,
	fantasyPlatz,
	fantasySpieler,
	fantasyTeilnahme,
	fantasyVorgabe,
	icBegegnung,
	icBericht,
	icEntscheid,
	icPartie,
	icSpieler,
	icTeam,
	mitglied
} from '../db/schema.ts';
import {
	erfasseWiedereintritt,
	merkeZumLoeschenVor,
	nimmLoeschungZurueck
} from '../admin/mitgliedschaft.ts';
import { machMit, speichereAufstellung } from './aufstellung.ts';
import type { Platz } from './aufstellung.ts';
import { schreibeFest } from './festschreiben.ts';
import { ladeRunden } from './runde.ts';
import type { Runde } from './runde.ts';
import { ladeWertung, rangiere } from './wertung.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasywertung');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

const S = 2027;
const db = () => eigene.db;
const VOR = new Date('2027-04-01T10:00:00Z');
let r1: Runde;
let r2: Runde;
const sp = (t: number, k: number) => 910000 + t * 100 + k;
const nach = (r: Runde) => new Date(r.stichtag.getTime() + 1000);
const SIEG = ['6:0', '6:0'];
const NIEDERLAGE = ['4:6', '4:6'];

async function spielplan() {
	await db().delete(fantasyAufstellung);
	await db().delete(fantasyTeilnahme);
	await db().delete(fantasyVorgabe);
	await db().delete(icSpieler);
	await db().delete(icPartie);
	await db().delete(icBericht);
	await db().delete(icEntscheid);
	await db().delete(icBegegnung);
	await db().delete(icTeam);
	await db().delete(fantasySpieler);
	for (let t = 1; t <= 2; t++) {
		await legeTeamAn(db(), { saison: S - 1, teamId: t });
		await legeTeamAn(db(), { saison: S, teamId: t });
		await legeBegegnungAn(db(), {
			saison: S - 1,
			teamId: t,
			begegnungId: 1,
			runde: 1,
			datum: '2026-05-02'
		});
		for (let k = 1; k <= 3; k++) {
			await legeEinsatzAn(db(), {
				saison: S - 1,
				teamId: t,
				begegnungId: 1,
				stId: sp(t, k),
				position: k
			});
		}
		for (const [runde, datum] of [
			[1, '2027-05-08'],
			[2, '2027-05-15']
		] as const) {
			await legeBegegnungAn(db(), { saison: S, teamId: t, begegnungId: 10 + runde, runde, datum });
		}
	}
	const runden = await ladeRunden(db(), S);
	r1 = runden.find((r) => r.nummer === 1)!;
	r2 = runden.find((r) => r.nummer === 2)!;
}

// Ein Einsatz in der Begegnung 10 + Runde des Teams.
const einsatz = (
	t: number,
	k: number,
	runde: number,
	saetze: string[],
	extra: { art?: 'einzel' | 'doppel'; position?: number } = {}
) =>
	legeEinsatzAn(db(), {
		saison: S,
		teamId: t,
		begegnungId: 10 + runde,
		stId: sp(t, k),
		saetze,
		position: extra.position ?? k,
		art: extra.art
	});

// Teilnahme mit Aufstellung für Runde 1: je Team Prio 1 = `k1`, Captain im Team 1.
async function dabei(nachname: string, k1: number, mitAufstellung = true) {
	const { mitgliedId } = await legeMitgliedAn(db(), { vorname: 'Vera', nachname });
	expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
	if (mitAufstellung) {
		const plaetze: Platz[] = [1, 2].map((t) => ({
			teamId: t,
			prio1: sp(t, k1),
			prio2: sp(t, 3),
			captain: t === 1
		}));
		expect(await speichereAufstellung(db(), mitgliedId, plaetze, VOR)).toBe('ok');
	}
	return mitgliedId;
}

beforeEach(async () => {
	await spielplan();
});

describe('rangiere', () => {
	const z = (nachname: string, zehntel: number, captainZehntel = 0) => ({
		nachname,
		vorname: 'V',
		zehntel,
		captainZehntel
	});

	test('Gleichstand: mehr Captain-Punkte vorne', () => {
		const r = rangiere([z('A', 100, 10), z('B', 100, 30), z('C', 200)]);
		expect(r.map((x) => [x.nachname, x.rang])).toEqual([
			['C', 1],
			['B', 2],
			['A', 3]
		]);
	});

	test('ganz gleich: geteilter Rang, danach Nachname und Vorname', () => {
		const r = rangiere([z('D', 50), z('C', 100, 5), z('B', 100, 5), z('A', 200)]);
		expect(r.map((x) => [x.nachname, x.rang])).toEqual([
			['A', 1],
			['B', 2],
			['C', 2],
			['D', 4]
		]);
	});
});

describe('ladeWertung', () => {
	test('Rangliste der Runde absteigend, Gesamt mit allen Teilnahmen; ohne Aufstellung nur im Gesamt', async () => {
		await dabei('Beta', 2);
		await dabei('Alpha', 1);
		await dabei('Gamma', 1, false);
		await einsatz(1, 1, 1, SIEG);
		await einsatz(1, 2, 1, NIEDERLAGE);
		await einsatz(2, 1, 1, SIEG);
		await einsatz(2, 2, 1, NIEDERLAGE);

		const w = await ladeWertung(db(), S, nach(r1));
		expect(w.runden.map((r) => r.nummer)).toEqual([1]);
		const rl = w.runden[0].rangliste;
		expect(rl.map((x) => x.nachname)).toEqual(['Alpha', 'Beta']);
		expect(rl[0].zehntel).toBeGreaterThan(rl[1].zehntel);
		expect(rl.map((x) => x.rang)).toEqual([1, 2]);
		expect(w.gesamt.map((x) => [x.nachname, x.rang])).toEqual([
			['Alpha', 1],
			['Beta', 2],
			['Gamma', 3]
		]);
		expect(w.gesamt[2].zehntel).toBe(0);
		expect(w.gesamt[0].zehntel).toBe(rl[0].zehntel);
		expect(w.gesamt[0].captainZehntel).toBe(rl[0].captainZehntel);
		expect(w.einsaetze.every((e) => e.runde === 1)).toBe(true);
	});

	test('eine Runde vor ihrem Stichtag fehlt', async () => {
		await dabei('Alpha', 1);
		const w = await ladeWertung(db(), S, new Date(r1.stichtag.getTime() - 1));
		expect(w.runden).toEqual([]);
		expect(w.gesamt.map((x) => x.zehntel)).toEqual([0]);
	});

	test('fehlender Bericht: nicht fertig; nachgetragen ändern sich die Punkte', async () => {
		await dabei('Alpha', 1);
		await einsatz(1, 1, 1, SIEG);
		let w = await ladeWertung(db(), S, nach(r1));
		expect(w.runden[0].fertig).toBe(false);
		expect(w.runden[0].fehlend).toBe(1);
		const vorher = w.runden[0].rangliste[0].zehntel;

		await einsatz(2, 1, 1, SIEG);
		w = await ladeWertung(db(), S, nach(r1));
		expect(w.runden[0].fertig).toBe(true);
		expect(w.runden[0].fehlend).toBe(0);
		expect(w.runden[0].rangliste[0].zehntel).toBeGreaterThan(vorher);
	});

	test('spätes Auf-/Abstiegsspiel ohne Bericht macht die Runde wieder unfertig', async () => {
		await einsatz(1, 1, 2, SIEG);
		await einsatz(2, 1, 2, SIEG);
		let w = await ladeWertung(db(), S, nach(r2));
		expect(w.runden.find((r) => r.nummer === 2)?.fertig).toBe(true);

		await legeEntscheidAn(db(), {
			saison: S,
			teamId: 1,
			begegnungId: 30,
			runde: 2,
			datum: '2027-05-16'
		});
		w = await ladeWertung(db(), S, nach(r2));
		const r = w.runden.find((x) => x.nummer === 2)!;
		expect(r.fertig).toBe(false);
		expect(r.fehlend).toBe(1);
	});

	test('Spielerin und Spieler der Runde getrennt, über alle Teams, Gleichstand liefert beide', async () => {
		await db().update(icTeam).set({ liga: 'NLC Damen' }).where(eq(icTeam.teamId, 2));
		await einsatz(1, 1, 1, SIEG);
		await einsatz(1, 1, 1, SIEG, { art: 'doppel', position: 5 });
		await einsatz(1, 2, 1, SIEG);
		await einsatz(2, 1, 1, SIEG);
		await einsatz(2, 2, 1, SIEG);
		await einsatz(2, 3, 1, NIEDERLAGE);

		const w = await ladeWertung(db(), S, nach(r1));
		const r = w.runden[0];
		expect(r.spielerDerRunde).toEqual([sp(1, 1)]);
		expect([...r.spielerinDerRunde].sort()).toEqual([sp(2, 1), sp(2, 2)]);
	});

	test('Austritt nach dem Festschreiben ändert die Rangliste von Runde 2 nicht', async () => {
		const mitgliedId = await dabei('Alpha', 1);
		await dabei('Beta', 2);
		await einsatz(1, 1, 2, SIEG);
		await einsatz(2, 1, 2, SIEG);
		await einsatz(1, 2, 2, SIEG);
		await schreibeFest(db(), nach(r2));
		const vorher = await ladeWertung(db(), S, nach(r2));
		const rl2 = vorher.runden.find((r) => r.nummer === 2)!.rangliste;
		expect(rl2.map((x) => x.nachname).sort()).toEqual(['Alpha', 'Beta']);

		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: nach(r2) })
			.where(eq(mitglied.id, mitgliedId));
		const nachher = await ladeWertung(db(), S, nach(r2));
		expect(nachher.runden.find((r) => r.nummer === 2)!.rangliste).toEqual(rl2);
		expect(nachher.gesamt).toEqual(vorher.gesamt);
	});

	test('Löschung nach dem Festschreiben: Runde 2 und Gesamt bleiben gleich', async () => {
		const mitgliedId = await dabei('Alpha', 1);
		await dabei('Beta', 2);
		await einsatz(1, 1, 2, SIEG);
		await einsatz(2, 1, 2, SIEG);
		await einsatz(1, 2, 2, SIEG);
		await schreibeFest(db(), nach(r2));
		const vorher = await ladeWertung(db(), S, nach(r2));
		const rl2 = vorher.runden.find((r) => r.nummer === 2)!.rangliste;
		expect(rl2.map((x) => x.nachname).sort()).toEqual(['Alpha', 'Beta']);

		await db().update(mitglied).set({ status: 'geloescht' }).where(eq(mitglied.id, mitgliedId));
		const nachher = await ladeWertung(db(), S, nach(r2));
		expect(nachher.runden.find((r) => r.nummer === 2)!.rangliste).toEqual(rl2);
		expect(nachher.gesamt).toEqual(vorher.gesamt);
	});

	test('Gegenprobe: ohne Festschreiben verliert eine Löschung die Zeile in Runde 2', async () => {
		const mitgliedId = await dabei('Alpha', 1);
		await dabei('Beta', 2);
		await einsatz(1, 1, 2, SIEG);
		await einsatz(2, 1, 2, SIEG);
		await einsatz(1, 2, 2, SIEG);
		await db().update(mitglied).set({ status: 'geloescht' }).where(eq(mitglied.id, mitgliedId));
		const w = await ladeWertung(db(), S, nach(r2));
		expect(w.runden.find((r) => r.nummer === 2)!.rangliste.map((x) => x.nachname)).toEqual([
			'Beta'
		]);
	});
});

describe('Lücke nach Austritt oder Vormerkung (Entscheid 1)', () => {
	let r3: Runde;
	let r5: Runde;
	let urheber: { art: 'admin'; mitgliedId: number };

	beforeEach(async () => {
		for (let t = 1; t <= 2; t++) {
			for (const [runde, datum] of [
				[3, '2027-05-22'],
				[4, '2027-05-29'],
				[5, '2027-06-05']
			] as const) {
				await legeBegegnungAn(db(), {
					saison: S,
					teamId: t,
					begegnungId: 10 + runde,
					runde,
					datum
				});
			}
		}
		const runden = await ladeRunden(db(), S);
		r3 = runden.find((r) => r.nummer === 3)!;
		r5 = runden.find((r) => r.nummer === 5)!;
		const { mitgliedId } = await legeMitgliedAn(db(), { vorname: 'Ada', nachname: 'Admin' });
		urheber = { art: 'admin', mitgliedId };
		for (const runde of [1, 2, 3]) {
			await einsatz(1, 1, runde, SIEG);
			await einsatz(2, 1, runde, SIEG);
		}
	});

	const namen = (w: Awaited<ReturnType<typeof ladeWertung>>, runde: number) =>
		w.runden.find((r) => r.nummer === runde)!.rangliste.map((x) => x.nachname);

	test('Wiedereintritt: die Lücke bleibt ohne Punkte, Runden vor dem Austritt behalten ihre', async () => {
		const alpha = await dabei('Alpha', 1);
		await dabei('Beta', 1);
		await schreibeFest(db(), nach(r1));
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date(r1.stichtag.getTime() + 1000) })
			.where(eq(mitglied.id, alpha));
		await schreibeFest(db(), nach(r2));
		await schreibeFest(db(), nach(r3));
		expect(await erfasseWiedereintritt(db(), urheber, alpha, nach(r3))).toBe('ok');

		const w = await ladeWertung(db(), S, nach(r3));
		expect(namen(w, 1).sort()).toEqual(['Alpha', 'Beta']);
		expect(namen(w, 2)).toEqual(['Beta']);
		expect(namen(w, 3)).toEqual(['Beta']);
		const punkteR1 = w.runden
			.find((r) => r.nummer === 1)!
			.rangliste.find((x) => x.nachname === 'Alpha')!;
		const gesamt = w.gesamt.find((x) => x.nachname === 'Alpha')!;
		expect(punkteR1.zehntel).toBeGreaterThan(0);
		expect(gesamt.zehntel).toBe(punkteR1.zehntel);
	});

	test('Vormerkung und Zurücknahme: dieselbe Lücke', async () => {
		const alpha = await dabei('Alpha', 1);
		await dabei('Beta', 1);
		await schreibeFest(db(), nach(r1));
		const vormerkung = new Date(r1.stichtag.getTime() + 1000);
		expect(await merkeZumLoeschenVor(db(), urheber, alpha, vormerkung)).toMatchObject({
			ergebnis: 'ok'
		});
		await schreibeFest(db(), nach(r2));
		await schreibeFest(db(), nach(r3));
		expect(await nimmLoeschungZurueck(db(), urheber, alpha, nach(r3))).toBe('ok');

		const w = await ladeWertung(db(), S, nach(r3));
		expect(namen(w, 1).sort()).toEqual(['Alpha', 'Beta']);
		expect(namen(w, 2)).toEqual(['Beta']);
		expect(namen(w, 3)).toEqual(['Beta']);
		const punkteR1 = w.runden
			.find((r) => r.nummer === 1)!
			.rangliste.find((x) => x.nachname === 'Alpha')!;
		expect(w.gesamt.find((x) => x.nachname === 'Alpha')!.zehntel).toBe(punkteR1.zehntel);
	});

	test('nach dem Wiedereintritt zählt die neue eigene Aufstellung wieder, die Folgerunde übernimmt sie', async () => {
		const alpha = await dabei('Alpha', 1);
		await schreibeFest(db(), nach(r1));
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date(r1.stichtag.getTime() + 1000) })
			.where(eq(mitglied.id, alpha));
		await schreibeFest(db(), nach(r3));
		expect(await erfasseWiedereintritt(db(), urheber, alpha, nach(r3))).toBe('ok');
		const neu: Platz[] = [1, 2].map((t) => ({
			teamId: t,
			prio1: sp(t, 2),
			prio2: sp(t, 3),
			captain: t === 1
		}));
		expect(await speichereAufstellung(db(), alpha, neu, nach(r3))).toBe('ok');
		await schreibeFest(db(), nach(r5));

		const zeilen = await db()
			.select({
				runde: fantasyAufstellung.runde,
				uebernommenAus: fantasyAufstellung.uebernommenAus
			})
			.from(fantasyAufstellung)
			.innerJoin(fantasyTeilnahme, eq(fantasyTeilnahme.id, fantasyAufstellung.teilnahmeId))
			.where(eq(fantasyTeilnahme.mitgliedId, alpha))
			.orderBy(fantasyAufstellung.runde);
		expect(zeilen).toEqual([
			{ runde: 1, uebernommenAus: null },
			{ runde: 2, uebernommenAus: null },
			{ runde: 3, uebernommenAus: null },
			{ runde: 4, uebernommenAus: null },
			{ runde: 5, uebernommenAus: 4 }
		]);
	});
});

describe('Abfragen der Wertung', () => {
	// Fügt Teilnahmen mit je eigener Aufstellung in R1 und R4 hinzu; die übrigen Runden fallen zurück.
	async function fuegeTeilnahmenHinzu(von: number, bis: number) {
		const mitglieder = await db()
			.insert(mitglied)
			.values(
				Array.from({ length: bis - von }, (_, i) => ({
					vorname: 'Vera',
					nachname: `Zaehl${von + i}`,
					strasse: 'Erfundenweg 1',
					plz: '4600',
					ort: 'Olten',
					email: `zaehl-${von + i}@example.org`
				}))
			)
			.returning({ id: mitglied.id });
		const teilnahmen = await db()
			.insert(fantasyTeilnahme)
			.values(mitglieder.map((m) => ({ mitgliedId: m.id, saison: S, seit: VOR })))
			.returning({ id: fantasyTeilnahme.id });
		const aufstellungen = await db()
			.insert(fantasyAufstellung)
			.values(
				teilnahmen.flatMap((t) =>
					[1, 4].map((runde) => ({ teilnahmeId: t.id, runde, gespeichertAm: VOR }))
				)
			)
			.returning({ id: fantasyAufstellung.id });
		await db()
			.insert(fantasyPlatz)
			.values(
				aufstellungen.flatMap((a) =>
					[1, 2].map((t) => ({
						aufstellungId: a.id,
						teamId: t,
						prio1: sp(t, 1),
						prio2: sp(t, 2),
						captain: t === 1
					}))
				)
			);
	}

	async function zaehleWertung(): Promise<{ anzahl: number; ms: number }> {
		const z = zaehlendeDb(db());
		const start = performance.now();
		const w = await ladeWertung(z.db, S, new Date('2099-01-01T00:00:00Z'));
		const ms = Math.round(performance.now() - start);
		expect(w.runden).toHaveLength(6);
		return { anzahl: z.anzahl(), ms };
	}

	test('Abfragen der Wertung hängen nicht von Teilnehmenden ab', async () => {
		for (let t = 1; t <= 2; t++) {
			for (let runde = 3; runde <= 6; runde++) {
				await legeBegegnungAn(db(), {
					saison: S,
					teamId: t,
					begegnungId: 10 + runde,
					runde,
					datum: `2027-0${runde + 3}-15`
				});
			}
		}
		await fuegeTeilnahmenHinzu(0, 10);
		const bei10 = await zaehleWertung();
		await fuegeTeilnahmenHinzu(10, 100);
		const bei100 = await zaehleWertung();
		console.info(
			`Wertung, 6 Runden: 10 Teilnahmen ${bei10.anzahl} Abfragen in ${bei10.ms} ms; ` +
				`100 Teilnahmen ${bei100.anzahl} Abfragen in ${bei100.ms} ms`
		);
		expect(bei100.anzahl).toBe(bei10.anzahl);
		expect(bei100.anzahl).toBeLessThanOrEqual(12);
	});
});
