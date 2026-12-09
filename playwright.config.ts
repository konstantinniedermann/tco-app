import { defineConfig, devices } from '@playwright/test';
import { istE2eDatenbank } from './scripts/e2e.ts';
import { DATENBANK_URL, e2eEinstellungen } from './tests/e2e/hilfen/umgebung.ts';

// Nur über `npm run e2e` (scripts/e2e.ts) mit eigener Datenbank und eigenem Build-Ordner; ein
// direkter Aufruf von Playwright füllte sonst die gemeinsame lokale Datenbank `mytco` mit
// Testkonten, und ein anderer Build in `build/` veränderte den laufenden Testserver.
const buildOrdner = process.env.MYTCO_E2E_BUILD ?? '';
if (!istE2eDatenbank(DATENBANK_URL) || buildOrdner === '') {
	throw new Error(
		'E2E nur über «npm run e2e -- <datei>» starten (eigene Datenbank, scripts/e2e.ts).'
	);
}

// `make e2e` wählt einen freien Port; leer oder ungültig gilt als nicht gesetzt.
const e2ePort = process.env.E2E_PORT ?? '';
const port =
	/^\d{1,5}$/.test(e2ePort) && Number(e2ePort) > 0 && Number(e2ePort) < 65536
		? Number(e2ePort)
		: 4173;
const baseURL = `http://localhost:${port}`;

// Spur (Playwright-Trace) nur auf Wunsch, für jeden Test: `MYTCO_E2E_SPUR=an`, in der CI über den
// Schalter beim Handstart (docs/ci-cd-und-release.md). Ohne ihn zeichnet kein Lauf eine Spur auf.
const spur = process.env.MYTCO_E2E_SPUR === 'an';

export default defineConfig({
	// Entspricht E2E in scripts/pruefungen/testmuster.ts.
	testDir: 'tests/e2e',
	testMatch: '**/*.test.ts',
	outputDir: 'test-results',
	forbidOnly: true,
	use: {
		baseURL,
		screenshot: 'on',
		...(spur ? { trace: 'on' as const } : {}),
		// Der Service Worker (Push, #63) bliebe sonst zwischen Seite und Netz: WebKit leitet dann
		// Anfragen an `page.route` vorbei, und Chrome hielte die App für installierbar. Er hat
		// keinen `fetch`-Handler; die Tests prüfen Push ohne echtes Abo.
		serviceWorkers: 'block'
	},
	projects: [
		// WebKit speichert Cookies mit `Secure` auf http://localhost nicht. adapter-node nimmt ohne
		// Proxy-Kopf https an (dann setzt SvelteKit `Secure`); hier meldet ein Kopf wie von einem
		// Reverse Proxy http. Chromium prüft weiter mit `Secure` wie in Produktion.
		{
			name: 'iphone',
			use: { ...devices['iPhone 15'], extraHTTPHeaders: { 'x-forwarded-proto': 'http' } }
		},
		{ name: 'android', use: { ...devices['Pixel 7'] } },
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }
	],
	webServer: {
		// Mailpit (`make db`) fängt die Code-Mails; die Tests lesen sie über seine API.
		// Baut nach MYTCO_E2E_BUILD (vite.config.ts) und startet den Server von dort.
		command: `npm run build && node scripts/migrate.ts && node scripts/beispiel-interclub.ts && node scripts/beispiel-fantasy.ts && node ${buildOrdner}/build`,
		url: baseURL,
		env: {
			PORT: String(port),
			PROTOCOL_HEADER: 'x-forwarded-proto',
			DATABASE_URL: DATENBANK_URL,
			// Kein Löschlauf im Hintergrund: die Tests lösen Löschungen selbst aus.
			ZEITGEBER: 'aus',
			// TCO Fantasy ist im E2E an; ohne den Schalter antworten die Schnittstellen mit 404.
			FANTASY: 'an',
			...e2eEinstellungen(baseURL)
		},
		reuseExistingServer: false,
		timeout: 180_000
	}
});
