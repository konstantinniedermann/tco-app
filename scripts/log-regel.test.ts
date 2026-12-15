import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { FETCH_MELDUNG, LOG_MELDUNG } from '../eslint.config.js';

// Prüft die Lint-Regel «Logs enthalten nur feste Texte» (eslint.config.js, `baueSyntaxRegeln`;
// CLAUDE.md, Server; SI-05): Unter src/ (ohne Tests) hat ein Aufruf `console.*` genau ein Argument,
// und das ist ein Text-Literal oder ein Vorlagen-Text ohne Platzhalter. Ausnahmen sind enge
// Aufrufformen in genau einer Datei: `server/status.ts` (begrenzter Fehlercode) und der Löschlauf in
// `server/admin/loeschung.ts` (fester Text und Anzahlen). Die Regel steht mit der fetch-Regel in
// gemeinsamen Blöcken; die Fälle «Zusammenspiel» belegen, dass keine die andere ersetzt.

const eslint = new ESLint();

async function meldungen(datei: string, code: string, meldung: string): Promise<string[]> {
	const [ergebnis] = await eslint.lintText(code, { filePath: datei });
	return ergebnis.messages
		.filter((m) => m.ruleId === 'no-restricted-syntax' && m.message === meldung)
		.map((m) => m.message);
}
const logMeldungen = (datei: string, code: string) => meldungen(datei, code, LOG_MELDUNG);

const svelte = (skript: string) => `<script lang="ts">\n${skript}\n</script>\n\n<p>Text</p>\n`;

const SERVER = 'src/lib/server/anlass/neu.ts';
const STATUS = 'src/lib/server/status.ts';
const LOESCHUNG = 'src/lib/server/admin/loeschung.ts';
const STATUS_ZEILE =
	"console.error(code ? `Datenbank nicht erreichbar (${code})` : 'Datenbank nicht erreichbar');";

describe('Logs nur mit festem Text unter src/', () => {
	it.each([
		[SERVER, 'console.error(fehler);'],
		[SERVER, "console.info('x', id);"],
		[SERVER, 'console.log(`x ${id}`);'],
		[SERVER, "console.error('a' + b);"],
		[SERVER, 'console.warn();'],
		[SERVER, 'console.error(5);'],
		[SERVER, 'console.error(null);'],
		[SERVER, 'console.error(...teile);'],
		[SERVER, 'console.error?.(fehler);'],
		[SERVER, 'console?.error(fehler);'],
		[SERVER, 'export const x = () => console.error(String(1));'],
		// Die Ausnahmen gelten nur für genau ihre Form.
		[STATUS, 'console.error(e.message);'],
		[STATUS, "console.error(code ? `Datenbank nicht erreichbar (${fehler})` : 'x');"],
		[STATUS, "console.error(code ? `Datenbank nicht erreichbar (${code})` : 'x', fehler);"],
		[STATUS, "console.info('Löschlauf', { konten });"],
		[LOESCHUNG, 'console.error(fehler);'],
		[LOESCHUNG, "console.info('Löschlauf', ids);"],
		[LOESCHUNG, "console.info('Löschlauf', { konten: ids });"],
		[LOESCHUNG, "console.info('Löschlauf', { ...ergebnis });"],
		[LOESCHUNG, "console.info('Löschlauf', { fehler });"],
		[LOESCHUNG, "console.info('Löschlauf', { konten, email });"],
		[LOESCHUNG, "console.info('Löschlauf', { konten }, fehler);"],
		[LOESCHUNG, "console.info('Anderer Lauf', { konten });"],
		[LOESCHUNG, "console.error('Löschlauf', { konten });"],
		[LOESCHUNG, STATUS_ZEILE],
		['src/lib/server/zeitgeber.ts', 'console.error(art.fehler);'],
		// Oberfläche, Hook und Markup eines Bausteins.
		['src/lib/anlass/Neu.svelte', svelte('\tconsole.log(x);')],
		['src/lib/anlass/Neu.svelte', '<button onclick={() => console.log(x)}>Neu</button>\n'],
		['src/hooks.server.ts', 'console.error(e);'],
		['src/routes/anlass/+page.ts', 'export const load = () => console.log(daten);']
	])('meldet in %s: %s', async (datei, code) => {
		expect(await logMeldungen(datei, code)).toHaveLength(1);
	});

	it('die Meldung nennt die Regel und die Ausnahmen', async () => {
		const meldung =
			'Logs enthalten nur feste Texte: console.* bekommt genau ein Argument, einen Text ohne Platzhalter, nie Fehlermeldungen, Eingaben, Adressen oder Codes (SI-05). Ausnahmen sind nur der Fehlercode in src/lib/server/status.ts und die Anzahlen des Löschlaufs in src/lib/server/admin/loeschung.ts.';
		expect(LOG_MELDUNG).toBe(meldung);
		const [ergebnis] = await eslint.lintText('console.error(fehler);', { filePath: SERVER });
		expect(ergebnis.messages.map((m) => m.message)).toContain(meldung);
	});

	it.each([
		[SERVER, "console.error('Feste Meldung');"],
		[SERVER, 'console.error(`fest`);'],
		[SERVER, "console.info('Löschlauf');"],
		['src/hooks.server.ts', "console.error('Interclub-Abruf fehlgeschlagen');"],
		['src/lib/anlass/Neu.svelte', svelte("\tconsole.log('fest');")],
		[STATUS, STATUS_ZEILE],
		[STATUS, "console.error('Feste Meldung');"],
		[LOESCHUNG, "console.info('Löschlauf', { konten, verlauf });"],
		[LOESCHUNG, "console.info('Löschlauf', { konten, verlauf, antworten, gespraeche, anfragen });"],
		[LOESCHUNG, "console.error('Feste Meldung');"],
		// Tests und alles ausserhalb von src/ sind frei.
		['src/lib/x.test.ts', 'console.log(x);'],
		[
			'src/lib/server/admin/loeschung.db.test.ts',
			"expect(console.info).toHaveBeenCalledWith('x', y);"
		],
		['scripts/neu.ts', 'console.log(x);'],
		// Kein Aufruf: zuweisen und weiterreichen.
		[SERVER, 'const original = console.error;\nconsole.error = original;']
	])('lässt in %s zu: %s', async (datei, code) => {
		expect(await logMeldungen(datei, code)).toEqual([]);
	});

	// Grenzen: Die Regel sucht Aufrufe direkt an `console`. Was es auf anderem Weg ruft, fängt sie
	// nicht; das hält nur das Review.
	it.each([
		['eine weitergereichte Funktion', 'const log = console.error;\nlog(fehler);'],
		['call und apply', 'console.error.call(console, fehler);'],
		['console über globalThis', 'globalThis.console.error(fehler);']
	])('fängt nicht: %s', async (_name, code) => {
		expect(await logMeldungen(SERVER, code)).toEqual([]);
	});
});

