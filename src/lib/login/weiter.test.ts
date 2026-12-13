import { describe, expect, test } from 'vitest';
import { leseWeiter, mitWeiter } from './weiter.ts';

const mit = (weiter: string) =>
	leseWeiter(new URL(`https://app.example.org/angaben?weiter=${encodeURIComponent(weiter)}`));

describe('leseWeiter: Ziel nach dem Bestätigen der Angaben (FR-02)', () => {
	test.each([
		'/anlass/3',
		'/clubmeisterschaft/2?ansicht=tabelle',
		'/verwaltung/mitglieder?q=a%20b'
	])('%s bleibt, samt Suchteil', (ziel) => expect(mit(ziel)).toBe(ziel));

	test('ohne Angabe die Startseite', () => {
		expect(leseWeiter(new URL('https://app.example.org/angaben'))).toBe('/');
	});

	test.each([
		'',
		'anlass/3',
		'https://fremd.example.org/anlass/3',
		'//fremd.example.org',
		'/\\fremd.example.org',
		'/\t/fremd.example.org',
		'/.//fremd.example.org',
		'javascript:alert(1)',
		'http://['
	])('fremd oder kaputt (%j): die Startseite', (ziel) => expect(mit(ziel)).toBe('/'));

	test('die Seite selbst ist kein Ziel', () => {
		expect(mit('/angaben')).toBe('/');
		expect(mit('/angaben?weiter=%2Fprofil')).toBe('/');
	});
});

describe('mitWeiter', () => {
	test('hängt das Ziel an und lässt sich wieder lesen; die Startseite steht nicht in der Adresse', () => {
		expect(mitWeiter('/angaben', '/')).toBe('/angaben');
		const adresse = mitWeiter('/profil/email', '/anlass/3?a=1&b=2');
		expect(adresse).toBe('/profil/email?weiter=%2Fanlass%2F3%3Fa%3D1%26b%3D2');
		expect(leseWeiter(new URL(adresse, 'https://app.example.org'))).toBe('/anlass/3?a=1&b=2');
	});
});
