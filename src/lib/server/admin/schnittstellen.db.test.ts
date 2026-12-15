import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, test, vi } from 'vitest';
import { ereignis } from '../../../../tests/hilfen/anfrage.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { turnierjahre } from '../../../../tests/hilfen/turnierjahre.ts';
import { erstelleDb } from '../db/index.ts';
import {
	anmeldung,
	anmeldungSpieler,
	kontoRolle,
	mitglied,
	partnerAnfrage,
	sitzung
} from '../db/schema.ts';
import type { MitteilungAdminDienste } from '../mitteilung/typen.ts';
import { legeKategorieAn, legeTurnierAn } from '../turnier/turniere.ts';
import { erstelleBremsen } from '../login/bremse.ts';
import { antwort } from '../http.ts';
import { getSitzung } from '../sitzung/schnittstellen.ts';
import { erstelleSitzung, pruefeSitzung, type AngemeldetesKonto } from '../login/sitzung.ts';
import {
	ADMIN_SCHNITTSTELLEN,
	postMitglied,
	postMitglieder,
	postRolleEntziehen,
	postRolleVergeben,
	postSitzungen,
	getBriefe,
	postBriefe,
	postBrief,
	postEinlesen,
	postEinlesenVorschau,
	postAustritt,
	postWiedereintritt,
	postLoeschen,
	postLoeschenRueckgaengig,
	getMitglied,
	getMitglieder,
	getVerlauf,
	getFairgate,
	postFairgate,
	getZugang,
	postZugang,
	postZugangCode
} from './schnittstellen.ts';
import { liest, schreibt, type AdminDienste } from './rechte.ts';
import { erstelleZugangDienst } from './zugang.ts';
import { erstelleHinweis } from './hinweis-mail.ts';
import { ladeMitglied } from './mitglieder.ts';
import { MAX_BRIEFE } from './briefe.ts';
import { setzeAnsicht } from './ansicht.ts';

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
const BRIEF = {
	schluessel: 'y'.repeat(40),
	adresse: ADRESSE,
	kontakt: 'kontakt@example.org'
};

function baue() {
	const post: { an: string; text: string }[] = [];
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
	const hinweis = vi.fn<AdminDienste['hinweis']>(async () => {});
	// Meldungen zum Doppel (FR-47): ohne VAPID gehen sie per E-Mail.
	const mails: { an: string; betreff: string; text: string }[] = [];
	const d: MitteilungAdminDienste = {
		db,
		zugang,
		hinweis,
		brief: BRIEF,
		jetzt: () => start,
		push: null,
		mailer: async (n) => {
			mails.push(n);
		},
		adresse: ADRESSE
	};
	return { d, post, hinweis, mails };
}

async function einloggen(kontoId: number): Promise<AngemeldetesKonto> {
	const kennung = await erstelleSitzung(db, kontoId, start);
	return (await pruefeSitzung(db, kennung, start))!.konto;
}

async function bestaetigterAdmin(
	s: ReturnType<typeof baue>,
	rollen: string[] = ['mytco', 'mitglieder']
) {
	const m = await legeMitgliedAn(db, { rollen });
	const konto = await einloggen(m.kontoId);
	await (
		await s.d.zugang.fordereCodeAn(konto)
	).arbeit;
	expect(await s.d.zugang.bestaetige(konto, s.post.at(-1)!.text.slice(0, 6))).toBe('ok');
	return { ...m, konto };
}

const ANGABEN = {
	vorname: 'Erika',
	nachname: 'Beispiel',
	strasse: 'Erfundenweg 1',
	plz: '4600',
	ort: 'Olten',
	email: 'erika.beispiel@example.org'
};

// Vollständiger Stand wie in `Detail.angaben`, für `vorher` beim Speichern.
const STAND = {
	mitgliedernummer: null,
	...ANGABEN,
	telefon: null,
	geschlecht: null,
	jahrgang: null,
	lizenznummer: null
};

const eindeutig = () => ({ ...ANGABEN, email: `neu-${crypto.randomUUID()}@example.org` });

