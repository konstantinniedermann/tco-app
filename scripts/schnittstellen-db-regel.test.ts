import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { DB_MELDUNG, FETCH_MELDUNG, LOG_MELDUNG } from '../eslint.config.js';

// Prüft die Lint-Regel «Schnittstellen-Dateien fragen die Datenbank nicht selbst ab»
// (eslint.config.js, `baueSyntaxRegeln`, Gruppe d): unter src/lib/server/ kein Import aus
// db/schema oder drizzle-orm in `*schnittstellen.ts` (ohne Tests); `import type` zählt mit.
// Der Typ `Db` aus db/index bleibt erlaubt.

const eslint = new ESLint();

async function meldungen(datei: string, code: string, meldung: string): Promise<string[]> {
	const [ergebnis] = await eslint.lintText(code, { filePath: datei });
	return ergebnis.messages
		.filter((m) => m.ruleId === 'no-restricted-syntax' && m.message === meldung)
		.map((m) => m.message);
}
const dbMeldungen = (datei: string, code: string) => meldungen(datei, code, DB_MELDUNG);

const SCHNITTSTELLE = 'src/lib/server/anlass/schnittstellen.ts';
const VERWALTUNG = 'src/lib/server/cm/verwaltung-schnittstellen.ts';
const IMPORTE = [
	"import { eq } from 'drizzle-orm';",
	"import { mitglied } from '../db/schema.ts';",
	"import type { mitglied } from '../db/schema';",
	"import { sql } from 'drizzle-orm/sql';"
];

describe('Keine Datenbank in Schnittstellen-Dateien', () => {
	it.each([SCHNITTSTELLE, VERWALTUNG].flatMap((datei) => IMPORTE.map((code) => [datei, code])))(
		'meldet in %s: %s',
		async (datei, code) => {
			expect(await dbMeldungen(datei, code)).toHaveLength(1);
		}
	);

	it.each([
		['src/lib/server/anlass/anlaesse.ts', IMPORTE[0]],
		['src/lib/server/anlass/anlaesse.ts', IMPORTE[1]],
		['src/lib/server/anlass/anlaesse.ts', IMPORTE[2]],
		['src/lib/server/anlass/anlaesse.ts', IMPORTE[3]],
		['src/lib/server/anlass/schnittstellen.test.ts', IMPORTE[0]],
		['src/lib/server/anlass/schnittstellen.test.ts', IMPORTE[1]],
		['src/lib/server/anlass/schnittstellen.test.ts', IMPORTE[2]],
		['src/lib/server/anlass/schnittstellen.test.ts', IMPORTE[3]],
		[SCHNITTSTELLE, "import type { Db } from '../db/index.ts';"],
		[VERWALTUNG, "import type { Db } from '../db/index.ts';"]
	])('meldet nicht in %s: %s', async (datei, code) => {
		expect(await dbMeldungen(datei, code)).toHaveLength(0);
	});

	it('Zusammenspiel: console und fetch melden in der Schnittstellen-Datei weiter', async () => {
		const code = "console.error(x);\nfetch('/x');";
		expect(await meldungen(SCHNITTSTELLE, code, LOG_MELDUNG)).toHaveLength(1);
		expect(await meldungen(SCHNITTSTELLE, code, FETCH_MELDUNG)).toHaveLength(1);
		expect(await meldungen(VERWALTUNG, code, LOG_MELDUNG)).toHaveLength(1);
		expect(await meldungen(VERWALTUNG, code, FETCH_MELDUNG)).toHaveLength(1);
	});

	it('im Repo hat keine Schnittstellen-Datei die Meldung', async () => {
		const ohneKommentare = new ESLint({ allowInlineConfig: false });
		const ergebnisse = await ohneKommentare.lintFiles(['src/lib/server/**/*schnittstellen.ts']);
		const treffer = ergebnisse.flatMap((e) =>
			e.messages.filter((m) => m.message === DB_MELDUNG).map(() => e.filePath)
		);
		expect(treffer).toEqual([]);
	});
});
