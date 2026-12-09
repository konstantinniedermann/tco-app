import { describe, expect, it } from 'vitest';
import { neueScrollhoehe } from './stelle.ts';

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
