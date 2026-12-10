import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { MELDUNG } from '../../src/lib/login/anmelden.ts';
import type { Fehlerkoerper } from '../../src/lib/fehler.ts';
import { formatiereBriefCode } from '../../src/lib/server/login/codes.ts';
import {
	bestaetigeVerwaltungDirekt,
	legeAdminMitBriefCodeAn,
	legeGeraetAn,
	legeKontoAn,
	setzeAusgetreten,
	legeKontoMitBriefCodeAn,
	legeRollenkontoMitBriefCodeAn,
	schalteThemaVereinAb,
	schliesseLoginHilfen,
	setzeRufname
} from './hilfen/login.ts';
import { legeTurnierAn } from './hilfen/turnier.ts';
import { legeOffenenAnlassAn } from './hilfen/anlass.ts';
import { holeMailCode, mailTexte, warteAufMail } from './hilfen/mail.ts';
import { startetVomSymbol } from './hilfen/geraet.ts';
import {
	klappeAuf,
	pruefeBildschirm,
	pruefePfad,
	sammleKonsolenfehler,
	wartetAufMitgliederliste,
	wartetAufVorladen
} from './hilfen/seite.ts';

// Alle Browser kommen von 127.0.0.1 an denselben Server (Grenzen pro IP). Jeder Test braucht
// darum nur die nötigen Anfragen: ein Brief-Login, ein Admin-Code.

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

/** Schickt den Admin-Code, liest ihn aus Mailpit und bestätigt (SI-08). */
async function bestaetige(page: Page, konto: Konto) {
	await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung öffnen' })).toBeVisible();
	await page.getByRole('button', { name: 'Code schicken' }).click();
	const code = await holeMailCode(konto.email);
	await page.getByLabel('Code aus der Mail').fill(code);
	await page.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder$/);
	await wartetAufMitgliederliste(page);
}

async function oeffneVerwaltung(page: Page, konto: Konto) {
	await meldeAn(page, konto);
	await page.goto('/verwaltung');
	await expect(page).toHaveURL(/\/verwaltung\/bestaetigen$/);
	await bestaetige(page, konto);
}

const seitenleiste = (page: Page) => page.getByRole('navigation', { name: 'Verwaltung' });

