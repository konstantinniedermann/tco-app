import { describe, expect, test } from 'vitest';
import {
	holeFantasy,
	holeFantasyAufstellung,
	holeFantasyEinstieg,
	holeFantasyRangliste,
	holeFantasySpieler,
	machMit,
	speichereAufstellung
} from './api.ts';
import { holer, json, ungeprueft } from '../../../tests/hilfen/abruf.ts';

const STOERUNG = { art: 'stoerung' };
const PLAETZE = [{ teamId: 1, prio1: 11, prio2: 12, captain: true }];

describe('Anfragen der Mitglieder zu TCO Fantasy', () => {
	test('Lesen per GET unter /api/fantasy/…', async () => {
		const faelle = [
			[holeFantasy, '/api/fantasy'],
			[holeFantasyEinstieg, '/api/fantasy/einstieg'],
			[holeFantasyRangliste, '/api/fantasy/rangliste'],
			[holeFantasySpieler, '/api/fantasy/spieler']
		] as const;
		for (const [hole, pfad] of faelle) {
			const h = holer(json(200, { saison: 2027 }));
			expect(await hole(h.holen)).toEqual({ art: 'ok', daten: { saison: 2027 } });
			expect(h.aufrufe[0]).toMatchObject({ pfad, init: { method: 'GET' } });
		}
		const a = holer(json(200, { runde: 2 }));
		expect(await holeFantasyAufstellung(5, 2, a.holen)).toEqual({ art: 'ok', daten: { runde: 2 } });
		expect(a.aufrufe[0]).toMatchObject({
			pfad: '/api/fantasy/aufstellung/5/2',
			init: { method: 'GET' }
		});
	});

	test('Statuscodes beim Lesen', async () => {
		const mit = (r: Response | Error) => holeFantasy(holer(r).holen);
		expect(await mit(json(401, { fehler: 'abgemeldet' }))).toEqual({ art: 'abgemeldet' });
		expect(await mit(json(404, { fehler: 'nicht-gefunden' }))).toEqual({ art: 'nicht-gefunden' });
		expect(await mit(json(500, {}))).toEqual(STOERUNG);
		expect(await mit(new Error('weg'))).toEqual(STOERUNG);
		expect(await mit(new Response('kein JSON', { status: 200 }))).toEqual(STOERUNG);
		// Ein Wort, das Fantasy beim Lesen nicht kennt.
		expect(await mit(json(409, { fehler: 'frist-abgelaufen' }))).toEqual(STOERUNG);
		expect(await mit(ungeprueft(404, null))).toEqual(STOERUNG);
	});

	test('Mitmachen per JSON-POST ohne Körperdaten', async () => {
		const h = holer(json(200, { dabei: true }));
		expect(await machMit(h.holen)).toEqual({ art: 'ok' });
		expect(h.aufrufe[0]).toMatchObject({
			pfad: '/api/fantasy/teilnahme',
			init: { method: 'POST', headers: { 'content-type': 'application/json' } }
		});
		expect(await machMit(holer(json(409, { fehler: 'frist-abgelaufen' })).holen)).toEqual({
			art: 'frist-abgelaufen'
		});
		expect(await machMit(holer(json(401, { fehler: 'abgemeldet' })).holen)).toEqual({
			art: 'abgemeldet'
		});
		expect(await machMit(holer(json(409, { fehler: 'passt-nicht' })).holen)).toEqual(STOERUNG);
		expect(await machMit(holer(new Error('weg')).holen)).toEqual(STOERUNG);
	});

	test('Aufstellung speichern: Plätze als JSON, Antwort als Aufstellung', async () => {
		const antwort = { herkunft: 'eigene', runde: 2, plaetze: PLAETZE };
		const h = holer(json(200, antwort));
		expect(await speichereAufstellung(PLAETZE, h.holen)).toEqual({ art: 'ok', daten: antwort });
		expect(h.aufrufe[0]).toMatchObject({
			pfad: '/api/fantasy/aufstellung',
			init: { method: 'POST', body: JSON.stringify({ plaetze: PLAETZE }) }
		});
	});

	test('Aufstellung speichern: 409 wird zu seinem Wort', async () => {
		const mit = (wort: 'frist-abgelaufen' | 'nicht-dabei' | 'passt-nicht') =>
			speichereAufstellung(PLAETZE, holer(json(409, { fehler: wort })).holen);
		expect(await mit('frist-abgelaufen')).toEqual({ art: 'frist-abgelaufen' });
		expect(await mit('nicht-dabei')).toEqual({ art: 'nicht-dabei' });
		expect(await mit('passt-nicht')).toEqual({ art: 'passt-nicht' });
		expect(
			await speichereAufstellung(PLAETZE, holer(json(401, { fehler: 'abgemeldet' })).holen)
		).toEqual({ art: 'abgemeldet' });
		// 404 (Bereich aus) kennt das Speichern nicht als Wort: Störung.
		expect(
			await speichereAufstellung(PLAETZE, holer(json(404, { fehler: 'nicht-gefunden' })).holen)
		).toEqual(STOERUNG);
		expect(
			await speichereAufstellung(PLAETZE, holer(json(400, { fehler: 'eingabe' })).holen)
		).toEqual(STOERUNG);
	});
});