describe('Admin-Schnittstellen', () => {
	test('RR-07, RR-09: jede Admin-Schnittstelle antwortet ohne Sitzung 401, ohne Rolle 403, unbestätigt 403', async () => {
		const s = baue();
		const normal = await einloggen((await legeMitgliedAn(db)).kontoId);
		const unbestaetigt = await einloggen(
			(await legeMitgliedAn(db, { rollen: ['mytco', 'mitglieder'] })).kontoId
		);
		const geschuetzt = Object.entries(ADMIN_SCHNITTSTELLEN).filter(
			([name]) =>
				!['getZugang', 'postZugang', 'postZugangCode', 'postAnsichtBeenden'].includes(name)
		);
		expect(geschuetzt).toHaveLength(22);
		for (const [name, fn] of geschuetzt) {
			const mach = (konto?: AngemeldetesKonto) =>
				ereignis({
					method: name.startsWith('get') ? 'GET' : 'POST',
					body: {},
					params: { id: '1' },
					konto
				});
			const ohne = await fn(s.d, mach());
			expect([name, ohne.status, await ohne.json()]).toEqual([name, 401, { fehler: 'abgemeldet' }]);
			const keine = await fn(s.d, mach(normal));
			expect([name, keine.status, await keine.json()]).toEqual([
				name,
				403,
				{ fehler: 'kein-admin' }
			]);
			const unb = await fn(s.d, mach(unbestaetigt));
			expect([name, unb.status, await unb.json()]).toEqual([name, 403, { fehler: 'unbestaetigt' }]);
			expect(ohne.headers.get('cache-control')).toBe('no-store');
		}
	});

	test('RR-07: cm bekommt an Admin-Endpunkten 403 kein-admin', async () => {
		const s = baue();
		const cm = await bestaetigterAdmin(s, ['cm']);
		// War Admin und CM; Admin wird entzogen: die bestätigte Sitzung verliert die Admin-Endpunkte sofort.
		const ehemals = await bestaetigterAdmin(s, ['mitglieder', 'cm']);
		await db
			.delete(kontoRolle)
			.where(and(eq(kontoRolle.kontoId, ehemals.kontoId), eq(kontoRolle.rolle, 'mitglieder')));
		const geschuetzt = Object.entries(ADMIN_SCHNITTSTELLEN).filter(
			([name]) =>
				!['getZugang', 'postZugang', 'postZugangCode', 'postAnsichtBeenden'].includes(name)
		);
		expect(geschuetzt).toHaveLength(22);
		for (const [name, fn] of geschuetzt) {
			for (const konto of [cm.konto, ehemals.konto]) {
				const r = await fn(
					s.d,
					ereignis({
						method: name.startsWith('get') ? 'GET' : 'POST',
						body: {},
						params: { id: '1' },
						konto
					})
				);
				expect([name, r.status, await r.json()]).toEqual([name, 403, { fehler: 'kein-admin' }]);
			}
		}
	});

	test('RR-07: getZugang nennt die Rollen', async () => {
		const s = baue();
		const status = async (konto: AngemeldetesKonto) =>
			(await getZugang(s.d, ereignis({ method: 'GET', konto }))).json();
		const cm = await legeMitgliedAn(db, { rollen: ['cm'] });
		expect(await status(await einloggen(cm.kontoId))).toEqual({
			bestaetigt: false,
			rollen: ['cm']
		});
		const beide = await bestaetigterAdmin(s, ['cm', 'mitglieder', 'lizenz', 'mytco']);
		expect(await status(beide.konto)).toEqual({
			bestaetigt: true,
			mitgliedId: beide.mitgliedId,
			rollen: ['mytco', 'mitglieder', 'cm']
		});
		const lizenz = await einloggen((await legeMitgliedAn(db, { rollen: ['lizenz'] })).kontoId);
		const r = await getZugang(s.d, ereignis({ method: 'GET', konto: lizenz }));
		expect([r.status, await r.json()]).toEqual([403, { fehler: 'kein-admin' }]);
	});

	test('RR-07, RR-09: liest und schreibt prüfen den Bereich, schreibt nur mit JSON', async () => {
		const s = baue();
		const ok = async (mitgliedId: number, koerper?: Record<string, unknown>) =>
			antwort(200, { mitgliedId, koerper });
		const lesen = (konto?: AngemeldetesKonto) =>
			liest(s.d, ereignis({ method: 'GET', konto }), 'cm', (id) => ok(id));
		const aendern = (konto?: AngemeldetesKonto, contentType?: string) =>
			schreibt(
				s.d,
				ereignis({ body: contentType ? '{}' : { a: 1 }, contentType, konto }),
				'cm',
				(urheber, koerper) => ok(urheber.mitgliedId, koerper)
			);

		const cm = await bestaetigterAdmin(s, ['cm']);
		const r = await lesen(cm.konto);
		expect([r.status, await r.json()]).toEqual([200, { mitgliedId: cm.mitgliedId }]);
		const a = await aendern(cm.konto);
		expect([a.status, await a.json()]).toEqual([
			200,
			{ mitgliedId: cm.mitgliedId, koerper: { a: 1 } }
		]);
		const t = await aendern(cm.konto, 'text/plain');
		expect([t.status, await t.json()]).toEqual([415, { fehler: 'format' }]);

		// Regel 3: Der MyTCO-Admin liest den CM-Bereich, schreiben darf er dort nicht.
		const mytco = await bestaetigterAdmin(s, ['mytco']);
		const l = await lesen(mytco.konto);
		expect([l.status, await l.json()]).toEqual([200, { mitgliedId: mytco.mitgliedId }]);
		const w = await aendern(mytco.konto);
		expect([w.status, await w.json()]).toEqual([403, { fehler: 'kein-recht' }]);

		// Regel 4: Der Mitglieder-Admin vertritt den CM-Admin nicht.
		const mitglieder = await bestaetigterAdmin(s, ['mitglieder']);
		const lizenz = await einloggen((await legeMitgliedAn(db, { rollen: ['lizenz'] })).kontoId);
		const normal = await einloggen((await legeMitgliedAn(db)).kontoId);
		const unbestaetigt = await einloggen((await legeMitgliedAn(db, { rollen: ['cm'] })).kontoId);
		const faelle: [AngemeldetesKonto | undefined, number, string][] = [
			[undefined, 401, 'abgemeldet'],
			[normal, 403, 'kein-admin'],
			[lizenz, 403, 'kein-admin'],
			[mitglieder.konto, 403, 'kein-admin'],
			[unbestaetigt, 403, 'unbestaetigt']
		];
		for (const [konto, status, fehler] of faelle) {
			for (const r of [await lesen(konto), await aendern(konto)]) {
				expect([r.status, await r.json()]).toEqual([status, { fehler }]);
			}
		}
	});

	test('SI-10: ändernde Admin-Schnittstellen lehnen text/plain mit 415 ab', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const aendernde = [
			postZugangCode,
			postZugang,
			postMitglieder,
			postMitglied,
			postRolleVergeben,
			postRolleEntziehen,
			postSitzungen,
			postBriefe,
			postBrief,
			postAustritt,
			postWiedereintritt,
			postLoeschen,
			postLoeschenRueckgaengig,
			postFairgate
		];
		for (const fn of aendernde) {
			const r = await fn(
				s.d,
				ereignis({ contentType: 'text/plain', body: '{}', params: { id: '1' }, konto: admin.konto })
			);
			expect(r.status).toBe(415);
			expect(await r.json()).toEqual({ fehler: 'format' });
		}
	});

	test('SI-08: Zugang: Status, Code anfordern, bestätigen, falscher Code', async () => {
		const s = baue();
		const m = await legeMitgliedAn(db, { rollen: ['mytco', 'mitglieder'] });
		const konto = await einloggen(m.kontoId);
		const status = async () => (await getZugang(s.d, ereignis({ method: 'GET', konto }))).json();
		expect(await status()).toEqual({ bestaetigt: false, rollen: ['mytco', 'mitglieder'] });

		const normal = await einloggen((await legeMitgliedAn(db)).kontoId);
		expect((await getZugang(s.d, ereignis({ method: 'GET', konto: normal }))).status).toBe(403);
		expect((await getZugang(s.d, ereignis({ method: 'GET' }))).status).toBe(401);
		expect((await postZugangCode(s.d, ereignis({ body: {}, konto: normal }))).status).toBe(403);
		expect((await postZugang(s.d, ereignis({ body: { code: '1' } }))).status).toBe(401);

		const angefordert = await postZugangCode(s.d, ereignis({ body: {}, konto }));
		expect(angefordert.status).toBe(202);
		await vi.waitFor(() => expect(s.post).toHaveLength(1));
		const code = s.post[0].text.slice(0, 6);
		const falsch = await postZugang(
			s.d,
			ereignis({ body: { code: String((Number(code) + 1) % 1_000_000).padStart(6, '0') }, konto })
		);
		expect(falsch.status).toBe(400);
		expect(await falsch.json()).toEqual({ fehler: 'falsch' });
		const ok = await postZugang(s.d, ereignis({ body: { code }, konto }));
		expect(ok.status).toBe(200);
		expect(await status()).toEqual({
			bestaetigt: true,
			mitgliedId: m.mitgliedId,
			rollen: ['mytco', 'mitglieder']
		});
	});

	test('SI-08: zu viele Code-Anforderungen → 429 zu-viele', async () => {
		const s = baue();
		const m = await legeMitgliedAn(db, { rollen: ['mytco', 'mitglieder'] });
		const konto = await einloggen(m.kontoId);
		const stati: number[] = [];
		for (let i = 0; i < 4; i++) {
			stati.push((await postZugangCode(s.d, ereignis({ body: {}, konto }))).status);
		}
		expect(stati).toEqual([202, 202, 202, 429]);
	});

	test('A-MITGLIED-01: POST mitglieder mit fehlender PLZ → 400 mit felder.plz', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const ohnePlz: Partial<ReturnType<typeof eindeutig>> = eindeutig();
		delete ohnePlz.plz;
		const r = await postMitglieder(s.d, ereignis({ body: ohnePlz, konto: admin.konto }));
		expect(r.status).toBe(400);
		const koerper = (await r.json()) as { fehler: string; felder: Record<string, string> };
		expect(koerper.fehler).toBe('eingabe');
		expect(koerper.felder).toHaveProperty('plz');
	});

	async function angelegt(s: ReturnType<typeof baue>, konto: AngemeldetesKonto) {
		const angaben = eindeutig();
		const neu = await postMitglieder(s.d, ereignis({ body: angaben, konto }));
		const { id } = (await neu.json()) as { id: number };
		const vorher = (await ladeMitglied(db, id, start))!.angaben;
		return { angaben, id, vorher };
	}

	test('SI-09: postMitglied schickt den Hinweis an die alte Adresse', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		const ohneEmail = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, ort: 'Aarau', vorher },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(ohneEmail.status).toBe(200);
		expect(s.hinweis).not.toHaveBeenCalled();

		const neueEmail = `neu-${id}@example.org`;
		const mitEmail = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, ort: 'Aarau', email: neueEmail, vorher: { ...vorher, ort: 'Aarau' } },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(mitEmail.status).toBe(200);
		expect(s.hinweis).toHaveBeenCalledTimes(1);
		expect(s.hinweis).toHaveBeenCalledWith(angaben.email);
	});

	test('postMitglied: fuerFairgate setzt die Änderung auf die Liste, kein Wahrheitswert ist 400', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		const falsch = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, ort: 'Aarau', vorher, fuerFairgate: 'ja' },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(falsch.status).toBe(400);
		const r = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, ort: 'Aarau', vorher, fuerFairgate: true },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(r.status).toBe(200);
		const [m] = await db.select().from(mitglied).where(eq(mitglied.id, id));
		expect(m.fairgateOffenSeit).not.toBeNull();
	});

	test('postMitglied: alte Lizenznummer sperrt das Speichern nicht und bleibt, wie sie ist', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id } = await angelegt(s, admin.konto);
		await db.update(mitglied).set({ lizenznummer: '900001' }).where(eq(mitglied.id, id));
		const vorher = (await ladeMitglied(db, id, start))!.angaben;
		const r = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, lizenznummer: '900001', ort: 'Aarau', vorher },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(r.status).toBe(200);
		expect(await r.json()).toEqual({ geaendert: ['ort'] });
		expect((await ladeMitglied(db, id, start))!.angaben.lizenznummer).toBe('900001');
	});

	test('SI-09: kein Hinweis an die alte Adresse bei vergeben/veraltet', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		const andere = await angelegt(s, admin.konto);
		const vergeben = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, email: andere.angaben.email, vorher },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect([vergeben.status, await vergeben.json()]).toEqual([
			409,
			{ fehler: 'vergeben', feld: 'email' }
		]);
		const veraltet = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, email: `neu-${id}@example.org`, vorher: { ...vorher, ort: 'Aarau' } },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect([veraltet.status, await veraltet.json()]).toEqual([409, { fehler: 'veraltet' }]);
		expect(s.hinweis).not.toHaveBeenCalled();
		const [gespeichert] = await db.select().from(mitglied).where(eq(mitglied.id, id));
		expect(gespeichert.email).toBe(angaben.email);
	});

	test('SI-09: scheitert der Hinweis, bleibt die Änderung gespeichert', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		const hinweis = erstelleHinweis({
			mailer: async () => {
				throw new Error('SMTP-Fehler');
			},
			kontakt: 'kontakt@example.org',
			bremsen: erstelleBremsen(() => Date.now())
		});
		const neueEmail = `neu-${id}@example.org`;
		const r = await postMitglied(
			{ ...s.d, hinweis },
			ereignis({
				body: { ...angaben, email: neueEmail, vorher },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(r.status).toBe(200);
		const [gespeichert] = await db.select().from(mitglied).where(eq(mitglied.id, id));
		expect(gespeichert.email).toBe(neueEmail);
		// Der Hinweis läuft ohne Warten; die eine feste Logzeile erwarten und zurücksetzen.
		const fehlerLog = logs[0];
		await vi.waitFor(() => expect(fehlerLog).toHaveBeenCalledTimes(1));
		expect(fehlerLog.mock.calls).toEqual([['Hinweis-Mail nicht versandt']]);
		fehlerLog.mockClear();
	});

	// FR-56: Meldung nach dem Speichern, ohne VAPID per E-Mail an das Mitglied.
	const profilMail = (an: string, felder: string) => ({
		an,
		betreff: 'Dein Profil',
		text: `Die Verwaltung hat dein Profil geändert: ${felder}.\n\n${ADRESSE}/profil`
	});
	const stand = async (id: number) => (await ladeMitglied(db, id, start))!.angaben;
	const speichere = (
		s: ReturnType<typeof baue>,
		konto: AngemeldetesKonto,
		id: number,
		body: Record<string, unknown>
	) => postMitglied(s.d, ereignis({ body, params: { id: String(id) }, konto }));

	/**
	 * Review-Fokus 1: Die Meldung geht ohne Warten hinaus; ein sofortiges «keine Mail» beweist
	 * nichts. Darum danach eine Änderung mit Meldung, auf genau diese warten und prüfen, dass nur
	 * sie da ist.
	 */
	async function nurDieseMeldung(s: ReturnType<typeof baue>, konto: AngemeldetesKonto, id: number) {
		const jetzt = await stand(id);
		const r = await speichere(s, konto, id, {
			...jetzt,
			ort: 'Zofingen',
			benachrichtigen: true,
			vorher: jetzt
		});
		expect(await r.json()).toEqual({ geaendert: ['ort'] });
		const erwartet = profilMail(jetzt.email!, 'Ort');
		await vi.waitFor(() => expect(s.mails).toContainEqual(erwartet));
		expect(s.mails).toEqual([erwartet]);
	}

	test('FR-56: mit benachrichtigen meldet die Änderung ohne Wert', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		const r = await speichere(s, admin.konto, id, {
			...angaben,
			telefon: '+41 00 000 00 07',
			strasse: 'Neuweg 9',
			benachrichtigen: true,
			vorher
		});
		expect([r.status, await r.json()]).toEqual([200, { geaendert: ['strasse', 'telefon'] }]);
		// Reihenfolge der Felder wie im Formular (FELDER), nicht wie im Körper.
		const erwartet = profilMail(angaben.email, 'Strasse, Telefon');
		await vi.waitFor(() => expect(s.mails).toEqual([erwartet]));
		expect(s.mails[0].text).not.toContain('+41 00 000 00 07');
		expect(s.mails[0].text).not.toContain('Neuweg');
	});

	test('FR-56: ohne Angabe keine Meldung', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		const r = await speichere(s, admin.konto, id, {
			...angaben,
			telefon: '+41 00 000 00 07',
			vorher
		});
		expect([r.status, await r.json()]).toEqual([200, { geaendert: ['telefon'] }]);
		const nein = await speichere(s, admin.konto, id, {
			...angaben,
			telefon: '+41 00 000 00 08',
			benachrichtigen: false,
			vorher: await stand(id)
		});
		expect([nein.status, await nein.json()]).toEqual([200, { geaendert: ['telefon'] }]);
		await nurDieseMeldung(s, admin.konto, id);
	});

	test('FR-56: nichts geändert, keine Meldung', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { id, vorher } = await angelegt(s, admin.konto);
		const r = await speichere(s, admin.konto, id, { ...vorher, benachrichtigen: true, vorher });
		expect([r.status, await r.json()]).toEqual([200, { geaendert: [] }]);
		await nurDieseMeldung(s, admin.konto, id);
	});

	test('FR-56: eigenes Profil, keine Meldung', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const eigen = await stand(admin.mitgliedId);
		const r = await speichere(s, admin.konto, admin.mitgliedId, {
			...eigen,
			ort: 'Aarau',
			benachrichtigen: true,
			vorher: eigen
		});
		expect([r.status, await r.json()]).toEqual([200, { geaendert: ['ort'] }]);
		const { id } = await angelegt(s, admin.konto);
		await nurDieseMeldung(s, admin.konto, id);
	});

	test('FR-56: E-Mail mit Häkchen → Hinweis an alt und Meldung an neu; ohne nur Hinweis', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		const zweite = `zwei-${crypto.randomUUID()}@example.org`;
		const ohne = await speichere(s, admin.konto, id, { ...angaben, email: zweite, vorher });
		expect([ohne.status, await ohne.json()]).toEqual([200, { geaendert: ['email'] }]);
		expect(s.hinweis.mock.calls).toEqual([[angaben.email]]);

		const dritte = `drei-${crypto.randomUUID()}@example.org`;
		const mit = await speichere(s, admin.konto, id, {
			...angaben,
			email: dritte,
			benachrichtigen: true,
			vorher: await stand(id)
		});
		expect([mit.status, await mit.json()]).toEqual([200, { geaendert: ['email'] }]);
		expect(s.hinweis.mock.calls).toEqual([[angaben.email], [zweite]]);
		// Die Meldung geht an die neue Adresse; die erste Änderung (ohne Häkchen) meldete nichts.
		const erwartet = profilMail(dritte, 'E-Mail');
		await vi.waitFor(() => expect(s.mails).toContainEqual(erwartet));
		expect(s.mails).toEqual([erwartet]);
	});

	test("FR-56: benachrichtigen 'ja' → 400, nichts gespeichert", async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const { angaben, id, vorher } = await angelegt(s, admin.konto);
		for (const benachrichtigen of ['ja', 1, null]) {
			const r = await speichere(s, admin.konto, id, {
				...angaben,
				telefon: '+41 00 000 00 07',
				email: `neu-${id}@example.org`,
				benachrichtigen,
				vorher
			});
			expect([benachrichtigen, r.status, await r.json()]).toEqual([
				benachrichtigen,
				400,
				{ fehler: 'eingabe' }
			]);
		}
		expect(await stand(id)).toEqual(vorher);
		expect(s.hinweis).not.toHaveBeenCalled();
		await nurDieseMeldung(s, admin.konto, id);
	});

	test('FR-01, FR-26: Mitglied anlegen, lesen, ändern, doppelte E-Mail → 409, Verlauf', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const angaben = eindeutig();
		const neu = await postMitglieder(s.d, ereignis({ body: angaben, konto: admin.konto }));
		expect(neu.status).toBe(201);
		const { id } = (await neu.json()) as { id: number };

		const doppelt = await postMitglieder(s.d, ereignis({ body: angaben, konto: admin.konto }));
		expect(doppelt.status).toBe(409);
		expect(await doppelt.json()).toEqual({ fehler: 'vergeben', feld: 'email' });

		const detail = await getMitglied(
			s.d,
			ereignis({ method: 'GET', params: { id: String(id) }, konto: admin.konto })
		);
		expect(detail.status).toBe(200);
		const geladen = (await detail.json()) as { angaben: Record<string, unknown> };
		expect(geladen).toMatchObject({ id, angaben: { vorname: 'Erika' } });

		const geaendert = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, ort: 'Aarau', vorher: geladen.angaben },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(geaendert.status).toBe(200);
		expect(await geaendert.json()).toEqual({ geaendert: ['ort'] });

		// Ein zweiter Admin mit dem alten Stand überschreibt nicht.
		const veraltet = await postMitglied(
			s.d,
			ereignis({
				body: { ...angaben, telefon: '+41 00 000 00 01', vorher: geladen.angaben },
				params: { id: String(id) },
				konto: admin.konto
			})
		);
		expect(veraltet.status).toBe(409);
		expect(await veraltet.json()).toEqual({ fehler: 'veraltet' });

		// Ohne oder mit kaputtem alten Stand → 400.
		for (const vorher of [undefined, { vorname: 'Erika' }]) {
			const ohne = await postMitglied(
				s.d,
				ereignis({ body: { ...angaben, vorher }, params: { id: String(id) }, konto: admin.konto })
			);
			expect(ohne.status).toBe(400);
			expect(await ohne.json()).toEqual({ fehler: 'eingabe' });
		}

		const kaputt = await postMitglied(
			s.d,
			ereignis({ body: { vorname: '' }, params: { id: String(id) }, konto: admin.konto })
		);
		expect(kaputt.status).toBe(400);

		const verlauf = await getVerlauf(
			s.d,
			ereignis({ method: 'GET', url: `http://localhost/x?mitglied=${id}`, konto: admin.konto })
		);
		expect(verlauf.status).toBe(200);
		const zeilen = (await verlauf.json()) as { aktion: string; detail: string | null }[];
		expect(zeilen.map((z) => [z.aktion, z.detail])).toEqual([
			['feld-geaendert', 'ort'],
			['angelegt', null]
		]);
	});

	test('RR-03, A-ROLLE-01: Rolle vergeben und entziehen; ungültige Eingabe → 400; unbekannt → 404', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const ziel = await legeMitgliedAn(db);
		const vergib = (body: unknown) =>
			postRolleVergeben(s.d, ereignis({ body, konto: admin.konto }));
		const entzieh = (body: unknown) =>
			postRolleEntziehen(s.d, ereignis({ body, konto: admin.konto }));
		const m = ziel.mitgliedId;

		expect(await (await vergib({ mitgliedId: m, rolle: 'cm' })).json()).toEqual({});
		expect((await vergib({ mitgliedId: m, rolle: 'lizenz' })).status).toBe(200);
		expect((await entzieh({ mitgliedId: m, rolle: 'cm' })).status).toBe(200);
		// Die alte Rolle admin gibt es nicht mehr; Nummern ausserhalb des Wertebereichs sind keine.
		for (const fn of [vergib, entzieh]) {
			for (const schlecht of [
				{ mitgliedId: m, rolle: 'admin' },
				{ mitgliedId: m, rolle: ['cm'] },
				{ mitgliedId: m },
				{ mitgliedId: String(m), rolle: 'cm' },
				{ mitgliedId: 0, rolle: 'cm' },
				{ mitgliedId: 2147483648, rolle: 'cm' },
				{ rolle: 'cm' }
			]) {
				const r = await fn(schlecht);
				expect([JSON.stringify(schlecht), r.status, await r.json()]).toEqual([
					JSON.stringify(schlecht),
					400,
					{ fehler: 'eingabe' }
				]);
			}
			const weg = await fn({ mitgliedId: 999999999, rolle: 'cm' });
			expect([weg.status, await weg.json()]).toEqual([404, { fehler: 'nicht-gefunden' }]);
		}

		const detail = await getMitglied(
			s.d,
			ereignis({ method: 'GET', params: { id: String(m) }, konto: admin.konto })
		);
		expect(((await detail.json()) as { rollen: string[] }).rollen).toEqual(['lizenz']);
	});

	// FR-56: Meldung bei Rolle, Wiedereintritt und Rücknahme der Löschung (Standard nein).
	const mytcoMail = (an: string, text: string) => ({
		an,
		betreff: 'MyTCO',
		text: `${text}\n\n${ADRESSE}/`
	});
	const schlechteTypen = ['ja', 1, null];

	for (const [art, text] of [
		['vergeben', 'Du hast neu die Rolle «CM-Admin».'],
		['entziehen', 'Deine Rolle «CM-Admin» wurde entfernt.']
	] as const) {
		const fn = art === 'vergeben' ? postRolleVergeben : postRolleEntziehen;
		const gegenteil = art === 'vergeben' ? postRolleEntziehen : postRolleVergeben;
		const rolleAuf = async (kontoId: number) =>
			(await db.select().from(kontoRolle).where(eq(kontoRolle.kontoId, kontoId))).map(
				(r) => r.rolle
			);
		const body = (mitgliedId: number, extra: object = {}) => ({
			mitgliedId,
			rolle: 'cm',
			...extra
		});

		test(`FR-56: Rolle ${art} meldet nur mit benachrichtigen`, async () => {
			const s = baue();
			const admin = await bestaetigterAdmin(s);
			const ziel = await legeMitgliedAn(db, { rollen: art === 'vergeben' ? [] : ['cm'] });
			const rufe = (f: typeof fn, extra?: object) =>
				f(s.d, ereignis({ body: body(ziel.mitgliedId, extra), konto: admin.konto }));
			// Ohne Angabe und mit false: wirkt, meldet nichts.
			expect((await rufe(fn)).status).toBe(200);
			expect((await rufe(gegenteil)).status).toBe(200);
			expect((await rufe(fn, { benachrichtigen: false })).status).toBe(200);
			expect((await rufe(gegenteil)).status).toBe(200);
			await nurDieseMeldung(s, admin.konto, (await angelegt(s, admin.konto)).id);

			// Mit Häkchen: genau diese eine Meldung an das Mitglied.
			const s2 = baue();
			const r = await fn(
				s2.d,
				ereignis({ body: body(ziel.mitgliedId, { benachrichtigen: true }), konto: admin.konto })
			);
			expect(r.status).toBe(200);
			await vi.waitFor(() => expect(s2.mails).toEqual([mytcoMail(ziel.email, text)]));
		});

		test(`FR-56: Rolle ${art} mit falschem Typ → 400, nichts geändert; an sich selbst keine Meldung`, async () => {
			const s = baue();
			const admin = await bestaetigterAdmin(s);
			const ziel = await legeMitgliedAn(db, { rollen: art === 'vergeben' ? [] : ['cm'] });
			const vorher = await rolleAuf(ziel.kontoId);
			for (const benachrichtigen of schlechteTypen) {
				const r = await fn(
					s.d,
					ereignis({ body: body(ziel.mitgliedId, { benachrichtigen }), konto: admin.konto })
				);
				expect([benachrichtigen, r.status, await r.json()]).toEqual([
					benachrichtigen,
					400,
					{ fehler: 'eingabe' }
				]);
			}
			expect(await rolleAuf(ziel.kontoId)).toEqual(vorher);
			// An sich selbst: wirkt, meldet nichts.
			const selbst = (f: typeof fn, extra?: object) =>
				f(s.d, ereignis({ body: body(admin.mitgliedId, extra), konto: admin.konto }));
			if (art === 'entziehen') await selbst(gegenteil);
			expect((await selbst(fn, { benachrichtigen: true })).status).toBe(200);
			await nurDieseMeldung(s, admin.konto, (await angelegt(s, admin.konto)).id);
		});
	}

	for (const [name, fn, hinein, weg] of [
		['Wiedereintritt', postWiedereintritt, postAustritt, 'ausgetreten'],
		['Rücknahme der Löschung', postLoeschenRueckgaengig, postLoeschen, 'vorgemerkt']
	] as const) {
		test(`FR-56: ${name} meldet den offenen Zugang nur mit benachrichtigen`, async () => {
			const s = baue();
			const admin = await bestaetigterAdmin(s, ['mitglieder']);
			const ziel = await legeMitgliedAn(db);
			const params = { id: String(ziel.mitgliedId) };
			const aufruf = (dienste: typeof s.d, body: unknown) =>
				fn(dienste, ereignis({ body, params, konto: admin.konto }));
			const ruf = (f: typeof hinein) => f(s.d, ereignis({ body: {}, params, konto: admin.konto }));
			const status = async () => (await ladeMitglied(db, ziel.mitgliedId, start))!.status;

			// Falscher Typ: 400, Zustand unverändert.
			expect((await ruf(hinein)).status).toBe(200);
			for (const benachrichtigen of schlechteTypen) {
				const r = await aufruf(s.d, { benachrichtigen });
				expect([benachrichtigen, r.status, await r.json()]).toEqual([
					benachrichtigen,
					400,
					{ fehler: 'eingabe' }
				]);
				expect(await status()).toBe(weg);
			}
			// Ohne Angabe und mit false: wirkt, meldet nichts (auch Austritt/Vormerken nicht).
			expect((await aufruf(s.d, {})).status).toBe(200);
			expect(await status()).toBe('aktiv');
			expect((await ruf(hinein)).status).toBe(200);
			expect((await aufruf(s.d, { benachrichtigen: false })).status).toBe(200);
			await nurDieseMeldung(s, admin.konto, (await angelegt(s, admin.konto)).id);

			// Mit Häkchen: genau eine Meldung, erst nachdem das Mitglied wieder aktiv ist.
			const s2 = baue();
			expect((await ruf(hinein)).status).toBe(200);
			expect((await aufruf(s2.d, { benachrichtigen: true })).status).toBe(200);
			expect(await status()).toBe('aktiv');
			await vi.waitFor(() =>
				expect(s2.mails).toEqual([mytcoMail(ziel.email, 'Dein Zugang zu MyTCO ist wieder offen.')])
			);
		});
	}

	test('SI-07, FR-24: Sitzungen beenden; unbekanntes Mitglied → 404', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const ziel = await legeMitgliedAn(db);
		const kennung = await erstelleSitzung(db, ziel.kontoId, start);
		expect(await pruefeSitzung(db, kennung, start)).not.toBeNull();
		const r = await postSitzungen(
			s.d,
			ereignis({ body: {}, params: { id: String(ziel.mitgliedId) }, konto: admin.konto })
		);
		expect(r.status).toBe(200);
		expect(await pruefeSitzung(db, kennung, start)).toBeNull();
		const weg = await postSitzungen(
			s.d,
			ereignis({ body: {}, params: { id: '999999999' }, konto: admin.konto })
		);
		expect(weg.status).toBe(404);
	});

	test('A-LOGIN-01: Mitglieder-Admin erzeugt Briefe für eine Auswahl', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const a = await legeMitgliedAn(db);
		const b = await legeMitgliedAn(db);
		const r = await postBriefe(
			s.d,
			ereignis({ body: { ids: [a.mitgliedId, b.mitgliedId] }, konto: admin.konto })
		);
		expect(r.status).toBe(200);
		const { briefe } = (await r.json()) as { briefe: { mitgliedId: number; html: string }[] };
		expect(briefe).toHaveLength(2);
		for (const brief of briefe) expect(brief.html).toContain('class="brief"');
		expect(briefe.map((x) => x.mitgliedId).sort()).toEqual([a.mitgliedId, b.mitgliedId].sort());
	});

	test('A-LOGIN-01: Liste der Briefe für den MyTCO-Admin lesbar', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mytco']);
		const r = await getBriefe(s.d, ereignis({ method: 'GET', konto: admin.konto }));
		expect(r.status).toBe(200);
		expect(Array.isArray(await r.json())).toBe(true);
	});

	test('SI-10: Eingabe ohne Liste, leer, doppelt, zu gross oder über MAX_BRIEFE → 400', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const m = await legeMitgliedAn(db);
		const zuviele = Array.from({ length: MAX_BRIEFE + 1 }, (_, i) => i + 1);
		const schlecht: unknown[] = [
			{},
			{ ids: 'x' },
			{ ids: [] },
			{ ids: [m.mitgliedId, m.mitgliedId] },
			{ ids: [0] },
			{ ids: [-1] },
			{ ids: [1.5] },
			{ ids: ['1'] },
			{ ids: [2 ** 31] },
			{ ids: zuviele }
		];
		for (const body of schlecht) {
			const r = await postBriefe(s.d, ereignis({ body, konto: admin.konto }));
			expect([JSON.stringify(body).slice(0, 30), r.status, await r.json()]).toEqual([
				JSON.stringify(body).slice(0, 30),
				400,
				{ fehler: 'eingabe' }
			]);
		}
	});

	test('A-LOGIN-01: nicht möglich → 409 mit Anzahl, kein Code ausgestellt', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const ok = await legeMitgliedAn(db);
		const weg = await legeMitgliedAn(db, { status: 'ausgetreten' });
		const r = await postBriefe(
			s.d,
			ereignis({ body: { ids: [ok.mitgliedId, weg.mitgliedId] }, konto: admin.konto })
		);
		expect([r.status, await r.json()]).toEqual([409, { fehler: 'nicht-moeglich', anzahl: 1 }]);
	});

	test('A-LOGIN-01: einzelner Brief für ein ausgetretenes Mitglied → 409 nicht-moeglich, unbekannte ID → 404', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const ok = await legeMitgliedAn(db);
		const gut = await postBrief(
			s.d,
			ereignis({ body: {}, params: { id: String(ok.mitgliedId) }, konto: admin.konto })
		);
		expect(gut.status).toBe(200);
		expect(((await gut.json()) as { briefe: unknown[] }).briefe).toHaveLength(1);
		const weg = await legeMitgliedAn(db, { status: 'ausgetreten' });
		const r = await postBrief(
			s.d,
			ereignis({ body: {}, params: { id: String(weg.mitgliedId) }, konto: admin.konto })
		);
		expect([r.status, await r.json()]).toEqual([409, { fehler: 'nicht-moeglich', anzahl: 1 }]);
		for (const id of ['999999999', 'abc']) {
			const n = await postBrief(s.d, ereignis({ body: {}, params: { id }, konto: admin.konto }));
			expect([id, n.status]).toEqual([id, 404]);
		}
		const geloescht = await legeMitgliedAn(db, { status: 'geloescht' });
		const g = await postBrief(
			s.d,
			ereignis({ body: {}, params: { id: String(geloescht.mitgliedId) }, konto: admin.konto })
		);
		expect(g.status).toBe(404);
	});

	test('A-MITGLIED-02: Liste mit Suche und Status; ungültiger Status → 400', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const eins = await legeMitgliedAn(db, { nachname: 'Zufallsname-Qwxz-7' });
		const url = (q: string) => `http://localhost/api/admin/mitglieder?${q}`;
		const liste = await getMitglieder(
			s.d,
			ereignis({ method: 'GET', url: url('suche=Qwxz-7'), konto: admin.konto })
		);
		expect(liste.status).toBe(200);
		const zeilen = (await liste.json()) as { id: number }[];
		expect(zeilen.map((z) => z.id)).toEqual([eins.mitgliedId]);
		const schlecht = await getMitglieder(
			s.d,
			ereignis({ method: 'GET', url: url('status=xyz'), konto: admin.konto })
		);
		expect(schlecht.status).toBe(400);
		const alle = await getMitglieder(
			s.d,
			ereignis({ method: 'GET', url: url('status=aktiv'), konto: admin.konto })
		);
		expect(alle.status).toBe(200);
	});

	test('A-MITGLIED-02: leerer Status-Filter («Alle») wirkt wie kein Filter', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const eins = await legeMitgliedAn(db, { nachname: 'Leerfilter-Qwxy-7' });
		const r = await getMitglieder(
			s.d,
			ereignis({
				method: 'GET',
				url: 'http://localhost/api/admin/mitglieder?suche=Qwxy-7&status=',
				konto: admin.konto
			})
		);
		expect(r.status).toBe(200);
		expect(((await r.json()) as { id: number }[]).map((z) => z.id)).toEqual([eins.mitgliedId]);
	});

	test('Ids über dem Wertebereich der Datenbank → 404, bei ?mitglied= → 400', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const gross = '2147483648';
		const p = { id: gross };
		const k = admin.konto;
		const antworten = [
			await getMitglied(s.d, ereignis({ method: 'GET', params: p, konto: k })),
			await postMitglied(
				s.d,
				ereignis({ body: { ...eindeutig(), vorher: STAND }, params: p, konto: k })
			),
			await postSitzungen(s.d, ereignis({ body: {}, params: p, konto: k }))
		];
		expect(antworten.map((r) => r.status)).toEqual([404, 404, 404]);
		const v = await getVerlauf(
			s.d,
			ereignis({ method: 'GET', url: `http://localhost/x?mitglied=${gross}`, konto: k })
		);
		expect(v.status).toBe(400);
		const grenze = await getMitglied(
			s.d,
			ereignis({ method: 'GET', params: { id: '2147483647' }, konto: k })
		);
		expect(grenze.status).toBe(404);
	});

	test('FR-26: Verlauf: Grenze wird begrenzt, ungültige Werte fallen auf Standard, mitglied ungültig → 400', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const hole = (q: string) =>
			getVerlauf(
				s.d,
				ereignis({
					method: 'GET',
					url: `http://localhost/api/admin/verlauf${q}`,
					konto: admin.konto
				})
			);
		expect((await hole('')).status).toBe(200);
		expect((await hole('?grenze=100000')).status).toBe(200);
		expect((await hole('?grenze=abc')).status).toBe(200);
		expect((await hole('?mitglied=abc')).status).toBe(400);
		expect((await hole('?mitglied=0')).status).toBe(400);
	});

	test('#92: Verlauf-Filter: falsche Werte → 400 eingabe, gültige → 200', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const hole = (q: string) =>
			getVerlauf(
				s.d,
				ereignis({
					method: 'GET',
					url: `http://localhost/api/admin/verlauf${q}`,
					konto: admin.konto
				})
			);
		for (const q of [
			'?von=2026-13-01',
			'?bis=gestern',
			'?was=foo',
			`?wer=${'a'.repeat(101)}`,
			`?name=${'a'.repeat(101)}`
		]) {
			const r = await hole(q);
			expect(r.status, q).toBe(400);
			expect(await r.json()).toEqual({ fehler: 'eingabe' });
		}
		expect(
			(
				await hole(
					'?von=2026-10-01&bis=2026-10-31&was=rolle-vergeben&was=angelegt&wer=Studer&name=%20'
				)
			).status
		).toBe(200);
	});

	test('RR-07: GET /api/sitzung meldet verwaltung: true mit Rolle admin, ohne mitgliedId und sitzungHash', async () => {
		const admin = await legeMitgliedAn(db, { rollen: ['mytco', 'mitglieder'] });
		const normal = await legeMitgliedAn(db);
		const ra = await getSitzung(ereignis({ konto: await einloggen(admin.kontoId) }), {
			db,
			jetzt: () => new Date(),
			fantasyAn: false
		});
		const rn = await getSitzung(ereignis({ konto: await einloggen(normal.kontoId) }), {
			db,
			jetzt: () => new Date(),
			fantasyAn: false
		});
		expect(await ra.json()).toEqual({
			vorname: 'Test',
			rufname: null,
			passkeyHinweis: false,
			angabenOffen: false,
			verwaltung: true,
			ansicht: null,
			nachrichtenOffen: 0,
			interclub: expect.any(Boolean),
			fantasy: false
		});
		expect(await rn.json()).toMatchObject({ verwaltung: false });
		expect(
			(await getSitzung(ereignis(), { db, jetzt: () => new Date(), fantasyAn: false })).status
		).toBe(401);
	});

	test('RR-07: Startseite zeigt die Verwaltung auch für cm', async () => {
		const cm = await legeMitgliedAn(db, { rollen: ['cm'] });
		const lizenz = await legeMitgliedAn(db, { rollen: ['lizenz'] });
		const sitzung = async (kontoId: number) =>
			(
				await getSitzung(ereignis({ konto: await einloggen(kontoId) }), {
					db,
					jetzt: () => new Date(),
					fantasyAn: false
				})
			).json();
		expect(await sitzung(cm.kontoId)).toMatchObject({ verwaltung: true });
		expect(await sitzung(lizenz.kontoId)).toMatchObject({ verwaltung: false });
	});

	test('A-KONTO-02: Liste Für Fairgate lesen und abhaken, ungültige und unbekannte Nummer 404', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s);
		const m = await legeMitgliedAn(db);
		await db
			.update(mitglied)
			.set({ fairgateOffenSeit: start })
			.where(eq(mitglied.id, m.mitgliedId));
		const liste = await getFairgate(s.d, ereignis({ method: 'GET', konto: admin.konto }));
		expect(liste.status).toBe(200);
		const zeilen = (await liste.json()) as { id: number }[];
		expect(zeilen.map((z) => z.id)).toContain(m.mitgliedId);
		const abhaken = (id: string, seit: unknown = start.toISOString()) =>
			postFairgate(s.d, ereignis({ body: { seit }, params: { id }, konto: admin.konto }));
		const ohneSeit = await abhaken(String(m.mitgliedId), null);
		expect(ohneSeit.status).toBe(400);
		expect(await ohneSeit.json()).toEqual({ fehler: 'eingabe' });
		expect((await abhaken(String(m.mitgliedId), 'gestern')).status).toBe(400);
		const veraltet = await abhaken(String(m.mitgliedId), new Date(+start - 1000).toISOString());
		expect(veraltet.status).toBe(409);
		expect(await veraltet.json()).toEqual({ fehler: 'veraltet' });
		expect((await abhaken(String(m.mitgliedId))).status).toBe(200);
		const nochmal = await abhaken(String(m.mitgliedId));
		expect(nochmal.status).toBe(404);
		expect(await nochmal.json()).toEqual({ fehler: 'nicht-gefunden' });
		expect((await abhaken('abc')).status).toBe(404);
	});
});