test('SI-08, A-MITGLIED-01, A-MITGLIED-02, A-ROLLE-01, A-MITGLIED-06: Admin bestätigt, legt an, bearbeitet, vergibt Rolle, sieht den Verlauf', async ({
	page
}, info) => {
	// Langer Ablauf: auf der iPhone-CI reichen die üblichen 30 s nicht immer.
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Ada');
	await meldeAn(page, admin);

	// RR-07: der Admin sieht die Kachel; ohne Bestätigung führt sie zum Code.
	await page.getByRole('link', { name: 'Verwaltung' }).click();
	await expect(page).toHaveURL(/\/verwaltung\/bestaetigen$/);
	await expect(
		page.getByText(
			'Zum Schutz der Mitgliederdaten bestätigst du alle 30 Tage mit einem Code per E-Mail.'
		)
	).toBeVisible();
	await pruefeBildschirm(page, info, 'verwaltung-bestaetigen');
	await bestaetige(page, admin);

	// A-MITGLIED-01: anlegen; Fehler stehen beim Feld (UI-06).
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	await page.getByRole('link', { name: 'Mitglied anlegen' }).click();
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder\/neu$/);
	await page.getByLabel('Vorname', { exact: true }).fill('Erika');
	await page.getByLabel('Nachname', { exact: true }).fill(nachname);
	await page.getByLabel('Strasse', { exact: true }).fill('Erfundenweg 7');
	await page.getByLabel('PLZ', { exact: true }).fill('12');
	await page.getByLabel('Ort', { exact: true }).fill('Olten');
	await page.getByLabel('E-Mail', { exact: true }).fill(`neu-${randomUUID()}@example.org`);
	await page.getByRole('button', { name: 'Mitglied anlegen' }).click();
	const plz = page.getByLabel('PLZ', { exact: true });
	await expect(page.getByText('4 Ziffern')).toBeVisible();
	await expect(plz).toHaveAccessibleDescription(/4 Ziffern/);
	await pruefeBildschirm(page, info, 'verwaltung-neu-fehler');
	await plz.fill('4600');
	await page.getByRole('button', { name: 'Mitglied anlegen' }).click();

	// A-MITGLIED-02: Seite des Mitglieds, Angaben ändern.
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder\/\d+$/);
	await expect(
		page.getByRole('heading', { level: 1, name: new RegExp(`${nachname}, Erika`) })
	).toBeVisible();
	const speichern = page.getByRole('button', { name: 'Angaben speichern' });
	await expect(speichern).toBeDisabled();
	await page.getByLabel('Telefon', { exact: false }).fill('+41 00 000 00 00');
	await expect(speichern).toBeEnabled();
	await speichern.click();
	await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible();
	await expect(speichern).toBeDisabled();
	// Nur Leerzeichen geändert: der Server bereinigt, die Rückmeldung kommt trotzdem.
	await page.getByLabel('Ort', { exact: true }).fill('Olten  ');
	await speichern.click();
	await expect(page.getByLabel('Ort', { exact: true })).toHaveValue('Olten');
	await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible();
	await expect(speichern).toBeDisabled();
	// #46: Geburtsdatum wie aus Fairgate oder Excel; der Jahrgang folgt daraus.
	await page.getByLabel('Geburtsdatum', { exact: false }).fill('1.2.1980');
	await speichern.click();
	await expect(page.getByLabel('Geburtsdatum', { exact: false })).toHaveValue('01.02.1980');
	await expect(page.getByLabel('Jahrgang', { exact: false })).toHaveValue('1980');
	await expect(speichern).toBeDisabled();
	// Lizenznummer in vier Kästchen; eine eingefügte Nummer verteilt sich auf alle vier.
	const lizenz = page.getByRole('group', { name: 'Lizenznummer (freiwillig)' });
	await lizenz.getByRole('textbox', { name: 'Teil 1 von 4' }).fill('123.45.678.9');
	await expect(lizenz.getByRole('textbox', { name: 'Teil 3 von 4' })).toHaveValue('678');
	await speichern.click();
	await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible();
	await expect(lizenz.getByRole('textbox', { name: 'Teil 4 von 4' })).toHaveValue('9');
	await expect(speichern).toBeDisabled();

	// A-ROLLE-01 (#96): Rollen stehen hier nur zum Lesen; ändern geht auf der Seite «Rollen».
	await expect(page.getByText('Rollen: Mitglied', { exact: false })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Auf der Seite «Rollen» ändern' })).toBeVisible();
	await expect(page.getByRole('checkbox', { name: 'CM-Admin' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Rollen speichern' })).toHaveCount(0);

	// A-MITGLIED-06 / FR-26: Verlauf ohne Werte.
	const verlauf = page.getByRole('table', { name: 'Verlauf' });
	await expect(verlauf).toContainText('angelegt');
	await expect(verlauf).toContainText('Telefon geändert');
	await expect(verlauf).toContainText('Geburtsdatum geändert');
	await expect(verlauf).not.toContainText('1980');
	await expect(verlauf).not.toContainText('+41 00 000 00 00');
	// UI-03: Das Auswahlfeld ist so hoch wie die Textfelder, auch in WebKit (iPhone).
	const hoehe = async (id: string) => (await page.locator(`#${id}`).boundingBox())!.height;
	expect(await hoehe('feld-geschlecht')).toBeGreaterThanOrEqual(48);
	expect(await hoehe('feld-geschlecht')).toBeCloseTo(await hoehe('feld-telefon'), 0);
	await pruefeBildschirm(page, info, 'verwaltung-mitglied');

	await page.getByRole('link', { name: 'Ganzer Verlauf' }).click();
	await expect(page).toHaveURL(/\/verwaltung\/verlauf\?mitglied=\d+$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Änderungsverlauf' })).toBeVisible();
	await expect(page.getByRole('cell', { name: 'Telefon geändert' })).toBeVisible();
	await pruefePfad(page, ['Mitglieder', `${nachname}, Erika`], 'Änderungsverlauf');
	await pruefeBildschirm(page, info, 'verwaltung-verlauf');

	// A-MITGLIED-06: Suche in der Liste.
	await seitenleiste(page).getByRole('link', { name: 'Mitglieder' }).click();
	await page.getByLabel('Suchen').fill(nachname);
	const zeile = page.getByRole('row', { name: new RegExp(nachname) });
	await expect(zeile).toHaveCount(1);
	await expect(zeile).toContainText('ohne Brief');
	await pruefeBildschirm(page, info, 'verwaltung-mitglieder');
	expect(fehler).toEqual([]);
});

test('SI-07: Alle Sitzungen beenden meldet das Mitglied auf seinem Gerät ab', async ({
	page,
	browser,
	baseURL
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Berta');
	const mitglied = await legeKontoMitBriefCodeAn('Carl');

	// Zweites Gerät des Mitglieds: eigener Kontext mit eigener Sitzung.
	const geraet = await browser.newContext({
		baseURL,
		extraHTTPHeaders: { 'x-forwarded-proto': 'http' }
	});
	const seite = await geraet.newPage();
	// Das Mitglied nutzt MyTCO vom Symbol aus; im Handy-Browser käme die Einstiegsseite (A-HILFE-02).
	await startetVomSymbol(seite);
	// Konsolenmeldungen prüft nur die Admin-Seite: WebKit meldet im zweiten Kontext eine CSP-Meldung
	// zu einem eigenen Stylesheet des Browsers.
	await meldeAn(seite, mitglied);

	await oeffneVerwaltung(page, admin);
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	await page.getByRole('button', { name: 'Alle Sitzungen beenden' }).click();
	const rueckfrage = page.getByRole('dialog');
	await expect(rueckfrage).toContainText('Alle Geräte von Carl werden abgemeldet.');
	await pruefeBildschirm(page, info, 'verwaltung-sitzungen-rueckfrage');
	await rueckfrage.getByRole('button', { name: 'Sitzungen beenden' }).click();
	await expect(page.getByText('Alle Sitzungen beendet.', { exact: true })).toBeVisible();

	await seite.reload();
	await expect(seite).toHaveURL(/\/login$/);
	await expect(seite.getByRole('heading', { level: 1, name: 'Anmelden' })).toBeVisible();
	await geraet.close();
	expect(fehler, 'Admin').toEqual([]);
});

test('RR-07: Mitglied ohne Rolle sieht keine Kachel und landet bei /verwaltung auf der Startseite', async ({
	page
}) => {
	const fehler = sammleKonsolenfehler(page);
	const mitglied = await legeKontoMitBriefCodeAn('Dora');
	await meldeAn(page, mitglied);
	await expect(page.getByRole('link', { name: 'Verwaltung' })).toHaveCount(0);
	await page.goto('/verwaltung');
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Dora' })).toBeVisible();
	expect(fehler).toEqual([]);
});

test('RR-03: der letzte MyTCO-Admin sieht die Meldung beim Entzug seiner Rolle', async ({
	page
}, info) => {
	// In der gemeinsamen Testdatenbank gibt es weitere MyTCO-Admins; die Antwort des Servers ist hier
	// gestellt. Die Regel selbst prüfen die Datenbanktests (schnittstellen-letzter-admin).
	const fehler = sammleKonsolenfehler(page);
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	const admin = await legeRollenkontoMitBriefCodeAn('Emil', ['mytco', 'mitglieder'], nachname);
	await oeffneVerwaltung(page, admin);
	await page.route('**/api/admin/rollen/entziehen', (route) =>
		route.fulfill({ status: 409, json: { fehler: 'letzter-mytco' } satisfies Fehlerkoerper })
	);
	await seitenleiste(page).getByRole('link', { name: 'Rollen' }).click();
	await page.locator('summary', { hasText: 'MyTCO-Admin' }).click();
	const eigener = page
		.getByRole('list', { name: 'MyTCO-Admin' })
		.getByRole('listitem')
		.filter({ hasText: `${nachname}, Emil` });
	await eigener.getByRole('button', { name: 'Entziehen' }).click();
	// Wer sich selbst die Rolle entzieht, wird vorher gefragt; «Abbrechen» schickt nichts.
	const rueckfrage = page.getByRole('dialog', { name: 'Rolle MyTCO-Admin entziehen?' });
	await expect(
		rueckfrage.getByText(
			'Du kannst danach keine Rollen mehr vergeben und siehst diese Seite nicht mehr.'
		)
	).toBeVisible();
	// FR-56: Änderungen an sich selbst melden nie, also kein Häkchen.
	await expect(rueckfrage.getByRole('checkbox')).toHaveCount(0);
	await rueckfrage.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(rueckfrage).toBeHidden();
	await eigener.getByRole('button', { name: 'Entziehen' }).click();
	await rueckfrage.getByRole('button', { name: 'Entziehen' }).click();
	const meldung =
		'Du bist der letzte MyTCO-Admin. Gib zuerst jemand anderem die Rolle MyTCO-Admin.';
	await expect(rueckfrage.getByText(meldung)).toBeVisible();
	await pruefeBildschirm(page, info, 'verwaltung-letzter-admin');
	expect(fehler).toEqual([]);
});

test('#96: MyTCO-Admin entzieht sich die Rolle und landet auf seiner übrigen Verwaltung', async ({
	page
}) => {
	const fehler = sammleKonsolenfehler(page);
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	// Ein zweiter MyTCO-Admin, damit der Entzug nicht am letzten scheitert (RR-03).
	await legeRollenkontoMitBriefCodeAn('Zora', ['mytco']);
	const admin = await legeRollenkontoMitBriefCodeAn('Ivo', ['mytco', 'mitglieder'], nachname);
	await oeffneVerwaltung(page, admin);
	await seitenleiste(page).getByRole('link', { name: 'Rollen' }).click();
	await page.locator('summary', { hasText: 'MyTCO-Admin' }).click();
	await page
		.getByRole('list', { name: 'MyTCO-Admin' })
		.getByRole('listitem')
		.filter({ hasText: `${nachname}, Ivo` })
		.getByRole('button', { name: 'Entziehen' })
		.click();
	const rueckfrage = page.getByRole('dialog', { name: 'Rolle MyTCO-Admin entziehen?' });
	// Erst bestätigen, wenn die Rückfrage wirklich den eigenen Namen nennt (gemeinsame Datenbank).
	await expect(rueckfrage.getByText(`${nachname}, Ivo`)).toBeVisible();
	await expect(rueckfrage.getByText('siehst diese Seite nicht mehr')).toBeVisible();
	await rueckfrage.getByRole('button', { name: 'Entziehen' }).click();
	// Ohne MyTCO-Admin gibt es die Seite «Rollen» nicht mehr: weiter zur Mitgliederverwaltung.
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder$/);
	await expect(seitenleiste(page).getByRole('link', { name: 'Rollen' })).toHaveCount(0);
	expect(fehler).toEqual([]);
});

test('SI-08: falscher Code zeigt die Meldung, «Neuen Code schicken» führt weiter', async ({
	page
}) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Fritz');
	await meldeAn(page, admin);
	await page.goto('/verwaltung');
	await page.getByRole('button', { name: 'Code schicken' }).click();
	const erster = await holeMailCode(admin.email);
	const feld = page.getByLabel('Code aus der Mail');
	await feld.fill(erster === '000000' ? '111111' : '000000');
	await page.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(page.getByText(MELDUNG.mailFalsch)).toBeVisible();

	await page.getByRole('button', { name: 'Neuen Code schicken' }).click();
	// Die neue Mail trifft kurz nach der Antwort ein; die neueste Mail trägt einen anderen Code.
	await expect.poll(() => holeMailCode(admin.email)).not.toBe(erster);
	const neu = await holeMailCode(admin.email);
	await feld.fill(neu);
	await page.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder$/);
	expect(fehler).toEqual([]);
});

test('A-MITGLIED-02: zwei Admins am selben Mitglied – die zweite Änderung überschreibt nicht, «Neuen Stand laden»', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Greta');
	const mitglied = await legeKontoAn('Hugo');
	await oeffneVerwaltung(page, admin);
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	await expect(page.getByRole('heading', { level: 1, name: /Hugo/ })).toBeVisible();

	// Ein anderer Admin speichert inzwischen einen neuen Ort (gleiche Schnittstelle wie die Seite).
	const pfad = `/api/admin/mitglieder/${mitglied.mitgliedId}`;
	const { angaben } = (await (await page.request.get(pfad)).json()) as {
		angaben: Record<string, unknown>;
	};
	const anderer = await page.request.post(pfad, {
		data: { ...angaben, ort: 'Aarau', vorher: angaben }
	});
	expect(anderer.status()).toBe(200);

	// Diese Seite hat noch den alten Stand: Speichern wird abgelehnt, die Eingabe bleibt stehen.
	const meldung = page.getByText('Inzwischen hat jemand anderes dieses Mitglied geändert.');
	const telefon = page.getByLabel('Telefon', { exact: false });
	await telefon.fill('+41 00 000 00 02');
	await page.getByRole('button', { name: 'Angaben speichern' }).click();
	await expect(meldung).toBeVisible();
	await expect(telefon).toHaveValue('+41 00 000 00 02');
	await expect(page.getByLabel('Ort', { exact: true })).not.toHaveValue('Aarau');
	await pruefeBildschirm(page, info, 'verwaltung-mitglied-veraltet');

	await page.getByRole('button', { name: 'Neuen Stand laden' }).click();
	await expect(page.getByLabel('Ort', { exact: true })).toHaveValue('Aarau');
	await expect(telefon).toHaveValue('');
	await expect(meldung).toBeHidden();
	const verlauf = page.getByRole('table', { name: 'Verlauf' });
	await expect(verlauf).toContainText('Ort geändert');
	await expect(verlauf).not.toContainText('Telefon geändert');

	// Ein Mitglied, das es nicht gibt: Fehlerseite mit Rahmen und Weg zurück zur Verwaltung.
	await page.goto('/verwaltung/mitglieder/2147483000');
	await expect(page.getByRole('heading', { level: 1, name: 'Nicht gefunden' })).toBeVisible();
	await expect(page.getByText('Dieses Mitglied gibt es nicht.')).toBeVisible();
	await expect(page.getByRole('banner')).toContainText('MyTCO');
	await pruefeBildschirm(page, info, 'fehlerseite-verwaltung-404');
	await page.getByRole('link', { name: '‹ Zur Verwaltung' }).click();
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder$/);
	// Nur die absichtliche 404 des fehlenden Mitglieds steht in der Konsole.
	expect(fehler.filter((f) => !/status of 404\b/.test(f))).toEqual([]);
});

