import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { turnierjahre } from '../../../../tests/hilfen/turnierjahre.ts';
import { erstelleDb } from '../db/index.ts';
import { anmeldung, anmeldungSpieler, konto, mitglied } from '../db/schema.ts';
import type { KategorieWerte } from '../turnier/angaben.ts';
import { legeKategorieAn, legeTurnierAn, setzeStatus } from '../turnier/turniere.ts';
import { meldeAb, meldeAn, beantrageWildcard } from './anmeldungen.ts';
import { ladeNichtMehrDabei } from './nicht-mehr-dabei.ts';
import { entscheide, verschiebe, type CmUrheber } from './verwaltung.ts';
import { aenderePartner, legeZusammen, meldeDoppelVonHandAn } from './verwaltung-doppel.ts';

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

const tag = (jahr: number, monat: number, t: number) =>
	new Date(`${jahr}-${String(monat).padStart(2, '0')}-${String(t).padStart(2, '0')}T10:00:00Z`);

describe('«Nicht mehr dabei» einer Kategorie (#110)', () => {
	test('Abgemeldet: Person mit beiden Daten', async () => {
		const t = await turnier();
		const s = await spieler({ nachname: 'Probeabmelder' });
		const an = tag(t.jahr, 5, 1);
		const ab = tag(t.jahr, 5, 3);
		expect(await meldeAn(db, t.einzel, s, an)).toBe('ok');
		expect(await meldeAb(db, await anmeldungIdVon(t.einzel, s), s, ab)).not.toBe('nicht-gefunden');
		expect(await ladeNichtMehrDabei(db, t.einzel)).toEqual([
			{
				mitgliedId: s,
				name: expect.objectContaining({ nachname: 'Probeabmelder' }),
				mitgliedStatus: 'aktiv',
				angemeldetAm: an,
				zurueckgezogenAm: ab,
				abgelehnt: false
			}
		]);
		expect(await ladeNichtMehrDabei(db, t.einzel2)).toEqual([]);
	});

	test('Abgelehnte Wildcard: abgelehnt true', async () => {
		const t = await turnier();
		const s = await wildcardSpieler({ nachname: 'Probewild' });
		const an = tag(t.jahr, 5, 1);
		const nein = tag(t.jahr, 5, 4);
		expect(await beantrageWildcard(db, t.einzel, s, 'Spielt oft', an)).toBe('ok');
		await entscheide(db, admin, await anmeldungIdVon(t.einzel, s), false, nein);
		expect(await ladeNichtMehrDabei(db, t.einzel)).toEqual([
			expect.objectContaining({
				mitgliedId: s,
				angemeldetAm: an,
				zurueckgezogenAm: nein,
				abgelehnt: true
			})
		]);
	});

	test('Wieder angemeldet: erscheint nicht', async () => {
		const t = await turnier();
		const s = await spieler();
		expect(await meldeAn(db, t.einzel, s, tag(t.jahr, 5, 1))).toBe('ok');
		await meldeAb(db, await anmeldungIdVon(t.einzel, s), s, tag(t.jahr, 5, 2));
		expect(await ladeNichtMehrDabei(db, t.einzel)).toHaveLength(1);
		expect(await meldeAn(db, t.einzel, s, tag(t.jahr, 5, 3))).toBe('ok');
		expect(await ladeNichtMehrDabei(db, t.einzel)).toEqual([]);
	});

	test('Doppel zusammengelegt: beide spielen, keiner erscheint', async () => {
		const t = await turnier();
		const a = await spieler({ nachname: 'Probea' });
		const b = await spieler({ nachname: 'Probeb' });
		expect(await meldeAn(db, t.doppel, a, t.jetzt)).toBe('ok');
		expect(await meldeAn(db, t.doppel, b, t.jetzt)).toBe('ok');
		const erste = await anmeldungIdVon(t.doppel, a);
		const zweite = await anmeldungIdVon(t.doppel, b);
		const r = await legeZusammen(db, admin, erste, zweite, tag(t.jahr, 5, 2), true);
		expect(r).toEqual(expect.objectContaining({ ergebnis: 'ok' }));
		expect(await ladeNichtMehrDabei(db, t.doppel)).toEqual([]);
	});

	test('Partner geändert: nur der Ersetzte erscheint', async () => {
		const t = await turnier();
		const a = await spieler({ nachname: 'Probea' });
		const b = await spieler({ nachname: 'Probeb' });
		const c = await spieler({ nachname: 'Probec' });
		const an = tag(t.jahr, 5, 1);
		const wechsel = tag(t.jahr, 5, 5);
		const p = await meldeDoppelVonHandAn(db, admin, t.doppel, [a, b], an, true);
		expect(p).toEqual(expect.objectContaining({ ergebnis: 'ok' }));
		const paar = await anmeldungIdVon(t.doppel, a);
		const r = await aenderePartner(db, admin, paar, a, c, wechsel, true);
		expect(r).toEqual(expect.objectContaining({ ergebnis: 'ok' }));
		expect(await ladeNichtMehrDabei(db, t.doppel)).toEqual([
			expect.objectContaining({
				mitgliedId: b,
				name: expect.objectContaining({ nachname: 'Probeb' }),
				angemeldetAm: an,
				zurueckgezogenAm: wechsel,
				abgelehnt: false
			})
		]);
	});

	test('Verschoben: erscheint in der alten Kategorie nicht', async () => {
		const t = await turnier();
		const s = await spieler();
		expect(await meldeAn(db, t.einzel, s, t.jetzt)).toBe('ok');
		const r = await verschiebe(
			db,
			admin,
			await anmeldungIdVon(t.einzel, s),
			t.einzel2,
			t.jetzt,
			true
		);
		expect(r).toEqual(expect.objectContaining({ ergebnis: 'ok' }));
		expect(await ladeNichtMehrDabei(db, t.einzel)).toEqual([]);
		expect(await ladeNichtMehrDabei(db, t.einzel2)).toEqual([]);
	});

	test('Mehrere Abmeldungen: früheste Anmeldung, späteste Abmeldung', async () => {
		const t = await turnier();
		const s = await spieler();
		const früh = tag(t.jahr, 5, 1);
		const spät = tag(t.jahr, 5, 9);
		expect(await meldeAn(db, t.einzel, s, früh)).toBe('ok');
		await meldeAb(db, await anmeldungIdVon(t.einzel, s), s, tag(t.jahr, 5, 3));
		expect(await meldeAn(db, t.einzel, s, tag(t.jahr, 5, 5))).toBe('ok');
		const aktiv = await db
			.select({ id: anmeldung.id })
			.from(anmeldung)
			.innerJoin(anmeldungSpieler, eq(anmeldungSpieler.anmeldungId, anmeldung.id))
			.where(
				and(
					eq(anmeldung.kategorieId, t.einzel),
					eq(anmeldungSpieler.mitgliedId, s),
					eq(anmeldung.status, 'bestaetigt')
				)
			);
		await meldeAb(db, aktiv[0].id, s, spät);
		expect(await ladeNichtMehrDabei(db, t.einzel)).toEqual([
			expect.objectContaining({ mitgliedId: s, angemeldetAm: früh, zurueckgezogenAm: spät })
		]);
	});

	test('Sortierung: neueste zuerst, bei Gleichstand nach Name', async () => {
		const t = await turnier();
		const zett = await spieler({ nachname: 'Probez' });
		const ada = await spieler({ nachname: 'Probea' });
		const mitte = await spieler({ nachname: 'Probem' });
		const gleich = tag(t.jahr, 5, 3);
		for (const s of [zett, ada, mitte]) expect(await meldeAn(db, t.einzel, s, t.jetzt)).toBe('ok');
		await meldeAb(db, await anmeldungIdVon(t.einzel, zett), zett, gleich);
		await meldeAb(db, await anmeldungIdVon(t.einzel, ada), ada, gleich);
		await meldeAb(db, await anmeldungIdVon(t.einzel, mitte), mitte, tag(t.jahr, 5, 7));
		const liste = (await ladeNichtMehrDabei(db, t.einzel))!;
		expect(liste.map((z) => z.mitgliedId)).toEqual([mitte, ada, zett]);
	});

	test('Keine Kontaktdaten und kein Kommentar', async () => {
		const t = await turnier();
		const s = await wildcardSpieler();
		expect(await beantrageWildcard(db, t.einzel, s, 'Geheimer Kommentar', t.jetzt)).toBe('ok');
		await entscheide(db, admin, await anmeldungIdVon(t.einzel, s), false, t.jetzt);
		const [zeile] = (await ladeNichtMehrDabei(db, t.einzel))!;
		expect(Object.keys(zeile).sort()).toEqual([
			'abgelehnt',
			'angemeldetAm',
			'mitgliedId',
			'mitgliedStatus',
			'name',
			'zurueckgezogenAm'
		]);
		expect(JSON.stringify(zeile)).not.toContain('Geheimer');
	});

	test('Unbekannte Kategorie: null', async () => {
		expect(await ladeNichtMehrDabei(db, 2_000_000_000)).toBeNull();
	});
});
