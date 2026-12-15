import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, test, vi } from 'vitest';
import { ereignis } from '../../../../tests/hilfen/anfrage.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { turnierjahre } from '../../../../tests/hilfen/turnierjahre.ts';
import { erstelleZugangDienst } from '../admin/zugang.ts';
import { erstelleDb } from '../db/index.ts';
import { aenderung, anmeldung, anmeldungSpieler, mitglied, partnerAnfrage } from '../db/schema.ts';
import { erstelleBremsen } from '../login/bremse.ts';
import { erstelleSitzung, pruefeSitzung, type AngemeldetesKonto } from '../login/sitzung.ts';
import type { MitteilungAdminDienste } from '../mitteilung/typen.ts';
import type { KategorieWerte } from '../turnier/angaben.ts';
import { postKategorie, postKategorieAbsagen } from '../turnier/schnittstellen.ts';
import { ladeKategorie, legeKategorieAn, legeTurnierAn, setzeStatus } from '../turnier/turniere.ts';
import { meldeAn } from './anmeldungen.ts';
import {
	CM_ADMIN_SCHNITTSTELLEN,
	getAnmeldungen,
	getDoppel,
	getNichtMehrDabei,
	getSpieler,
	postAnfrageAlsPaar,
	postAnfrageLoeschen,
	postAnmeldungLoeschen,
	postAnmeldungVonHand,
	postDoppelVonHand,
	postEntscheid,
	postKlassierung,
	postPartnerAendern,
	postVerschieben,
	postZusammenlegen
} from './verwaltung-schnittstellen.ts';

// Schnittstellen der Anmeldungs-Verwaltung (`verwaltung-schnittstellen.ts`); bis Schritt 11 standen
// diese Tests in `turnier/schnittstellen.db.test.ts`. Der letzte Test ruft dazu die zwei
// Kategorie-Schnittstellen des Turniers.
const db = erstelleDb(process.env.DATABASE_URL!);
afterAll(async () => {
	await db.$client.end();
});

const logs = [
	vi.spyOn(console, 'error').mockImplementation(() => {}),
	vi.spyOn(console, 'warn').mockImplementation(() => {}),
	vi.spyOn(console, 'log').mockImplementation(() => {})
];
// SI-05: Jeder Test dieser Datei beweist, dass die Schnittstellen nichts loggen.
afterEach(() => {
	try {
		for (const l of logs) expect(l).not.toHaveBeenCalled();
	} finally {
		for (const l of logs) l.mockClear();
	}
});

const start = new Date('2026-11-02T12:00:00Z');

const ADRESSE = 'https://mytco.example.org';

function baue(jetzt: Date = start) {
	const post: { an: string; text: string }[] = [];
	// Meldungen an die Spieler (FR-47): ohne VAPID gehen sie per E-Mail.
	const mails: { an: string; betreff: string; text: string }[] = [];
	const zugang = erstelleZugangDienst({
		db,
		schluessel: 'x'.repeat(40),
		kontakt: 'kontakt@example.org',
		mailer: async (n) => {
			post.push(n);
		},
		bremsen: erstelleBremsen(() => Date.now()),
		jetzt: () => start
	});
	const d: MitteilungAdminDienste = {
		db,
		zugang,
		hinweis: async () => {},
		brief: {
			schluessel: 'y'.repeat(40),
			adresse: 'https://mytco.example.org',
			kontakt: 'kontakt@example.org'
		},
		jetzt: () => jetzt,
		push: null,
		mailer: async (n) => {
			mails.push(n);
		},
		adresse: ADRESSE
	};
	return { d, post, mails };
}

async function einloggen(kontoId: number): Promise<AngemeldetesKonto> {
	const kennung = await erstelleSitzung(db, kontoId, start);
	return (await pruefeSitzung(db, kennung, start))!.konto;
}

async function bestaetigt(s: ReturnType<typeof baue>, rollen: string[]) {
	const m = await legeMitgliedAn(db, { rollen });
	const konto = await einloggen(m.kontoId);
	await (
		await s.d.zugang.fordereCodeAn(konto)
	).arbeit;
	expect(await s.d.zugang.bestaetige(konto, s.post.at(-1)!.text.slice(0, 6))).toBe('ok');
	return konto;
}

const EINZEL = {
	name: 'Herren R4-R6',
	geschlecht: 'herren',
	art: 'einzel',
	klassierungVon: 'R4',
	klassierungBis: 'R6'
};
const post = (konto: AngemeldetesKonto, body: unknown, params: Record<string, string> = {}) =>
	ereignis({ konto, body, params });
const hole = (konto: AngemeldetesKonto, params: Record<string, string> = {}) =>
	ereignis({ konto, method: 'GET', params });

// Anmeldungen verwalten (Teil 4): Turniere in Jahren aus dem Bereich dieser Datei
// (`tests/hilfen/turnierjahre.ts`), damit sie sich nicht mit anderen Testdateien überschneiden.
const naechstesJahr = turnierjahre(import.meta.url);

async function kategorieIn(turnierId: number, name: string, teil: Partial<KategorieWerte> = {}) {
	const r = await legeKategorieAn(db, turnierId, {
		name,
		geschlecht: 'herren',
		art: 'einzel',
		jahrgangVon: null,
		jahrgangBis: null,
		klassierungVon: 'R1',
		klassierungBis: 'R5',
		mindestsumme: null,
		...teil
	});
	if (r.ergebnis !== 'ok') throw new Error(`Kategorie ${name}: ${r.ergebnis}`);
	return r.id;
}

/** Turnier mit den Kategorien (Herren R1–R5, ausser angegeben), offen oder in Vorbereitung. */
async function cmTurnier(kategorien: [string, Partial<KategorieWerte>?][], offen = true) {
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
		const ids: number[] = [];
		for (const [name, teil] of kategorien) ids.push(await kategorieIn(r.id, name, teil));
		const jetzt = new Date(`${jahr}-05-01T10:00:00Z`);
		if (offen) expect(await setzeStatus(db, r.id, 'offen', jetzt)).toBe('ok');
		return { id: r.id, jetzt, kategorien: ids };
	}
}

/** Erfundener Spieler: Herr, Jahrgang 1990, ohne Angabe R3. */
async function spieler(klassierung: string | null = 'R3', nachname = 'Muster') {
	const m = await legeMitgliedAn(db, { nachname });
	await db
		.update(mitglied)
		.set({ geschlecht: 'm', jahrgang: 1990, klassierung })
		.where(eq(mitglied.id, m.mitgliedId));
	return m;
}

async function antrag(kategorieId: number, mitgliedId: number, jetzt: Date) {
	const [a] = await db
		.insert(anmeldung)
		.values({
			kategorieId,
			status: 'beantragt',
			kommentar: 'Möchte mich messen.',
			angemeldetAm: jetzt,
			geaendertAm: jetzt
		})
		.returning({ id: anmeldung.id });
	await db.insert(anmeldungSpieler).values({ anmeldungId: a.id, mitgliedId });
	return a.id;
}

async function statusVon(anmeldungId: number) {
	const [a] = await db
		.select({ status: anmeldung.status, kategorieId: anmeldung.kategorieId })
		.from(anmeldung)
		.where(eq(anmeldung.id, anmeldungId));
	return a;
}

/** Die eine Anmeldung des Mitglieds in dieser Kategorie. */
async function anmeldungIn(kategorieId: number, mitgliedId: number) {
	const [a] = await db
		.select({ id: anmeldung.id })
		.from(anmeldung)
		.innerJoin(anmeldungSpieler, eq(anmeldungSpieler.anmeldungId, anmeldung.id))
		.where(
			and(eq(anmeldung.kategorieId, kategorieId), eq(anmeldungSpieler.mitgliedId, mitgliedId))
		);
	return a.id;
}