describe('Mitgliedschaft: Austritt, Wiedereintritt, Löschung', () => {
	const post = (
		fn: typeof postAustritt,
		s: ReturnType<typeof baue>,
		konto: AngemeldetesKonto,
		id: string
	) => fn(s.d, ereignis({ body: {}, params: { id }, konto }));

	test('Austritt: 200, zweiter Aufruf 409 veraltet; unbekannte ID und ungültige ID 404', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const ziel = await legeMitgliedAn(db);
		const id = String(ziel.mitgliedId);
		const ok = await post(postAustritt, s, admin.konto, id);
		expect([ok.status, await ok.json()]).toEqual([200, {}]);
		expect((await ladeMitglied(db, ziel.mitgliedId, start))!.status).toBe('ausgetreten');
		const nochmal = await post(postAustritt, s, admin.konto, id);
		expect([nochmal.status, await nochmal.json()]).toEqual([409, { fehler: 'veraltet' }]);
		for (const falsch of ['999999999', 'abc']) {
			const r = await post(postAustritt, s, admin.konto, falsch);
			expect([falsch, r.status, await r.json()]).toEqual([
				falsch,
				404,
				{ fehler: 'nicht-gefunden' }
			]);
		}
	});

	// Eigene Turnierjahre dieser Datei (`tests/hilfen/turnierjahre.ts`), gemeinsame Test-Datenbank.
	const naechstesJahr = turnierjahre(import.meta.url);

	/** Offenes Doppel in einem freien Jahr mit Anmeldeschluss nach `start`. */
	async function offenesDoppel() {
		for (;;) {
			const jahr = naechstesJahr();
			const t = await legeTurnierAn(
				db,
				{
					jahr,
					name: `Clubmeisterschaft ${jahr}`,
					anmeldeschluss: `${jahr}-05-31`,
					nummern: []
				},
				new Date()
			);
			if (t.ergebnis !== 'ok') continue;
			const k = await legeKategorieAn(db, t.id, {
				name: 'Herren Doppel',
				geschlecht: 'herren',
				art: 'doppel',
				jahrgangVon: null,
				jahrgangBis: null,
				klassierungVon: null,
				klassierungBis: null,
				mindestsumme: 9
			});
			if (k.ergebnis !== 'ok') throw new Error(`Kategorie: ${k.ergebnis}`);
			return { turnierId: t.id, kategorieId: k.id };
		}
	}

	const meldung = (an: string, text: string, turnierId: number) => ({
		an,
		betreff: 'Clubmeisterschaft',
		text: `${text}\n\n${ADRESSE}/clubmeisterschaft/${turnierId}`
	});

	for (const [name, fn] of [
		['Austritt', postAustritt],
		['Löschung vormerken', postLoeschen]
	] as const) {
		test(`FR-04, FR-47: ${name} meldet dem Partner den Rückzug und dem Dritten die hinfällige Anfrage`, async () => {
			const s = baue();
			const admin = await bestaetigterAdmin(s, ['mitglieder']);
			const ziel = await legeMitgliedAn(db);
			const partner = await legeMitgliedAn(db);
			const dritter = await legeMitgliedAn(db);
			const { turnierId, kategorieId } = await offenesDoppel();
			const [a] = await db
				.insert(anmeldung)
				.values({ kategorieId, status: 'bestaetigt', angemeldetAm: start, geaendertAm: start })
				.returning({ id: anmeldung.id });
			await db.insert(anmeldungSpieler).values([
				{ anmeldungId: a.id, mitgliedId: ziel.mitgliedId },
				{ anmeldungId: a.id, mitgliedId: partner.mitgliedId }
			]);
			await db.insert(partnerAnfrage).values({
				kategorieId,
				vonId: dritter.mitgliedId,
				anId: ziel.mitgliedId,
				gestelltAm: start
			});

			const r = await post(fn, s, admin.konto, String(ziel.mitgliedId));

			expect([r.status, await r.json()]).toEqual([200, {}]);
			// Die Antwort wartet nicht auf die Meldungen; der Test wartet auf den Versand.
			await vi.waitFor(() => expect(s.mails).toHaveLength(2));
			expect(s.mails).toEqual(
				expect.arrayContaining([
					meldung(
						partner.email,
						'Eure Anmeldung für «Herren Doppel» ist zurückgezogen.',
						turnierId
					),
					meldung(dritter.email, 'Die Anfrage für «Herren Doppel» ist hinfällig.', turnierId)
				])
			);
			const [z] = await db.select().from(anmeldung).where(eq(anmeldung.id, a.id));
			expect(z.status).toBe('zurueckgezogen');
		});
	}

	test('FR-04, FR-47: Anfragen in beide Richtungen mit demselben Dritten ergeben eine Meldung', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const ziel = await legeMitgliedAn(db);
		const dritter = await legeMitgliedAn(db);
		const { turnierId, kategorieId } = await offenesDoppel();
		await db.insert(partnerAnfrage).values([
			{ kategorieId, vonId: dritter.mitgliedId, anId: ziel.mitgliedId, gestelltAm: start },
			{ kategorieId, vonId: ziel.mitgliedId, anId: dritter.mitgliedId, gestelltAm: start }
		]);

		const r = await post(postAustritt, s, admin.konto, String(ziel.mitgliedId));

		expect([r.status, await r.json()]).toEqual([200, {}]);
		await vi.waitFor(() => expect(s.mails.length).toBeGreaterThan(0));
		// Beide Meldungen starten vor der Antwort; eine zweite käme gleich nach der ersten.
		await new Promise((fertig) => setTimeout(fertig, 500));
		expect(s.mails).toEqual([
			meldung(dritter.email, 'Die Anfrage für «Herren Doppel» ist hinfällig.', turnierId)
		]);
	});

	test('Ablauf: Wiedereintritt, Löschung vormerken und zurücknehmen; falscher Zustand 409', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const ziel = await legeMitgliedAn(db);
		const id = String(ziel.mitgliedId);
		const status = async () => (await ladeMitglied(db, ziel.mitgliedId, start))!.status;
		const veraltet = [409, { fehler: 'veraltet' }];
		for (const fn of [postWiedereintritt, postLoeschenRueckgaengig]) {
			const r = await post(fn, s, admin.konto, id);
			expect([r.status, await r.json()]).toEqual(veraltet);
		}
		expect((await post(postAustritt, s, admin.konto, id)).status).toBe(200);
		expect((await post(postWiedereintritt, s, admin.konto, id)).status).toBe(200);
		expect(await status()).toBe('aktiv');
		expect((await post(postLoeschen, s, admin.konto, id)).status).toBe(200);
		expect(await status()).toBe('vorgemerkt');
		const doppelt = await post(postLoeschen, s, admin.konto, id);
		expect([doppelt.status, await doppelt.json()]).toEqual(veraltet);
		expect((await post(postLoeschenRueckgaengig, s, admin.konto, id)).status).toBe(200);
		expect(await status()).toBe('aktiv');
		for (const fn of [postWiedereintritt, postLoeschen, postLoeschenRueckgaengig]) {
			const r = await post(fn, s, admin.konto, '999999999');
			expect([r.status, await r.json()]).toEqual([404, { fehler: 'nicht-gefunden' }]);
		}
	});

	test('RR-10: eigener Austritt und eigenes Vormerken → 409 eigenes-konto, nichts geändert', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const id = String(admin.mitgliedId);
		for (const fn of [postAustritt, postLoeschen]) {
			const r = await post(fn, s, admin.konto, id);
			expect([r.status, await r.json()]).toEqual([409, { fehler: 'eigenes-konto' }]);
		}
		expect((await ladeMitglied(db, admin.mitgliedId, start))!.status).toBe('aktiv');
		// Das Login bleibt: keine Sitzung beendet.
		expect(await db.select().from(sitzung).where(eq(sitzung.kontoId, admin.kontoId))).toHaveLength(
			1
		);
	});

	test('Wiedereintritt nach der Frist → 409 frist-abgelaufen', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const ziel = await legeMitgliedAn(db, { status: 'ausgetreten' });
		await db
			.update(mitglied)
			.set({ austrittAm: new Date('2025-01-01T00:00:00Z') })
			.where(eq(mitglied.id, ziel.mitgliedId));
		const r = await post(postWiedereintritt, s, admin.konto, String(ziel.mitgliedId));
		expect([r.status, await r.json()]).toEqual([409, { fehler: 'frist-abgelaufen' }]);
	});

	test('ohne JSON → Formatfehler; in der Ansicht als … → 403 nur-ansehen', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mytco', 'mitglieder']);
		const ziel = await legeMitgliedAn(db);
		const id = String(ziel.mitgliedId);
		for (const fn of [postAustritt, postWiedereintritt, postLoeschen, postLoeschenRueckgaengig]) {
			const r = await fn(
				s.d,
				ereignis({ contentType: 'text/plain', body: '{}', params: { id }, konto: admin.konto })
			);
			expect([r.status, await r.json()]).toEqual([415, { fehler: 'format' }]);
		}
		await setzeAnsicht(db, admin.konto.sitzungHash, 'mitglieder');
		const inAnsicht: AngemeldetesKonto = { ...admin.konto, ansicht: 'mitglieder' };
		for (const fn of [postAustritt, postWiedereintritt, postLoeschen, postLoeschenRueckgaengig]) {
			const r = await post(fn, s, inAnsicht, id);
			expect([r.status, await r.json()]).toEqual([403, { fehler: 'nur-ansehen' }]);
		}
		expect((await ladeMitglied(db, ziel.mitgliedId, start))!.status).toBe('aktiv');
	});
});

