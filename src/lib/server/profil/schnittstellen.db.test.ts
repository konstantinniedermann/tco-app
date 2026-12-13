import { eq } from 'drizzle-orm';
import { afterAll, afterEach, describe, expect, test, vi } from 'vitest';
import { ereignis } from '../../../../tests/hilfen/anfrage.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { erstelleDb } from '../db/index.ts';
import { mitglied } from '../db/schema.ts';
import { erstelleBremsen } from '../login/bremse.ts';
import { erstelleSitzung, pruefeSitzung } from '../login/sitzung.ts';
import { erstelleEmailWechselDienst } from './email-wechsel.ts';
import {
	getProfil,
	postBestaetigen,
	postEmail,
	postEmailBestaetigen,
	postKlassierung,
	postProfil,
	postRufname
} from './schnittstellen.ts';
import type { ProfilDienste } from './typen.ts';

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

const start = new Date('2026-11-05T12:00:00Z');

function baue() {
	const post: { an: string; betreff: string; text: string }[] = [];
	const wechsel = erstelleEmailWechselDienst({
		db,
		schluessel: 'x'.repeat(40),
		kontakt: 'kontakt@example.org',
		mailer: async (n) => {
			post.push(n);
		},
		bremsen: erstelleBremsen(() => start.getTime()),
		jetzt: () => start
	});
	const d: ProfilDienste = { db, wechsel, jetzt: () => start };
	return { d, post };
}

async function lea() {
	const m = await legeMitgliedAn(db, { vorname: 'Lea', nachname: 'Beispiel' });
	const kennung = await erstelleSitzung(db, m.kontoId, start);
	const konto = (await pruefeSitzung(db, kennung, start))!.konto;
	return { ...m, konto };
}

const schnittstellen = [
	['getProfil', getProfil, 'GET'],
	['postProfil', postProfil, 'POST'],
	['postBestaetigen', postBestaetigen, 'POST'],
	['postEmail', postEmail, 'POST'],
	['postEmailBestaetigen', postEmailBestaetigen, 'POST'],
	['postKlassierung', postKlassierung, 'POST'],
	['postRufname', postRufname, 'POST']
] as const;