const link = (turnierId: number) => `${ADRESSE}/clubmeisterschaft/${turnierId}`;
const meldung = (an: string, text: string, turnierId: number) => ({
	an,
	betreff: 'Clubmeisterschaft',
	text: `${text}\n\n${link(turnierId)}`
});

const antwortVon = async (r: Response) => [r.status, await r.json()];

describe('Anmeldungen verwalten (Teil 4)', () => {
	test('A-ANMELDUNG-06, FR-46, FR-47: von Hand anmelden warnt, mit trotzdem gilt es, Meldung an den Spieler', async () => {
		const t = await cmTurnier([['Herren A']]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const k = { id: String(t.kategorien[0]) };
		const r8 = await spieler('R8');

		const warnung = await postAnmeldungVonHand(s.d, post(cm, { mitgliedId: r8.mitgliedId }, k));
		expect(await antwortVon(warnung)).toEqual([
			409,
			{ fehler: 'warnung', warnungen: ['passt-nicht'] }
		]);
		expect(s.mails).toEqual([]);
		const ok = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: r8.mitgliedId, trotzdem: true }, k)
		);
		expect(await antwortVon(ok)).toEqual([200, {}]);
		// M-1: Die Antwort wartet nicht auf die Meldung; der Test wartet auf den Versand.
		await vi.waitFor(() =>
			expect(s.mails).toEqual([
				meldung(
					r8.email,
					'Der CM-Admin hat dich in «Herren A» angemeldet. Gegner sehen deine E-Mail und Telefonnummer.',
					t.id
				)
			])
		);
		const doppelt = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: r8.mitgliedId, trotzdem: true }, k)
		);
		expect(await antwortVon(doppelt)).toEqual([409, { fehler: 'schon-angemeldet' }]);
		expect(s.mails).toHaveLength(1);

		// Liste der Kategorie: der Spieler, bestätigt.
		const liste = await getAnmeldungen(s.d, hole(cm, k));
		expect(liste.status).toBe(200);
		expect(await liste.json()).toEqual([
			expect.objectContaining({
				mitgliedId: r8.mitgliedId,
				status: 'bestaetigt',
				klassierung: 'R8',
				geschlecht: 'm',
				jahrgang: 1990,
				// K-42: im Turnierjahr mit Kontaktdaten (Zeit aus den Diensten).
				email: r8.email
			})
		]);
		expect((await getAnmeldungen(s.d, hole(cm, { id: '999999999' }))).status).toBe(404);
		expect((await getAnmeldungen(s.d, hole(cm, { id: 'x' }))).status).toBe(404);
	});

	test('A-ANMELDUNG-06, FR-46: von Hand anmelden prüft die Eingabe, 404 und vorbereitung', async () => {
		const t = await cmTurnier([['Herren A']]);
		const vorbereitet = await cmTurnier([['Herren A']], false);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const k = { id: String(t.kategorien[0]) };
		const r3 = await spieler('R3');
		for (const body of [
			{},
			{ mitgliedId: String(r3.mitgliedId) },
			{ mitgliedId: 1.5 },
			{ mitgliedId: 0 },
			{ mitgliedId: 1e21 },
			{ mitgliedId: r3.mitgliedId, trotzdem: 'true' },
			{ mitgliedId: r3.mitgliedId, trotzdem: 1 }
		]) {
			const r = await postAnmeldungVonHand(s.d, post(cm, body, k));
			expect([body, ...(await antwortVon(r))]).toEqual([body, 400, { fehler: 'eingabe' }]);
		}
		const fremd = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: r3.mitgliedId }, { id: '999999999' })
		);
		expect(fremd.status).toBe(404);
		const niemand = await postAnmeldungVonHand(s.d, post(cm, { mitgliedId: 999999999 }, k));
		expect(niemand.status).toBe(404);
		const vor = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: r3.mitgliedId }, { id: String(vorbereitet.kategorien[0]) })
		);
		expect(await antwortVon(vor)).toEqual([409, { fehler: 'vorbereitung' }]);
		expect(s.mails).toEqual([]);
	});

	test('FR-46, FR-47: verschieben warnt, mit trotzdem gilt es, Meldung von – nach', async () => {
		const t = await cmTurnier([
			['Herren A'],
			['Herren B', { klassierungVon: 'R6', klassierungBis: 'R9' }],
			['Herren C']
		]);
		const [a, b, c] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const r3 = await spieler('R3');
		expect(await meldeAn(db, a, r3.mitgliedId, t.jetzt)).toBe('ok');
		expect(await meldeAn(db, c, r3.mitgliedId, t.jetzt)).toBe('ok');
		const id = { id: String(await anmeldungIn(a, r3.mitgliedId)) };

		const warnung = await postVerschieben(s.d, post(cm, { kategorieId: b }, id));
		expect(await antwortVon(warnung)).toEqual([
			409,
			{ fehler: 'warnung', warnungen: ['passt-nicht'] }
		]);
		const besetzt = await postVerschieben(s.d, post(cm, { kategorieId: c, trotzdem: true }, id));
		expect(await antwortVon(besetzt)).toEqual([409, { fehler: 'schon-angemeldet' }]);
		expect(s.mails).toEqual([]);
		const ok = await postVerschieben(s.d, post(cm, { kategorieId: b, trotzdem: true }, id));
		expect(await antwortVon(ok)).toEqual([200, {}]);
		expect(await statusVon(Number(id.id))).toEqual({ status: 'bestaetigt', kategorieId: b });
		await vi.waitFor(() =>
			expect(s.mails).toEqual([
				meldung(r3.email, 'Der CM-Admin hat dich von «Herren A» nach «Herren B» verschoben.', t.id)
			])
		);

		for (const body of [{}, { kategorieId: String(a) }, { kategorieId: a, trotzdem: 'ja' }]) {
			const r = await postVerschieben(s.d, post(cm, body, id));
			expect([body, ...(await antwortVon(r))]).toEqual([body, 400, { fehler: 'eingabe' }]);
		}
		const weg = await postVerschieben(s.d, post(cm, { kategorieId: a }, { id: '999999999' }));
		expect(weg.status).toBe(404);
		expect(s.mails).toHaveLength(1);
	});

	test('FR-46, FR-47: löschen zieht die Anmeldung zurück, Meldung an den Spieler', async () => {
		const t = await cmTurnier([['Herren A']]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const r3 = await spieler('R3');
		expect(await meldeAn(db, t.kategorien[0], r3.mitgliedId, t.jetzt)).toBe('ok');
		const anmeldungId = await anmeldungIn(t.kategorien[0], r3.mitgliedId);
		const id = { id: String(anmeldungId) };

		expect(await antwortVon(await postAnmeldungLoeschen(s.d, post(cm, {}, id)))).toEqual([200, {}]);
		expect((await statusVon(anmeldungId)).status).toBe('zurueckgezogen');
		await vi.waitFor(() =>
			expect(s.mails).toEqual([
				meldung(r3.email, 'Der CM-Admin hat deine Anmeldung für «Herren A» gelöscht.', t.id)
			])
		);
		expect((await postAnmeldungLoeschen(s.d, post(cm, {}, id))).status).toBe(404);
		expect((await postAnmeldungLoeschen(s.d, post(cm, {}, { id: 'x' }))).status).toBe(404);
		expect(s.mails).toHaveLength(1);
	});

	test('FR-08, FR-47: Entscheid bestätigt oder lehnt ab, Grund freiwillig bis 200 Zeichen', async () => {
		const t = await cmTurnier([['Herren A']]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const k = t.kategorien[0];
		const [ja, nein, ohne, lang] = [
			await spieler('R8'),
			await spieler('R8'),
			await spieler('R8'),
			await spieler('R8')
		];
		const antraege = {
			ja: String(await antrag(k, ja.mitgliedId, t.jetzt)),
			nein: String(await antrag(k, nein.mitgliedId, t.jetzt)),
			ohne: String(await antrag(k, ohne.mitgliedId, t.jetzt)),
			lang: String(await antrag(k, lang.mitgliedId, t.jetzt))
		};
		const entscheid = (anmeldungId: string, body: unknown) =>
			postEntscheid(s.d, post(cm, body, { id: anmeldungId }));

		for (const body of [
			{},
			{ bestaetigt: 'ja' },
			{ bestaetigt: 1 },
			{ bestaetigt: false, grund: 5 },
			{ bestaetigt: false, grund: 'x'.repeat(201) },
			{ bestaetigt: false, grund: ` ${'x'.repeat(201)} ` }
		]) {
			const r = await entscheid(antraege.lang, body);
			expect([body, ...(await antwortVon(r))]).toEqual([body, 400, { fehler: 'eingabe' }]);
		}
		expect((await statusVon(Number(antraege.lang))).status).toBe('beantragt');
		expect(s.mails).toEqual([]);

		// Die Antwort wartet nicht auf die Meldung: nach jedem Entscheid auf die Mail warten, damit
		// die Reihenfolge feststeht.
		const zweihundert = 'y'.repeat(200);
		const entscheide: [string, object][] = [
			[antraege.ja, { bestaetigt: true }],
			[antraege.nein, { bestaetigt: false, grund: '  Zu stark.  ' }],
			[antraege.ohne, { bestaetigt: false, grund: '   ' }],
			[antraege.lang, { bestaetigt: false, grund: zweihundert }]
		];
		for (const [i, [anmeldungId, body]] of entscheide.entries()) {
			expect(await antwortVon(await entscheid(anmeldungId, body))).toEqual([200, {}]);
			await vi.waitFor(() => expect(s.mails).toHaveLength(i + 1));
		}
		expect((await statusVon(Number(antraege.ja))).status).toBe('bestaetigt');
		expect((await statusVon(Number(antraege.nein))).status).toBe('abgelehnt');
		expect(s.mails).toEqual([
			meldung(ja.email, 'Deine Wildcard für «Herren A» ist bestätigt.', t.id),
			meldung(nein.email, 'Deine Wildcard für «Herren A» ist abgelehnt. Grund: Zu stark.', t.id),
			meldung(ohne.email, 'Deine Wildcard für «Herren A» ist abgelehnt.', t.id),
			meldung(
				lang.email,
				`Deine Wildcard für «Herren A» ist abgelehnt. Grund: ${zweihundert}`,
				t.id
			)
		]);

		const nochmals = await entscheid(antraege.ja, { bestaetigt: false });
		expect(await antwortVon(nochmals)).toEqual([409, { fehler: 'nicht-beantragt' }]);
		expect((await entscheid('999999999', { bestaetigt: true })).status).toBe(404);
		expect(s.mails).toHaveLength(4);
	});

	test('FR-47: Die Antwort wartet nicht auf die Meldung an den Spieler', async () => {
		const t = await cmTurnier([['Herren A']]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const r3 = await spieler('R3');
		expect(await meldeAn(db, t.kategorien[0], r3.mitgliedId, t.jetzt)).toBe('ok');
		const id = { id: String(await anmeldungIn(t.kategorien[0], r3.mitgliedId)) };
		// Der Versand hängt, bis der Test ihn freigibt.
		let freigeben = () => {};
		const haengt = new Promise<void>((r) => (freigeben = r));
		const versandt: string[] = [];
		const d = {
			...s.d,
			mailer: async (n: { an: string }) => {
				await haengt;
				versandt.push(n.an);
			}
		};
		expect(await antwortVon(await postAnmeldungLoeschen(d, post(cm, {}, id)))).toEqual([200, {}]);
		expect(versandt).toEqual([]);
		freigeben();
		await vi.waitFor(() => expect(versandt).toEqual([r3.email]));
	});

	test('FR-47, FR-26: Handelt der CM-Admin bei sich selbst, gibt es keine Meldung; der Verlauf nennt ihn', async () => {
		const t = await cmTurnier([['Herren A'], ['Herren B'], ['Herren C']]);
		const [a, b, c] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);

		const an = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: cm.mitgliedId, trotzdem: true }, { id: String(a) })
		);
		expect(await antwortVon(an)).toEqual([200, {}]);
		const id = { id: String(await anmeldungIn(a, cm.mitgliedId)) };
		const weiter = await postVerschieben(s.d, post(cm, { kategorieId: b, trotzdem: true }, id));
		expect(await antwortVon(weiter)).toEqual([200, {}]);
		expect(await antwortVon(await postAnmeldungLoeschen(s.d, post(cm, {}, id)))).toEqual([200, {}]);
		const eigenerAntrag = { id: String(await antrag(c, cm.mitgliedId, t.jetzt)) };
		const ja = await postEntscheid(s.d, post(cm, { bestaetigt: true }, eigenerAntrag));
		expect(await antwortVon(ja)).toEqual([200, {}]);

		// Danach eine Meldung an einen anderen Spieler: Sie ist die einzige.
		const r3 = await spieler('R3');
		const fremd = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: r3.mitgliedId }, { id: String(a) })
		);
		expect(await antwortVon(fremd)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails).toHaveLength(1));
		expect(s.mails[0].an).toBe(r3.email);

		const verlauf = await db
			.select({
				urheberArt: aenderung.urheberArt,
				von: aenderung.urheberMitgliedId,
				aktion: aenderung.aktion,
				detail: aenderung.detail
			})
			.from(aenderung)
			.where(eq(aenderung.mitgliedId, cm.mitgliedId))
			.orderBy(aenderung.id);
		const eintrag = (aktion: string) => ({
			urheberArt: 'admin',
			von: cm.mitgliedId,
			aktion,
			detail: null
		});
		expect(verlauf).toEqual([
			eintrag('cm-anmeldung-geaendert'),
			eintrag('cm-anmeldung-geaendert'),
			eintrag('cm-anmeldung-geaendert'),
			eintrag('cm-anmeldung-geaendert')
		]);
	});

	test('A-ANMELDUNG-06: Spielersuche nach Namen, Suchtext höchstens 100 Zeichen', async () => {
		const s = baue();
		const cm = await bestaetigt(s, ['cm']);
		const name = `Suche${randomUUID().slice(0, 8)}`;
		const r5 = await spieler('R5', name);
		const suche = (text: string) =>
			getSpieler(
				s.d,
				ereignis({
					konto: cm,
					method: 'GET',
					url: `http://localhost/api/admin/spieler?suche=${encodeURIComponent(text)}`
				})
			);
		const treffer = await suche(name.toLowerCase());
		expect(treffer.status).toBe(200);
		expect(await treffer.json()).toEqual([
			{
				mitgliedId: r5.mitgliedId,
				name: { vorname: 'Test', rufname: null, nachname: name },
				geschlecht: 'm',
				jahrgang: 1990,
				klassierung: 'R5'
			}
		]);
		expect(await antwortVon(await suche('z'.repeat(100)))).toEqual([200, []]);
		expect(await antwortVon(await suche('z'.repeat(101)))).toEqual([400, { fehler: 'eingabe' }]);
		expect(await antwortVon(await getSpieler(s.d, hole(cm)))).toEqual([200, []]);
	});

	test('A-ANMELDUNG-06, FR-26: Klassierung korrigieren, mit dem CM-Admin im Verlauf, ohne Meldung', async () => {
		const s = baue();
		const cm = await bestaetigt(s, ['cm']);
		const r3 = await spieler('R3');
		const id = { id: String(r3.mitgliedId) };
		for (const body of [{}, { klassierung: 'R10' }, { klassierung: 'r5' }, { klassierung: 5 }]) {
			const r = await postKlassierung(s.d, post(cm, body, id));
			expect([body, ...(await antwortVon(r))]).toEqual([body, 400, { fehler: 'eingabe' }]);
		}
		expect(
			await antwortVon(await postKlassierung(s.d, post(cm, { klassierung: 'R5' }, id)))
		).toEqual([200, {}]);
		const [m] = await db
			.select({ klassierung: mitglied.klassierung })
			.from(mitglied)
			.where(eq(mitglied.id, r3.mitgliedId));
		expect(m.klassierung).toBe('R5');
		const verlauf = await db
			.select({ urheberArt: aenderung.urheberArt, von: aenderung.urheberMitgliedId })
			.from(aenderung)
			.where(eq(aenderung.mitgliedId, r3.mitgliedId));
		expect(verlauf).toEqual([{ urheberArt: 'admin', von: cm.mitgliedId }]);
		const niemand = await postKlassierung(
			s.d,
			post(cm, { klassierung: 'R5' }, { id: '999999999' })
		);
		expect(niemand.status).toBe(404);
		// «Ohne Angabe keine Meldung» belegt der Test im Block «Häkchen der CM-Meldungen (FR-56)».
	});
});

