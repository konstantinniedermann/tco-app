import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { turnierjahre } from '../../../../tests/hilfen/turnierjahre.ts';
import { erstelleDb } from '../db/index.ts';
import { anmeldung, anmeldungSpieler, konto, mitglied, partnerAnfrage } from '../db/schema.ts';
import type { KategorieWerte } from '../turnier/angaben.ts';
import {
	legeKategorieAn,
	legeTurnierAn,
	sageKategorieAb,
	setzeStatus
} from '../turnier/turniere.ts';
import { stelleAnfrage } from './doppel.ts';
import { meldeAb, meldeAn, beantrageWildcard } from './anmeldungen.ts';
import { ladePendenzen } from './pendenzen.ts';
import { entscheide, meldeVonHandAn, type CmUrheber } from './verwaltung.ts';
import { meldeDoppelVonHandAn } from './verwaltung-doppel.ts';

const db = erstelleDb(process.env.DATABASE_URL!);

let admin: CmUrheber;
beforeAll(async () => {
	admin = { art: 'admin', mitgliedId: (await legeMitgliedAn(db)).mitgliedId };
});
afterAll(async () => {
	await db.$client.end();
});

const naechstesJahr = turnierjahre(import.meta.url);
const jetztIn = (jahr: number) => new Date(`${jahr}-05-01T10:00:00Z`);

async function kategorieIn(turnierId: number, name: string, doppel = false) {
	const werte: KategorieWerte = doppel
		? {
				name,
				geschlecht: 'offen',
				art: 'doppel',
				jahrgangVon: null,
				jahrgangBis: null,
				klassierungVon: null,
				klassierungBis: null,
				mindestsumme: 5
			}
		: {
				name,
				geschlecht: 'herren',
				art: 'einzel',
				jahrgangVon: null,
				jahrgangBis: null,
				klassierungVon: 'R1',
				klassierungBis: 'R5',
				mindestsumme: null
			};
	const r = await legeKategorieAn(db, turnierId, werte);
	if (r.ergebnis !== 'ok') throw new Error(`Kategorie ${name}: ${r.ergebnis}`);
	return r.id;
}

/** Offenes Turnier in einem freien Jahr mit einer Einzel- und einer Doppel-Kategorie. */
async function turnier() {
	for (;;) {
		const jahr = naechstesJahr();
		const r = await legeTurnierAn(
			db,
			{
				jahr,
				name: `Clubmeisterschaft ${jahr}`,
				anmeldeschluss: `${jahr}-05-31`,
				nummern: []
			},
			new Date()
		);
		if (r.ergebnis !== 'ok') continue;
		const einzel = await kategorieIn(r.id, 'Herren A');
		const einzel2 = await kategorieIn(r.id, 'Herren B');
		const doppel = await kategorieIn(r.id, 'Offenes Doppel', true);
		expect(await setzeStatus(db, r.id, 'offen', jetztIn(jahr))).toBe('ok');
		return { id: r.id, jahr, jetzt: jetztIn(jahr), einzel, einzel2, doppel };
	}
}

async function spieler(teil: { nachname?: string; klassierung?: string | null } = {}) {
	const { klassierung, ...namen } = teil;
	const m = await legeMitgliedAn(db, namen);
	await db
		.update(mitglied)
		.set({
			geschlecht: 'm',
			jahrgang: 1990,
			klassierung: klassierung === undefined ? 'R3' : klassierung
		})
		.where(eq(mitglied.id, m.mitgliedId));
	// Mit Login: Das Brief-Code-Datum gilt als erstes Anmelden.
	await db
		.update(konto)
		.set({ briefCodeBenutztAm: new Date('2026-01-05T10:00:00Z') })
		.where(eq(konto.mitgliedId, m.mitgliedId));
	return m.mitgliedId;
}

/** Spieler ausserhalb der Einzel-Kategorie (R8): nur per Wildcard dabei. */
const wildcardSpieler = (teil: { nachname?: string } = {}) =>
	spieler({ ...teil, klassierung: 'R8' });

async function anmeldungIdVon(kategorieId: number, mitgliedId: number) {
	const [a] = await db
		.select({ id: anmeldung.id })
		.from(anmeldung)
		.innerJoin(anmeldungSpieler, eq(anmeldungSpieler.anmeldungId, anmeldung.id))
		.where(
			and(eq(anmeldung.kategorieId, kategorieId), eq(anmeldungSpieler.mitgliedId, mitgliedId))
		);
	return a.id;
}