describe('Einlesen', () => {
	const KOPF = 'Kontakt-ID;Vorname;Nachname;Strasse (Rg.);PLZ (Rg.);Ort (Rg.);Primäre E-Mail';
	const zeile = () => {
		const id = crypto.randomUUID().replaceAll('-', '').slice(0, 12);
		return `S${id};Sina;Schnittstelle;Erfundenweg 1;4600;Olten;schnitt-${id}@example.org`;
	};

	test('A-MITGLIED-07: Vorschau und Übernahme durch den Mitglieder-Admin', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const text = `${KOPF}\n${zeile()}\n${zeile()}\n`;
		const v = await postEinlesenVorschau(s.d, ereignis({ body: { text }, konto: admin.konto }));
		expect(v.status).toBe(200);
		const vorschau = (await v.json()) as {
			neu: unknown[];
			fehlerhaft: unknown[];
			vorhanden: unknown[];
			handyLeer: unknown[];
			uebersprungen: string[];
			ohne: string[];
		};
		expect([vorschau.neu.length, vorschau.fehlerhaft.length, vorschau.vorhanden.length]).toEqual([
			2, 0, 0
		]);
		// #46: Die Hinweise der Vorschau kommen bis zur Seite durch.
		expect([vorschau.handyLeer, vorschau.uebersprungen, vorschau.ohne]).toEqual([
			[],
			[],
			['Geschlecht', 'Handy', 'Geburtsdatum']
		]);
		const r = await postEinlesen(
			s.d,
			ereignis({ body: { text, erwartet: 2 }, konto: admin.konto })
		);
		expect([r.status, await r.json()]).toEqual([200, { angelegt: 2 }]);
		const nochmal = await postEinlesen(
			s.d,
			ereignis({ body: { text, erwartet: 2 }, konto: admin.konto })
		);
		expect([nochmal.status, await nochmal.json()]).toEqual([409, { fehler: 'veraltet' }]);
	});

	test('A-MITGLIED-07: Fehler der Datei → 400 mit Grund, ohne Inhalt der Datei', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		const text = 'vorname;iban\nSina;CH00\n';
		for (const fn of [postEinlesenVorschau, postEinlesen]) {
			const r = await fn(s.d, ereignis({ body: { text, erwartet: 1 }, konto: admin.konto }));
			const antwort = await r.json();
			expect(r.status).toBe(400);
			expect(antwort).toMatchObject({
				fehler: 'datei',
				datei: {
					grund: 'spalten',
					fehlend: [
						'Kontakt-ID',
						'Nachname',
						'Strasse (Rg.)',
						'PLZ (Rg.)',
						'Ort (Rg.)',
						'Primäre E-Mail'
					],
					doppelt: []
				}
			});
			expect(JSON.stringify(antwort)).not.toContain('CH00');
		}
	});

	test('SI-10: Text fehlt oder ist keine Zeichenkette, erwartet keine ganze Zahl → 400', async () => {
		const s = baue();
		const admin = await bestaetigterAdmin(s, ['mitglieder']);
		for (const body of [{}, { text: 5 }, { text: ['a'] }]) {
			const r = await postEinlesenVorschau(s.d, ereignis({ body, konto: admin.konto }));
			expect([r.status, await r.json()]).toEqual([400, { fehler: 'eingabe' }]);
		}
		for (const body of [
			{ text: 'x' },
			{ text: 'x', erwartet: '2' },
			{ text: 'x', erwartet: 1.5 }
		]) {
			const r = await postEinlesen(s.d, ereignis({ body, konto: admin.konto }));
			expect([r.status, await r.json()]).toEqual([400, { fehler: 'eingabe' }]);
		}
	});
});