// Doppel verwalten (#59 Etappe 2): Texte aus `cm/doppel-meldung.ts`, hier nur die Zustellung.
const DOPPEL_K = {
	art: 'doppel' as const,
	geschlecht: 'offen' as const,
	klassierungVon: null,
	klassierungBis: null,
	mindestsumme: 9
};

/** Erfundener Spieler mit festem Namen; `name` ist die Form in den Meldungen. */
async function doppelSpieler(vorname: string, klassierung: string | null = 'R5') {
	const nachname = `Doppeltest${Math.floor(Math.random() * 1e9)}`;
	const m = await legeMitgliedAn(db, { vorname, nachname });
	await db
		.update(mitglied)
		.set({ geschlecht: 'm', jahrgang: 1990, klassierung })
		.where(eq(mitglied.id, m.mitgliedId));
	return { ...m, name: `${vorname} ${nachname}` };
}

const mailsAn = (s: ReturnType<typeof baue>) =>
	s.mails.map((m) => [m.an, m.text.split('\n\n')[0]]).sort();

describe('«Nicht mehr dabei» (#110)', () => {
	test('Der CM-Admin bekommt die Liste, eine unbekannte Kategorie gibt 404, der Mitglieder-Admin 403', async () => {
		const t = await cmTurnier([['Herren A']]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const k = { id: String(t.kategorien[0]) };
		const sp = await spieler('R3', 'Probeabgemeldet');
		const [a] = await db
			.insert(anmeldung)
			.values({
				kategorieId: t.kategorien[0],
				status: 'zurueckgezogen',
				angemeldetAm: t.jetzt,
				geaendertAm: new Date(t.jetzt.getTime() + 86_400_000)
			})
			.returning({ id: anmeldung.id });
		await db.insert(anmeldungSpieler).values({ anmeldungId: a.id, mitgliedId: sp.mitgliedId });

		const r = await getNichtMehrDabei(s.d, hole(cm, k));
		expect(await antwortVon(r)).toEqual([
			200,
			[
				{
					mitgliedId: sp.mitgliedId,
					name: { rufname: null, vorname: expect.any(String), nachname: 'Probeabgemeldet' },
					mitgliedStatus: 'aktiv',
					angemeldetAm: t.jetzt.toISOString(),
					zurueckgezogenAm: new Date(t.jetzt.getTime() + 86_400_000).toISOString(),
					abgelehnt: false
				}
			]
		]);
		expect((await getNichtMehrDabei(s.d, hole(cm, { id: '999999999' }))).status).toBe(404);
		expect((await getNichtMehrDabei(s.d, hole(cm, { id: 'x' }))).status).toBe(404);
		const mitglieder = await bestaetigt(s, ['mitglieder']);
		expect(await antwortVon(await getNichtMehrDabei(s.d, hole(mitglieder, k)))).toEqual([
			403,
			{ fehler: 'kein-admin' }
		]);
	});
});

describe('Doppel verwalten (#59 Etappe 2)', () => {
	test('A-ANMELDUNG-06, FR-46, FR-47: Paar von Hand anmelden warnt, Meldung an beide, Liste lesbar', async () => {
		const t = await cmTurnier([['Doppel A', DOPPEL_K]]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const k = { id: String(t.kategorien[0]) };
		const a = await doppelSpieler('Anna', 'R3');
		const b = await doppelSpieler('Berta', 'R3');

		const ids = [a.mitgliedId, b.mitgliedId];
		const warn = await postDoppelVonHand(s.d, post(cm, { mitgliedIds: ids }, k));
		expect(await antwortVon(warn)).toEqual([
			409,
			{ fehler: 'warnung', warnungen: ['passt-nicht'] }
		]);
		expect(s.mails).toEqual([]);
		const ok = await postDoppelVonHand(s.d, post(cm, { mitgliedIds: ids, trotzdem: true }, k));
		expect(await antwortVon(ok)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails).toHaveLength(2));
		const text = (partner: string) =>
			`Der CM-Admin hat dich mit ${partner} für «Doppel A» angemeldet. Partner und Gegner sehen deine E-Mail und Telefonnummer.`;
		expect(mailsAn(s)).toEqual(
			[
				[a.email, text(b.name)],
				[b.email, text(a.name)]
			].sort()
		);
		const liste = await getDoppel(s.d, hole(cm, k));
		expect(liste.status).toBe(200);
		const { paare } = await liste.json();
		expect(paare).toHaveLength(1);
		// K-42: im Turnierjahr mit Kontaktdaten (Zeit aus den Diensten).
		expect(paare[0].spieler.map((x: { email: string }) => x.email).sort()).toEqual(
			[a.email, b.email].sort()
		);
		const doppelt = await postDoppelVonHand(s.d, post(cm, { mitgliedIds: ids, trotzdem: true }, k));
		expect(await antwortVon(doppelt)).toEqual([409, { fehler: 'schon-angemeldet' }]);
		expect((await getDoppel(s.d, hole(cm, { id: '999999999' }))).status).toBe(404);
		const einzel = String(await kategorieIn(t.id, 'Einzel'));
		expect((await getDoppel(s.d, hole(cm, { id: einzel }))).status).toBe(404);
	});

	test('A-ANMELDUNG-06, FR-46: Paar von Hand prüft den Körper und die Rolle', async () => {
		const t = await cmTurnier([['Doppel A', DOPPEL_K]], false);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const mytco = await bestaetigt(s, ['mytco']);
		const k = { id: String(t.kategorien[0]) };
		const a = await doppelSpieler('Anna');
		for (const body of [
			{},
			{ mitgliedIds: [] },
			{ mitgliedIds: [1, 1] },
			{ mitgliedIds: [1, 2, 3] },
			{ mitgliedIds: ['1'] },
			{ mitgliedIds: [1.5] },
			{ mitgliedIds: 1 },
			{ mitgliedIds: [a.mitgliedId], trotzdem: 'ja' }
		]) {
			const r = await postDoppelVonHand(s.d, post(cm, body, k));
			expect([body, ...(await antwortVon(r))]).toEqual([body, 400, { fehler: 'eingabe' }]);
		}
		const vor = await postDoppelVonHand(s.d, post(cm, { mitgliedIds: [a.mitgliedId] }, k));
		expect(await antwortVon(vor)).toEqual([409, { fehler: 'vorbereitung' }]);
		expect((await getDoppel(s.d, hole(mytco, k))).status).toBe(200);
		for (const fn of [
			postDoppelVonHand,
			postZusammenlegen,
			postPartnerAendern,
			postAnfrageAlsPaar,
			postAnfrageLoeschen
		]) {
			const r = await fn(s.d, post(mytco, { mitgliedIds: [a.mitgliedId] }, k));
			expect([r.status, await r.json()]).toEqual([403, { fehler: 'kein-recht' }]);
		}
		expect(s.mails).toEqual([]);
	});

	test('FR-46, FR-47: zusammenlegen und Partner ändern melden den Betroffenen', async () => {
		const t = await cmTurnier([['Doppel A', DOPPEL_K]]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const kid = t.kategorien[0];
		const a = await doppelSpieler('Anna');
		const b = await doppelSpieler('Berta');
		const c = await doppelSpieler('Clara');
		for (const x of [a, b, c]) {
			const r = await postDoppelVonHand(
				s.d,
				post(cm, { mitgliedIds: [x.mitgliedId] }, { id: String(kid) })
			);
			expect(r.status).toBe(200);
		}
		await vi.waitFor(() => expect(s.mails).toHaveLength(3));
		s.mails.length = 0;
		const idA = await anmeldungIn(kid, a.mitgliedId);
		const idB = await anmeldungIn(kid, b.mitgliedId);
		const p = { id: String(idA) };

		for (const body of [{}, { mitAnmeldungId: '1' }, { mitAnmeldungId: idB, trotzdem: 1 }]) {
			const r = await postZusammenlegen(s.d, post(cm, body, p));
			expect([body, ...(await antwortVon(r))]).toEqual([body, 400, { fehler: 'eingabe' }]);
		}
		const zusammen = await postZusammenlegen(s.d, post(cm, { mitAnmeldungId: idB }, p));
		expect(await antwortVon(zusammen)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails.length).toBeGreaterThanOrEqual(2));
		expect(s.mails.map((m) => m.an).sort()).toEqual([a.email, b.email].sort());
		s.mails.length = 0;
		expect((await postZusammenlegen(s.d, post(cm, { mitAnmeldungId: idB }, p))).status).toBe(404);

		for (const body of [
			{},
			{ bleibtId: a.mitgliedId },
			{ bleibtId: a.mitgliedId, neuId: '3' },
			{ bleibtId: a.mitgliedId, neuId: c.mitgliedId, trotzdem: 'x' }
		]) {
			const r = await postPartnerAendern(s.d, post(cm, body, p));
			expect([body, ...(await antwortVon(r))]).toEqual([body, 400, { fehler: 'eingabe' }]);
		}
		// `bleibtId` gehört nicht zum Paar: Fehler der Eingabe.
		const fremd = await postPartnerAendern(
			s.d,
			post(cm, { bleibtId: c.mitgliedId, neuId: null }, p)
		);
		expect(await antwortVon(fremd)).toEqual([400, { fehler: 'eingabe' }]);
		const neu = await postPartnerAendern(
			s.d,
			post(cm, { bleibtId: a.mitgliedId, neuId: c.mitgliedId }, p)
		);
		expect(await antwortVon(neu)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails).toHaveLength(3));
		expect(s.mails.map((m) => m.an).sort()).toEqual([a.email, b.email, c.email].sort());
		s.mails.length = 0;
		const [aktiv] = await db
			.select({ id: anmeldung.id })
			.from(anmeldung)
			.innerJoin(anmeldungSpieler, eq(anmeldungSpieler.anmeldungId, anmeldung.id))
			.where(
				and(
					eq(anmeldung.kategorieId, kid),
					eq(anmeldung.status, 'bestaetigt'),
					eq(anmeldungSpieler.mitgliedId, c.mitgliedId)
				)
			);
		const idNeu = { id: String(aktiv.id) };
		const ohne = await postPartnerAendern(
			s.d,
			post(cm, { bleibtId: a.mitgliedId, neuId: null }, idNeu)
		);
		expect(await antwortVon(ohne)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails).toHaveLength(2));
	});

	test('FR-46, FR-47: Anfrage als Paar anmelden oder löschen, Meldung an den Anfragenden', async () => {
		const t = await cmTurnier([['Doppel A', DOPPEL_K]]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const kid = t.kategorien[0];
		const a = await doppelSpieler('Anna');
		const b = await doppelSpieler('Berta');
		const c = await doppelSpieler('Clara');
		const [x] = await db
			.insert(partnerAnfrage)
			.values({ kategorieId: kid, vonId: a.mitgliedId, anId: b.mitgliedId, gestelltAm: t.jetzt })
			.returning({ id: partnerAnfrage.id });
		const [y] = await db
			.insert(partnerAnfrage)
			.values({ kategorieId: kid, vonId: c.mitgliedId, anId: b.mitgliedId, gestelltAm: t.jetzt })
			.returning({ id: partnerAnfrage.id });

		const weg = await postAnfrageLoeschen(s.d, post(cm, {}, { id: String(y.id) }));
		expect(await antwortVon(weg)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails).toHaveLength(1));
		expect(mailsAn(s)).toEqual([
			[c.email, `Deine Anfrage an ${b.name} für «Doppel A» ist hinfällig.`]
		]);
		expect((await postAnfrageLoeschen(s.d, post(cm, {}, { id: String(y.id) }))).status).toBe(404);
		expect((await postAnfrageLoeschen(s.d, post(cm, {}, { id: 'x' }))).status).toBe(404);
		s.mails.length = 0;

		const bad = await postAnfrageAlsPaar(s.d, post(cm, { trotzdem: 'ja' }, { id: String(x.id) }));
		expect(await antwortVon(bad)).toEqual([400, { fehler: 'eingabe' }]);
		const paar = await postAnfrageAlsPaar(s.d, post(cm, {}, { id: String(x.id) }));
		expect(await antwortVon(paar)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails.length).toBeGreaterThanOrEqual(2));
		expect(s.mails.map((m) => m.an).sort()).toEqual([a.email, b.email].sort());
		expect((await postAnfrageAlsPaar(s.d, post(cm, {}, { id: String(x.id) }))).status).toBe(404);
	});

	test('FR-46, FR-47: verschieben und löschen gehen bei Doppel über die Doppel-Logik', async () => {
		const t = await cmTurnier([
			['Doppel A', DOPPEL_K],
			['Doppel B', DOPPEL_K]
		]);
		const [ka, kb] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const a = await doppelSpieler('Anna');
		const b = await doppelSpieler('Berta');
		const ok = await postDoppelVonHand(
			s.d,
			post(cm, { mitgliedIds: [a.mitgliedId, b.mitgliedId] }, { id: String(ka) })
		);
		expect(ok.status).toBe(200);
		await vi.waitFor(() => expect(s.mails).toHaveLength(2));
		s.mails.length = 0;
		const id = { id: String(await anmeldungIn(ka, a.mitgliedId)) };

		const weiter = await postVerschieben(s.d, post(cm, { kategorieId: kb }, id));
		expect(await antwortVon(weiter)).toEqual([200, {}]);
		expect((await statusVon(Number(id.id))).kategorieId).toBe(kb);
		await vi.waitFor(() => expect(s.mails).toHaveLength(2));
		expect(s.mails.map((m) => m.an).sort()).toEqual([a.email, b.email].sort());
		s.mails.length = 0;

		const loeschen = await postAnmeldungLoeschen(s.d, post(cm, {}, id));
		expect(await antwortVon(loeschen)).toEqual([200, {}]);
		expect((await statusVon(Number(id.id))).status).toBe('zurueckgezogen');
		await vi.waitFor(() => expect(s.mails).toHaveLength(2));
		expect(mailsAn(s)[0][1]).toBe('Der CM-Admin hat eure Anmeldung für «Doppel B» gelöscht.');
		expect((await postAnmeldungLoeschen(s.d, post(cm, {}, id))).status).toBe(404);
		const fremd = await postVerschieben(s.d, post(cm, { kategorieId: ka }, { id: '999999999' }));
		expect(fremd.status).toBe(404);
	});

	test('FR-46, FR-48, FR-56: Suchenden löschen: die andere Seite einer Anfrage bekommt die Meldung nur mit Häkchen', async () => {
		const t = await cmTurnier([
			['Doppel A', DOPPEL_K],
			['Doppel B', DOPPEL_K]
		]);
		const [ka, kb] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const a = await doppelSpieler('Anna');
		const b = await doppelSpieler('Berta');
		const loescheMitAnfrage = async (k: number, koerper: object) => {
			await postDoppelVonHand(
				s.d,
				post(cm, { mitgliedIds: [a.mitgliedId], benachrichtigen: false }, { id: String(k) })
			);
			await db
				.insert(partnerAnfrage)
				.values({ kategorieId: k, vonId: b.mitgliedId, anId: a.mitgliedId, gestelltAm: t.jetzt });
			const id = { id: String(await anmeldungIn(k, a.mitgliedId)) };
			expect(await antwortVon(await postAnmeldungLoeschen(s.d, post(cm, koerper, id)))).toEqual([
				200,
				{}
			]);
			expect(
				await db.select().from(partnerAnfrage).where(eq(partnerAnfrage.kategorieId, k))
			).toEqual([]);
		};

		await loescheMitAnfrage(ka, { benachrichtigen: false });
		await loescheMitAnfrage(kb, {});
		// Nur der zweite Lauf meldet: an Anna und an Berta.
		await vi.waitFor(() => expect(s.mails).toHaveLength(2));
		expect(s.mails.map((m) => m.an).sort()).toEqual([a.email, b.email].sort());
		expect(mailsAn(s).map((m) => m[1])).toContainEqual(
			expect.stringMatching(/^Die Anfrage mit Anna .* für «Doppel B» ist hinfällig\.$/)
		);
	});

	test('FR-35, FR-36: offene Anfragen mit Meldung gelöscht, beim Absagen und beim Wechsel der Art', async () => {
		const t = await cmTurnier([
			['Doppel A', DOPPEL_K],
			['Doppel B', DOPPEL_K]
		]);
		const [ka, kb] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const a = await doppelSpieler('Anna');
		const b = await doppelSpieler('Berta');
		for (const k of [ka, kb]) {
			await db
				.insert(partnerAnfrage)
				.values({ kategorieId: k, vonId: a.mitgliedId, anId: b.mitgliedId, gestelltAm: t.jetzt });
		}

		const absage = await postKategorieAbsagen(s.d, post(cm, {}, { id: String(ka) }));
		expect(await antwortVon(absage)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails).toHaveLength(1));
		expect(mailsAn(s)).toEqual([
			[a.email, `Deine Anfrage an ${b.name} für «Doppel A» ist hinfällig.`]
		]);
		s.mails.length = 0;

		const wechsel = await postKategorie(
			s.d,
			post(cm, { ...EINZEL, name: 'Einzel neu' }, { id: String(kb) })
		);
		expect(await antwortVon(wechsel)).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails).toHaveLength(1));
		expect(mailsAn(s)).toEqual([
			[a.email, `Deine Anfrage an ${b.name} für «Doppel B» ist hinfällig.`]
		]);
		const rest = await db
			.select()
			.from(partnerAnfrage)
			.where(eq(partnerAnfrage.vonId, a.mitgliedId));
		expect(rest).toEqual([]);
		// Ohne offene Anfragen kommt keine Meldung.
		s.mails.length = 0;
		const nochmal = await postKategorie(
			s.d,
			post(cm, { ...EINZEL, name: 'Einzel neu 2' }, { id: String(kb) })
		);
		expect(nochmal.status).toBe(200);
		expect(s.mails).toEqual([]);
	});
});