test('A-KONTO-02: Admin sieht die Selbständerung unter Für Fairgate und hakt ab', async ({
	page,
	browser,
	baseURL
}, info) => {
	test.skip(info.project.name !== 'desktop', 'nur Desktop'); // skip: Die Verwaltung ist für den Computer gebaut; das Profil am Handy prüft profil.test.ts
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Jana');
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	const mitglied = await legeKontoMitBriefCodeAn('Kurt', nachname);

	// Das Mitglied ändert auf seinem Gerät die Adresse selbst (Annahme K-19.2).
	const geraet = await browser.newContext({ baseURL });
	const seite = await geraet.newPage();
	await meldeAn(seite, mitglied);
	await seite.goto('/profil');
	await klappeAuf(seite, 'Meine Angaben');
	await seite
		.locator('.kachel')
		.filter({ has: seite.getByText('Adresse', { exact: true }) })
		.getByRole('button', { name: 'Ändern' })
		.click();
	await seite.getByLabel('Strasse und Nr.').fill('Probeweg 3');
	await seite.getByLabel('PLZ').fill('4614');
	await seite.getByLabel('Ort').fill('Hägendorf');
	await seite.getByRole('button', { name: 'Adresse speichern' }).click();
	await expect(seite.getByText('Probeweg 3, 4614 Hägendorf')).toBeVisible();
	await geraet.close();

	// Der Admin sieht den Eintrag mit der geänderten Angabe und ihrem neuen Wert.
	await oeffneVerwaltung(page, admin);
	await seitenleiste(page)
		.getByRole('link', { name: /^Für Fairgate/ })
		.click();
	await expect(page).toHaveURL(/\/verwaltung\/fairgate$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Für Fairgate' })).toBeVisible();
	const zeile = page.getByRole('row', { name: new RegExp(nachname) });
	await expect(zeile).toHaveCount(1);
	await expect(zeile).toContainText(`${nachname}, Kurt`);
	await expect(zeile).toContainText('Adresse');
	await expect(zeile).toContainText('Probeweg 3, 4614 Hägendorf');
	await pruefeBildschirm(page, info, 'fairgate');
	// PC: eine Zeile mit Taste (≤ 72 hoch); die Taste bricht nicht um (eine Zeile: Mindesthöhe 3rem plus Rand, 52; zweizeilig wäre über 76).
	expect((await zeile.boundingBox())?.height).toBeLessThanOrEqual(72);
	const taste = zeile.getByRole('button', { name: 'In Fairgate übertragen' });
	expect((await taste.boundingBox())?.height).toBeLessThanOrEqual(56);

	// Abhaken: Die Zeile verschwindet, der Verlauf nennt, wer übertragen hat.
	await zeile.getByRole('button', { name: 'In Fairgate übertragen' }).click();
	await expect(zeile).toHaveCount(0);
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	const verlauf = page.getByRole('table', { name: 'Verlauf' });
	await expect(verlauf.getByRole('row', { name: /In Fairgate übertragen/ })).toContainText(
		'Muster, Jana'
	);
	await expect(verlauf.getByRole('row', { name: /Strasse geändert/ })).toContainText(
		`${nachname}, Kurt (selbst)`
	);
	await expect(verlauf).not.toContainText('Probeweg 3');
	expect(fehler).toEqual([]);
});

test('A-KONTO-02: Die Verwaltung merkt ihre Änderung für Fairgate vor', async ({ page }, info) => {
	test.skip(info.project.name !== 'desktop', 'nur Desktop'); // skip: Die Verwaltung ist für den Computer gebaut
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Jana');
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	const mitglied = await legeKontoMitBriefCodeAn('Kurt', nachname);
	await oeffneVerwaltung(page, admin);
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);

	// Das Häkchen ist leer; angehakt kommt die Änderung auf die Liste und ist danach wieder leer.
	const vormerken = page.getByRole('checkbox', { name: 'Für Fairgate vormerken' });
	await expect(vormerken).not.toBeChecked();
	await page.getByLabel('Telefon', { exact: false }).fill('+41 00 000 00 03');
	await vormerken.check();
	await page.getByRole('button', { name: 'Angaben speichern' }).click();
	await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible();
	await expect(vormerken).not.toBeChecked();
	const verlauf = page.getByRole('table', { name: 'Verlauf' });
	await expect(verlauf.getByRole('row', { name: /Für Fairgate vorgemerkt/ })).toContainText(
		'Muster, Jana'
	);

	await page.goto('/verwaltung/fairgate');
	const zeile = page.getByRole('row', { name: new RegExp(nachname) });
	await expect(zeile).toHaveCount(1);
	await expect(zeile).toContainText('Telefon');
	await expect(zeile).toContainText('+41 00 000 00 03');
	expect(fehler).toEqual([]);
});

