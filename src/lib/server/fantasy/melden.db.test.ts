import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB,
	type EigeneDatenbank
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeEinsatzAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { zaehlendeDb } from '../../../../tests/hilfen/zaehlen.ts';
import {
	fantasyAufstellung,
	fantasyGemeldet,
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
	konto,
	mitglied,
	pushAbo
} from '../db/schema.ts';
import { erstelleSitzung, pruefeSitzung } from '../login/sitzung.ts';
import { machMit, speichereAufstellung, type Platz } from './aufstellung.ts';
import { meldeFantasy, meldeResultat, type FantasyMeldeDienste } from './melden.ts';
import { ladeRunden, type Runde } from './runde.ts';
import { legeSchluesselAn } from './spieler.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasymelden');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

const S = 2027;
const db = () => eigene.db;
const VOR = new Date('2027-04-01T10:00:00Z');
const TAG = 24 * 60 * 60 * 1000;
const ADRESSE = 'https://mytco.example/';
const SIEG = ['6:0', '6:0'];
const sp = (t: number, k: number) => 910000 + t * 100 + k;
const nach = (r: Runde) => new Date(r.stichtag.getTime() + 1000);
let r1: Runde;
let r2: Runde;
let r3: Runde;

type Nutzlast = { titel: string; text: string; link: string };
let gesendet: { endpunkt: string; nutzlast: Nutzlast }[];
let ungueltig: Set<string>;

const dienste = (jetzt: Date, o: Partial<FantasyMeldeDienste> = {}): FantasyMeldeDienste => ({
	db: db(),
	push: async (abo, nutzlast) => {
		gesendet.push({ endpunkt: abo.endpunkt, nutzlast: JSON.parse(nutzlast) });
		return ungueltig.has(abo.endpunkt) ? 'ungueltig' : 'ok';
	},
	adresse: ADRESSE,
	jetzt: () => jetzt,
	...o
});

// Spielplan wie in wertung.db.test.ts: zwei Teams, Spieler aus der Vorsaison, Runden 1–3.
async function spielplan() {
	await db().delete(fantasyGemeldet);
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
			[2, '2027-05-15'],
			[3, '2027-05-22']
		] as const) {
			await legeBegegnungAn(db(), { saison: S, teamId: t, begegnungId: 10 + runde, runde, datum });
		}
	}
	// Schlüssel legt sonst der stündliche Lauf an.
	await legeSchluesselAn(db());
	const runden = await ladeRunden(db(), S);
	[r1, r2, r3] = [1, 2, 3].map((n) => runden.find((r) => r.nummer === n)!);
}

// Spielbericht der Begegnung des Teams in der Runde: Spieler k gewinnt.
const bericht = (t: number, runde: number, k = 1) =>
	legeEinsatzAn(db(), {
		saison: S,
		teamId: t,
		begegnungId: 10 + runde,
		stId: sp(t, k),
		saetze: SIEG,
		position: k
	});

// Ein Push-Abo (Gerät) des Kontos.
async function abo(kontoId: number): Promise<string> {
	const endpunkt = `https://push.example/${randomUUID()}`;
	const kennung = await erstelleSitzung(db(), kontoId, VOR);
	const k = (await pruefeSitzung(db(), kennung, VOR))!.konto;
	await db().insert(pushAbo).values({
		endpunkt,
		sitzungHash: k.sitzungHash,
		kontoId,
		p256dh: 'p',
		auth: 'a',
		eingerichtetAm: VOR
	});
	return endpunkt;
}

// Teilnahme (Thema an) mit Aufstellung für Runde 1: je Team Prio 1 = Spieler k1, Captain im Team 1.
async function dabei(nachname: string, k1: number, o: { aufstellung?: boolean } = {}) {
	const m = await legeMitgliedAn(db(), { vorname: 'Vera', nachname });
	expect(await machMit(db(), m.mitgliedId, VOR)).toBe('ok');
	if (o.aufstellung ?? true) {
		const plaetze: Platz[] = [1, 2].map((t) => ({
			teamId: t,
			prio1: sp(t, k1),
			prio2: sp(t, 3),
			captain: t === 1
		}));
		expect(await speichereAufstellung(db(), m.mitgliedId, plaetze, VOR)).toBe('ok');
	}
	const endpunkt = await abo(m.kontoId);
	return { ...m, endpunkt };
}

const texte = () => gesendet.map((g) => g.nutzlast.text).sort();

beforeEach(async () => {
	gesendet = [];
	ungueltig = new Set();
	await spielplan();
});

