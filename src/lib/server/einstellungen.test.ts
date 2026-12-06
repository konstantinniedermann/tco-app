import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
	BEISPIEL_SCHLUESSEL,
	BEISPIEL_VAPID_OEFFENTLICH,
	leseEinstellungen
} from './einstellungen.ts';

const schluessel = 'k'.repeat(32);
const vollstaendig = {
	MYTCO_CODE_SCHLUESSEL: schluessel,
	MYTCO_SMTP_URL: 'smtp://mail.example.org:25',
	MYTCO_MAIL_ABSENDER: 'MyTCO <mytco@example.org>',
	MYTCO_KONTAKT: 'das Sekretariat (erfunden), sekretariat@example.org',
	MYTCO_ADRESSE: 'http://localhost:5173'
};

describe('leseEinstellungen', () => {
	test('wirft ohne MYTCO_CODE_SCHLUESSEL', () => {
		const ohne = { ...vollstaendig, MYTCO_CODE_SCHLUESSEL: undefined };
		expect(() => leseEinstellungen(ohne)).toThrow(
			'MYTCO_CODE_SCHLUESSEL fehlt oder ist kürzer als 32 Zeichen'
		);
	});

	test('wirft bei einem Schlüssel mit 31 Zeichen', () => {
		const env = { ...vollstaendig, MYTCO_CODE_SCHLUESSEL: 'k'.repeat(31) };
		expect(() => leseEinstellungen(env)).toThrow(
			'MYTCO_CODE_SCHLUESSEL fehlt oder ist kürzer als 32 Zeichen'
		);
	});

	test('Beispielschlüssel steht so in .env.example', () => {
		expect(readFileSync('.env.example', 'utf-8')).toContain(
			`MYTCO_CODE_SCHLUESSEL=${BEISPIEL_SCHLUESSEL}\n`
		);
	});

	test('wirft in Produktion beim Beispielschlüssel; der Fehlertext nennt keinen Wert', () => {
		const env = {
			...vollstaendig,
			MYTCO_CODE_SCHLUESSEL: BEISPIEL_SCHLUESSEL,
			NODE_ENV: 'production'
		};
		expect(() => leseEinstellungen(env)).toThrow(
			new Error('MYTCO_CODE_SCHLUESSEL ist der Beispielwert aus .env.example')
		);
	});

	test('nimmt den Beispielschlüssel ausserhalb von Produktion an', () => {
		for (const NODE_ENV of [undefined, 'development', 'test']) {
			const env = { ...vollstaendig, MYTCO_CODE_SCHLUESSEL: BEISPIEL_SCHLUESSEL, NODE_ENV };
			expect(leseEinstellungen(env).codeSchluessel).toBe(BEISPIEL_SCHLUESSEL);
		}
	});

	test('nimmt in Produktion einen eigenen Schlüssel an', () => {
		const env = {
			...vollstaendig,
			MYTCO_SMTP_URL: 'smtps://mail.example.org:465',
			NODE_ENV: 'production'
		};
		expect(leseEinstellungen(env).codeSchluessel).toBe(schluessel);
	});

	test('Standardadresse ist https://my.tcolten.ch', () => {
		const ohne = { ...vollstaendig, MYTCO_ADRESSE: undefined };
		expect(leseEinstellungen(ohne).adresse).toBe('https://my.tcolten.ch');
	});

	test('liest alle Werte', () => {
		expect(leseEinstellungen(vollstaendig)).toEqual({
			codeSchluessel: schluessel,
			smtpUrl: 'smtp://mail.example.org:25',
			mailAbsender: 'MyTCO <mytco@example.org>',
			kontakt: 'das Sekretariat (erfunden), sekretariat@example.org',
			adresse: 'http://localhost:5173',
			mailErlaubt: [],
			fantasy: false
		});
	});

	test.each(['MYTCO_SMTP_URL', 'MYTCO_MAIL_ABSENDER', 'MYTCO_KONTAKT'])(
		'%s ist Pflicht; der Fehlertext nennt nur den Namen, nie einen Wert',
		(name) => {
			for (const wert of [undefined, '']) {
				const env = { ...vollstaendig, [name]: wert };
				expect(() => leseEinstellungen(env)).toThrow(new Error(`${name} fehlt`));
			}
		}
	);

	describe('MAIL_NUR_AN', () => {
		test('ohne Angabe oder leer ist mailNurAn undefined', () => {
			expect(leseEinstellungen(vollstaendig).mailNurAn).toBeUndefined();
			expect(leseEinstellungen({ ...vollstaendig, MAIL_NUR_AN: '' }).mailNurAn).toBeUndefined();
		});

		test('nimmt eine Adresse an', () => {
			const env = { ...vollstaendig, MAIL_NUR_AN: 'pl@example.org' };
			expect(leseEinstellungen(env).mailNurAn).toBe('pl@example.org');
		});

		test('wirft bei einem Wert ohne Adresse; der Fehlertext nennt keinen Wert', () => {
			const env = { ...vollstaendig, MAIL_NUR_AN: 'keine adresse' };
			expect(() => leseEinstellungen(env)).toThrow(new Error('MAIL_NUR_AN ist keine Mail-Adresse'));
		});

		// Genau eine Adresse: Trennzeichen einer Liste und Teile der Form «Name <a@b>» sind
		// nicht erlaubt, sonst ginge die Umleitung an mehrere oder unerwartete Empfänger.
		test.each([
			'b,a@example.org',
			'a;b@example.org',
			'<pl@example.org>',
			'"pl"@example.org',
			'pl@example.org,x@example.org'
		])('wirft bei %j', (wert) => {
			const env = { ...vollstaendig, MAIL_NUR_AN: wert };
			expect(() => leseEinstellungen(env)).toThrow(new Error('MAIL_NUR_AN ist keine Mail-Adresse'));
		});
	});

	describe('MAIL_ERLAUBT', () => {
		test('ohne Angabe oder leer ist mailErlaubt []', () => {
			expect(leseEinstellungen(vollstaendig).mailErlaubt).toEqual([]);
			expect(leseEinstellungen({ ...vollstaendig, MAIL_ERLAUBT: '' }).mailErlaubt).toEqual([]);
		});

		test('liest eine Liste, trimmt, ignoriert Leereinträge, schreibt klein', () => {
			const env = { ...vollstaendig, MAIL_ERLAUBT: ' A@Example.org , ,b@example.org' };
			expect(leseEinstellungen(env).mailErlaubt).toEqual(['a@example.org', 'b@example.org']);
		});

		test('wirft bei einem Eintrag ohne Adresse; der Fehlertext nennt keinen Wert', () => {
			const env = { ...vollstaendig, MAIL_ERLAUBT: 'a@example.org,keine adresse' };
			expect(() => leseEinstellungen(env)).toThrow(
				new Error('MAIL_ERLAUBT enthält keine Mail-Adresse')
			);
		});
	});

	describe('TLS-Pflicht in Produktion', () => {
		const prod = (MYTCO_SMTP_URL: string) => ({
			...vollstaendig,
			MYTCO_SMTP_URL,
			NODE_ENV: 'production'
		});
		const fehler = new Error(
			'MYTCO_SMTP_URL ohne TLS (smtps:// oder requireTLS=true, ohne die Zertifikatsprüfung abzuschalten)'
		);

		test.each([
			'smtp://mail.example.org:587',
			'smtp://mail.example.org:587?requireTLS=false',
			// Zertifikatsprüfung oder TLS über die Query abgeschaltet (nodemailer übernimmt sie)
			'smtp://mail.example.org:587?requireTLS=true&tls.rejectUnauthorized=false',
			'smtps://mail.example.org:465?tls.rejectUnauthorized=false',
			'smtps://mail.example.org:465?tls.rejectUnauthorized=0',
			'smtp://mail.example.org:587?requireTLS=true&ignoreTLS=true'
		])('weist %s ab', (url) => {
			expect(() => leseEinstellungen(prod(url))).toThrow(fehler);
		});

		test.each([
			'smtps://mail.example.org:465',
			'smtp://mail.example.org:587?requireTLS=true',
			'SMTPS://MAIL.EXAMPLE.ORG'
		])('nimmt %s an', (url) => {
			expect(leseEinstellungen(prod(url)).smtpUrl).toBe(url);
		});

		test.each([
			'smtp://localhost:51025',
			'smtp://127.0.0.1:25',
			'smtp://[::1]:25',
			'smtp://mail.invalid:25'
		])('nimmt %s ohne TLS an (Ausnahme: nie ein echter Empfänger)', (url) => {
			expect(leseEinstellungen(prod(url)).smtpUrl).toBe(url);
		});

		test('ausserhalb von Produktion ist smtp:// ohne TLS erlaubt', () => {
			const env = { ...vollstaendig, MYTCO_SMTP_URL: 'smtp://mail.example.org:25' };
			expect(leseEinstellungen(env).smtpUrl).toBe('smtp://mail.example.org:25');
		});
	});

	describe('VAPID-Schlüssel', () => {
		const oeffentlich = 'B' + 'a1_-'.repeat(21) + 'a1';
		const privat = 'A' + 'z9_-'.repeat(10) + 'z9';

		test('SI-22: ohne VAPID-Schlüssel ist vapid undefined', () => {
			expect(leseEinstellungen(vollstaendig).vapid).toBeUndefined();
			const leer = { ...vollstaendig, MYTCO_VAPID_OEFFENTLICH: '', MYTCO_VAPID_PRIVAT: ' ' };
			expect(leseEinstellungen(leer).vapid).toBeUndefined();
		});

		test('SI-22: nur ein VAPID-Schlüssel wirft', () => {
			const nurOeffentlich = { ...vollstaendig, MYTCO_VAPID_OEFFENTLICH: oeffentlich };
			const nurPrivat = { ...vollstaendig, MYTCO_VAPID_PRIVAT: privat };
			for (const env of [nurOeffentlich, nurPrivat]) {
				expect(() => leseEinstellungen(env)).toThrow(
					'MYTCO_VAPID_OEFFENTLICH und MYTCO_VAPID_PRIVAT nur zusammen'
				);
			}
		});

		test('SI-22: beide gesetzt ergibt vapid', () => {
			const env = {
				...vollstaendig,
				MYTCO_VAPID_OEFFENTLICH: oeffentlich,
				MYTCO_VAPID_PRIVAT: privat
			};
			expect(leseEinstellungen(env).vapid).toEqual({ oeffentlich, privat });
		});

		test('SI-22: falsche Länge wirft', () => {
			const kurz = {
				...vollstaendig,
				MYTCO_VAPID_OEFFENTLICH: oeffentlich.slice(1),
				MYTCO_VAPID_PRIVAT: privat
			};
			expect(() => leseEinstellungen(kurz)).toThrow(
				new Error('MYTCO_VAPID_OEFFENTLICH hat nicht 87 Zeichen')
			);
			const lang = {
				...vollstaendig,
				MYTCO_VAPID_OEFFENTLICH: oeffentlich,
				MYTCO_VAPID_PRIVAT: privat + 'a'
			};
			expect(() => leseEinstellungen(lang)).toThrow(
				new Error('MYTCO_VAPID_PRIVAT hat nicht 43 Zeichen')
			);
		});

		test('SI-22: Beispiel-Paar in Produktion wirft', () => {
			const env = {
				...vollstaendig,
				MYTCO_SMTP_URL: 'smtps://mail.example.org:465',
				MYTCO_VAPID_OEFFENTLICH: BEISPIEL_VAPID_OEFFENTLICH,
				MYTCO_VAPID_PRIVAT: privat,
				NODE_ENV: 'production'
			};
			expect(() => leseEinstellungen(env)).toThrow(
				new Error('MYTCO_VAPID_OEFFENTLICH ist der Beispielwert aus .env.example')
			);
			expect(leseEinstellungen({ ...env, NODE_ENV: 'development' }).vapid?.oeffentlich).toBe(
				BEISPIEL_VAPID_OEFFENTLICH
			);
		});

		test('SI-22: Beispiel-Schlüssel steht so in .env.example', () => {
			expect(readFileSync('.env.example', 'utf-8')).toContain(
				`MYTCO_VAPID_OEFFENTLICH=${BEISPIEL_VAPID_OEFFENTLICH}`
			);
		});

		test('SI-22: Fehlertext nennt keinen Wert', () => {
			const geheim = 'kein base64url!/geheim';
			const env = {
				...vollstaendig,
				MYTCO_VAPID_OEFFENTLICH: oeffentlich,
				MYTCO_VAPID_PRIVAT: geheim
			};
			expect(() => leseEinstellungen(env)).toThrow(
				new Error('MYTCO_VAPID_PRIVAT ist nicht base64url')
			);
			const andersrum = { ...env, MYTCO_VAPID_OEFFENTLICH: geheim, MYTCO_VAPID_PRIVAT: privat };
			expect(() => leseEinstellungen(andersrum)).toThrow(
				new Error('MYTCO_VAPID_OEFFENTLICH ist nicht base64url')
			);
		});
	});

	describe('Interclub-Abruf (IC_ABRUF)', () => {
		test('ohne IC_ABRUF ist der Abruf aus', () => {
			expect(leseEinstellungen(vollstaendig).icAbruf).toBeUndefined();
		});
		test('IC_ABRUF=an ohne IC_VEREIN → Verein 2202', () => {
			expect(leseEinstellungen({ ...vollstaendig, IC_ABRUF: 'an' }).icAbruf).toEqual({
				verein: 2202
			});
		});
		test('IC_ABRUF=an mit IC_VEREIN=1234 → Verein 1234', () => {
			const env = { ...vollstaendig, IC_ABRUF: 'an', IC_VEREIN: '1234' };
			expect(leseEinstellungen(env).icAbruf).toEqual({ verein: 1234 });
		});
		test('IC_ABRUF=an mit IC_VEREIN=abc wirft', () => {
			const env = { ...vollstaendig, IC_ABRUF: 'an', IC_VEREIN: 'abc' };
			expect(() => leseEinstellungen(env)).toThrow('IC_VEREIN ist keine Vereinsnummer');
		});
		test('IC_ABRUF=ja schaltet nicht ein', () => {
			expect(leseEinstellungen({ ...vollstaendig, IC_ABRUF: 'ja' }).icAbruf).toBeUndefined();
		});
	});

	describe('TCO Fantasy (FANTASY)', () => {
		test('FANTASY=an schaltet ein', () => {
			expect(leseEinstellungen({ ...vollstaendig, FANTASY: 'an' }).fantasy).toBe(true);
		});
		test('ohne FANTASY oder mit «aus» bleibt es aus', () => {
			expect(leseEinstellungen(vollstaendig).fantasy).toBe(false);
			expect(leseEinstellungen({ ...vollstaendig, FANTASY: 'aus' }).fantasy).toBe(false);
		});
	});
});
