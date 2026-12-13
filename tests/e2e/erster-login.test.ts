import { expect, test, type Page } from '@playwright/test';
import { formatiereBriefCode } from '../../src/lib/server/login/codes.ts';
import { legeOffenenAnlassAn } from './hilfen/anlass.ts';
import { startetVomSymbol } from './hilfen/geraet.ts';
import {
	legeKontoMitBriefCodeAn,
	legeNeuesKontoAn,
	schliesseLoginHilfen,
	setzeTelefon
} from './hilfen/login.ts';
import { klappeAuf, pruefeBildschirm, sammleKonsolenfehler } from './hilfen/seite.ts';

// Erster Login (A-LOGIN-03, FR-02): «Stimmen deine Angaben?» kommt einmal vor allem anderen, auf dem
// Handy und am PC. Der E-Mail-Wechsel ist nachgebildet (Grenze der Code-Mails pro IP).

const VOLL = { telefon: '+41 00 000 00 11', lizenznummer: '123.45.678.9' };

test.beforeEach(async ({ page }, info) => {
	if (info.project.name !== 'desktop') await startetVomSymbol(page);
});

test.afterAll(async () => {
	await schliesseLoginHilfen();
});

async function gibCodeEin(page: Page, code: string) {
	await page.getByLabel('Code aus dem Brief').fill(formatiereBriefCode(code));
	await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
}

const frage = (page: Page, vorname: string) =>
	page.getByRole('heading', { level: 1, name: `Hoi ${vorname}, stimmen deine Angaben?` });
const start = (page: Page, vorname: string) =>
	page.getByRole('heading', { level: 1, name: `Hoi ${vorname}`, exact: true });