describe('FR-64: Rundenresultat (#108)', () => {
	test('fertige Runde: ein Push je Konto mit eigenen Punkten und eigenem Rang', async () => {
		const alpha = await dabei('Alpha', 1);
		const beta = await dabei('Beta', 2);
		await bericht(1, 1);
		await bericht(2, 1);
		await meldeFantasy(dienste(nach(r1)));

		expect(gesendet).toHaveLength(2);
		const an = (e: string) => gesendet.find((g) => g.endpunkt === e)!.nutzlast;
		expect(an(alpha.endpunkt).titel).toBe('TCO Fantasy');
		expect(an(alpha.endpunkt).link).toBe('https://mytco.example/fantasy');
		expect(an(alpha.endpunkt).text).toMatch(/^Runde 1: [1-9]\d*\.\d Punkte, Rang 1$/);
		expect(an(beta.endpunkt).text).toBe('Runde 1: 0.0 Punkte, Rang 2');
		for (const g of gesendet) {
			expect(g.nutzlast.text).not.toMatch(/Alpha|Beta|Vera/);
		}
	});

	test('zweiter Lauf: kein zweiter Push', async () => {
		await dabei('Alpha', 1);
		await bericht(1, 1);
		await bericht(2, 1);
		await meldeFantasy(dienste(nach(r1)));
		await meldeFantasy(dienste(new Date(r1.stichtag.getTime() + 2 * TAG)));
		expect(gesendet).toHaveLength(1);
	});

	test('nicht fertig: nichts, auch nach dem Stichtag der nächsten Runde; sobald fertig: ein Push', async () => {
		await dabei('Alpha', 1);
		await bericht(1, 1);
		await meldeFantasy(dienste(nach(r1)));
		await meldeFantasy(dienste(nach(r2)));
		expect(gesendet).toEqual([]);

		await bericht(2, 1);
		await meldeFantasy(dienste(nach(r2)));
		expect(texte()).toEqual([expect.stringMatching(/^Runde 1: /)]);
		expect(texte()[0]).not.toContain('vorläufig');
	});

	test('Frische: genau 21 Tage nach dem Stichtag noch, danach nicht mehr', async () => {
		await dabei('Alpha', 1);
		await bericht(1, 1);
		await bericht(2, 1);
		await meldeFantasy(dienste(new Date(r1.stichtag.getTime() + 21 * TAG + 1)));
		expect(gesendet).toEqual([]);
		await meldeFantasy(dienste(new Date(r1.stichtag.getTime() + 21 * TAG)));
		expect(texte()).toEqual([expect.stringMatching(/^Runde 1: /)]);
	});

	test('zwei Runden zugleich fertig: nur die neueste, die ältere gilt als gemeldet', async () => {
		await dabei('Alpha', 1);
		for (const t of [1, 2]) {
			await bericht(t, 1);
			await bericht(t, 2);
		}
		await meldeFantasy(dienste(nach(r2)));
		expect(texte()).toEqual([expect.stringMatching(/^Runde 2: /)]);

		await meldeFantasy(dienste(nach(r3)));
		expect(gesendet).toHaveLength(1);
		const gemeldet = await db().select().from(fantasyGemeldet);
		expect(gemeldet.map((g) => [g.runde, g.art]).sort()).toEqual([
			[1, 'resultat'],
			[2, 'resultat']
		]);
	});

	test('ältere Runde wird erst nach der neueren fertig: kein Push mehr für die ältere', async () => {
		await dabei('Alpha', 1);
		await bericht(1, 1);
		await bericht(1, 2);
		await bericht(2, 2);
		await meldeFantasy(dienste(nach(r2)));
		expect(texte()).toEqual([expect.stringMatching(/^Runde 2: /)]);

		await bericht(2, 1);
		await meldeFantasy(dienste(new Date(r2.stichtag.getTime() + TAG)));
		expect(gesendet).toHaveLength(1);
		const gemeldet = await db().select().from(fantasyGemeldet);
		expect(gemeldet.map((g) => g.runde).sort()).toEqual([1, 2]);
	});

	test('kein Push ohne Thema, nach Austritt, mit gesperrtem Konto oder ohne Konto', async () => {
		const normal = await dabei('Normal', 1);
		const ohneThema = await dabei('OhneThema', 1);
		await db().update(konto).set({ themaFantasy: false }).where(eq(konto.id, ohneThema.kontoId));
		const ausgetreten = await dabei('Ausgetreten', 1);
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: VOR })
			.where(eq(mitglied.id, ausgetreten.mitgliedId));
		const gesperrt = await dabei('Gesperrt', 1);
		await db().update(konto).set({ gesperrt: true }).where(eq(konto.id, gesperrt.kontoId));
		const ohneKonto = await dabei('OhneKonto', 1);
		await db().delete(konto).where(eq(konto.id, ohneKonto.kontoId));
		await bericht(1, 1);
		await bericht(2, 1);

		await meldeFantasy(dienste(nach(r1)));
		expect(gesendet.map((g) => g.endpunkt)).toEqual([normal.endpunkt]);
	});

	test('zwei Geräte: beide bekommen den Push', async () => {
		const alpha = await dabei('Alpha', 1);
		const zweites = await abo(alpha.kontoId);
		await bericht(1, 1);
		await bericht(2, 1);
		await meldeFantasy(dienste(nach(r1)));
		expect(gesendet.map((g) => g.endpunkt).sort()).toEqual([alpha.endpunkt, zweites].sort());
	});

	test('ungültiges Abo wird gelöscht, die anderen bekommen den Push trotzdem', async () => {
		const alpha = await dabei('Alpha', 1);
		const beta = await dabei('Beta', 2);
		ungueltig.add(alpha.endpunkt);
		await bericht(1, 1);
		await bericht(2, 1);
		await meldeFantasy(dienste(nach(r1)));
		expect(gesendet.map((g) => g.endpunkt)).toContain(beta.endpunkt);
		const rest = await db()
			.select({ endpunkt: pushAbo.endpunkt })
			.from(pushAbo)
			.where(eq(pushAbo.endpunkt, alpha.endpunkt));
		expect(rest).toEqual([]);
	});

	test('ohne Push-Versender: eingetragen, nichts gesendet, auch später nicht', async () => {
		await dabei('Alpha', 1);
		await bericht(1, 1);
		await bericht(2, 1);
		await meldeFantasy(dienste(nach(r1), { push: null }));
		expect(await db().select().from(fantasyGemeldet)).toHaveLength(1);
		await meldeFantasy(dienste(nach(r1)));
		expect(gesendet).toEqual([]);
	});
});

