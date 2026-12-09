import { describe, expect, it } from 'vitest';
import { messeUmWechsel, neueScrollhoehe } from './stelle.ts';

describe('Stelle halten beim Blättern (UI-Leitbild, Wischen)', () => {
	it('der Anker bleibt auf derselben Höhe im Bildschirm', () => {
		expect(
			neueScrollhoehe({
				scrollTop: 400,
				vorher: 250,
				nachher: 310,
				rundenwahlOben: -200,
				flaecheOben: 60
			})
		).toBe(460);
	});

	it('fehlt der Anker, rollt die verdeckte Rundenwahl an den oberen Rand', () => {
		expect(
			neueScrollhoehe({
				scrollTop: 400,
				vorher: 250,
				nachher: null,
				rundenwahlOben: -80,
				flaecheOben: 60
			})
		).toBe(260);
	});

	it('fehlt der Anker und die Rundenwahl ist sichtbar, bleibt alles', () => {
		expect(
			neueScrollhoehe({
				scrollTop: 400,
				vorher: 250,
				nachher: null,
				rundenwahlOben: 100,
				flaecheOben: 60
			})
		).toBe(400);
	});

	it('ohne Anker bleibt alles', () => {
		expect(
			neueScrollhoehe({
				scrollTop: 400,
				vorher: null,
				nachher: 310,
				rundenwahlOben: -80,
				flaecheOben: 60
			})
		).toBe(400);
	});
});

describe('Anker vor und nach dem Wechsel messen', () => {
	it('misst vorher und nachher denselben Anker, auch wenn inzwischen ein anderer angetippt wurde', async () => {
		const hoehen: Record<string, number> = { a: 250, b: 900 };
		const gemessen: string[] = [];
		let aktuell = 'a';
		const ergebnis = await messeUmWechsel(
			aktuell,
			(name) => {
				gemessen.push(name);
				return hoehen[name];
			},
			async () => {
				aktuell = 'b'; // ein Tipp, während die neue Runde lädt
				hoehen.a = 310;
			}
		);
		expect(aktuell).toBe('b');
		expect(gemessen).toEqual(['a', 'a']);
		expect(ergebnis).toEqual({ vorher: 250, nachher: 310 });
	});

	it('ohne Anker misst es nichts', async () => {
		const ergebnis = await messeUmWechsel(
			null,
			() => {
				throw new Error('kein Anker, keine Messung');
			},
			() => undefined
		);
		expect(ergebnis).toEqual({ vorher: null, nachher: null });
	});

	it('scheitert der Wechsel, gibt es nichts zu halten (kein unbehandelter Fehler)', async () => {
		const ergebnis = await messeUmWechsel(
			'a',
			() => 250,
			() => Promise.reject(new Error('Runde nicht geladen'))
		);
		expect(ergebnis).toBeNull();
	});
});
