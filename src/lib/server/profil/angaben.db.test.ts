import { eq } from 'drizzle-orm';
import { afterAll, describe, expect, test } from 'vitest';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { erstelleDb } from '../db/index.ts';
import { aenderung, konto, mitglied } from '../db/schema.ts';
import { aendereAngaben } from '../admin/mitglieder.ts';
import {
	aendereEigeneAngaben,
	bestaetigeEigeneAngaben,
	ladeEigeneAngaben,
	setzeRufname
} from './angaben.ts';

const db = erstelleDb(process.env.DATABASE_URL!);

afterAll(async () => {
	await db.$client.end();
});

const jetzt = new Date('2026-11-05T12:00:00Z');

async function lea() {
	const { mitgliedId } = await legeMitgliedAn(db, { vorname: 'Lea', nachname: 'Beispiel' });
	const vorher = await ladeEigeneAngaben(db, mitgliedId);
	if (!vorher) throw new Error('Mitglied fehlt');
	return { mitgliedId, vorher };
}

async function zeile(id: number) {
	const [z] = await db.select().from(mitglied).where(eq(mitglied.id, id));
	return z;
}

describe('aendereEigeneAngaben', () => {
	test('A-KONTO-01: Telefon ändern speichert, schreibt Verlauf als Mitglied und markiert für Fairgate', async () => {
		const { mitgliedId, vorher } = await lea();
		const r = await aendereEigeneAngaben(
			db,
			mitgliedId,
			{ telefon: '000 123 45 67' },
			vorher,
			jetzt
		);
		expect(r).toEqual({ ergebnis: 'ok', geaendert: ['telefon'] });
		const z = await zeile(mitgliedId);
		expect(z.telefon).toBe('000 123 45 67');
		expect(z.fairgateOffenSeit).toEqual(jetzt);
		const v = await db.select().from(aenderung).where(eq(aenderung.mitgliedId, mitgliedId));
		expect(v).toHaveLength(1);
		expect(v[0]).toMatchObject({
			urheberArt: 'mitglied',
			urheberMitgliedId: mitgliedId,
			aktion: 'feld-geaendert',
			detail: 'telefon'
		});
	});

	test('Telefon ändern lässt ein gesetztes Geburtsdatum stehen (#46)', async () => {
		const { mitgliedId } = await lea();
		await db
			.update(mitglied)
			.set({ geburtsdatum: '1980-02-01', jahrgang: 1980 })
			.where(eq(mitglied.id, mitgliedId));
		const vorher = await ladeEigeneAngaben(db, mitgliedId);
		expect(vorher?.geburtsdatum).toBe('1980-02-01');
		const r = await aendereEigeneAngaben(
			db,
			mitgliedId,
			{ telefon: '000 123 45 67' },
			vorher!,
			jetzt
		);
		expect(r).toEqual({ ergebnis: 'ok', geaendert: ['telefon'] });
		expect(await zeile(mitgliedId)).toMatchObject({ geburtsdatum: '1980-02-01', jahrgang: 1980 });
	});

	test('A-KONTO-02: Adresse ändern markiert für Fairgate', async () => {
		const { mitgliedId, vorher } = await lea();
		const r = await aendereEigeneAngaben(
			db,
			mitgliedId,
			{ strasse: 'Neuweg 2', plz: '8000', ort: 'Zürich' },
			vorher,
			jetzt
		);
		expect(r).toEqual({ ergebnis: 'ok', geaendert: ['strasse', 'plz', 'ort'] });
		const z = await zeile(mitgliedId);
		expect(z).toMatchObject({ strasse: 'Neuweg 2', plz: '8000', ort: 'Zürich' });
		expect(z.fairgateOffenSeit).toEqual(jetzt);
	});

	test('A-KONTO-01: Lizenznummer ändern und leeren markiert nicht für Fairgate', async () => {
		const { mitgliedId, vorher } = await lea();
		const r1 = await aendereEigeneAngaben(
			db,
			mitgliedId,
			{ lizenznummer: '123.45.678.9' },
			vorher,
			jetzt
		);
		expect(r1).toEqual({ ergebnis: 'ok', geaendert: ['lizenznummer'] });
		expect((await zeile(mitgliedId)).lizenznummer).toBe('123.45.678.9');
		const mitLizenz = await ladeEigeneAngaben(db, mitgliedId);
		const r2 = await aendereEigeneAngaben(db, mitgliedId, { lizenznummer: '' }, mitLizenz!, jetzt);
		expect(r2).toEqual({ ergebnis: 'ok', geaendert: ['lizenznummer'] });
		const z = await zeile(mitgliedId);
		expect(z.lizenznummer).toBeNull();
		expect(z.fairgateOffenSeit).toBeNull();
	});

	test('A-KONTO-01: Lizenznummer ohne Punkte wird wie bei Swiss Tennis gespeichert', async () => {
		const { mitgliedId, vorher } = await lea();
		const r = await aendereEigeneAngaben(
			db,
			mitgliedId,
			{ lizenznummer: '123456789' },
			vorher,
			jetzt
		);
		expect(r).toEqual({ ergebnis: 'ok', geaendert: ['lizenznummer'] });
		expect((await zeile(mitgliedId)).lizenznummer).toBe('123.45.678.9');
	});

	test('A-KONTO-01: alte Lizenznummer sperrt das Telefon nicht und bleibt, wie sie ist', async () => {
		for (const alt of ['AB123', '123456789']) {
			const { mitgliedId } = await lea();
			await db.update(mitglied).set({ lizenznummer: alt }).where(eq(mitglied.id, mitgliedId));
			const vorher = (await ladeEigeneAngaben(db, mitgliedId))!;
			const r = await aendereEigeneAngaben(
				db,
				mitgliedId,
				{ telefon: '000 123 45 67', lizenznummer: alt },
				vorher,
				jetzt
			);
			expect(r).toEqual({ ergebnis: 'ok', geaendert: ['telefon'] });
			expect((await zeile(mitgliedId)).lizenznummer).toBe(alt);
		}
	});

	test('A-KONTO-01: falsche Lizenznummer wird abgewiesen', async () => {
		const { mitgliedId, vorher } = await lea();
		const r = await aendereEigeneAngaben(
			db,
			mitgliedId,
			{ lizenznummer: '12345678' },
			vorher,
			jetzt
		);
		expect(r).toEqual({
			ergebnis: 'eingabe',
			fehler: { lizenznummer: '9 Ziffern, z. B. 123.45.678.9' }
		});
	});

	test('FR-02: ein gespeichertes Telefon lässt sich ändern, aber nicht leeren', async () => {
		const { mitgliedId, vorher } = await lea();
		// Ohne gespeichertes Telefon hält das leere Feld nichts auf.
		expect(await aendereEigeneAngaben(db, mitgliedId, { telefon: '' }, vorher, jetzt)).toEqual({
			ergebnis: 'ok',
			geaendert: []
		});
		await aendereEigeneAngaben(db, mitgliedId, { telefon: '000 123 45 67' }, vorher, jetzt);
		const mitTelefon = await ladeEigeneAngaben(db, mitgliedId);
		const r = await aendereEigeneAngaben(db, mitgliedId, { telefon: ' ' }, mitTelefon!, jetzt);
		expect(r).toEqual({ ergebnis: 'eingabe', fehler: { telefon: 'fehlt' } });
		expect((await zeile(mitgliedId)).telefon).toBe('000 123 45 67');
	});

	test('A-KONTO-01: Name, Jahrgang und E-Mail im Körper werden ignoriert', async () => {
		const { mitgliedId, vorher } = await lea();
		// Wie ein Körper aus dem Netz: ungeprüfte Schlüssel, nicht nur eigene Felder.
		const koerper = {
			vorname: 'X',
			email: 'x@example.org',
			jahrgang: 1950,
			telefon: '000 000 00 00'
		};
		const r = await aendereEigeneAngaben(db, mitgliedId, koerper, vorher, jetzt);
		expect(r).toEqual({ ergebnis: 'ok', geaendert: ['telefon'] });
		const z = await zeile(mitgliedId);
		expect(z.vorname).toBe('Lea');
		expect(z.email).toBe(vorher.email);
		expect(z.jahrgang).toBeNull();
	});

	test('A-KONTO-02: leere Strasse ergibt Fehler beim Feld', async () => {
		const { mitgliedId, vorher } = await lea();
		const r = await aendereEigeneAngaben(db, mitgliedId, { strasse: '' }, vorher, jetzt);
		expect(r).toEqual({ ergebnis: 'eingabe', fehler: { strasse: 'fehlt' } });
		expect((await zeile(mitgliedId)).strasse).toBe('Erfundenweg 1');
	});

	test('A-KONTO-01: veralteter Stand (zweiter Tab) wird abgewiesen', async () => {
		const { mitgliedId, vorher } = await lea();
		await aendereEigeneAngaben(db, mitgliedId, { telefon: '000 111 11 11' }, vorher, jetzt);
		const r = await aendereEigeneAngaben(
			db,
			mitgliedId,
			{ telefon: '000 222 22 22' },
			vorher,
			jetzt
		);
		expect(r).toEqual({ ergebnis: 'veraltet' });
		expect((await zeile(mitgliedId)).telefon).toBe('000 111 11 11');
	});

	test('A-KONTO-02: erneute Änderung setzt den Fairgate-Marker auf das neueste Datum', async () => {
		const { mitgliedId, vorher } = await lea();
		await aendereEigeneAngaben(db, mitgliedId, { telefon: '000 111 11 11' }, vorher, jetzt);
		const spaeter = new Date('2026-11-06T08:00:00Z');
		const mitTel = await ladeEigeneAngaben(db, mitgliedId);
		await aendereEigeneAngaben(db, mitgliedId, { ort: 'Aarau' }, mitTel!, spaeter);
		expect((await zeile(mitgliedId)).fairgateOffenSeit).toEqual(spaeter);
	});

	test('unbekanntes Mitglied ergibt nicht-gefunden', async () => {
		const { vorher } = await lea();
		const r = await aendereEigeneAngaben(db, 2147483000, { telefon: '' }, vorher, jetzt);
		expect(r).toEqual({ ergebnis: 'nicht-gefunden' });
	});
});

