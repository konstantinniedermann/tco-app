import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { DB_MELDUNG, FETCH_MELDUNG, LOG_MELDUNG, UHR_MELDUNG } from '../eslint.config.js';

// Prüft die Lint-Regel «Die Zeit kommt über die Dienste (jetzt)» (eslint.config.js,
// `baueSyntaxRegeln`, Gruppe c; CLAUDE.md, Server; #118): Unter src/lib/server/ und in
// src/hooks.server.ts (ohne Tests) steht kein `new Date()` ohne Argument und kein `Date.now`, auch
// nicht als Rückfall. Die eine Uhr entsteht in src/lib/server/dienste.ts; Tests, die Oberfläche
// und `new Date(wert)` sind frei.

const eslint = new ESLint();

async function meldungen(datei: string, code: string, meldung: string): Promise<string[]> {
	const [ergebnis] = await eslint.lintText(code, { filePath: datei });
	return ergebnis.messages
		.filter((m) => m.ruleId === 'no-restricted-syntax' && m.message === meldung)
		.map((m) => m.message);
}
const uhrMeldungen = (datei: string, code: string) => meldungen(datei, code, UHR_MELDUNG);

const svelte = (skript: string) => `<script lang="ts">\n${skript}\n</script>\n\n<p>Text</p>\n`;

// Fachdatei, Antwort-Bausteine, Bremse, Hook und die zwei Dateien mit eigenem Log-Block.
const SERVER = [
	'src/lib/server/cm/verwaltung.ts',
	'src/lib/server/http.ts',
	'src/lib/server/login/bremse.ts',
	'src/hooks.server.ts',
	'src/lib/server/status.ts',
	'src/lib/server/admin/loeschung.ts'
];
const SCHNITTSTELLE = 'src/lib/server/anlass/schnittstellen.ts';
const VERSTOESSE = [
	'export const t = new Date();',
	'export const t = new Date;',
	'export const t = Date.now();',
	'export const f = Date.now;',
	'export const t = (x?: () => Date) => (x ?? (() => new Date()))();'
];

describe('Die Zeit kommt über die Dienste', () => {
	it.each([...SERVER, SCHNITTSTELLE].flatMap((datei) => VERSTOESSE.map((code) => [datei, code])))(
		'meldet in %s: %s',
		async (datei, code) => {
			expect(await uhrMeldungen(datei, code)).toHaveLength(1);
		}
	);

	it.each([
		...SERVER.flatMap((datei) => [
			[datei, "export const t = new Date('2026-05-01T10:00:00Z');"],
			[datei, 'export const t = new Date(0);'],
			[datei, 'export const t = (jetzt: () => Date) => new Date(jetzt().getTime() + 1000);']
		]),
		// Die Uhr entsteht in dienste.ts; Tests, die Oberfläche und Svelte-Seiten sind frei.
		['src/lib/server/dienste.ts', 'const uhr = (): Date => new Date();'],
		['src/lib/server/cm/verwaltung.db.test.ts', 'const t = new Date();\nconst n = Date.now();'],
		['src/lib/fantasy/anzeige.ts', 'export const t = (j: Date = new Date()) => j;'],
		['src/routes/fantasy/+page.svelte', svelte('\tconst t = new Date();\n\tconst n = Date.now();')]
	])('meldet nicht in %s: %s', async (datei, code) => {
		expect(await uhrMeldungen(datei, code)).toHaveLength(0);
	});

	it('Zusammenspiel: console und fetch melden in Server-Dateien weiter', async () => {
		const code = "console.error(x);\nfetch('/x');\nexport const t = new Date();";
		for (const datei of SERVER) {
			expect([datei, await meldungen(datei, code, LOG_MELDUNG)]).toEqual([datei, [LOG_MELDUNG]]);
			expect([datei, await meldungen(datei, code, FETCH_MELDUNG)]).toEqual([
				datei,
				[FETCH_MELDUNG]
			]);
			expect([datei, await uhrMeldungen(datei, code)]).toEqual([datei, [UHR_MELDUNG]]);
		}
	});

	it('Zusammenspiel: in der Schnittstellen-Datei melden Uhr und Datenbank beide', async () => {
		const code = "import { eq } from 'drizzle-orm';\nexport const t = new Date();";
		expect(await uhrMeldungen(SCHNITTSTELLE, code)).toHaveLength(1);
		expect(await meldungen(SCHNITTSTELLE, code, DB_MELDUNG)).toHaveLength(1);
	});

	// Das echte Repo, ohne Kommentare, die eine Regel abschalten: auch kein Rückfall hinter einem
	// eslint-disable.
	it('im Server steht keine eigene Uhr, auch nicht hinter einem eslint-disable', async () => {
		const ohneKommentare = new ESLint({ allowInlineConfig: false });
		const ergebnisse = await ohneKommentare.lintFiles(['src/lib/server', 'src/hooks.server.ts']);
		const gefunden = ergebnisse.flatMap((e) =>
			e.messages.filter((m) => m.message === UHR_MELDUNG).map((m) => `${e.filePath}:${m.line}`)
		);
		expect(gefunden).toEqual([]);
		expect(ergebnisse.length).toBeGreaterThan(100);
	}, 120_000);
});