// Mehrere Blöcke mit `no-restricted-syntax` für dieselbe Datei ersetzen sich in ESLint still: Die
// fetch-Regel muss in jeder Dateigruppe weiter gelten, auch neben der Log-Regel und ihren Ausnahmen.
describe('Zusammenspiel mit der fetch-Regel', () => {
	it.each([
		SERVER,
		'src/lib/server/anlass/schnittstellen.ts',
		'src/lib/server/cm/verwaltung-schnittstellen.ts',
		'src/lib/server/dienste.ts',
		STATUS,
		LOESCHUNG,
		'src/hooks.server.ts',
		'src/lib/anlass/api.ts',
		'src/lib/anlass/api.test.ts',
		'src/lib/server/anlass/neu.db.test.ts'
	])('fetch meldet weiter in %s', async (datei) => {
		expect(await meldungen(datei, "fetch('/x');", FETCH_MELDUNG)).toEqual([FETCH_MELDUNG]);
	});

	it.each([
		SERVER,
		'src/lib/server/anlass/schnittstellen.ts',
		'src/lib/server/dienste.ts',
		STATUS,
		LOESCHUNG,
		'src/hooks.server.ts',
		'src/lib/anlass/api.ts'
	])('fetch und Log melden beide in %s', async (datei) => {
		const code = "fetch('/x');\nconsole.error(fehler);";
		expect(await meldungen(datei, code, FETCH_MELDUNG)).toHaveLength(1);
		expect(await logMeldungen(datei, code)).toHaveLength(1);
	});
});

describe('das Repo', () => {
	// Ohne Kommentare, die eine Regel abschalten: Ein `eslint-disable` zählt nicht als Ausnahme.
	it('unter src/ loggt nichts ausser festen Texten, auch nicht hinter einem eslint-disable', async () => {
		const ohneKommentare = new ESLint({ allowInlineConfig: false });
		const ergebnisse = await ohneKommentare.lintFiles(['src']);
		const gefunden = ergebnisse.flatMap((e) =>
			e.messages.filter((m) => m.message === LOG_MELDUNG).map((m) => `${e.filePath}:${m.line}`)
		);
		expect(gefunden).toEqual([]);
		expect(ergebnisse.length).toBeGreaterThan(100);
	}, 120_000);
});