describe('Profil-Schnittstellen', () => {
	test('A-KONTO-01: jede Schnittstelle antwortet ohne Sitzung 401', async () => {
		const { d } = baue();
		for (const [name, fn, method] of schnittstellen) {
			const r = await fn(d, ereignis({ method, body: {} }));
			expect([name, r.status, await r.json()]).toEqual([name, 401, { fehler: 'abgemeldet' }]);
			expect(r.headers.get('cache-control')).toBe('no-store');
		}
	});

	test('SI-10: ändernde Schnittstellen lehnen text/plain mit 415 ab', async () => {
		const { d } = baue();
		const l = await lea();
		for (const [name, fn, method] of schnittstellen.filter(([, , m]) => m === 'POST')) {
			const r = await fn(
				d,
				ereignis({ method, body: '{}', contentType: 'text/plain', konto: l.konto })
			);
			expect([name, r.status, await r.json()]).toEqual([name, 415, { fehler: 'format' }]);
		}
	});

	test('A-KONTO-01: getProfil liefert die eigenen Angaben', async () => {
		const { d } = baue();
		const l = await lea();
		const r = await getProfil(d, ereignis({ method: 'GET', konto: l.konto }));
		expect(r.status).toBe(200);
		const { angaben } = await r.json();
		expect(angaben.vorname).toBe('Lea');
		expect(angaben.email).toBe(l.email);
	});

	test('FR-02: postBestaetigen speichert und bestätigt; Fehler beim Feld, veraltet, falscher Körper', async () => {
		const { d } = baue();
		const m = await legeMitgliedAn(db, { vorname: 'Lea', angabenOffen: true });
		const sitzung = async () =>
			(await pruefeSitzung(db, await erstelleSitzung(db, m.kontoId, start), start))!.konto;
		const k = await sitzung();
		expect(k.angabenOffen).toBe(true);
		const { angaben: vorher } = await (
			await getProfil(d, ereignis({ method: 'GET', konto: k }))
		).json();
		const schicke = async (body: unknown) => {
			const r = await postBestaetigen(d, ereignis({ body, konto: k }));
			return [r.status, await r.json()];
		};
		for (const body of [{}, { angaben: {}, vorher: {} }, { angaben: 'x', vorher, spaeter: true }]) {
			expect(await schicke(body)).toEqual([400, { fehler: 'eingabe', felder: {} }]);
		}
		// `spaeter` gilt nur als echtes `true`.
		expect(await schicke({ angaben: {}, vorher, spaeter: 'ja' })).toEqual([
			400,
			{ fehler: 'eingabe', felder: { telefon: 'fehlt', lizenznummer: 'fehlt' } }
		]);
		const angaben = { telefon: '000 123 45 67' };
		expect(await schicke({ angaben, vorher: { ...vorher, ort: 'Aarau' }, spaeter: true })).toEqual([
			409,
			{ fehler: 'veraltet' }
		]);
		expect(await schicke({ angaben, vorher, spaeter: true })).toEqual([200, {}]);
		expect((await sitzung()).angabenOffen).toBe(false);
	});

	test('A-KONTO-01: postProfil speichert; dasselbe vorher zum zweiten Mal gibt 409', async () => {
		const { d } = baue();
		const l = await lea();
		const { angaben: vorher } = await (
			await getProfil(d, ereignis({ method: 'GET', konto: l.konto }))
		).json();
		const sende = () =>
			postProfil(
				d,
				ereignis({ body: { angaben: { telefon: '000 123 45 67' }, vorher }, konto: l.konto })
			);
		const erste = await sende();
		expect([erste.status, await erste.json()]).toEqual([200, { geaendert: ['telefon'] }]);
		const zweite = await sende();
		expect([zweite.status, await zweite.json()]).toEqual([409, { fehler: 'veraltet' }]);
	});

	test('A-KONTO-01: postProfil meldet ungültige eigene Felder mit 400 und nur deren Namen', async () => {
		const { d } = baue();
		const l = await lea();
		const { angaben: vorher } = await (
			await getProfil(d, ereignis({ method: 'GET', konto: l.konto }))
		).json();
		const r = await postProfil(
			d,
			ereignis({ body: { angaben: { plz: 'abc' }, vorher }, konto: l.konto })
		);
		expect(r.status).toBe(400);
		const inhalt = await r.json();
		expect(inhalt.fehler).toBe('eingabe');
		expect(Object.keys(inhalt.felder)).toEqual(['plz']);
		expect(inhalt.fremd).toBeUndefined();
	});

	test('A-KONTO-01: postProfil ohne gültiges vorher oder angaben gibt 400', async () => {
		const { d } = baue();
		const l = await lea();
		for (const body of [{}, { angaben: { telefon: '1' } }, { angaben: 'x', vorher: {} }]) {
			const r = await postProfil(d, ereignis({ body, konto: l.konto }));
			expect([r.status, (await r.json()).fehler]).toEqual([400, 'eingabe']);
		}
	});

	test('A-KONTO-01: scheitert die Prüfung nur an Altdaten fremder Felder, meldet postProfil fremd', async () => {
		const { d } = baue();
		const l = await lea();
		// Altdaten: leerer Vorname, den das Mitglied selbst nicht ändern darf.
		await db.update(mitglied).set({ vorname: ' ' }).where(eq(mitglied.id, l.mitgliedId));
		const { angaben: vorher } = await (
			await getProfil(d, ereignis({ method: 'GET', konto: l.konto }))
		).json();
		const r = await postProfil(
			d,
			ereignis({ body: { angaben: { telefon: '000 123 45 67' }, vorher }, konto: l.konto })
		);
		expect([r.status, await r.json()]).toEqual([
			400,
			{ fehler: 'eingabe', felder: {}, fremd: true }
		]);
	});

	test('A-KONTO-01: postEmail antwortet 202 sofort, ohne auf den Mailversand zu warten', async () => {
		const s = baue();
		const l = await lea();
		const neu = `lea.neu-${crypto.randomUUID()}@example.org`;
		const r = await postEmail(s.d, ereignis({ body: { email: neu }, konto: l.konto }));
		expect([r.status, await r.json()]).toEqual([202, {}]);
		// Die Mails laufen im Hintergrund; warten, damit nichts nach dem Test weiterläuft.
		await vi.waitFor(() => expect(s.post).toHaveLength(2));
	});

	test('A-KONTO-01: postEmail meldet gleiche und ungültige Adresse mit 400', async () => {
		const { d } = baue();
		const l = await lea();
		const gleich = await postEmail(
			d,
			ereignis({ body: { email: l.email.toUpperCase() }, konto: l.konto })
		);
		expect([gleich.status, await gleich.json()]).toEqual([400, { fehler: 'gleich' }]);
		const kaputt = await postEmail(d, ereignis({ body: { email: 'kein-mail' }, konto: l.konto }));
		expect([kaputt.status, await kaputt.json()]).toEqual([400, { fehler: 'eingabe' }]);
	});

	test('A-KONTO-01: postEmail bremst nach 3 Anfragen pro Stunde mit 429', async () => {
		const { d, post } = baue();
		const l = await lea();
		const stati: number[] = [];
		for (let i = 0; i < 4; i++) {
			const email = `lea.neu-${crypto.randomUUID()}@example.org`;
			stati.push((await postEmail(d, ereignis({ body: { email }, konto: l.konto }))).status);
		}
		expect(stati).toEqual([202, 202, 202, 429]);
		await vi.waitFor(() => expect(post).toHaveLength(6));
	});

	test('A-KONTO-01: Wechsel mit beiden Codes über die Schnittstellen ändert die Adresse', async () => {
		const s = baue();
		const l = await lea();
		const neu = `lea.neu-${crypto.randomUUID()}@example.org`;
		// Zugriff auf `arbeit` gibt es über HTTP nicht; der Test wartet auf den Versand der Mails.
		await postEmail(s.d, ereignis({ body: { email: neu }, konto: l.konto }));
		await vi.waitFor(() => expect(s.post).toHaveLength(2));
		const code = (an: string) => s.post.find((n) => n.an === an)!.text.slice(0, 6);

		const falsch = await postEmailBestaetigen(
			s.d,
			ereignis({ body: { codeAlt: '000000', codeNeu: '000000' }, konto: l.konto })
		);
		expect([falsch.status, await falsch.json()]).toEqual([400, { fehler: 'falsch' }]);

		const ok = await postEmailBestaetigen(
			s.d,
			ereignis({ body: { codeAlt: code(l.email), codeNeu: code(neu) }, konto: l.konto })
		);
		expect([ok.status, await ok.json()]).toEqual([200, {}]);
		const [zeile] = await db
			.select({ email: mitglied.email })
			.from(mitglied)
			.where(eq(mitglied.id, l.mitgliedId));
		expect(zeile.email).toBe(neu);
	});

	test('FR-37: Klassierung im Profil speichern, ungültiger Wert ergibt Feldfehler', async () => {
		const { d } = baue();
		const l = await lea();
		const ok = await postKlassierung(d, ereignis({ body: { klassierung: 'R4' }, konto: l.konto }));
		expect([ok.status, await ok.json()]).toEqual([200, {}]);
		const profil = await (await getProfil(d, ereignis({ method: 'GET', konto: l.konto }))).json();
		expect(profil.klassierung).toBe('R4');
		expect(profil.angaben).not.toHaveProperty('klassierung');
		const schlecht = await postKlassierung(
			d,
			ereignis({ body: { klassierung: 'R10' }, konto: l.konto })
		);
		expect(schlecht.status).toBe(400);
		expect(await schlecht.json()).toEqual({
			fehler: 'eingabe',
			felder: { klassierung: 'Bitte deine Klassierung wählen.' }
		});
	});

	test('Rufname im Profil speichern, GET liefert ihn, zu lang ergibt Feldfehler', async () => {
		const { d } = baue();
		const l = await lea();
		const vorher = await (await getProfil(d, ereignis({ method: 'GET', konto: l.konto }))).json();
		expect(vorher.rufname).toBeNull();
		const ok = await postRufname(d, ereignis({ body: { rufname: 'Hannes' }, konto: l.konto }));
		expect([ok.status, await ok.json()]).toEqual([200, { rufname: 'Hannes' }]);
		const profil = await (await getProfil(d, ereignis({ method: 'GET', konto: l.konto }))).json();
		expect(profil.rufname).toBe('Hannes');
		const leer = await postRufname(d, ereignis({ body: { rufname: '' }, konto: l.konto }));
		expect([leer.status, await leer.json()]).toEqual([200, { rufname: null }]);
		const schlecht = await postRufname(
			d,
			ereignis({ body: { rufname: 'ABCDEFGHIJK' }, konto: l.konto })
		);
		expect(schlecht.status).toBe(400);
		expect(await schlecht.json()).toEqual({
			fehler: 'eingabe',
			felder: { rufname: 'Höchstens 10 Zeichen.' }
		});
	});
});
