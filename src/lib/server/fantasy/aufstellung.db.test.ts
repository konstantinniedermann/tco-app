import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { and, eq, sql } from 'drizzle-orm';
import {
	legeEigeneDatenbankAn,
	ZEIT_EIGENE_DB
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import type { EigeneDatenbank } from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeBegegnungAn, legeEinsatzAn, legeTeamAn } from '../../../../tests/hilfen/fantasy.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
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
	konto,
	mitglied
} from '../db/schema.ts';
import { ladeRunden } from './runde.ts';
import { legeSchluesselAn } from './spieler.ts';
import type { Runde } from './runde.ts';
import {
	ladeAufstellungenDerSaison,
	ladeGueltigeAufstellung,
	ladeTeilnahme,
	machMit,
	speichereAufstellung
} from './aufstellung.ts';
import type { Platz } from './aufstellung.ts';

let eigene: EigeneDatenbank;
beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('fantasyaufstellung');
}, ZEIT_EIGENE_DB.timeout);
afterAll(async () => {
	await eigene.abbauen();
});

const S = 2027;
const db = () => eigene.db;
const VOR = new Date('2027-04-01T10:00:00Z');
// Runde 1 spielt am 2027-05-08, Runde 2 am 2027-05-15 (Stichtag = Beginn des Tages in Zürich).
let r1: Runde;
let r2: Runde;
// Spieler: Team t (1..7) hat 91t01, 91t02 und (ausser Team 7) 91t03.
const sp = (t: number, k: number) => 910000 + t * 100 + k;

async function leere() {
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
}

async function spielplan() {
	await leere();
	for (let t = 1; t <= 7; t++) {
		await legeTeamAn(db(), { saison: S - 1, teamId: t });
		await legeTeamAn(db(), { saison: S, teamId: t });
		await legeBegegnungAn(db(), {
			saison: S - 1,
			teamId: t,
			begegnungId: 1,
			runde: 1,
			datum: '2026-05-02'
		});
		const anzahl = t === 7 ? 2 : 3;
		for (let k = 1; k <= anzahl; k++) {
			await legeEinsatzAn(db(), {
				saison: S - 1,
				teamId: t,
				begegnungId: 1,
				stId: sp(t, k),
				position: k
			});
		}
		await legeBegegnungAn(db(), {
			saison: S,
			teamId: t,
			begegnungId: 10,
			runde: 1,
			datum: '2027-05-08'
		});
		if (t <= 4) {
			await legeBegegnungAn(db(), {
				saison: S,
				teamId: t,
				begegnungId: 20,
				runde: 2,
				datum: '2027-05-15'
			});
		}
	}
	// Derselbe Spieler ist auch in Team 2 wählbar.
	await legeEinsatzAn(db(), {
		saison: S - 1,
		teamId: 2,
		begegnungId: 1,
		stId: sp(1, 1),
		position: 9
	});
	// Ein Jugend-Team spielt ebenfalls in Runde 1, ist aber nicht wählbar.
	await legeTeamAn(db(), { saison: S, teamId: 50, wettbewerb: 'jic' });
	await legeBegegnungAn(db(), {
		saison: S,
		teamId: 50,
		begegnungId: 10,
		runde: 1,
		datum: '2027-05-08'
	});
	// Schlüssel legt sonst der stündliche Lauf an.
	await legeSchluesselAn(db());
	const runden = await ladeRunden(db(), S);
	r1 = runden.find((r) => r.nummer === 1)!;
	r2 = runden.find((r) => r.nummer === 2)!;
}

const platz = (t: number, captain = false): Platz => ({
	teamId: t,
	prio1: sp(t, 1),
	prio2: sp(t, 2),
	captain
});
const sechs = (): Platz[] => [1, 2, 3, 4, 5, 6].map((t) => platz(t, t === 1));
const vier = (): Platz[] => [1, 2, 3, 4].map((t) => platz(t, t === 1));

async function dabei() {
	const { mitgliedId } = await legeMitgliedAn(db());
	expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
	return mitgliedId;
}
const plaetzeVon = async (teilnahmeId: number) => {
	const [a] = await db()
		.select({ id: fantasyAufstellung.id })
		.from(fantasyAufstellung)
		.where(eq(fantasyAufstellung.teilnahmeId, teilnahmeId));
	return a ? db().select().from(fantasyPlatz).where(eq(fantasyPlatz.aufstellungId, a.id)) : [];
};