describe('Offene Punkte der CM-Verwaltung je Turnier (#110)', () => {
	test('Wildcard-Antrag: beantragte Einzel-Anmeldung zählt, mit Sprungziel der Zeile', async () => {
		const t = await turnier();
		const s = await wildcardSpieler();
		expect(await beantrageWildcard(db, t.einzel, s, 'Spielt oft', t.jetzt)).toBe('ok');
		const id = await anmeldungIdVon(t.einzel, s);
		expect(await ladePendenzen(db, t.id, t.jahr, t.jetzt)).toEqual([
			expect.objectContaining({
				art: 'wildcard',
				kategorieId: t.einzel,
				kategorie: 'Herren A',
				ziel: `anmeldung-${id}`,
				zaehlt: true,
				an: null
			})
		]);
	});

	test('Entschiedene Wildcard verschwindet, eine neue nach Ablehnung erscheint wieder', async () => {
		const t = await turnier();
		const s = await wildcardSpieler();
		expect(await beantrageWildcard(db, t.einzel, s, 'Erster Antrag', t.jetzt)).toBe('ok');
		const erste = await anmeldungIdVon(t.einzel, s);
		await entscheide(db, admin, erste, false, t.jetzt);
		expect(await ladePendenzen(db, t.id, t.jahr, t.jetzt)).toEqual([]);
		expect(await beantrageWildcard(db, t.einzel, s, 'Zweiter Antrag', t.jetzt)).toBe('ok');
		const liste = await ladePendenzen(db, t.id, t.jahr, t.jetzt);
		expect(liste!.filter((p) => p.art === 'wildcard')).toHaveLength(1);
		expect(liste).toHaveLength(1);
	});

	test('Doppel: Suchender und offene Anfrage', async () => {
		const t = await turnier();
		const sucher = await spieler({ nachname: 'Probesucher' });
		const anfrager = await spieler({ nachname: 'Probeanfrager' });
		expect(await meldeAn(db, t.doppel, sucher, t.jetzt)).toBe('ok');
		expect(await stelleAnfrage(db, t.doppel, anfrager, sucher, t.jetzt)).toBe('ok');
		const suchend = await anmeldungIdVon(t.doppel, sucher);
		const [anfrage] = await db
			.select({ id: partnerAnfrage.id })
			.from(partnerAnfrage)
			.where(eq(partnerAnfrage.kategorieId, t.doppel));
		const liste = await ladePendenzen(db, t.id, t.jahr, t.jetzt);
		expect(liste).toHaveLength(2);
		expect(liste).toContainEqual(
			expect.objectContaining({
				art: 'sucht-partner',
				ziel: `suchend-${suchend}`,
				name: expect.objectContaining({ nachname: 'Probesucher' }),
				an: null,
				zaehlt: true
			})
		);
		expect(liste).toContainEqual(
			expect.objectContaining({
				art: 'anfrage',
				name: expect.objectContaining({ nachname: 'Probeanfrager' }),
				an: expect.objectContaining({ nachname: 'Probesucher' }),
				zaehlt: true,
				ziel: `anfrage-von-${anfrage.id}`
			})
		);
	});

	test('Klassierung fehlt in Einzel und Doppel-Paar', async () => {
		const t = await turnier();
		const ohne = await spieler({ klassierung: null });
		const mit = await spieler();
		const ohne2 = await spieler({ klassierung: null });
		expect(await meldeVonHandAn(db, admin, t.einzel, ohne, t.jetzt, true)).toBe('ok');
		const r = await meldeDoppelVonHandAn(db, admin, t.doppel, [mit, ohne2], t.jetzt, true);
		expect(r).toEqual(expect.objectContaining({ ergebnis: 'ok' }));
		const einzelId = await anmeldungIdVon(t.einzel, ohne);
		const paarId = await anmeldungIdVon(t.doppel, ohne2);
		const liste = (await ladePendenzen(db, t.id, t.jahr, t.jetzt))!;
		expect(liste.map((p) => [p.art, p.ziel, p.zaehlt])).toEqual([
			['klassierung-fehlt', `anmeldung-${einzelId}`, true],
			['klassierung-fehlt', `paar-${paarId}`, true]
		]);
	});

	test('Ausgetreten nach Anmeldeschluss: Hinweis, zählt nicht', async () => {
		const t = await turnier();
		const s = await spieler();
		expect(await meldeAn(db, t.einzel, s, t.jetzt)).toBe('ok');
		await db
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date() })
			.where(eq(mitglied.id, s));
		expect(await ladePendenzen(db, t.id, t.jahr, t.jetzt)).toEqual([
			expect.objectContaining({
				art: 'mitgliedstatus',
				zaehlt: false,
				mitgliedStatus: 'ausgetreten'
			})
		]);
	});

	test('Abgesagte Kategorie zählt nicht', async () => {
		const t = await turnier();
		const s = await wildcardSpieler();
		expect(await beantrageWildcard(db, t.einzel2, s, 'Antrag', t.jetzt)).toBe('ok');
		const id = await anmeldungIdVon(t.einzel2, s);
		expect(await meldeAb(db, id, s, t.jetzt)).toEqual(expect.anything());
		expect(await sageKategorieAb(db, t.einzel2)).toEqual(
			expect.objectContaining({ ergebnis: 'ok' })
		);
		// Übrig bleibt ein beantragter Eintrag in der abgesagten Kategorie, direkt gesetzt.
		await db.update(anmeldung).set({ status: 'beantragt' }).where(eq(anmeldung.id, id));
		const andere = await wildcardSpieler();
		expect(await beantrageWildcard(db, t.einzel, andere, 'Antrag', t.jetzt)).toBe('ok');
		const liste = (await ladePendenzen(db, t.id, t.jahr, t.jetzt))!;
		expect(liste.map((p) => p.kategorieId)).toEqual([t.einzel]);
	});

	test('Vergangenes Turnier: null', async () => {
		const t = await turnier();
		const s = await wildcardSpieler();
		expect(await beantrageWildcard(db, t.einzel, s, 'Antrag', t.jetzt)).toBe('ok');
		expect(
			await ladePendenzen(db, t.id, t.jahr, new Date(`${t.jahr + 1}-02-01T10:00:00Z`))
		).toBeNull();
	});

	test('Reihenfolge: zählende nach Art, Hinweise zuletzt', async () => {
		const t = await turnier();
		const ausgetreten = await spieler({ nachname: 'Beispiela' });
		const ohne = await spieler({ nachname: 'Beispielb', klassierung: null });
		const antrag = await wildcardSpieler({ nachname: 'Beispielc' });
		expect(await meldeAn(db, t.einzel, ausgetreten, t.jetzt)).toBe('ok');
		await db
			.update(mitglied)
			.set({ status: 'ausgetreten', austrittAm: new Date() })
			.where(eq(mitglied.id, ausgetreten));
		expect(await meldeVonHandAn(db, admin, t.einzel, ohne, t.jetzt, true)).toBe('ok');
		expect(await beantrageWildcard(db, t.einzel, antrag, 'Antrag', t.jetzt)).toBe('ok');
		const liste = (await ladePendenzen(db, t.id, t.jahr, t.jetzt))!;
		expect(liste.map((p) => p.art)).toEqual(['wildcard', 'klassierung-fehlt', 'mitgliedstatus']);
	});

	test('Gleiches Sprungziel: Pendenzen bleiben je Art und Spieler unterscheidbar', async () => {
		const t = await turnier();
		const ohneA = await spieler({ klassierung: null });
		const ohneB = await spieler({ klassierung: null });
		const sucher = await spieler();
		const r = await meldeDoppelVonHandAn(db, admin, t.doppel, [ohneA, ohneB], t.jetzt, true);
		expect(r).toEqual(expect.objectContaining({ ergebnis: 'ok' }));
		expect(await meldeAn(db, t.doppel, sucher, t.jetzt)).toBe('ok');
		// Die Klassierung fällt erst nach der Anmeldung weg.
		await db.update(mitglied).set({ klassierung: null }).where(eq(mitglied.id, sucher));
		const liste = (await ladePendenzen(db, t.id, t.jahr, t.jetzt))!;
		expect(liste.map((p) => p.art).sort()).toEqual([
			'klassierung-fehlt',
			'klassierung-fehlt',
			'klassierung-fehlt',
			'sucht-partner'
		]);
		const schluessel = liste.map((p) => `${p.art}-${p.ziel}-${p.mitgliedId}`);
		expect(new Set(schluessel).size).toBe(liste.length);
		expect(liste.map((p) => p.mitgliedId).sort()).toEqual([ohneA, ohneB, sucher, sucher].sort());
	});

	test('Gelöscht mit Anmeldung: nur der Hinweis, keine unlösbare Klassierung', async () => {
		const t = await turnier();
		const s = await spieler();
		expect(await meldeAn(db, t.einzel, s, t.jetzt)).toBe('ok');
		// Die Löschung leert die Klassierung.
		await db
			.update(mitglied)
			.set({ status: 'geloescht', klassierung: null })
			.where(eq(mitglied.id, s));
		const liste = (await ladePendenzen(db, t.id, t.jahr, t.jetzt))!;
		expect(liste.map((p) => [p.art, p.zaehlt, p.mitgliedStatus])).toEqual([
			['mitgliedstatus', false, 'geloescht']
		]);
		expect(liste.filter((p) => p.zaehlt)).toHaveLength(0);
	});

	test('Zum Löschen vorgemerkt: Hinweis, zählt nicht', async () => {
		const t = await turnier();
		const s = await spieler();
		expect(await meldeAn(db, t.einzel, s, t.jetzt)).toBe('ok');
		await db
			.update(mitglied)
			.set({ status: 'vorgemerkt', vorgemerktAm: new Date(), statusVorher: 'aktiv' })
			.where(eq(mitglied.id, s));
		const liste = (await ladePendenzen(db, t.id, t.jahr, t.jetzt))!;
		expect(liste.map((p) => [p.art, p.zaehlt, p.mitgliedStatus])).toEqual([
			['mitgliedstatus', false, 'vorgemerkt']
		]);
	});
});