describe('bestaetigeEigeneAngaben (FR-02)', () => {
	const TELEFON = '000 123 45 67';

	async function offen(teil: Partial<typeof mitglied.$inferInsert> = {}) {
		const { mitgliedId } = await legeMitgliedAn(db, {
			vorname: 'Lea',
			nachname: 'Beispiel',
			angabenOffen: true
		});
		if (Object.keys(teil).length > 0)
			await db.update(mitglied).set(teil).where(eq(mitglied.id, mitgliedId));
		return { mitgliedId, vorher: (await ladeEigeneAngaben(db, mitgliedId))! };
	}

	async function bestaetigtAm(id: number) {
		const [k] = await db
			.select({ am: konto.angabenBestaetigtAm })
			.from(konto)
			.where(eq(konto.mitgliedId, id));
		return k.am;
	}

	test('ergänzt Telefon und Lizenznummer, schreibt Verlauf und Fairgate-Marker, setzt den Zeitpunkt', async () => {
		const { mitgliedId, vorher } = await offen();
		const neu = { telefon: TELEFON, lizenznummer: '123456789' };
		expect(await bestaetigeEigeneAngaben(db, mitgliedId, neu, vorher, false, jetzt)).toEqual({
			ergebnis: 'ok',
			geaendert: ['telefon', 'lizenznummer']
		});
		expect(await zeile(mitgliedId)).toMatchObject({
			telefon: TELEFON,
			lizenznummer: '123.45.678.9',
			fairgateOffenSeit: jetzt
		});
		expect(await bestaetigtAm(mitgliedId)).toEqual(jetzt);
		const v = await db.select().from(aenderung).where(eq(aenderung.mitgliedId, mitgliedId));
		// Nur die geänderten Felder; die Bestätigung selbst gibt keinen Eintrag.
		expect(v.map((x) => x.detail).sort()).toEqual(['lizenznummer', 'telefon']);
	});

	test('vollständig: bestätigt ohne Änderung, ohne Verlauf; ein zweites Mal bleibt der Zeitpunkt', async () => {
		const { mitgliedId, vorher } = await offen({ telefon: TELEFON, lizenznummer: '123.45.678.9' });
		const ok = { ergebnis: 'ok', geaendert: [] };
		expect(await bestaetigeEigeneAngaben(db, mitgliedId, {}, vorher, false, jetzt)).toEqual(ok);
		const spaeter = new Date('2026-11-06T08:00:00Z');
		expect(await bestaetigeEigeneAngaben(db, mitgliedId, {}, vorher, false, spaeter)).toEqual(ok);
		expect(await bestaetigtAm(mitgliedId)).toEqual(jetzt);
		expect(
			await db.select().from(aenderung).where(eq(aenderung.mitgliedId, mitgliedId))
		).toHaveLength(0);
		expect((await zeile(mitgliedId)).fairgateOffenSeit).toBeNull();
	});

	test('Pflicht: Adresse und Telefon, dazu die Lizenznummer oder «später»', async () => {
		const { mitgliedId, vorher } = await offen({ strasse: '', plz: '', ort: '' });
		expect(await bestaetigeEigeneAngaben(db, mitgliedId, {}, vorher, false, jetzt)).toEqual({
			ergebnis: 'eingabe',
			fehler: {
				strasse: 'fehlt',
				plz: 'fehlt',
				ort: 'fehlt',
				telefon: 'fehlt',
				lizenznummer: 'fehlt'
			}
		});
		expect(await bestaetigtAm(mitgliedId)).toBeNull();
		const neu = { strasse: 'Neuweg 2', plz: '4600', ort: 'Olten', telefon: TELEFON };
		expect(await bestaetigeEigeneAngaben(db, mitgliedId, neu, vorher, true, jetzt)).toEqual({
			ergebnis: 'ok',
			geaendert: ['strasse', 'plz', 'ort', 'telefon']
		});
		expect((await zeile(mitgliedId)).lizenznummer).toBeNull();
	});

	test('falsche Form und «später» mit Nummer werden abgewiesen, nichts wird gespeichert', async () => {
		const { mitgliedId, vorher } = await offen();
		expect(
			await bestaetigeEigeneAngaben(db, mitgliedId, { telefon: 'abc' }, vorher, true, jetzt)
		).toMatchObject({ ergebnis: 'eingabe', fehler: { telefon: expect.any(String) } });
		expect(
			await bestaetigeEigeneAngaben(
				db,
				mitgliedId,
				{ telefon: TELEFON, lizenznummer: '123456789' },
				vorher,
				true,
				jetzt
			)
		).toEqual({ ergebnis: 'eingabe', fehler: { lizenznummer: 'ungültig' } });
		expect((await zeile(mitgliedId)).telefon).toBeNull();
		expect(await bestaetigtAm(mitgliedId)).toBeNull();
	});

	test('eine gespeicherte Lizenznummer geht weder mit «später» noch leer verloren', async () => {
		const { mitgliedId, vorher } = await offen({ telefon: TELEFON, lizenznummer: '123.45.678.9' });
		for (const [neu, spaeter] of [
			[{ lizenznummer: '' }, false],
			[{ lizenznummer: '' }, true],
			[{}, true]
		] as const) {
			expect(
				await bestaetigeEigeneAngaben(db, mitgliedId, neu, vorher, spaeter, jetzt)
			).toMatchObject({ ergebnis: 'eingabe', fehler: { lizenznummer: expect.any(String) } });
		}
		expect((await zeile(mitgliedId)).lizenznummer).toBe('123.45.678.9');
	});

	test('alte Lizenznummer und Altdaten in fremden Feldern halten niemanden auf', async () => {
		const { mitgliedId, vorher } = await offen({
			telefon: TELEFON,
			lizenznummer: 'AB123',
			vorname: 'x'.repeat(101),
			mitgliedernummer: 'alt/17',
			jahrgang: 1850
		});
		expect(await bestaetigeEigeneAngaben(db, mitgliedId, {}, vorher, false, jetzt)).toEqual({
			ergebnis: 'ok',
			geaendert: []
		});
		expect(await zeile(mitgliedId)).toMatchObject({
			lizenznummer: 'AB123',
			mitgliedernummer: 'alt/17',
			jahrgang: 1850
		});
		expect(await bestaetigtAm(mitgliedId)).toEqual(jetzt);
	});

	test('fremde Felder im Körper werden ignoriert, ein veralteter Stand abgewiesen', async () => {
		const { mitgliedId, vorher } = await offen({ telefon: TELEFON });
		// Wie aus dem Netz: ungeprüfte Schlüssel neben einem eigenen Feld.
		const koerper = { vorname: 'X', email: 'x@example.org', telefon: TELEFON };
		const veraltet = { ...vorher, ort: 'Aarau' };
		expect(await bestaetigeEigeneAngaben(db, mitgliedId, koerper, veraltet, true, jetzt)).toEqual({
			ergebnis: 'veraltet'
		});
		expect(await bestaetigtAm(mitgliedId)).toBeNull();
		await bestaetigeEigeneAngaben(db, mitgliedId, koerper, vorher, true, jetzt);
		expect(await zeile(mitgliedId)).toMatchObject({ vorname: 'Lea', email: vorher.email });
		expect(await bestaetigeEigeneAngaben(db, 2147483000, {}, vorher, true, jetzt)).toEqual({
			ergebnis: 'nicht-gefunden'
		});
	});
});