beforeEach(async () => {
	await spielplan();
});

describe('FR-62: Teilnahme', () => {
	test('machMit legt an, ein zweites Mal bleibt seit', async () => {
		const { mitgliedId } = await legeMitgliedAn(db());
		expect(await ladeTeilnahme(db(), mitgliedId, S)).toBeNull();
		expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
		const erste = await ladeTeilnahme(db(), mitgliedId, S);
		expect(erste?.seit).toEqual(VOR);
		expect(await machMit(db(), mitgliedId, new Date('2027-04-02T10:00:00Z'))).toBe('ok');
		expect((await ladeTeilnahme(db(), mitgliedId, S))?.seit).toEqual(VOR);
	});

	test('#108: Beitritt schaltet das Thema Fantasy an', async () => {
		const { mitgliedId, kontoId } = await legeMitgliedAn(db());
		const thema = async () =>
			(await db().select({ an: konto.themaFantasy }).from(konto).where(eq(konto.id, kontoId)))[0]
				.an;
		expect(await thema()).toBe(false);
		expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
		expect(await thema()).toBe(true);
	});

	test('#108: erneuter Beitritt schaltet ein abgestelltes Thema nicht wieder an', async () => {
		const { mitgliedId, kontoId } = await legeMitgliedAn(db());
		expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
		await db().update(konto).set({ themaFantasy: false }).where(eq(konto.id, kontoId));
		expect(await machMit(db(), mitgliedId, VOR)).toBe('ok');
		const [k] = await db()
			.select({ an: konto.themaFantasy })
			.from(konto)
			.where(eq(konto.id, kontoId));
		expect(k.an).toBe(false);
	});

	test('Beitritt: scheitert das Thema, entsteht keine Teilnahme', async () => {
		const { mitgliedId } = await legeMitgliedAn(db());
		await db().execute(
			sql.raw(`create function pruef_konto_sperre() returns trigger language plpgsql as $$
				begin
					if new.mitglied_id = ${mitgliedId} then raise exception 'Konto gesperrt'; end if;
					return new;
				end $$`)
		);
		await db().execute(
			sql.raw(
				'create trigger pruef_konto_sperre before update on konto for each row execute function pruef_konto_sperre()'
			)
		);
		try {
			await expect(machMit(db(), mitgliedId, VOR)).rejects.toThrow();
			expect(await ladeTeilnahme(db(), mitgliedId, S)).toBeNull();
		} finally {
			await db().execute(sql.raw('drop trigger pruef_konto_sperre on konto'));
			await db().execute(sql.raw('drop function pruef_konto_sperre()'));
		}
	});

	test('ohne Saison keine-saison', async () => {
		await leere();
		const { mitgliedId } = await legeMitgliedAn(db());
		expect(await machMit(db(), mitgliedId, VOR)).toBe('keine-saison');
		expect(await speichereAufstellung(db(), mitgliedId, sechs(), VOR)).toBe('keine-saison');
	});

	test('nach dem letzten Stichtag geschlossen', async () => {
		const { mitgliedId } = await legeMitgliedAn(db());
		const spaet = new Date(r2.stichtag.getTime() + 1);
		expect(await machMit(db(), mitgliedId, spaet)).toBe('geschlossen');
		expect(await ladeTeilnahme(db(), mitgliedId, S)).toBeNull();
	});
});

