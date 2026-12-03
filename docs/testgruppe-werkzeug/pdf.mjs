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
	// Fusszeile aus <template id="fusszeile">; dort gelten nur Stile im Element selbst.
	const fuss = await page.evaluate(
		() => document.querySelector('template#fusszeile')?.innerHTML ?? ''
	);
	const inline = fuss
		.replace(/class="rolle"/g, 'style="color:#1565c0;font-weight:600"')
		.replace(/class="erkl-l"/g, 'style="color:#777;font-style:italic"');
	await page.pdf({
		path: join(ordner, datei.replace(/\.html$/, '.pdf')),
		format: 'A4',
		printBackground: true,
		margin: { top: '14mm', bottom: '18mm', left: '16mm', right: '16mm' },
		displayHeaderFooter: true,
		headerTemplate: '<span></span>',
		footerTemplate:
			'<div style="font:8pt -apple-system,Helvetica,Arial,sans-serif;color:#444;width:100%;' +
			'padding:0 16mm;display:flex;justify-content:space-between"><span>' +
			inline +
			'</span><span><span class="pageNumber"></span>/<span class="totalPages"></span></span></div>'
	});
	console.log('pdf: ' + datei.replace(/\.html$/, '.pdf'));
}
await browser.close();