test('UI-06: Verwaltung nicht erreichbar – Fehlerseite mit Rahmen, Meldung in Worten und Weg zurück', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Ines');
	await meldeAn(page, admin);
	// Vorgetäuschte Störung: die Zugangsprüfung antwortet 503.
	await page.route('**/api/admin/zugang', (r) => r.fulfill({ status: 503, json: {} }));
	await page.goto('/verwaltung/mitglieder');
	await expect(
		page.getByRole('heading', { level: 1, name: 'Gerade nicht erreichbar' })
	).toBeVisible();
	await expect(page.getByText('Die Verwaltung lässt sich gerade nicht öffnen.')).toBeVisible();
	await expect(page.getByRole('banner')).toContainText('MyTCO');
	await expect(page.getByRole('main')).toHaveCount(1);
	await pruefeBildschirm(page, info, 'fehlerseite-verwaltung-503');

	await page.goto('/gibt-es-nicht');
	await expect(page.getByText('Diese Seite gibt es nicht.')).toBeVisible();
	await page.getByRole('link', { name: '‹ Zur Startseite' }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${admin.vorname}` })).toBeVisible();
	// In der Konsole stehen nur die vorgetäuschte 503 und die 404 der Seite, die es nicht gibt.
	expect(fehler.filter((f) => !/status of (503|404)\b/.test(f))).toEqual([]);
});

// «Ansicht als …» und die Bereiche je Rolle (Design Rollen schärfen, Regeln 3 und 7).
const band = (page: Page) => page.getByRole('complementary', { name: 'Ansicht' });

/** Wählt auf der Seite Rollen eine Ansicht und schaltet sie ein. */
async function schaueAls(page: Page, rolle: string) {
	await seitenleiste(page).getByRole('link', { name: 'Rollen' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Rollen' })).toBeVisible();
	await page.getByRole('radio', { name: rolle, exact: true }).check();
	await page.getByRole('button', { name: 'Ansehen' }).click();
	await expect(band(page)).toContainText(`Ansicht als ${rolle} — nur ansehen`);
}

/** Speichert aus der Seite heraus, wie es ein Skript könnte: der Server antwortet mit dem Status. */
function postAusDerSeite(page: Page, pfad: string, inhalt: object): Promise<number> {
	return page.evaluate(
		async ({ pfad, inhalt }) =>
			(
				await fetch(pfad, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(inhalt)
				})
			).status,
		{ pfad, inhalt }
	);
}

test('A-ROLLE-01, RR-07: MyTCO-Admin vergibt eine Rolle, schaut als CM-Admin, kann nicht absenden, beendet die Ansicht', async ({
	page
}, info) => {
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const { turnierId, jahr } = await legeTurnierAn();
	const eigenerName = `Probe${randomUUID().slice(0, 8)}`;
	const mytco = await legeRollenkontoMitBriefCodeAn('Theo', ['mytco'], eigenerName);
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	await legeKontoAn('Selma', nachname);
	await oeffneVerwaltung(page, mytco);

	// Regel 7: Der MyTCO-Admin sieht alle Bereiche und dazu die Rollen.
	await expect(seitenleiste(page).getByRole('link', { name: 'Turniere' })).toBeVisible();
	await expect(seitenleiste(page).getByRole('link', { name: 'Rollen' })).toBeVisible();

	// Regel 2, #96: Rolle CM-Admin auf der Seite «Rollen» an ein erfundenes Mitglied vergeben.
	await seitenleiste(page).getByRole('link', { name: 'Rollen' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Rollen' })).toBeVisible();
	const cmAdmins = page.locator('details.klappe', {
		has: page.locator('summary', { hasText: 'CM-Admin' })
	});
	await cmAdmins.locator('summary').click();
	await cmAdmins.getByRole('button', { name: 'CM-Admin vergeben' }).click();
	const vergeben = page.getByRole('dialog', { name: 'CM-Admin vergeben' });
	const vergebenHaekchen = vergeben.getByRole('checkbox', { name: 'Mitglied benachrichtigen' });
	// FR-56: An sich selbst geht keine Meldung: Wählt Theo sich selbst, fehlt das Häkchen.
	await vergeben.getByLabel('Mitglied suchen').fill(eigenerName);
	await vergeben.getByRole('radio', { name: new RegExp(`${eigenerName}`) }).check();
	await expect(vergeben.getByRole('button', { name: 'Vergeben' })).toBeEnabled();
	await expect(vergebenHaekchen).toHaveCount(0);
	await vergeben.getByLabel('Mitglied suchen').fill(nachname);
	await vergeben.getByRole('radio', { name: new RegExp(`${nachname}`) }).check();
	await expect(vergebenHaekchen).not.toBeChecked();
	await pruefeBildschirm(page, info, 'rollen-vergeben');
	await vergeben.getByRole('button', { name: 'Vergeben' }).click();
	await expect(vergeben).toBeHidden();
	await expect(page.getByText(`${nachname}, Selma ist jetzt CM-Admin.`)).toBeVisible();
	// Die Übersicht nennt es unter «CM-Admin», als Link zu seiner Seite.
	const selma = cmAdmins.getByRole('link', { name: `${nachname}, Selma` });
	await expect(selma).toBeVisible();
	await pruefeBildschirm(page, info, 'rollen-seite');

	// Wer die Rolle schon hat, ist in der Suche gesperrt.
	await cmAdmins.getByRole('button', { name: 'CM-Admin vergeben' }).click();
	await vergeben.getByLabel('Mitglied suchen').fill(nachname);
	await expect(vergeben.getByRole('radio', { name: new RegExp(`${nachname}`) })).toBeDisabled();
	await expect(vergeben.getByText('hat die Rolle schon')).toBeVisible();
	await vergeben.getByRole('button', { name: 'Abbrechen' }).click();

	// Entziehen mit Rückfrage: danach steht es nicht mehr unter «CM-Admin».
	await cmAdmins
		.getByRole('listitem')
		.filter({ hasText: `${nachname}, Selma` })
		.getByRole('button', { name: 'Entziehen' })
		.click();
	const entziehen = page.getByRole('dialog', { name: 'Rolle CM-Admin entziehen?' });
	await expect(entziehen.getByText(`${nachname}, Selma`)).toBeVisible();
	await expect(entziehen.getByText('Du kannst danach keine Rollen mehr vergeben')).toHaveCount(0);
	await expect(
		entziehen.getByRole('checkbox', { name: 'Mitglied benachrichtigen' })
	).not.toBeChecked();
	await entziehen.getByRole('button', { name: 'Entziehen' }).click();
	await expect(entziehen).toBeHidden();
	await expect(
		page.getByText(`${nachname}, Selma hat die Rolle CM-Admin nicht mehr.`)
	).toBeVisible();
	await expect(selma).toHaveCount(0);

	// #96: Ein Ausgetretener mit Rolle steht mit Plakette da; seine Rolle lässt sich entziehen,
	// damit sie bei einem Wiedereintritt nicht zurückkommt.
	const otto = await legeRollenkontoMitBriefCodeAn('Otto', ['cm'], nachname);
	await setzeAusgetreten(otto.mitgliedId);
	await page.reload();
	await cmAdmins.locator('summary').click();
	const ottoZeile = cmAdmins.getByRole('listitem').filter({ hasText: `${nachname}, Otto` });
	await expect(ottoZeile.getByText('ausgetreten', { exact: true })).toBeVisible();
	await ottoZeile.getByRole('button', { name: 'Entziehen' }).click();
	// FR-56: Ausgetreten bekommt Otto keine Meldung, also kein Häkchen.
	await expect(entziehen.getByText(`${nachname}, Otto`)).toBeVisible();
	await expect(entziehen.getByRole('checkbox')).toHaveCount(0);
	await entziehen.getByRole('button', { name: 'Entziehen' }).click();
	await expect(
		page.getByText(`${nachname}, Otto hat die Rolle CM-Admin nicht mehr.`)
	).toBeVisible();
	await expect(ottoZeile).toHaveCount(0);

	// Ansicht als CM-Admin: zuerst zu den Turnieren, nur die Clubmeisterschaft, Band oben.
	await schaueAls(page, 'CM-Admin');
	await expect(page).toHaveURL(/\/verwaltung\/turniere$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Clubmeisterschaft' })).toBeVisible();
	await expect(seitenleiste(page).getByRole('link', { name: 'Turniere' })).toBeVisible();
	await expect(seitenleiste(page).getByRole('link', { name: 'Mitglieder' })).toHaveCount(0);
	await expect(seitenleiste(page).getByRole('link', { name: 'Rollen' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Neues Turnier' })).toHaveCount(0);

	// Turnierseite: gesperrt, ohne Taste zum Speichern; der Server weist auch direkt ab.
	await page.getByRole('link', { name: `Clubmeisterschaft ${jahr}` }).click();
	await expect(
		page.getByRole('heading', { level: 1, name: `Clubmeisterschaft ${jahr}` })
	).toBeVisible();
	await expect(page.getByLabel('Name', { exact: true })).toBeDisabled();
	await expect(page.getByRole('button', { name: 'Angaben speichern' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Anmeldung öffnen' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Neue Kategorie' })).toHaveCount(0);
	await pruefeBildschirm(page, info, 'ansicht-cm-turnier');
	const status = await postAusDerSeite(page, `/api/admin/turniere/${turnierId}/status`, {
		status: 'offen'
	});
	expect(status).toBe(403);

	// Beenden: das Band ist weg, die eigenen Rollen gelten wieder (alle Bereiche, nur lesend).
	await band(page).getByRole('button', { name: 'Beenden' }).click();
	await expect(band(page)).toHaveCount(0);
	await expect(seitenleiste(page).getByRole('link', { name: 'Rollen' })).toBeVisible();
	await expect(page.getByText('Nur ansehen.')).toBeVisible();
	await pruefeBildschirm(page, info, 'ansicht-beendet');
	expect(fehler).toEqual([]);
});

test('RR-07: Ansicht als Mitglied – auch in der App fehlt jede Taste zum Speichern', async ({
	page
}, info) => {
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const mytco = await legeRollenkontoMitBriefCodeAn('Tamara', ['mytco']);
	const titel = `Probeanlass ${randomUUID().slice(0, 8)}`;
	const anlassId = await legeOffenenAnlassAn(mytco.mitgliedId, titel);
	await oeffneVerwaltung(page, mytco);

	// «Mitglied» hat keine Verwaltung: es geht zur Startseite der App, ohne Kachel Verwaltung.
	await schaueAls(page, 'Mitglied');
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Tamara' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Verwaltung' })).toHaveCount(0);

	// Antwort auf einen Anlass: kein Formular, keine Taste.
	await page.getByRole('link', { name: new RegExp(titel) }).click();
	await expect(page.getByRole('heading', { level: 1, name: titel })).toBeVisible();
	await expect(band(page)).toBeVisible();
	await expect(page.getByRole('radio')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Antwort senden' })).toHaveCount(0);
	await expect(page.getByText('Noch keine Antwort.')).toBeVisible();
	await pruefeBildschirm(page, info, 'ansicht-mitglied-anlass');
	const antwort = await postAusDerSeite(page, `/api/anlaesse/${anlassId}/anmeldung`, {
		antwort: 'kommt',
		bemerkung: null
	});
	expect(antwort).toBe(403);

	// Profil: die Angaben ohne «Ändern», kein Passkey; Abmelden bleibt.
	await page.goto('/profil');
	await klappeAuf(page, 'Meine Angaben');
	await expect(page.getByText(mytco.email)).toBeVisible();
	await expect(page.getByRole('button', { name: 'Ändern' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Ändern' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Abmelden' })).toBeVisible();
	await pruefeBildschirm(page, info, 'ansicht-mitglied-profil');

	// Beenden: die Seite bleibt, «Ändern» ist wieder da.
	await band(page).getByRole('button', { name: 'Beenden' }).click();
	await expect(band(page)).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Ändern' }).first()).toBeVisible();
	expect(fehler).toEqual([]);
});

test('RR-07, Regel 3: MyTCO-Admin sieht Mitglied nur lesend (fieldset disabled, Hinweis Nur ansehen)', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const mytco = await legeRollenkontoMitBriefCodeAn('Tobias', ['mytco']);
	const mitglied = await legeKontoAn('Rahel');
	await oeffneVerwaltung(page, mytco);

	// Liste: ohne «Mitglied anlegen»; die Seite zum Anlegen führt zur Liste zurück.
	const hinweis = page.getByText('Nur ansehen.');
	await expect(hinweis).toBeVisible();
	await expect(page.getByText('Ändern kann hier nur der Mitglieder-Admin.')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Mitglied anlegen' })).toHaveCount(0);
	await page.goto('/verwaltung/mitglieder/neu');
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder$/);
	await wartetAufMitgliederliste(page);

	// Mitglied: Angaben gesperrt, ohne Speichern und ohne Sitzungen beenden; Rollen bleiben offen.
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	await expect(page.getByRole('heading', { level: 1, name: /Rahel/ })).toBeVisible();
	await expect(hinweis).toBeVisible();
	await expect(page.locator('fieldset.nur-lesen')).toHaveAttribute('disabled', '');
	await expect(page.getByLabel('Vorname', { exact: true })).toBeDisabled();
	await expect(page.getByLabel('Vorname', { exact: true })).toHaveValue('Rahel');
	await expect(page.getByRole('button', { name: 'Angaben speichern' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Alle Sitzungen beenden' })).toHaveCount(0);
	// Ohne Taste kein «erfasse ihn hier»
	const mitgliedschaft = page.getByRole('region', { name: /^Mitgliedschaft/ });
	await expect(mitgliedschaft).toContainText('Aktiv.');
	await expect(mitgliedschaft).not.toContainText('erfasse ihn hier');
	// #96: Rollen nur zum Lesen, mit dem Weg zur Seite «Rollen».
	await expect(page.getByText('Rollen: Mitglied', { exact: false })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Auf der Seite «Rollen» ändern' })).toBeVisible();
	await pruefeBildschirm(page, info, 'mytco-mitglied-nur-lesen');

	// Gesperrt heisst nicht ungespeichert: Das Wappen fragt nicht nach.
	await page.getByRole('link', { name: 'Zur Startseite', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Mitglieder' })).toBeVisible();
	expect(fehler).toEqual([]);
});

test('RR-07, Regel 2: Mitglieder-Admin sieht keine Rollenvergabe', async ({ page }, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeRollenkontoMitBriefCodeAn('Mona', ['mitglieder']);
	const mitglied = await legeKontoAn('Ruth');
	await oeffneVerwaltung(page, admin);
	await expect(seitenleiste(page).getByRole('link', { name: 'Mitglieder' })).toBeVisible();
	await expect(seitenleiste(page).getByRole('link', { name: 'Rollen' })).toHaveCount(0);
	await expect(seitenleiste(page).getByRole('link', { name: 'Turniere' })).toHaveCount(0);
	await expect(page.getByText('Nur ansehen.')).toHaveCount(0);

	// Die Seite Rollen führt zur ersten Seite der Verwaltung.
	await page.goto('/verwaltung/rollen');
	await expect(page).toHaveURL(/\/verwaltung\/mitglieder$/);
	await wartetAufMitgliederliste(page);

	// Beim Mitglied: Angaben bearbeitbar, Rollen nur als Zeile, ohne Weg zur Seite «Rollen» (#96).
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	await expect(page.getByRole('heading', { level: 1, name: /Ruth/ })).toBeVisible();
	await expect(page.getByLabel('Vorname', { exact: true })).toBeEnabled();
	await expect(page.locator('summary', { hasText: 'Rollen' })).toHaveCount(0);
	await expect(page.getByText('Rollen: Mitglied', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Auf der Seite «Rollen» ändern' })).toHaveCount(0);
	await pruefeBildschirm(page, info, 'mitglieder-admin-ohne-rollen');
	expect(fehler).toEqual([]);
});

test('Einstellungen: Mitglieder-Admin sieht Themen, Geräte mit Push und Passkeys des Mitglieds', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeRollenkontoMitBriefCodeAn('Edda', ['mitglieder']);
	const mitglied = await legeKontoAn('Linus');
	await schalteThemaVereinAb(mitglied.kontoId);
	await legeGeraetAn(mitglied.kontoId, true);
	await legeGeraetAn(mitglied.kontoId, false);
	// Ohne Mail-Code: das Budget je IP reicht sonst nicht für alle Tests.
	await meldeAn(page, admin);
	await bestaetigeVerwaltungDirekt(admin.kontoId);

	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	await expect(page.locator('summary', { hasText: 'Einstellungen' })).toContainText(
		'Push auf 1 Gerät'
	);
	await klappeAuf(page, 'Einstellungen');
	await expect(
		page.getByText('Mitteilungen: Anlässe, Clubmeisterschaft', { exact: true })
	).toBeVisible();
	const geraete = page.getByRole('region', { name: 'Geräte' });
	await expect(geraete.getByRole('row')).toHaveCount(3);
	await expect(geraete.getByRole('cell', { name: /^an seit / })).toHaveCount(1);
	await expect(geraete.getByRole('cell', { name: 'aus', exact: true })).toHaveCount(1);
	await expect(page.getByText('Kein Passkey.', { exact: true })).toBeVisible();
	await pruefeBildschirm(page, info, 'mitglied-einstellungen');
	expect(fehler).toEqual([]);
});

test('FR-56: Mitglieder-Admin ändert Angaben; nur mit Häkchen bekommt das Mitglied eine Meldung', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeRollenkontoMitBriefCodeAn('Greta', ['mitglieder']);
	const mitglied = await legeKontoAn('Hugo');
	// Ohne Mail-Code: das Budget je IP reicht sonst nicht für alle Tests.
	await meldeAn(page, admin);
	await bestaetigeVerwaltungDirekt(admin.kontoId);
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	const speichern = page.getByRole('button', { name: 'Angaben speichern' });
	const haekchen = page.getByRole('checkbox', { name: 'Mitglied benachrichtigen' });
	const gespeichert = page.getByText('Gespeichert', { exact: true });

	// Ohne Häkchen (Standard): gespeichert, keine Meldung (geprüft nach der zweiten Änderung).
	await expect(haekchen).not.toBeChecked();
	await page.getByLabel('Ort', { exact: true }).fill('Aarau');
	await speichern.click();
	await expect(gespeichert).toBeVisible();

	// Mit Häkchen: eine Meldung, die nur die Feldnamen nennt, nie den neuen Wert.
	await page.getByLabel('Telefon', { exact: false }).fill('+41 00 000 00 01');
	await expect(gespeichert).toBeHidden();
	await haekchen.check();
	await pruefeBildschirm(page, info, 'verwaltung-mitglied-benachrichtigen');
	await speichern.click();
	await expect(gespeichert).toBeVisible();
	await expect(haekchen).not.toBeChecked();
	const text = await warteAufMail(
		mitglied.email,
		'Dein Profil',
		'Die Verwaltung hat dein Profil geändert: Telefon.'
	);
	expect(text).not.toContain('+41 00 000 00 01');
	expect(await mailTexte(mitglied.email, 'Dein Profil')).toHaveLength(1);
	expect(fehler).toEqual([]);
});

test('Rufname: die Mitgliederverwaltung zeigt den amtlichen Namen und den Rufnamen in einer eigenen Zeile', async ({
	page
}) => {
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeAdminMitBriefCodeAn('Rita');
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	const mitglied = await legeKontoAn('Johannes', nachname);
	await setzeRufname(mitglied.mitgliedId, 'Hannes');
	await oeffneVerwaltung(page, admin);
	await page.goto(`/verwaltung/mitglieder/${mitglied.mitgliedId}`);
	await expect(
		page.getByRole('heading', { level: 1, name: new RegExp(`^${nachname}, Johannes`) })
	).toBeVisible();
	await expect(page.getByText('Rufname Hannes', { exact: true })).toBeVisible();
	expect(fehler).toEqual([]);
});

// Kopfleiste und Seitenleiste beim Scrollen (UI-Leitbild, Kopfleiste, Seitenleiste, Titel in der
// Kopfleiste). In der Verwaltung scrollt das Dokument, nicht ein Rollbereich.
const scrolleFenster = (page: Page, nach: 'unten' | 'oben') =>
	page.evaluate((n) => {
		window.scrollTo(0, n === 'unten' ? document.documentElement.scrollHeight : 0);
	}, nach);

test('Handy: Kopfleiste bleibt stehen, Titel ersetzt «Verwaltung»', async ({ page }, info) => {
	test.skip(info.project.name === 'desktop', 'nur Handy'); // skip: Am PC klebt statt des Titels in der Kopfleiste der Seitenkopf
	const fehler = sammleKonsolenfehler(page);
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	const admin = await legeRollenkontoMitBriefCodeAn('Wilma', ['mitglieder'], nachname);
	await oeffneVerwaltung(page, admin);
	await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
	await page.goto(`/verwaltung/mitglieder/${admin.mitgliedId}`);
	const h1 = page.getByRole('heading', { level: 1 });
	await expect(h1).toContainText(`${nachname}, Wilma`);
	// Das <h1> trägt die Plakette «aktiv»; in die Kopfleiste kommt nur der Name.
	await expect(h1.locator('.plakette')).toHaveText('aktiv');
	const kopf = page.locator('header.kopf');
	const titel = kopf.locator('.kopf-titel');
	const zusatz = kopf.locator('.kopf-zusatz');
	await expect(zusatz).toHaveText('Verwaltung');
	await expect(zusatz).toHaveCSS('opacity', '1');
	await expect(titel).not.toHaveAttribute('data-sichtbar', '');

	await scrolleFenster(page, 'unten');
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
	expect((await kopf.boundingBox())!.y).toBeLessThanOrEqual(1);
	await expect(titel).toHaveAttribute('data-sichtbar', '');
	await expect(titel).toHaveText(new RegExp(`^${nachname}, Wilma$`));
	await expect(titel).toHaveAttribute('aria-hidden', 'true');
	await expect(zusatz).toHaveCSS('opacity', '0');
	// Die Seitenleiste darunter scrollt mit der Seite weg.
	await expect(seitenleiste(page).getByRole('link', { name: 'Mitglieder' })).not.toBeInViewport();

	await scrolleFenster(page, 'oben');
	await expect(titel).not.toHaveAttribute('data-sichtbar', '');
	await expect(zusatz).toHaveCSS('opacity', '1');
	expect(fehler).toEqual([]);
});

test('PC: Seitenleiste bleibt beim Scrollen stehen', async ({ page }, info) => {
	test.skip(info.project.name !== 'desktop', 'nur PC'); // skip: Unter 60rem scrollt die Seitenleiste mit der Seite weg (Test oben)
	const fehler = sammleKonsolenfehler(page);
	const mytco = await legeRollenkontoMitBriefCodeAn('Walter', ['mytco']);
	await oeffneVerwaltung(page, mytco);
	await page.setViewportSize({ width: 1280, height: 500 });
	await page.goto(`/verwaltung/mitglieder/${mytco.mitgliedId}`);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Walter');
	const kopf = page.locator('header.kopf');

	await scrolleFenster(page, 'unten');
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
	// Kopfleiste und Seitenleiste stehen zusammen oben, die Seitenleiste direkt unter der Kopfleiste.
	const k = (await kopf.boundingBox())!;
	const s = (await seitenleiste(page).boundingBox())!;
	expect(k.y).toBeLessThanOrEqual(1);
	expect(Math.abs(s.y - (k.y + k.height))).toBeLessThanOrEqual(1);
	await expect(seitenleiste(page).getByRole('link', { name: 'Mitglieder' })).toBeInViewport();
	// Höher als das Fenster: Nur die Seitenleiste scrollt für sich, Kopfleiste und Seite bleiben.
	const seiteY = await page.evaluate(() => window.scrollY);
	await seitenleiste(page).evaluate((e) => {
		e.scrollTop = e.scrollHeight;
	});
	expect(await seitenleiste(page).evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
	await expect(seitenleiste(page).getByRole('link', { name: 'Turniere' })).toBeInViewport();
	await expect(seitenleiste(page).getByRole('link', { name: '‹ Zur App' })).toBeInViewport();
	expect(await page.evaluate(() => window.scrollY)).toBe(seiteY);
	expect((await kopf.boundingBox())!.y).toBeLessThanOrEqual(1);
	// WCAG 2.4.11: Ein fokussierter Link oben in der Leiste liegt nicht unter der Kopfleiste.
	const mitglieder = seitenleiste(page).getByRole('link', { name: 'Mitglieder' });
	await mitglieder.focus();
	await expect(mitglieder).toBeInViewport();
	const unterkante = (await kopf.boundingBox())!;
	expect((await mitglieder.boundingBox())!.y).toBeGreaterThanOrEqual(
		unterkante.y + unterkante.height - 1
	);
	// Am PC bleibt «Verwaltung» stehen, der Titel kommt nicht in die Kopfleiste.
	await expect(kopf.locator('.kopf-titel')).toBeHidden();
	await expect(kopf.locator('.kopf-zusatz')).toHaveCSS('opacity', '1');
	expect(fehler).toEqual([]);
});

test('Handy: Langer Titel in der Kopfleiste der Verwaltung bleibt einzeilig', async ({
	page
}, info) => {
	test.skip(info.project.name === 'desktop', 'nur Handy'); // skip: Am PC kommt der Titel nicht in die Kopfleiste
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeRollenkontoMitBriefCodeAn('Wiebke', ['mitglieder']);
	const lang = 'Grillabend mit dem ganzen Verein und allen Freunden auf der Anlage am See'.padEnd(
		80,
		'!'
	);
	expect(lang).toHaveLength(80);
	const anlass = await legeOffenenAnlassAn(admin.mitgliedId, lang);
	await oeffneVerwaltung(page, admin);
	await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 });
	await page.goto(`/verwaltung/anlaesse/${anlass}`);
	await expect(page.getByRole('heading', { level: 1, name: lang })).toBeVisible();
	const kopf = page.locator('header.kopf');
	const titel = kopf.locator('.kopf-titel');
	const hoehe = (await kopf.boundingBox())!.height;
	const wappenX = (await kopf.locator('.kopf-wappen').boundingBox())!.x;

	await scrolleFenster(page, 'unten');
	await expect(titel).toHaveAttribute('data-sichtbar', '');
	await expect(titel).toHaveText(lang);
	await expect(kopf.locator('.kopf-zusatz')).toHaveCSS('opacity', '0');
	expect((await kopf.boundingBox())!.height).toBe(hoehe);
	expect((await kopf.locator('.kopf-wappen').boundingBox())!.x).toBe(wappenX);
	const masse = await titel.evaluate((e) => ({
		gekuerzt: e.scrollWidth > e.clientWidth,
		hoehe: e.getBoundingClientRect().height,
		zeile: parseFloat(getComputedStyle(e).lineHeight)
	}));
	expect(masse.gekuerzt).toBe(true);
	expect(masse.hoehe).toBeLessThan(masse.zeile * 1.6);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
	expect(fehler).toEqual([]);
});

test('Band «Ansicht als …» und feste Kopfleiste überlappen nicht', async ({ page }, info) => {
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const mytco = await legeRollenkontoMitBriefCodeAn('Wendelin', ['mytco']);
	await oeffneVerwaltung(page, mytco);
	await schaueAls(page, 'Mitglieder-Admin');
	await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 });
	const kopf = page.locator('header.kopf');
	const ueberlappen = async () => {
		const k = (await kopf.boundingBox())!;
		const b = (await band(page).boundingBox())!;
		return k.y < b.y + b.height && b.y < k.y + k.height;
	};

	// Verwaltung: Das Dokument scrollt, die Kopfleiste bleibt oben stehen.
	await page.goto(`/verwaltung/mitglieder/${mytco.mitgliedId}`);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Wendelin');
	expect(await ueberlappen()).toBe(false);
	await scrolleFenster(page, 'unten');
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
	expect(await ueberlappen()).toBe(false);
	await expect(kopf).toBeInViewport();
	if (info.project.name !== 'desktop') {
		await expect(kopf.locator('.kopf-titel')).toHaveAttribute('data-sichtbar', '');
	}

	// App: nur der Rollbereich scrollt.
	await page.goto('/profil');
	await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
	await page.locator('.rollbereich').evaluate((e) => {
		e.scrollTop = e.scrollHeight;
	});
	expect(await ueberlappen()).toBe(false);
	await expect(kopf).toBeInViewport();
	await expect(band(page)).toBeInViewport();
	expect(fehler).toEqual([]);
});

test('Tabelle: am PC bleiben die Spaltentitel der Mitgliederliste beim Scrollen sichtbar und frei', async ({
	page
}, info) => {
	test.skip(info.project.name !== 'desktop', 'nur PC'); // skip: Seitenkopf und Spaltentitel kleben nur ab 60rem
	const fehler = sammleKonsolenfehler(page);
	const admin = await legeRollenkontoMitBriefCodeAn('Lotte', ['mitglieder']);
	for (let i = 0; i < 15; i++) await legeKontoAn('Liste', `Scrolltest ${i}`);
	await oeffneVerwaltung(page, admin);
	// Schmalstes PC-Fenster: Die Seitenleiste nimmt Platz, die Tabelle muss trotzdem passen
	await page.setViewportSize({ width: 1000, height: 500 });
	// Tabellen-Steuerung (#92): Die Seite scrollt, bis die Box unter dem Seitenkopf liegt, dann
	// scrollt die Box; ihre Spaltentitel kleben oben in ihr.
	await scrolleFenster(page, 'unten');
	const box = page.locator('.tabelle-steuerung');
	await box.evaluate((e) => {
		e.scrollTop = e.scrollHeight;
	});
	expect(await box.evaluate((e) => e.scrollTop)).toBeGreaterThan(200);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		)
	).toBe(true);
	// Nichts liegt über den Spaltentiteln, auch nicht der Seitenkopf; die letzte Spalte ist nicht
	// abgeschnitten
	for (const name of ['Name', 'Aktion']) {
		const spalte = page.getByRole('columnheader', { name });
		await expect(spalte).toBeInViewport();
		await spalte.click({ trial: true, timeout: 2000 });
	}
	await page
		.getByRole('link', { name: /^Bearbeiten: / })
		.last()
		.click({ trial: true });
	expect(fehler).toEqual([]);
});

test('#93: jede Menüseite der Verwaltung erklärt sich in ihrer Seiteninfo', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	const mytco = await legeRollenkontoMitBriefCodeAn('Selina', ['mytco']);
	await oeffneVerwaltung(page, mytco);
	const seiteninfo = page.getByRole('note', { name: 'Über diese Seite' });

	const seiten: [string, string, string[]][] = [
		[
			'/verwaltung/mitglieder',
			'Mitglieder',
			['über «Bearbeiten» ihre Seite öffnen', 'auf der Seite «Rollen»']
		],
		['/verwaltung/einlesen', 'Einlesen', ['Für das erste Einlesen']],
		['/verwaltung/briefe', 'Briefe', ['Nicht für verlorene Zugänge', '«Code per E-Mail»']],
		['/verwaltung/anlaesse', 'Anlässe', ['Erinnerungen an alle, die noch nicht geantwortet haben']],
		['/verwaltung/mitteilungen', 'Mitteilungen', ['über die Seite eines Anlasses']],
		['/verwaltung/fairgate', 'Für Fairgate', ['Mitgliedersystem Fairgate']],
		['/verwaltung/verlauf', 'Änderungsverlauf', ['ohne alte und neue Werte']],
		['/verwaltung/rollen', 'Rollen', ['Hier werden Rollen vergeben und entzogen']]
	];
	for (const [adresse, titel, saetze] of seiten) {
		await page.goto(adresse);
		await expect(page.getByRole('heading', { level: 1, name: titel })).toBeVisible();
		for (const satz of saetze) await expect(seiteninfo).toContainText(satz);
		if (titel === 'Briefe') await pruefeBildschirm(page, info, 'seiteninfo-briefe');
	}

	// UI-02: Bei 200 % Schrift bleibt die Seiteninfo im Fenster, auch mit langen Wörtern, auf dem
	// schmalsten iPhone und ohne Silbentrennung (dem WebKit der CI fehlt das Wörterbuch dafür).
	await page.setViewportSize({ width: 320, height: 700 });
	for (const adresse of ['/verwaltung/fairgate', '/verwaltung/briefe']) {
		await page.goto(adresse);
		await expect(seiteninfo).toBeVisible();
		await page.evaluate(() => {
			document.documentElement.style.fontSize = '200%';
			document.body.style.setProperty('hyphens', 'manual');
		});
		const rechts = await seiteninfo.evaluate((el) => ({
			kante: el.getBoundingClientRect().right,
			inhalt: el.scrollWidth - el.clientWidth,
			fenster: window.innerWidth
		}));
		expect(rechts.kante, adresse).toBeLessThanOrEqual(rechts.fenster);
		expect(rechts.inhalt, adresse).toBe(0);
		await page.evaluate(() => (document.documentElement.style.fontSize = ''));
	}

	// Die Clubmeisterschaft braucht keine Seiteninfo.
	await page.goto('/verwaltung/turniere');
	await expect(page.getByRole('heading', { level: 1, name: 'Clubmeisterschaft' })).toBeVisible();
	await expect(seiteninfo).toHaveCount(0);
	expect(fehler).toEqual([]);
});