// FR-56: Häkchen «Mitglied benachrichtigen»; die CM-Aktionen melden ohne Angabe, die Klassierung
// nicht. Wildcard-Entscheid und Kategorie ändern melden immer.
describe('Häkchen der CM-Meldungen (FR-56)', () => {
	/** Name der Einzel-Kategorie, über die `nurDieseMeldung` eine Meldung auslöst. */
	const PROBE = 'Probe';

	/**
	 * «Keine Meldung» beweisen: Meldungen gehen ohne Warten raus. Darum danach eine Aktion mit
	 * Meldung (von Hand anmelden in `PROBE`), auf genau diese Mail warten und prüfen, dass nur sie
	 * da ist.
	 */
	async function nurDieseMeldung(
		s: ReturnType<typeof baue>,
		cm: AngemeldetesKonto,
		turnierId: number,
		probeId: number
	) {
		const zeuge = await spieler('R3');
		const r = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: zeuge.mitgliedId, trotzdem: true }, { id: String(probeId) })
		);
		expect(await antwortVon(r)).toEqual([200, {}]);
		const erwartet = meldung(
			zeuge.email,
			`Der CM-Admin hat dich in «${PROBE}» angemeldet. Gegner sehen deine E-Mail und Telefonnummer.`,
			turnierId
		);
		await vi.waitFor(() => expect(s.mails).toContainEqual(erwartet));
		expect(s.mails).toEqual([erwartet]);
	}

	const klassierungMail = (an: string) => ({
		an,
		betreff: 'Clubmeisterschaft',
		text: `Der CM-Admin hat deine Klassierung geändert.\n\n${ADRESSE}/profil`
	});

	test('FR-56: verschieben mit benachrichtigen false meldet nicht; ebenso von Hand anmelden und löschen', async () => {
		const t = await cmTurnier([['Herren A'], ['Herren B'], [PROBE]]);
		const [a, b, probe] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const r3 = await spieler('R3');
		const an = await postAnmeldungVonHand(
			s.d,
			post(cm, { mitgliedId: r3.mitgliedId, benachrichtigen: false }, { id: String(a) })
		);
		expect(await antwortVon(an)).toEqual([200, {}]);
		const anmeldungId = await anmeldungIn(a, r3.mitgliedId);
		const id = { id: String(anmeldungId) };
		const weiter = await postVerschieben(
			s.d,
			post(cm, { kategorieId: b, benachrichtigen: false }, id)
		);
		expect(await antwortVon(weiter)).toEqual([200, {}]);
		expect(await statusVon(anmeldungId)).toEqual({ status: 'bestaetigt', kategorieId: b });
		const weg = await postAnmeldungLoeschen(s.d, post(cm, { benachrichtigen: false }, id));
		expect(await antwortVon(weg)).toEqual([200, {}]);
		expect((await statusVon(anmeldungId)).status).toBe('zurueckgezogen');
		await nurDieseMeldung(s, cm, t.id, probe);
	});

	test('FR-56: Doppel mit benachrichtigen false meldet keinem der Beteiligten', async () => {
		const t = await cmTurnier([['Doppel A', DOPPEL_K], ['Doppel B', DOPPEL_K], [PROBE]]);
		const [ka, kb, probe] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const [a, b, c, d, e, f, g, h] = [
			await doppelSpieler('Anna'),
			await doppelSpieler('Berta'),
			await doppelSpieler('Clara'),
			await doppelSpieler('Dora'),
			await doppelSpieler('Emma'),
			await doppelSpieler('Frieda'),
			await doppelSpieler('Greta'),
			await doppelSpieler('Hanna')
		];
		const ohne = { benachrichtigen: false };
		const ok = async (r: Response) => expect(await antwortVon(r)).toEqual([200, {}]);

		// Paar von Hand, Partner ändern, verschieben, löschen.
		await ok(
			await postDoppelVonHand(
				s.d,
				post(cm, { mitgliedIds: [a.mitgliedId, b.mitgliedId], ...ohne }, { id: String(ka) })
			)
		);
		const paar = { id: String(await anmeldungIn(ka, a.mitgliedId)) };
		await ok(
			await postPartnerAendern(
				s.d,
				post(cm, { bleibtId: a.mitgliedId, neuId: c.mitgliedId, ...ohne }, paar)
			)
		);
		const neu = { id: String(await anmeldungIn(ka, c.mitgliedId)) };
		await ok(await postVerschieben(s.d, post(cm, { kategorieId: kb, ...ohne }, neu)));
		expect((await statusVon(Number(neu.id))).kategorieId).toBe(kb);
		await ok(await postAnmeldungLoeschen(s.d, post(cm, ohne, neu)));
		expect((await statusVon(Number(neu.id))).status).toBe('zurueckgezogen');

		// Zwei Suchende zusammenlegen.
		for (const x of [d, e]) {
			await ok(
				await postDoppelVonHand(
					s.d,
					post(cm, { mitgliedIds: [x.mitgliedId], ...ohne }, { id: String(ka) })
				)
			);
		}
		const idD = await anmeldungIn(ka, d.mitgliedId);
		const idE = await anmeldungIn(ka, e.mitgliedId);
		await ok(
			await postZusammenlegen(s.d, post(cm, { mitAnmeldungId: idE, ...ohne }, { id: String(idD) }))
		);

		// Anfrage als Paar anmelden und Anfrage löschen.
		const [x] = await db
			.insert(partnerAnfrage)
			.values({ kategorieId: ka, vonId: f.mitgliedId, anId: g.mitgliedId, gestelltAm: t.jetzt })
			.returning({ id: partnerAnfrage.id });
		const [y] = await db
			.insert(partnerAnfrage)
			.values({ kategorieId: ka, vonId: h.mitgliedId, anId: g.mitgliedId, gestelltAm: t.jetzt })
			.returning({ id: partnerAnfrage.id });
		await ok(await postAnfrageLoeschen(s.d, post(cm, ohne, { id: String(y.id) })));
		await ok(await postAnfrageAlsPaar(s.d, post(cm, ohne, { id: String(x.id) })));
		expect(await anmeldungIn(ka, f.mitgliedId)).toBe(await anmeldungIn(ka, g.mitgliedId));

		await nurDieseMeldung(s, cm, t.id, probe);
	});

	test('FR-56: Kategorie absagen mit false meldet hinfällige Anfragen nicht', async () => {
		const t = await cmTurnier([['Doppel A', DOPPEL_K], [PROBE]]);
		const [ka, probe] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const a = await doppelSpieler('Anna');
		const b = await doppelSpieler('Berta');
		await db
			.insert(partnerAnfrage)
			.values({ kategorieId: ka, vonId: a.mitgliedId, anId: b.mitgliedId, gestelltAm: t.jetzt });

		const absage = await postKategorieAbsagen(
			s.d,
			post(cm, { benachrichtigen: false }, { id: String(ka) })
		);
		expect(await antwortVon(absage)).toEqual([200, {}]);
		// Abgesagt und Anfrage gelöscht wie mit Häkchen; nur die Meldung fällt weg.
		expect((await ladeKategorie(db, ka))?.status).toBe('abgesagt');
		const rest = await db
			.select()
			.from(partnerAnfrage)
			.where(eq(partnerAnfrage.vonId, a.mitgliedId));
		expect(rest).toEqual([]);
		await nurDieseMeldung(s, cm, t.id, probe);
	});

	test('FR-56: Klassierung mit true meldet «Der CM-Admin hat deine Klassierung geändert.», ohne Angabe nicht', async () => {
		const s = baue();
		const cm = await bestaetigt(s, ['cm']);
		const ohne = await spieler('R3');
		const mit = await spieler('R3');
		const r = await postKlassierung(
			s.d,
			post(cm, { klassierung: 'R5' }, { id: String(ohne.mitgliedId) })
		);
		expect(await antwortVon(r)).toEqual([200, {}]);
		// Die eigene Klassierung meldet auch mit Häkchen nicht.
		const selbst = await postKlassierung(
			s.d,
			post(cm, { klassierung: 'R6', benachrichtigen: true }, { id: String(cm.mitgliedId) })
		);
		expect(await antwortVon(selbst)).toEqual([200, {}]);
		const ja = await postKlassierung(
			s.d,
			post(cm, { klassierung: 'R7', benachrichtigen: true }, { id: String(mit.mitgliedId) })
		);
		expect(await antwortVon(ja)).toEqual([200, {}]);
		const erwartet = klassierungMail(mit.email);
		await vi.waitFor(() => expect(s.mails).toContainEqual(erwartet));
		expect(s.mails).toEqual([erwartet]);
		// Die Meldung nennt den neuen Wert nicht (DS-05).
		expect(s.mails[0].text).not.toContain('R7');
	});

	test('FR-56: Klassierung mit true und gleichem Wert meldet nicht', async () => {
		const s = baue();
		const cm = await bestaetigt(s, ['cm']);
		const gleich = await spieler('R3');
		const mit = await spieler('R3');
		const r = await postKlassierung(
			s.d,
			post(cm, { klassierung: 'R3', benachrichtigen: true }, { id: String(gleich.mitgliedId) })
		);
		expect(await antwortVon(r)).toEqual([200, {}]);
		const ja = await postKlassierung(
			s.d,
			post(cm, { klassierung: 'R4', benachrichtigen: true }, { id: String(mit.mitgliedId) })
		);
		expect(await antwortVon(ja)).toEqual([200, {}]);
		const erwartet = klassierungMail(mit.email);
		await vi.waitFor(() => expect(s.mails).toContainEqual(erwartet));
		expect(s.mails).toEqual([erwartet]);
	});

	test('FR-56: Wildcard-Entscheid meldet auch mit benachrichtigen false', async () => {
		const t = await cmTurnier([['Herren A']]);
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const r8 = await spieler('R8');
		const id = { id: String(await antrag(t.kategorien[0], r8.mitgliedId, t.jetzt)) };
		const r = await postEntscheid(s.d, post(cm, { bestaetigt: true, benachrichtigen: false }, id));
		expect(await antwortVon(r)).toEqual([200, {}]);
		await vi.waitFor(() =>
			expect(s.mails).toEqual([
				meldung(r8.email, 'Deine Wildcard für «Herren A» ist bestätigt.', t.id)
			])
		);
	});

	test('FR-56: benachrichtigen von falschem Typ → 400, nichts geändert (Einzel, Doppel, Absagen, Anfrage löschen, Klassierung)', async () => {
		const t = await cmTurnier([
			['Herren A'],
			['Herren B'],
			['Doppel A', DOPPEL_K],
			['Doppel B', DOPPEL_K]
		]);
		// Doppel B ohne Anmeldungen, aber mit offener Anfrage: Absagen ginge dort durch.
		const [a, b, ka, kb] = t.kategorien;
		const s = baue(t.jetzt);
		const cm = await bestaetigt(s, ['cm']);
		const r3 = await spieler('R3');
		expect(await meldeAn(db, a, r3.mitgliedId, t.jetzt)).toBe('ok');
		const einzelId = await anmeldungIn(a, r3.mitgliedId);
		const einzel = { id: String(einzelId) };
		const p = await doppelSpieler('Anna');
		const q = await doppelSpieler('Berta');
		const c = await doppelSpieler('Clara');
		const paarAn = await postDoppelVonHand(
			s.d,
			post(
				cm,
				{ mitgliedIds: [p.mitgliedId, q.mitgliedId], benachrichtigen: false },
				{ id: String(ka) }
			)
		);
		expect(paarAn.status).toBe(200);
		const paarId = await anmeldungIn(ka, p.mitgliedId);
		const paar = { id: String(paarId) };
		const [offen] = await db
			.insert(partnerAnfrage)
			.values({ kategorieId: kb, vonId: c.mitgliedId, anId: p.mitgliedId, gestelltAm: t.jetzt })
			.returning({ id: partnerAnfrage.id });

		for (const falsch of [1, 'ja', null]) {
			const fall = (r: Response) => antwortVon(r).then((x) => [falsch, ...x]);
			const fehler = [falsch, 400, { fehler: 'eingabe' }];
			expect(
				await fall(
					await postVerschieben(s.d, post(cm, { kategorieId: b, benachrichtigen: falsch }, einzel))
				)
			).toEqual(fehler);
			expect(
				await fall(await postAnmeldungLoeschen(s.d, post(cm, { benachrichtigen: falsch }, einzel)))
			).toEqual(fehler);
			expect(
				await fall(
					await postPartnerAendern(
						s.d,
						post(cm, { bleibtId: p.mitgliedId, neuId: c.mitgliedId, benachrichtigen: falsch }, paar)
					)
				)
			).toEqual(fehler);
			expect(
				await fall(await postAnmeldungLoeschen(s.d, post(cm, { benachrichtigen: falsch }, paar)))
			).toEqual(fehler);
			expect(
				await fall(
					await postKategorieAbsagen(s.d, post(cm, { benachrichtigen: falsch }, { id: String(kb) }))
				)
			).toEqual(fehler);
			expect(
				await fall(
					await postAnfrageLoeschen(
						s.d,
						post(cm, { benachrichtigen: falsch }, { id: String(offen.id) })
					)
				)
			).toEqual(fehler);
			expect(
				await fall(
					await postKlassierung(
						s.d,
						post(cm, { klassierung: 'R5', benachrichtigen: falsch }, { id: String(r3.mitgliedId) })
					)
				)
			).toEqual(fehler);
		}
		expect(await statusVon(einzelId)).toEqual({ status: 'bestaetigt', kategorieId: a });
		expect(await statusVon(paarId)).toEqual({ status: 'bestaetigt', kategorieId: ka });
		expect(await anmeldungIn(ka, q.mitgliedId)).toBe(paarId);
		expect((await ladeKategorie(db, kb))?.status).toBe('aktiv');
		// Die offene Anfrage steht noch (weder Absagen noch Anfrage löschen ging durch).
		const anfragen = await db
			.select({ id: partnerAnfrage.id, von: partnerAnfrage.vonId })
			.from(partnerAnfrage)
			.where(eq(partnerAnfrage.kategorieId, kb));
		expect(anfragen).toEqual([{ id: offen.id, von: c.mitgliedId }]);
		const [m] = await db
			.select({ klassierung: mitglied.klassierung })
			.from(mitglied)
			.where(eq(mitglied.id, r3.mitgliedId));
		expect(m.klassierung).toBe('R3');
	});
});

