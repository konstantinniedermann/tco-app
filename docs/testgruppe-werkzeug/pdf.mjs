// Macht aus den Druckvorlagen von erzeuge.py je ein PDF (A4) im selben Ordner.
// Aufruf im Repo-Ordner: node docs/testgruppe-werkzeug/pdf.mjs intern/rollenbuecher
// Werkzeug ausserhalb der App; nutzt Playwright aus den Entwicklungsabhängigkeiten und Chrome.
import { chromium } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ordner = resolve(process.argv[2] ?? '');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const datei of readdirSync(ordner).filter((d) => d.endsWith('.html'))) {
	await page.goto('file://' + join(ordner, datei));
	await page.pdf({
		path: join(ordner, datei.replace(/\.html$/, '.pdf')),
		format: 'A4',
		margin: { top: '14mm', bottom: '14mm', left: '16mm', right: '16mm' }
	});
	console.log('pdf: ' + datei.replace(/\.html$/, '.pdf'));
}
await browser.close();