describe('FR-59: speichereAufstellung', () => {
	test('ohne Teilnahme nicht-dabei', async () => {
		const { mitgliedId } = await legeMitgliedAn(db());
		expect(await speichereAufstellung(db(), mitgliedId, sechs(), VOR)).toBe('nicht-dabei');
	});

	test('speichert sechs Plätze und ersetzt sie beim nächsten Mal', async () => {
		const mitgliedId = await dabei();
		expect(await speichereAufstellung(db(), mitgliedId, sechs(), VOR)).toBe('ok');
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		expect(await plaetzeVon(t.id)).toHaveLength(6);

		const neu = sechs();
		neu[5] = { teamId: 7, prio1: sp(7, 1), prio2: sp(7, 2), captain: false };
		neu[1] = { ...neu[1], prio1: sp(2, 3), prio2: sp(2, 1) };
		expect(await speichereAufstellung(db(), mitgliedId, neu, new Date(VOR.getTime() + 1000))).toBe(
			'ok'
		);
		const platze = await plaetzeVon(t.id);
		expect(platze.map((p) => p.teamId).sort()).toEqual([1, 2, 3, 4, 5, 7]);
		expect(platze.find((p) => p.teamId === 2)?.prio1).toBe(sp(2, 3));
		const auf = await db()
			.select()
			.from(fantasyAufstellung)
			.where(eq(fantasyAufstellung.teilnahmeId, t.id));
		expect(auf).toHaveLength(1);
		expect(auf[0].gespeichertAm).toEqual(new Date(VOR.getTime() + 1000));
	});

	test('Plätze: fünf und sieben sind unpassend', async () => {
		const mitgliedId = await dabei();
		expect(await speichereAufstellung(db(), mitgliedId, sechs().slice(0, 5), VOR)).toBe(
			'unpassend'
		);
		expect(await speichereAufstellung(db(), mitgliedId, [...sechs(), platz(7)], VOR)).toBe(
			'unpassend'
		);
	});

	test('in Runde 2 mit vier Teams genau vier', async () => {
		const mitgliedId = await dabei();
		const nachR1 = r1.stichtag;
		expect(await speichereAufstellung(db(), mitgliedId, vier(), nachR1)).toBe('ok');
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		const [a] = await db()
			.select()
			.from(fantasyAufstellung)
			.where(eq(fantasyAufstellung.teilnahmeId, t.id));
		expect(a.runde).toBe(2);
		expect(await speichereAufstellung(db(), mitgliedId, sechs(), nachR1)).toBe('unpassend');
	});

	test('ungültige Plätze sind unpassend', async () => {
		const mitgliedId = await dabei();
		const ab = (f: (p: Platz[]) => Platz[]) =>
			speichereAufstellung(db(), mitgliedId, f(sechs()), VOR);
		// Team doppelt
		expect(await ab((p) => [...p.slice(0, 5), { ...p[0], captain: false }])).toBe('unpassend');
		// Team spielt in der Runde nicht
		expect(await ab((p) => [...p.slice(0, 5), platz(99)])).toBe('unpassend');
		// Jugend-Team
		expect(await ab((p) => [...p.slice(0, 5), { ...platz(50), prio1: 1, prio2: 2 }])).toBe(
			'unpassend'
		);
		// Spieler eines anderen Teams als Prio
		expect(await ab((p) => [{ ...p[0], prio1: sp(5, 1) }, ...p.slice(1)])).toBe('unpassend');
		// gleiche Prio zweimal
		expect(await ab((p) => [{ ...p[0], prio2: p[0].prio1 }, ...p.slice(1)])).toBe('unpassend');
		// kein Captain, zwei Captains
		expect(await ab((p) => p.map((x) => ({ ...x, captain: false })))).toBe('unpassend');
		expect(await ab((p) => p.map((x) => ({ ...x, captain: x.teamId <= 2 })))).toBe('unpassend');
	});

	test('derselbe Spieler in zwei Plätzen ist erlaubt', async () => {
		const mitgliedId = await dabei();
		const p = sechs();
		p[1] = { teamId: 2, prio1: sp(1, 1), prio2: sp(2, 1), captain: false };
		expect(await speichereAufstellung(db(), mitgliedId, p, VOR)).toBe('ok');
	});

	test('genau am Stichtag von Runde 1 gilt Runde 2; danach geschlossen', async () => {
		const mitgliedId = await dabei();
		expect(await speichereAufstellung(db(), mitgliedId, vier(), r1.stichtag)).toBe('ok');
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		const [a] = await db()
			.select()
			.from(fantasyAufstellung)
			.where(eq(fantasyAufstellung.teilnahmeId, t.id));
		expect(a.runde).toBe(2);
		expect(await speichereAufstellung(db(), mitgliedId, vier(), r2.stichtag)).toBe('geschlossen');
		expect(await machMit(db(), mitgliedId, r2.stichtag)).toBe('geschlossen');
	});

	test('Prio eines anderen Teams wird abgewiesen, die gespeicherte Aufstellung bleibt', async () => {
		const mitgliedId = await dabei();
		expect(await speichereAufstellung(db(), mitgliedId, sechs(), VOR)).toBe('ok');
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		const vorher = await plaetzeVon(t.id);
		expect(vorher).toHaveLength(6);

		// sp(5, 1) ist nur in Team 5 wählbar, nicht in Team 1.
		const fremd1 = sechs();
		fremd1[0] = { ...fremd1[0], prio1: sp(5, 1) };
		expect(await speichereAufstellung(db(), mitgliedId, fremd1, VOR)).toBe('unpassend');
		const fremd2 = sechs();
		fremd2[0] = { ...fremd2[0], prio2: sp(5, 1) };
		expect(await speichereAufstellung(db(), mitgliedId, fremd2, VOR)).toBe('unpassend');

		const nachher = await plaetzeVon(t.id);
		const nachTeam = (a: { teamId: number }, b: { teamId: number }) => a.teamId - b.teamId;
		expect(nachher.sort(nachTeam)).toEqual(vorher.sort(nachTeam));
	});
});