const reiter = (page: Page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const weiter = (page: Page) => page.getByRole('button', { name: 'Stimmt, weiter' });

async function ersterLogin(page: Page, konto: { vorname: string; code: string }) {
	await page.goto('/login');
	await gibCodeEin(page, konto.code);
	await expect(frage(page, konto.vorname)).toBeVisible();
}

test('A-LOGIN-03: fehlende Angaben ergänzen, die Lizenznummer später', async ({ page }, info) => {
	const fehler = sammleKonsolenfehler(page);
	const konto = await legeNeuesKontoAn('Nora');
	await ersterLogin(page, konto);
	await expect(page).toHaveURL(/\/angaben$/);
	await expect(reiter(page)).toHaveCount(0);
	await expect(page.getByText(konto.email)).toBeVisible();
	await expect(page.getByText('Erfundenweg 1')).toBeVisible();
	await pruefeBildschirm(page, info, 'erster-login-fehlt');

	// Zu früh getippt: Meldung am Feld, der Fokus springt auf das erste.
	const telefon = page.getByLabel('Telefon', { exact: true });
	await weiter(page).click();
	await expect(telefon).toBeFocused();
	await expect(telefon).toHaveAccessibleDescription('Trag deine Telefonnummer ein.');
	await expect(
		page.getByText('Trag die Nummer ein oder wähl «Später im Profil angeben».')
	).toBeVisible();
	await pruefeBildschirm(page, info, 'erster-login-fehler');

	// «Später» leert und sperrt die Kästchen, abgewählt sind sie wieder frei.
	const kaestchen = page.getByRole('group', { name: /^Lizenznummer/ }).getByRole('textbox');
	const spaeter = page.getByRole('checkbox', { name: 'Später im Profil angeben' });
	await kaestchen.first().fill('123');
	await spaeter.check();
	await expect(kaestchen.first()).toHaveValue('');
	await expect(kaestchen.first()).toBeDisabled();
	await spaeter.uncheck();
	await expect(kaestchen.first()).toBeEnabled();
	await spaeter.check();
	await telefon.fill('+41 00 000 00 12');
	await weiter(page).click();

	await expect(start(page, 'Nora')).toBeVisible();
	await expect(reiter(page)).toBeVisible();
	// Nur einmal: weder beim Neuladen noch über die Adresse kommt die Seite wieder.
	await page.goto('/angaben');
	await expect(start(page, 'Nora')).toBeVisible();
	await expect(page).toHaveURL(/\/$/);
	await reiter(page).getByRole('link', { name: 'Profil' }).click();
	await klappeAuf(page, 'Meine Angaben');
	await expect(page.getByText('+41 00 000 00 12')).toBeVisible();
	expect(fehler).toEqual([]);
});

test('A-LOGIN-03: vollständig genügt ein Tipp; «Ändern» öffnet das Feld, die Nummer geht nicht verloren', async ({
	page
}, info) => {
	await ersterLogin(page, await legeNeuesKontoAn('Vera', VOLL));
	await expect(page.getByRole('textbox')).toHaveCount(0);
	await pruefeBildschirm(page, info, 'erster-login-voll');

	await page.getByRole('button', { name: 'Lizenznummer ändern' }).click();
	const kaestchen = page.getByRole('group', { name: /^Lizenznummer/ }).getByRole('textbox');
	await expect(kaestchen.first()).toBeFocused();
	await expect(page.getByRole('checkbox')).toHaveCount(0);
	for (const k of await kaestchen.all()) await k.fill('');
	await weiter(page).click();
	await expect(
		page.getByText('Trag die Nummer ein. Löschen kannst du sie im Profil.')
	).toBeVisible();

	// Neu geöffnet steht alles wieder als Text da: ein Tipp.
	await page.goto('/');
	await expect(frage(page, 'Vera')).toBeVisible();
	await expect(page.getByText('123.45.678.9')).toBeVisible();
	await weiter(page).click();
	await expect(start(page, 'Vera')).toBeVisible();
});

test('FR-02: ein Link auf einen Anlass führt nach dem Bestätigen dorthin, auch über die Hilfe', async ({
	page
}) => {
	const konto = await legeNeuesKontoAn('Lina', VOLL);
	const anlass = await legeOffenenAnlassAn(konto.mitgliedId, 'Erfundener Erstanlass');
	await ersterLogin(page, konto);
	await page.goto(`/anlass/${anlass}`);
	await expect(frage(page, 'Lina')).toBeVisible();

	await page.getByRole('link', { name: 'Hilfe' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Hilfe' })).toBeVisible();
	await expect(reiter(page)).toHaveCount(0);
	await page.getByRole('link', { name: '‹ Angaben' }).click();
	await expect(frage(page, 'Lina')).toBeVisible();

	await weiter(page).click();
	await expect(
		page.getByRole('heading', { level: 1, name: 'Erfundener Erstanlass' })
	).toBeVisible();
	await expect(page).toHaveURL(new RegExp(`/anlass/${anlass}$`));

	// Die Zurück-Geste führt zur Seite davor, nicht über die erledigte Frage wieder hierher.
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Hilfe' })).toBeVisible();
});

test('FR-02: Altes Falsches geht als Feld auf; hat inzwischen jemand geändert, steht der neue Stand da', async ({
	page
}) => {
	const konto = await legeNeuesKontoAn('Otto', { ...VOLL, telefon: 'keine Nummer' });
	await ersterLogin(page, konto);
	const telefon = page.getByLabel('Telefon', { exact: true });
	await expect(telefon).toHaveCount(0);
	await weiter(page).click();
	await expect(telefon).toBeFocused();
	await expect(telefon).toHaveAttribute('aria-invalid', 'true');

	// Die Mitgliederverwaltung trägt die Nummer ein, während die Seite offen ist.
	await setzeTelefon(konto.mitgliedId, '+41 00 000 00 14');
	await telefon.fill('+41 00 000 00 15');
	await weiter(page).click();
	await expect(page.getByRole('alert')).toHaveText(
		'Deine Angaben wurden inzwischen geändert. Hier ist der neue Stand.'
	);
	await expect(page.getByText('+41 00 000 00 14')).toBeVisible();
	await expect(telefon).toHaveCount(0);
	await weiter(page).click();
	await expect(start(page, 'Otto')).toBeVisible();
});

test('FR-02: ein Admin bestätigt zuerst seine Angaben, dann öffnet er die Verwaltung', async ({
	page
}) => {
	await ersterLogin(page, await legeNeuesKontoAn('Adrian', VOLL, ['mitglieder']));
	await page.goto('/verwaltung/mitglieder');
	await expect(frage(page, 'Adrian')).toBeVisible();
	await weiter(page).click();
	await expect(page).toHaveURL(/\/verwaltung\/bestaetigen$/);
});

test('FR-02: im selben Tab gilt der Stand der Person, die sich anmeldet', async ({ page }) => {
	const alt = await legeKontoMitBriefCodeAn('Anton');
	const neu = await legeNeuesKontoAn('Berta', VOLL);
	await page.goto('/login');
	await gibCodeEin(page, alt.code);
	await expect(start(page, 'Anton')).toBeVisible();

	// Bestätigt → offen, ohne die Seite neu zu laden.
	await reiter(page).getByRole('link', { name: 'Profil' }).click();
	await page.getByRole('button', { name: 'Abmelden' }).click();
	await gibCodeEin(page, neu.code);
	await expect(frage(page, 'Berta')).toBeVisible();

	// Offen → bestätigt.
	const nochmals = await legeKontoMitBriefCodeAn('Carla');
	await page.getByRole('button', { name: 'Abmelden' }).click();
	await gibCodeEin(page, nochmals.code);
	await expect(start(page, 'Carla')).toBeVisible();
	await expect(reiter(page)).toBeVisible();
});

test('FR-02: E-Mail ändern führt zurück zu den Angaben, das Ziel bleibt', async ({ page }) => {
	await ersterLogin(page, await legeNeuesKontoAn('Emil', VOLL));
	await page.goto('/profil');
	await expect(frage(page, 'Emil')).toBeVisible();

	// Ungespeichertes fragt zuerst nach (UI-Leitbild).
	await page.getByRole('button', { name: 'Telefon ändern' }).click();
	await page.getByLabel('Telefon', { exact: true }).fill('+41 00 000 00 13');
	await page.getByRole('link', { name: 'E-Mail ändern' }).click();
	const rueckfrage = page.getByRole('dialog', { name: 'Nicht gespeichert' });
	await expect(rueckfrage).toBeVisible();
	await rueckfrage.getByRole('button', { name: 'Verlassen' }).click();

	const titel = page.getByRole('heading', { level: 1, name: 'E-Mail ändern' });
	await expect(titel).toBeVisible();
	await expect(reiter(page)).toHaveCount(0);
	await page.getByRole('link', { name: '‹ Angaben' }).click();
	await expect(frage(page, 'Emil')).toBeVisible();

	await page.getByRole('link', { name: 'E-Mail ändern' }).click();
	await expect(titel).toBeVisible();
	await page.route('**/api/profil/email', (r) => r.fulfill({ status: 202, json: {} }));
	await page.route('**/api/profil/email/bestaetigen', (r) => r.fulfill({ status: 200, json: {} }));
	await page.getByLabel('Neue E-Mail-Adresse').fill('emil.neu@example.org');
	await page.getByRole('button', { name: 'Codes senden' }).click();
	await page.getByLabel('Code an die bisherige Adresse').fill('123456');
	await page.getByLabel('Code an die neue Adresse').fill('123456');
	await page.getByRole('button', { name: 'E-Mail ändern' }).click();
	await expect(frage(page, 'Emil')).toBeVisible();

	await weiter(page).click();
	await expect(page).toHaveURL(/\/profil$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
});
