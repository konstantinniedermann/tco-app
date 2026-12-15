import { and, eq, ne } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { ereignis } from '../../../../tests/hilfen/anfrage.ts';
import {
	legeEigeneDatenbankAn,
	type EigeneDatenbank
} from '../../../../tests/hilfen/eigene-datenbank.ts';
import { legeMitgliedAn } from '../../../../tests/hilfen/mitglieder.ts';
import { kontoRolle } from '../db/schema.ts';
import { erstelleBremsen } from '../login/bremse.ts';
import { erstelleSitzung, pruefeSitzung } from '../login/sitzung.ts';
import type { MitteilungAdminDienste } from '../mitteilung/typen.ts';
import {
	postAustritt,
	postLoeschen,
	postRolleEntziehen,
	postRolleVergeben
} from './schnittstellen.ts';
import { erstelleZugangDienst } from './zugang.ts';

// «Letzter Admin» ist global; darum eine eigene Datenbank statt der gemeinsamen.
let eigene: EigeneDatenbank | undefined;

beforeAll(async () => {
	eigene = await legeEigeneDatenbankAn('letzter_admin');
});

afterAll(async () => {
	await eigene?.abbauen();
});

const start = new Date('2026-11-02T12:00:00Z');

async function bestaetigterMytcoAdmin(rollen: string[] = ['mytco', 'mitglieder']) {
	const db = eigene!.db;
	const post: { text: string }[] = [];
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
		jetzt: () => start,
		push: null,
		mailer: async () => {},
		adresse: 'https://mytco.example.org'
	};
	const admin = await legeMitgliedAn(db, { rollen });
	const kennung = await erstelleSitzung(db, admin.kontoId, start);
	const konto = (await pruefeSitzung(db, kennung, start))!.konto;
	await (
		await zugang.fordereCodeAn(konto)
	).arbeit;
	expect(await zugang.bestaetige(konto, post[0].text.slice(0, 6))).toBe('ok');
	return { d, admin, konto };
}

describe('Admin-Schnittstelle Rollen, eigene Datenbank', () => {
	test('RR-03: der letzte MyTCO-Admin kann sich mytco nicht entziehen → 409 letzter-mytco', async () => {
		const { d, admin, konto } = await bestaetigterMytcoAdmin();
		const r = await postRolleEntziehen(
			d,
			ereignis({ body: { mitgliedId: admin.mitgliedId, rolle: 'mytco' }, konto })
		);
		expect(r.status).toBe(409);
		expect(await r.json()).toEqual({ fehler: 'letzter-mytco' });
	});

	test('Wer mytco abgegeben hat, vergibt keine Rollen mehr → 403 kein-admin', async () => {
		const { d, konto } = await bestaetigterMytcoAdmin();
		const db = eigene!.db;
		const ziel = await legeMitgliedAn(db);
		// Der angemeldete MyTCO-Admin gibt mytco ab und hat danach nur noch mitglieder.
		await legeMitgliedAn(db, { rollen: ['mytco'] });
		const abgeben = await postRolleEntziehen(
			d,
			ereignis({ body: { mitgliedId: konto.mitgliedId, rolle: 'mytco' }, konto })
		);
		expect(abgeben.status).toBe(200);
		const r = await postRolleVergeben(
			d,
			ereignis({ body: { mitgliedId: ziel.mitgliedId, rolle: 'cm' }, konto })
		);
		expect(r.status).toBe(403);
		expect(await r.json()).toEqual({ fehler: 'kein-admin' });
	});

	test('RR-03: Austritt und Vormerken des letzten MyTCO-Admins → 409 letzter-mytco', async () => {
		const { admin } = await bestaetigterMytcoAdmin();
		// RR-10: Den Austritt erfasst ein anderer Mitglieder-Admin (zählt nicht als MyTCO-Admin).
		const { d, konto } = await bestaetigterMytcoAdmin(['mitglieder']);
		// Die Tests davor haben weitere MyTCO-Admins angelegt; dieser soll der einzige sein.
		await eigene!.db
			.delete(kontoRolle)
			.where(and(eq(kontoRolle.rolle, 'mytco'), ne(kontoRolle.kontoId, admin.kontoId)));
		for (const fn of [postAustritt, postLoeschen]) {
			const r = await fn(
				d,
				ereignis({ body: {}, params: { id: String(admin.mitgliedId) }, konto })
			);
			expect(r.status).toBe(409);
			expect(await r.json()).toEqual({ fehler: 'letzter-mytco' });
		}
	});
});