describe('ladeGueltigeAufstellung', () => {
	test('Vorrunde wird übernommen, eigene hat Vorrang, vorher null', async () => {
		const mitgliedId = await dabei();
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		expect(await ladeGueltigeAufstellung(db(), t.id, r1)).toBeNull();

		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		const eigene1 = await ladeGueltigeAufstellung(db(), t.id, r1);
		expect(eigene1?.herkunft).toBe('eigene');
		expect(eigene1?.runde).toBe(1);

		const vor = await ladeGueltigeAufstellung(db(), t.id, r2);
		expect(vor?.herkunft).toBe('vorrunde');
		expect(vor?.runde).toBe(1);
		expect(vor?.plaetze.map((p) => p.teamId)).toEqual([1, 2, 3, 4, 5, 6]);
		expect(vor?.plaetze.find((p) => p.captain)?.teamId).toBe(1);

		expect(await speichereAufstellung(db(), mitgliedId, vier(), r1.stichtag)).toBe('ok');
		const eigene2 = await ladeGueltigeAufstellung(db(), t.id, r2);
		expect(eigene2?.herkunft).toBe('eigene');
		expect(eigene2?.runde).toBe(2);
		expect(eigene2?.plaetze).toHaveLength(4);
	});

	test('Austritt vor dem Stichtag stoppt nur die Übernahme', async () => {
		const mitgliedId = await dabei();
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		await db()
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date(r2.stichtag.getTime() - 1000) })
			.where(eq(mitglied.id, mitgliedId));
		expect(await ladeGueltigeAufstellung(db(), t.id, r2)).toBeNull();
		expect((await ladeGueltigeAufstellung(db(), t.id, r1))?.herkunft).toBe('eigene');
	});

	test('aktiv mit Austrittsdatum am Stichtag oder später lässt die Übernahme zu', async () => {
		const mitgliedId = await dabei();
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		await db()
			.update(mitglied)
			.set({ status: 'aktiv', austrittAm: r2.stichtag })
			.where(eq(mitglied.id, mitgliedId));
		expect((await ladeGueltigeAufstellung(db(), t.id, r2))?.herkunft).toBe('vorrunde');
	});

	test('Status vorgemerkt: keine Übernahme, die eigene Aufstellung bleibt', async () => {
		const mitgliedId = await dabei();
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		await db()
			.update(mitglied)
			.set({ status: 'vorgemerkt', vorgemerktAm: VOR, statusVorher: 'aktiv', austrittAm: null })
			.where(eq(mitglied.id, mitgliedId));
		expect(await ladeGueltigeAufstellung(db(), t.id, r2)).toBeNull();
		expect((await ladeGueltigeAufstellung(db(), t.id, r1))?.herkunft).toBe('eigene');
	});

	test('Vormerkung nach dem Stichtag: Übernahme bleibt für diese Runde', async () => {
		const mitgliedId = await dabei();
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		await db()
			.update(mitglied)
			.set({
				status: 'vorgemerkt',
				vorgemerktAm: new Date(r2.stichtag.getTime() + 3600_000),
				statusVorher: 'aktiv',
				austrittAm: null
			})
			.where(eq(mitglied.id, mitgliedId));
		expect((await ladeGueltigeAufstellung(db(), t.id, r2))?.herkunft).toBe('vorrunde');
	});

	test('Status gelöscht ohne Austrittsdatum: keine Übernahme', async () => {
		const mitgliedId = await dabei();
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		await db()
			.update(mitglied)
			.set({ status: 'geloescht', austrittAm: null })
			.where(eq(mitglied.id, mitgliedId));
		expect(await ladeGueltigeAufstellung(db(), t.id, r2)).toBeNull();
	});

	test('wieder aufgenommen (aktiv, ohne Austrittsdatum): Übernahme', async () => {
		const mitgliedId = await dabei();
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		await db()
			.update(mitglied)
			.set({ status: 'aktiv', austrittAm: null })
			.where(eq(mitglied.id, mitgliedId));
		expect((await ladeGueltigeAufstellung(db(), t.id, r2))?.herkunft).toBe('vorrunde');
	});
});