// Die 13 aus der Rechte-Schleife über TURNIER_SCHNITTSTELLEN (Schritt 11): dieselben Fälle je
// Eintrag der eigenen Liste.
describe('Rechte der Anmeldungs-Verwaltung', () => {
	test('RR-07: ohne Rolle 403, unbestätigt 403 unbestaetigt, MyTCO-Admin nur lesend, Mitglieder- und Lizenz-Admin 403, ändernd ohne JSON 415', async () => {
		const s = baue();
		const normal = await einloggen((await legeMitgliedAn(db)).kontoId);
		const unbestaetigt = await einloggen((await legeMitgliedAn(db, { rollen: ['cm'] })).kontoId);
		const cm = await bestaetigt(s, ['cm']);
		const mytco = await bestaetigt(s, ['mytco']);
		const mitglieder = await bestaetigt(s, ['mitglieder']);
		// `lizenz` öffnet die Verwaltung noch nicht und kann sie darum auch nicht bestätigen.
		const lizenz = await einloggen((await legeMitgliedAn(db, { rollen: ['lizenz'] })).kontoId);
		const mach = (name: string, konto?: AngemeldetesKonto) =>
			ereignis({
				method: name.startsWith('get') ? 'GET' : 'POST',
				body: {},
				params: { id: '999999999' },
				konto
			});
		expect(Object.keys(CM_ADMIN_SCHNITTSTELLEN)).toHaveLength(14);
		for (const [name, fn] of Object.entries(CM_ADMIN_SCHNITTSTELLEN)) {
			const ohne = await fn(s.d, mach(name));
			expect([name, ohne.status, await ohne.json()]).toEqual([name, 401, { fehler: 'abgemeldet' }]);
			const keine = await fn(s.d, mach(name, normal));
			expect([name, keine.status, await keine.json()]).toEqual([
				name,
				403,
				{ fehler: 'kein-admin' }
			]);
			const unb = await fn(s.d, mach(name, unbestaetigt));
			expect([name, unb.status, await unb.json()]).toEqual([name, 403, { fehler: 'unbestaetigt' }]);
			const a = await fn(s.d, mach(name, cm));
			expect([name, a.status]).not.toContain(401);
			expect([name, a.status]).not.toContain(403);
			// Regel 3: Der MyTCO-Admin liest; Regel 4: Der Mitglieder-Admin vertritt den CM-Admin nicht.
			const m = await fn(s.d, mach(name, mytco));
			if (name.startsWith('post')) {
				expect([name, m.status, await m.json()]).toEqual([name, 403, { fehler: 'kein-recht' }]);
			} else {
				expect([name, m.status]).not.toContain(403);
			}
			const v = await fn(s.d, mach(name, mitglieder));
			expect([name, v.status, await v.json()]).toEqual([name, 403, { fehler: 'kein-admin' }]);
			const l = await fn(s.d, mach(name, lizenz));
			expect([name, l.status, await l.json()]).toEqual([name, 403, { fehler: 'kein-admin' }]);
			if (name.startsWith('post')) {
				const roh = ereignis({
					konto: cm,
					body: 'x',
					contentType: 'text/plain',
					params: { id: '1' }
				});
				expect([name, (await fn(s.d, roh)).status]).toEqual([name, 415]);
			}
		}
		// Abgewiesenes und Unbekanntes meldet niemandem etwas.
		expect(s.mails).toEqual([]);
	});
});