describe('Abfragen des Resultats (#116)', () => {
	test('ohne Runde in den letzten 21 Tagen liest meldeResultat die Wertung nicht', async () => {
		await dabei('Alpha', 1);
		await bericht(1, 1);
		await bericht(2, 1);
		const z = zaehlendeDb(db());
		// 22 Tage nach dem Stichtag der letzten Runde (r3).
		const spaet = new Date(r3.stichtag.getTime() + 22 * TAG);
		expect(await meldeResultat({ ...dienste(spaet), db: z.db }, S)).toBeNull();
		expect(z.anzahl()).toBeLessThanOrEqual(3);
		expect(gesendet).toEqual([]);
	});
});

describe('FR-64: Erinnerung am Vortag des Stichtags (#108)', () => {
	// Runde 1 spielt am Samstag 2027-05-08: Stichtag Fr 07.05., 24 Uhr; Erinnerung Do 06.05., 18 Uhr
	// Sommerzeit = 16:00 UTC.
	test('Vortag 17:59: nichts; ab 18:00 die Erinnerung mit dem Tag des Stichtags', async () => {
		const ohne = await dabei('Ohne', 1, { aufstellung: false });
		await meldeFantasy(dienste(new Date('2027-05-06T15:59:00Z')));
		expect(gesendet).toEqual([]);
		await meldeFantasy(dienste(new Date('2027-05-06T16:00:00Z')));
		expect(gesendet).toEqual([
			{
				endpunkt: ohne.endpunkt,
				nutzlast: {
					titel: 'TCO Fantasy',
					text: 'Runde 1: Aufstellung bis Fr 07.05., 24 Uhr',
					link: 'https://mytco.example/fantasy'
				}
			}
		]);
	});

	test('Winterzeit: Spieltag 2027-03-27, Erinnerung ab Do 25.03. 18:00 = 17:00 UTC', async () => {
		await db().update(icBegegnung).set({ datum: '2027-03-27' }).where(eq(icBegegnung.runde, 1));
		await dabei('Ohne', 1, { aufstellung: false });
		await meldeFantasy(dienste(new Date('2027-03-25T16:59:00Z')));
		expect(gesendet).toEqual([]);
		await meldeFantasy(dienste(new Date('2027-03-25T17:00:00Z')));
		expect(texte()).toEqual(['Runde 1: Aufstellung bis Fr 26.03., 24 Uhr']);
	});

	test('am Stichtag und danach: keine Erinnerung mehr für die Runde', async () => {
		await dabei('Ohne', 1, { aufstellung: false });
		await meldeFantasy(dienste(r1.stichtag));
		await meldeFantasy(dienste(nach(r1)));
		expect(gesendet).toEqual([]);
	});

	test('nur ohne eigene Aufstellung für die Runde, auch wenn die Vorrunde übernommen würde', async () => {
		const mitEigener = await dabei('MitEigener', 1);
		const plaetze: Platz[] = [1, 2].map((t) => ({
			teamId: t,
			prio1: sp(t, 2),
			prio2: sp(t, 3),
			captain: t === 1
		}));
		expect(await speichereAufstellung(db(), mitEigener.mitgliedId, plaetze, nach(r1))).toBe('ok');
		const nurVorrunde = await dabei('NurVorrunde', 1);
		const ohne = await dabei('Ohne', 1, { aufstellung: false });

		// Runde 2 spielt am 2027-05-15: Erinnerung Do 13.05., 18 Uhr.
		await meldeFantasy(dienste(new Date('2027-05-13T16:00:00Z')));
		expect(gesendet.map((g) => g.endpunkt).sort()).toEqual(
			[nurVorrunde.endpunkt, ohne.endpunkt].sort()
		);
		expect(texte()).toEqual([
			'Runde 2: Aufstellung bis Fr 14.05., 24 Uhr',
			'Runde 2: Aufstellung bis Fr 14.05., 24 Uhr'
		]);
	});

	test('#118: leere und übernommene Zeile der Runde zählen nicht als eigene Aufstellung', async () => {
		const leer = await dabei('Leer', 1);
		const uebernommen = await dabei('Uebernommen', 1);
		const eigen = await dabei('Eigen', 1);
		const teilnahme = async (mitgliedId: number) =>
			(
				await db()
					.select({ id: fantasyTeilnahme.id })
					.from(fantasyTeilnahme)
					.where(eq(fantasyTeilnahme.mitgliedId, mitgliedId))
			)[0].id;
		// Leere Zeile der Runde 2 (wie sie das Festschreiben für Nicht-Mitglieder schreibt).
		await db()
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: await teilnahme(leer.mitgliedId), runde: 2, gespeichertAm: VOR });
		// Übernommene Zeile der Runde 2 mit Plätzen aus Runde 1.
		const [kopie] = await db()
			.insert(fantasyAufstellung)
			.values({
				teilnahmeId: await teilnahme(uebernommen.mitgliedId),
				runde: 2,
				uebernommenAus: 1,
				gespeichertAm: VOR
			})
			.returning({ id: fantasyAufstellung.id });
		await db()
			.insert(fantasyPlatz)
			.values({
				aufstellungId: kopie.id,
				teamId: 1,
				prio1: sp(1, 1),
				prio2: sp(1, 3),
				captain: true
			});
		// Eigene Plätze für Runde 2.
		const plaetze: Platz[] = [1, 2].map((t) => ({
			teamId: t,
			prio1: sp(t, 2),
			prio2: sp(t, 3),
			captain: t === 1
		}));
		expect(await speichereAufstellung(db(), eigen.mitgliedId, plaetze, nach(r1))).toBe('ok');

		await meldeFantasy(dienste(new Date('2027-05-13T16:00:00Z')));
		expect(gesendet.map((g) => g.endpunkt).sort()).toEqual(
			[leer.endpunkt, uebernommen.endpunkt].sort()
		);
	});

	test('Erinnerung zählt nur Aufstellungen der Saison', async () => {
		const ohne = await dabei('Ohne', 1, { aufstellung: false });
		// Dieselbe Rundennummer in der Vorsaison darf niemanden von der Erinnerung ausnehmen.
		const vorsaison = await dabei('Vorsaison', 1, { aufstellung: false });
		const [alt] = await db()
			.insert(fantasyTeilnahme)
			.values({ mitgliedId: vorsaison.mitgliedId, saison: S - 1, seit: VOR })
			.returning({ id: fantasyTeilnahme.id });
		await db()
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: alt.id, runde: 2, gespeichertAm: VOR });

		await meldeFantasy(dienste(new Date('2027-05-13T16:00:00Z')));
		expect(gesendet.map((g) => g.endpunkt).sort()).toEqual(
			[ohne.endpunkt, vorsaison.endpunkt].sort()
		);
	});

	test('höchstens eine Erinnerung je Runde', async () => {
		await dabei('Ohne', 1, { aufstellung: false });
		await meldeFantasy(dienste(new Date('2027-05-06T16:00:00Z')));
		await meldeFantasy(dienste(new Date('2027-05-06T20:00:00Z')));
		expect(gesendet).toHaveLength(1);
	});

	test('ohne Thema keine Erinnerung', async () => {
		const ohne = await dabei('Ohne', 1, { aufstellung: false });
		await db().update(konto).set({ themaFantasy: false }).where(eq(konto.id, ohne.kontoId));
		await meldeFantasy(dienste(new Date('2027-05-06T16:00:00Z')));
		expect(gesendet).toEqual([]);
	});
});