describe('Festgeschriebene Kopie und erneutes Speichern', () => {
	test('speichern auf eine Runde mit Kopie macht die Aufstellung wieder eigen', async () => {
		const mitgliedId = await dabei();
		expect(await speichereAufstellung(db(), mitgliedId, sechs(), VOR)).toBe('ok');
		const t = (await ladeTeilnahme(db(), mitgliedId, S))!;
		// Kopie der Runde 2 von Hand: Die Runde ist hier nur «wieder aufgegangen».
		await db()
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: t.id, runde: 2, gespeichertAm: VOR, uebernommenAus: 1 });
		const jetzt = new Date(r1.stichtag.getTime() + 1000);
		expect(await speichereAufstellung(db(), mitgliedId, vier(), jetzt)).toBe('ok');
		const [z] = await db()
			.select({ u: fantasyAufstellung.uebernommenAus })
			.from(fantasyAufstellung)
			.where(and(eq(fantasyAufstellung.teilnahmeId, t.id), eq(fantasyAufstellung.runde, 2)));
		expect(z.u).toBeNull();
		expect((await ladeGueltigeAufstellung(db(), t.id, r2))?.herkunft).toBe('eigene');
	});
});

describe('ladeAufstellungenDerSaison', () => {
	test('lädt nur die Zeilen der Saison; mit Teilnahme nur diese', async () => {
		const mitgliedId = await dabei();
		const [alt] = await db()
			.insert(fantasyTeilnahme)
			.values({ mitgliedId, saison: S - 1, seit: VOR })
			.returning({ id: fantasyTeilnahme.id });
		const [auf] = await db()
			.insert(fantasyAufstellung)
			.values({ teilnahmeId: alt.id, runde: 3, gespeichertAm: VOR })
			.returning({ id: fantasyAufstellung.id });
		await db()
			.insert(fantasyPlatz)
			.values({
				aufstellungId: auf.id,
				teamId: 1,
				prio1: sp(1, 1),
				prio2: sp(1, 2),
				captain: true
			});
		await speichereAufstellung(db(), mitgliedId, sechs(), VOR);
		const neu = (await ladeTeilnahme(db(), mitgliedId, S))!;

		const heuer = await ladeAufstellungenDerSaison(db(), S);
		expect(heuer.map((t) => t.teilnahmeId)).toEqual([neu.id]);
		expect(heuer[0].zeilen.map((z) => z.runde)).toEqual([1]);
		expect(heuer[0].zeilen[0].plaetze).toHaveLength(6);

		const vorjahr = await ladeAufstellungenDerSaison(db(), S - 1);
		expect(vorjahr.map((t) => [t.teilnahmeId, t.zeilen.map((z) => z.runde)])).toEqual([
			[alt.id, [3]]
		]);

		const eine = await ladeAufstellungenDerSaison(db(), S, neu.id);
		expect(eine.map((t) => t.teilnahmeId)).toEqual([neu.id]);
		expect(await ladeAufstellungenDerSaison(db(), S, alt.id)).toEqual([]);
	});
});
