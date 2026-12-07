import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { formatiereBriefCode } from '../../src/lib/server/login/codes.ts';
import type { Fehlerkoerper } from '../../src/lib/fehler.ts';
import {
	bestaetigeVerwaltungDirekt,
	legeAdminMitBriefCodeAn,
	legeKontoAn,
	legeKontoMitBriefCodeAn,
	schliesseLoginHilfen
} from './hilfen/login.ts';
import { aendereOffenenAnlass, legeOffenenAnlassAn, meldeZumAnlass } from './hilfen/anlass.ts';
import { holeMailCode } from './hilfen/mail.ts';
import { startetVomSymbol } from './hilfen/geraet.ts';
import {
	pruefeBildschirm,
	pruefePfad,
	sammleKonsolenfehler,
	wartetAufVorladen
} from './hilfen/seite.ts';

test.afterAll(async () => {
	await schliesseLoginHilfen();
});

type Konto = Awaited<ReturnType<typeof legeKontoMitBriefCodeAn>>;

async function meldeAn(page: Page, konto: Konto) {
	await page.goto('/login');
	await page.getByLabel('Code aus dem Brief').fill(formatiereBriefCode(konto.code));
	await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${konto.vorname}` })).toBeVisible();
	// Die Reiter laden den Code ihrer Seiten vor; ein folgendes page.goto bräche das ab.
	await wartetAufVorladen(page);
}

/** Admin öffnet die Verwaltung mit dem Code aus der Mail (SI-08). */
async function oeffneVerwaltung(page: Page, konto: Konto) {
	await meldeAn(page, konto);
	await page.goto('/verwaltung');
	await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung öffnen' })).toBeVisible();
	await page.getByRole('button', { name: 'Code schicken' }).click();
	await page.getByLabel('Code aus der Mail').fill(await holeMailCode(konto.email));
	await page.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Mitglieder' })).toBeVisible();
}

test('A-ANLASS-01, FR-27, FR-29, FR-30, FR-61: Admin erstellt Anlass mit Essen, Mitglied meldet sich ab und mit Essen wieder an, Admin sieht die Antwort', async ({
	page,
	browser,
	baseURL
}, info) => {
	// Langer Ablauf (zwei Geräte, Code per Mail, acht Bildschirmprüfungen): unter WebKit in der
	// CI länger als die üblichen 30 s.
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Greta');
	const nachname = `Probe${randomUUID().slice(0, 6)}`;
	const mitglied = await legeKontoMitBriefCodeAn('Hugo', nachname);
	const titel = `Generalversammlung ${randomUUID().slice(0, 8)}`;

	// Admin erstellt den Anlass.
	await oeffneVerwaltung(page, admin);
	await page
		.getByRole('navigation', { name: 'Verwaltung' })
		.getByRole('link', { name: 'Anlässe' })
		.click();
	await expect(page.getByRole('heading', { level: 1, name: 'Anlässe' })).toBeVisible();
	await page.getByRole('link', { name: 'Neuer Anlass' }).click();
	await page.getByRole('button', { name: 'Anlass erstellen' }).click();
	await expect(page.getByText('Bitte einen Titel angeben.')).toBeVisible();
	await page.getByLabel('Titel').fill(titel);
	await page.getByLabel('Beginn').fill('2099-03-19T19:30');
	await page.getByLabel('Ort').fill('Clubhaus, Musterweg 1, Olten');
	await page.getByLabel('Beginn').blur();
	// Vorschlag drei Tage vor dem Beginn (K-50.2).
	await expect(page.getByLabel('Anmeldeschluss')).toHaveValue('2099-03-16T23:59');
	await page.getByLabel('Einladung (freiwillig)').fill('Traktanden\n1. Protokoll\n2. Wahlen');
	await page.getByLabel('Mit Essen danach').check();
	await pruefeBildschirm(page, info, 'anlass-neu');
	await page.getByRole('button', { name: 'Anlass erstellen' }).click();
	await expect(page).toHaveURL(/\/verwaltung\/anlaesse\/\d+$/);
	await expect(page.getByRole('heading', { level: 1, name: titel })).toBeVisible();
	await expect(page.getByText('Noch keine Antworten.')).toBeVisible();

	// Das Mitglied auf seinem Handy, vom Symbol gestartet (A-HILFE-02).
	const geraet = await browser.newContext({
		baseURL,
		extraHTTPHeaders: { 'x-forwarded-proto': 'http' }
	});
	const seite = await geraet.newPage();
	// WebKit unter Linux bremst Seiten im Hintergrund: Ein Seitenwechsel (View Transition) liefe
	// dort nie zu Ende. Die Seite, mit der der Test gerade arbeitet, steht darum vorn.
	await seite.bringToFront();
	await startetVomSymbol(seite);
	await meldeAn(seite, mitglied);
	await expect(seite.getByRole('heading', { level: 2, name: 'Jetzt aktuell' })).toBeVisible();
	const kachel = seite.getByRole('link', { name: new RegExp(titel) });
	await expect(kachel).toContainText('Donnerstag, 19. März 2099, 19.30 Uhr');
	await expect(kachel).toContainText('Bitte bis Mo, 16. März an- oder abmelden');
	await pruefeBildschirm(seite, info, 'anlass-startseite');
	await kachel.click();

	await expect(seite.getByRole('heading', { level: 1, name: titel })).toBeVisible();
	await expect(seite.getByText('2. Wahlen', { exact: false })).toBeVisible();
	const essen = seite.getByRole('group', { name: 'Essen danach?' });
	await seite.getByLabel('Ich komme nicht').check();
	// FR-61: Bei einer Abmeldung gibt es keine Frage zum Essen.
	await expect(essen).toBeHidden();
	// Wie in der Datenschutzerklärung: wer die Bemerkung sieht, in Worten für Mitglieder.
	await expect(
		seite.getByText('Die Bemerkung sehen nur du, die Mitgliederverwaltung und wer MyTCO')
	).toBeVisible();
	await seite.getByLabel('Bemerkung (freiwillig)').fill('Bin in den Ferien.');
	await expect(seite.getByLabel('Bemerkung (freiwillig)')).not.toHaveAccessibleDescription(
		/Gesundheit/
	);
	await pruefeBildschirm(seite, info, 'anlass-abmelden');
	await seite.getByRole('button', { name: 'Antwort senden' }).click();
	await expect(seite.getByText('Du kommst nicht', { exact: true })).toBeVisible();
	await expect(seite.getByText('Bin in den Ferien.')).toBeVisible();
	await pruefeBildschirm(seite, info, 'anlass-antwort');

	// FR-29, FR-30: neue Antwort ersetzt die alte, die Bemerkung fällt weg.
	await seite.getByRole('button', { name: 'Antwort ändern' }).click();
	await seite.getByLabel('Ich komme', { exact: true }).check();
	await expect(seite.getByLabel('Bemerkung (freiwillig)')).toBeHidden();
	// FR-61: Wer zusagt, sagt auch, ob er zum Essen kommt; ohne Angabe geht es nicht.
	await seite.getByRole('button', { name: 'Antwort senden' }).click();
	await expect(seite.getByRole('alert')).toHaveText('Bitte wähle, ob du zum Essen kommst.');
	await essen.getByLabel('Ja', { exact: true }).check();
	await pruefeBildschirm(seite, info, 'anlass-essen');
	await seite.getByRole('button', { name: 'Antwort senden' }).click();
	await expect(seite.getByText('Du kommst', { exact: true })).toBeVisible();
	await expect(seite.getByText('mit Essen')).toBeVisible();

	// SI-19: Kalenderdatei über den Link, auch ohne Sitzung, ohne Personendaten.
	const href = await seite.getByRole('link', { name: 'In den Kalender' }).getAttribute('href');
	const fremd = await browser.newContext({
		baseURL,
		extraHTTPHeaders: { 'x-forwarded-proto': 'http' }
	});
	const ics = await fremd.request.get(href!);
	expect(ics.headers()['content-type']).toBe('text/calendar; charset=utf-8');
	const text = await ics.text();
	expect(text).toContain(`SUMMARY:${titel}`);
	expect(text).toContain('DTSTART:20990319T183000Z');
	expect(text).not.toContain('Hugo');
	await fremd.close();

	// FR-32: Der Admin verschiebt den Ort; das Mitglied wird gebeten, die Antwort zu prüfen.
	await page.bringToFront();
	await page.getByLabel('Ort').fill('Halle, Musterweg 2, Olten');
	await page.getByRole('button', { name: 'Angaben speichern' }).click();
	await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible();
	await seite.bringToFront();
	await seite.reload();
	const hinweis = seite.getByRole('status').filter({ hasText: 'Datum oder Ort geändert' });
	await expect(hinweis).toContainText('bitte prüfe deine Antwort');
	await pruefeBildschirm(seite, info, 'anlass-zu-pruefen');
	// Schliesst die Anmeldung inzwischen, sagt die Seite es, statt still nichts zu tun.
	await seite.route('**/api/anlaesse/*/anmeldung', (r) =>
		r.fulfill({ status: 409, json: { fehler: 'geschlossen' } satisfies Fehlerkoerper })
	);
	await seite.getByRole('button', { name: 'Antwort stimmt so' }).click();
	await expect(seite.getByRole('alert')).toHaveText('Die Anmeldung ist geschlossen.');
	await expect(seite.getByRole('button', { name: 'Antwort stimmt so' })).toBeHidden();
	await seite.unroute('**/api/anlaesse/*/anmeldung');
	await seite.reload();
	await seite.getByRole('button', { name: 'Antwort stimmt so' }).click();
	await expect(hinweis).toBeHidden();
	await expect(seite.getByText('Du kommst', { exact: true })).toBeVisible();
	await geraet.close();

	// Admin sieht die Antwort.
	await page.bringToFront();
	await page.reload();
	const tabelle = page.getByRole('table');
	await expect(tabelle).toContainText(`${nachname}, Hugo`);
	await expect(tabelle).toContainText('kommt');
	await expect(tabelle).not.toContainText('Bin in den Ferien.');
	// FR-61: Spalte und Zahl fürs Essen.
	await expect(tabelle.getByRole('columnheader', { name: 'Essen' })).toBeVisible();
	await expect(tabelle.getByRole('cell', { name: 'ja', exact: true })).toBeVisible();
	await expect(page.getByText('essen mit')).toBeVisible();
	await pruefeBildschirm(page, info, 'anlass-verwaltung');
	// PC: Zeile der Antworten ohne Tasten einzeilig (≤ 48 hoch), auch mit langer Bemerkung; der
	// Text endet mit «…», der volle steht im title.
	if (info.project.name === 'desktop') {
		const lang = 'Leider verhindert wegen eines Termins, den ich nicht verschieben kann. '.repeat(
			3
		);
		const langName = `Lang${randomUUID().slice(0, 6)}`;
		const gast = await legeKontoAn('Berta', langName);
		const anlassId = Number(new URL(page.url()).pathname.split('/').at(-1));
		await meldeZumAnlass(anlassId, gast.mitgliedId, 'kommt-nicht', lang.trim());
		await page.reload();
		const zeileAntwort = page.getByRole('row', { name: new RegExp(langName) });
		const text = zeileAntwort.locator('.zelle-kurz');
		await expect(text).toHaveAttribute('title', lang.trim());
		expect((await zeileAntwort.boundingBox())?.height).toBeLessThanOrEqual(48);
		expect(await text.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
	}
	// FR-61: Wer das Häkchen entfernt, erfährt vor dem Speichern, dass die Angaben wegfallen.
	const essenHaken = page.getByLabel('Mit Essen danach');
	await essenHaken.uncheck();
	await expect(
		page.getByText('Beim Speichern werden die Angaben zum Essen gelöscht.')
	).toBeVisible();
	await essenHaken.check();
	await pruefePfad(page, ['Anlässe'], titel);
	await page
		.getByRole('main')
		.getByRole('link', { name: /^(‹ )?Anlässe$/ })
		.click();
	await expect(page.getByRole('link', { name: titel })).toBeVisible();
	await pruefeBildschirm(page, info, 'anlass-liste');
	expect(fehler).toEqual([]);
});

test('FR-61: Essen kommt nach der Zusage dazu – Mitglied sagt nur noch Ja oder Nein zum Essen', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeKontoAn('Greta');
	const mitglied = await legeKontoMitBriefCodeAn('Hugo', `Probe${randomUUID().slice(0, 6)}`);
	const titel = `Clubabend ${randomUUID().slice(0, 8)}`;
	const anlassId = await legeOffenenAnlassAn(admin.mitgliedId, titel);
	await meldeZumAnlass(anlassId, mitglied.mitgliedId, 'kommt');
	// Der Admin setzt das Häkchen später und verschiebt zugleich den Ort (FR-32).
	await aendereOffenenAnlass(anlassId, titel, { mitEssen: true, ort: 'Halle, Musterweg 2' });

	await startetVomSymbol(page);
	await meldeAn(page, mitglied);
	await page.goto(`/anlass/${anlassId}`);
	await expect(page.getByRole('heading', { level: 2, name: 'Du kommst' })).toBeVisible();
	const essen = page.getByRole('group', { name: 'Essen danach?' });
	await expect(essen).toBeVisible();
	// Senden aus dem Formular bestätigt auch den geänderten Ort: keine zweite Taste dafür.
	await expect(page.getByRole('button', { name: 'Antwort stimmt so' })).toBeHidden();
	await essen.getByLabel('Ja', { exact: true }).check();
	await pruefeBildschirm(page, info, 'anlass-essen-nachtraeglich');
	// «Antwort ändern» zeigt das ganze Formular und behält die Wahl zum Essen.
	await page.getByRole('button', { name: 'Antwort ändern' }).click();
	await expect(page.getByLabel('Ich komme', { exact: true })).toBeChecked();
	await expect(essen.getByLabel('Ja', { exact: true })).toBeChecked();
	await page.getByRole('button', { name: 'Antwort senden' }).click();
	await expect(page.getByText('Du kommst', { exact: true })).toBeVisible();
	await expect(page.getByText('mit Essen')).toBeVisible();
	await expect(page.getByText('Datum oder Ort geändert')).toBeHidden();
	expect(fehler).toEqual([]);
});

test('A-ANLASS-01 (#109): Admin druckt die Anmeldeliste, getrennt nach kommt und kommt nicht', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Greta');
	const kennung = randomUUID().slice(0, 6);
	const titel = `Generalversammlung ${randomUUID().slice(0, 8)}`;
	const anlassId = await legeOffenenAnlassAn(admin.mitgliedId, titel, { mitEssen: true });
	const anna = await legeKontoAn('Anna', `Aebi${kennung}`);
	const zora = await legeKontoAn('Zora', `Zuber${kennung}`);
	const kurt = await legeKontoAn('Kurt', `Probe${kennung}`);
	const lang = 'Leider verhindert wegen eines Termins, den ich nicht verschieben kann. '
		.repeat(3)
		.trim();
	await meldeZumAnlass(anlassId, zora.mitgliedId, 'kommt', null, false);
	await meldeZumAnlass(anlassId, anna.mitgliedId, 'kommt', null, true);
	await meldeZumAnlass(anlassId, kurt.mitgliedId, 'kommt-nicht', lang);

	await page.goto('/login');
	await page.getByLabel('Code aus dem Brief').fill(formatiereBriefCode(admin.code));
	await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${admin.vorname}` })).toBeVisible();
	await wartetAufVorladen(page);
	await bestaetigeVerwaltungDirekt(admin.kontoId);
	await page.goto(`/verwaltung/anlaesse/${anlassId}`);
	await page.getByRole('link', { name: 'Liste drucken' }).click();

	await expect(
		page.getByRole('heading', { level: 1, name: `Anmeldungen: ${titel}` })
	).toBeVisible();
	await expect(page.getByText(/^Stand /)).toBeVisible();
	await expect(
		page.getByText(/^kommen: 2 · kommen nicht: 1 · noch keine Antwort: \d+ · essen mit: 1$/)
	).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Kommen (2)' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Kommen nicht (1)' })).toBeVisible();
	const kommen = page.getByRole('region', { name: 'Kommen', exact: true });
	const kommenNicht = page.getByRole('region', { name: 'Kommen nicht', exact: true });
	// Alphabetisch nach Nachname, mit Essen; wer absagt, steht nur in der zweiten Tabelle.
	const zeilen = kommen.getByRole('row');
	await expect(zeilen.nth(1)).toContainText(`Aebi${kennung}, Anna`);
	await expect(zeilen.nth(1)).toContainText('ja');
	await expect(zeilen.nth(2)).toContainText(`Zuber${kennung}, Zora`);
	await expect(zeilen.nth(2)).toContainText('nein');
	await expect(kommen).not.toContainText(`Probe${kennung}`);
	await expect(kommenNicht).toContainText(`Probe${kennung}, Kurt`);
	// Auf Papier steht die Bemerkung ganz, nicht gekürzt wie in der App.
	await expect(kommenNicht.getByText(lang, { exact: true })).toBeVisible();
	await pruefeBildschirm(page, info, 'anlass-druckliste');

	await page.emulateMedia({ media: 'print' });
	await expect(
		page.getByRole('button', { name: 'Drucken oder als PDF speichern' })
	).not.toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Verwaltung' })).not.toBeVisible();
	const breite = page.viewportSize()!.width;
	const druck = await page.getByRole('article').boundingBox();
	expect(druck!.width).toBeGreaterThanOrEqual(breite * 0.8);
	await page.emulateMedia({ media: 'screen' });

	await page.getByRole('link', { name: `‹ ${titel}` }).click();
	await expect(page.getByRole('heading', { level: 1, name: titel })).toBeVisible();
	expect(fehler).toEqual([]);
});