describe('setzeRufname', () => {
	test('setzt, ändert und löscht den Rufnamen', async () => {
		const { mitgliedId } = await lea();
		expect(await setzeRufname(db, mitgliedId, 'Hannes', jetzt)).toEqual({ ergebnis: 'ok' });
		expect((await zeile(mitgliedId)).rufname).toBe('Hannes');
		expect(await setzeRufname(db, mitgliedId, 'Hans', jetzt)).toEqual({ ergebnis: 'ok' });
		expect((await zeile(mitgliedId)).rufname).toBe('Hans');
		expect(await setzeRufname(db, mitgliedId, '', jetzt)).toEqual({ ergebnis: 'ok' });
		expect((await zeile(mitgliedId)).rufname).toBeNull();
		const v = await db.select().from(aenderung).where(eq(aenderung.mitgliedId, mitgliedId));
		expect(v).toHaveLength(3);
		for (const e of v) {
			expect(e).toMatchObject({
				urheberArt: 'mitglied',
				urheberMitgliedId: mitgliedId,
				aktion: 'feld-geaendert',
				detail: 'rufname'
			});
		}
	});

	test('leer und Leerzeichen werden null', async () => {
		const { mitgliedId } = await lea();
		await setzeRufname(db, mitgliedId, 'Hannes', jetzt);
		expect(await setzeRufname(db, mitgliedId, '   ', jetzt)).toEqual({ ergebnis: 'ok' });
		expect((await zeile(mitgliedId)).rufname).toBeNull();
	});

	test('gleicher Wert schreibt keinen Verlauf', async () => {
		const { mitgliedId } = await lea();
		await setzeRufname(db, mitgliedId, 'Hannes', jetzt);
		expect(await setzeRufname(db, mitgliedId, ' Hannes ', jetzt)).toEqual({ ergebnis: 'ok' });
		await setzeRufname(db, mitgliedId, '', jetzt);
		expect(await setzeRufname(db, mitgliedId, '', jetzt)).toEqual({ ergebnis: 'ok' });
		const v = await db.select().from(aenderung).where(eq(aenderung.mitgliedId, mitgliedId));
		expect(v).toHaveLength(2);
	});

	test('zu lang ist eingabe', async () => {
		const { mitgliedId } = await lea();
		await setzeRufname(db, mitgliedId, 'Hannes', jetzt);
		expect(await setzeRufname(db, mitgliedId, 'ABCDEFGHIJK', jetzt)).toEqual({
			ergebnis: 'eingabe',
			fehler: 'Höchstens 10 Zeichen.'
		});
		expect((await zeile(mitgliedId)).rufname).toBe('Hannes');
	});

	test('setzt für Fairgate offen nicht', async () => {
		const { mitgliedId } = await lea();
		await setzeRufname(db, mitgliedId, 'Hannes', jetzt);
		expect((await zeile(mitgliedId)).fairgateOffenSeit).toBeNull();
	});

	test('gelöschtes oder unbekanntes Mitglied ist nicht-gefunden', async () => {
		expect(await setzeRufname(db, 2147483000, 'Hannes', jetzt)).toEqual({
			ergebnis: 'nicht-gefunden'
		});
		const { mitgliedId } = await lea();
		await db.update(mitglied).set({ status: 'geloescht' }).where(eq(mitglied.id, mitgliedId));
		expect(await setzeRufname(db, mitgliedId, 'Hannes', jetzt)).toEqual({
			ergebnis: 'nicht-gefunden'
		});
	});

	test('Admin-Angaben lassen Rufname stehen', async () => {
		const { mitgliedId, vorher } = await lea();
		await setzeRufname(db, mitgliedId, 'Hannes', jetzt);
		const r = await aendereAngaben(
			db,
			{ art: 'admin', mitgliedId },
			mitgliedId,
			{ ...vorher, telefon: '000 111 22 33', rufname: 'Fremd' } as typeof vorher,
			vorher,
			jetzt
		);
		expect(r.ergebnis).toBe('ok');
		const z = await zeile(mitgliedId);
		expect(z.telefon).toBe('000 111 22 33');
		expect(z.rufname).toBe('Hannes');
	});
});
