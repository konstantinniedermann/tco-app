import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { formatiereBriefCode } from '../../src/lib/server/login/codes.ts';
import {
	legeKontoMitBriefCodeAn,
	schliesseLoginHilfen,
	setzeGeburtsdatum,
	setzeLizenznummer
} from './hilfen/login.ts';
import { holeMailCode } from './hilfen/mail.ts';
import { startetVomSymbol } from './hilfen/geraet.ts';
import { klappeAuf, pruefeBildschirm, sammleKonsolenfehler } from './hilfen/seite.ts';

// Eigene Angaben im Profil (A-KONTO-01, A-KONTO-02) am Handy. Alle Browser kommen von 127.0.0.1
// an denselben Server; die Grenze von 10 Code-Anfragen pro IP und Stunde gilt für den ganzen
// Lauf (Login-Tests, E-Mail-Wechsel). Jeder Test braucht darum nur die nötigen Anfragen.

test.afterAll(async () => {
	await schliesseLoginHilfen();
});

test.beforeEach(async ({ page }, info) => {
	test.skip(info.project.name === 'desktop', 'nur Handy'); // skip: Das Profil ist fürs Handy gebaut; am Computer prüft verwaltung.test.ts die Liste Für Fairgate
	// Das Mitglied nutzt MyTCO vom Symbol aus; im Handy-Browser käme die Einstiegsseite (A-HILFE-02).
	await startetVomSymbol(page);
});

async function meldeAn(
	page: Page,
	vorname: string,
	vorher?: (mitgliedId: number) => Promise<void>
) {
	const konto = await legeKontoMitBriefCodeAn(vorname);
	await vorher?.(konto.mitgliedId);
	await page.goto('/login');
	await page.getByLabel('Code aus dem Brief').fill(formatiereBriefCode(konto.code));
	await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${vorname}` })).toBeVisible();
	return konto;
}

async function oeffneProfil(page: Page) {
	await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.getByRole('link', { name: 'Profil' })
		.click();
	await expect(page).toHaveURL(/\/profil$/);
	await klappeAuf(page, 'Meine Angaben');
	await expect(page.getByText('zugleich dein Login')).toBeVisible();
	await expect(
		page.getByText('Name, Geburtsdatum, Jahrgang und Nummer ändert die Mitgliederverwaltung.')
	).toBeVisible();
}

/** Die Kachel einer Angabe im Aufklappbereich «Meine Angaben» (Text und «Ändern»). */
const kachel = (page: Page, titel: string) =>
	page.locator('.kachel').filter({ has: page.getByText(titel, { exact: true }) });

test('A-KONTO-01, A-KONTO-02: Mitglied ändert Telefon und Adresse im Profil', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	await meldeAn(page, 'Lina');
	await oeffneProfil(page);
	await expect(kachel(page, 'Telefon')).toContainText('nicht angegeben');

	// Annahme K-19.1: Telefon ändert das Mitglied selbst.
	await kachel(page, 'Telefon').getByRole('button', { name: 'Ändern' }).click();
	const telefon = page.getByLabel('Telefon', { exact: true });
	await expect(telefon).toBeFocused();
	await telefon.fill('+41 00 000 00 07');
	await page.getByRole('button', { name: 'Telefon speichern' }).click();
	await expect(kachel(page, 'Telefon')).toContainText('+41 00 000 00 07');

	// Annahme K-19.2: die Adresse ebenso; nur eine Angabe ist offen, mit einer Haupttaste (UI-04).
	await kachel(page, 'Adresse').getByRole('button', { name: 'Ändern' }).click();
	await expect(page.getByLabel('Strasse und Nr.')).toHaveValue('Erfundenweg 1');
	await page.getByLabel('Strasse und Nr.').fill('Probeweg 9');
	await page.getByLabel('PLZ').fill('4632');
	await page.getByLabel('Ort').fill('Trimbach');
	await expect(
		page.getByText('Der Verein trägt die neue Adresse auch in seiner Mitgliederliste nach.')
	).toBeVisible();
	await pruefeBildschirm(page, info, 'profil-adresse');
	await page.getByRole('button', { name: 'Adresse speichern' }).click();
	await expect(kachel(page, 'Adresse')).toContainText('Probeweg 9, 4632 Trimbach');
	await expect(page.getByRole('button', { name: 'Adresse speichern' })).toHaveCount(0);
	await pruefeBildschirm(page, info, 'profil');

	// Die Änderung gilt sofort und steht nach dem Neuladen noch da.
	await page.reload();
	await expect(kachel(page, 'Telefon')).toContainText('+41 00 000 00 07');
	await expect(kachel(page, 'Adresse')).toContainText('Probeweg 9, 4632 Trimbach');
	expect(fehler).toEqual([]);
});

test('A-KONTO-01: Lizenznummer in vier Kästchen, die Punkte stehen schon da', async ({
	page
}, info) => {
	const fehler = sammleKonsolenfehler(page);
	await meldeAn(page, 'Lia');
	await oeffneProfil(page);

	await kachel(page, 'Lizenznummer').getByRole('button', { name: 'Ändern' }).click();
	const gruppe = page.getByRole('group', { name: 'Lizenznummer (freiwillig)' });
	const teil = (n: number) => gruppe.getByRole('textbox', { name: `Teil ${n} von 4` });
	await expect(teil(1)).toBeFocused();
	for (const n of [1, 2, 3, 4]) await expect(teil(n)).toHaveAttribute('inputmode', 'numeric');

	// Nur Ziffern tippen: ist ein Kästchen voll, geht es im nächsten weiter.
	await page.keyboard.type('12345678');
	await expect(teil(4)).toBeFocused();
	await page.getByRole('button', { name: 'Lizenznummer speichern' }).click();
	await expect(page.getByText('9 Ziffern, z. B. 123.45.678.9')).toBeVisible();

	// Löschen im leeren Kästchen nimmt die letzte Ziffer davor weg.
	await teil(4).focus();
	await page.keyboard.press('Backspace');
	await expect(teil(3)).toBeFocused();
	await expect(teil(3)).toHaveValue('67');
	await page.keyboard.type('89');
	await expect(teil(4)).toHaveValue('9');
	await pruefeBildschirm(page, info, 'profil-lizenznummer-kaestchen');
	await page.getByRole('button', { name: 'Lizenznummer speichern' }).click();
	await expect(kachel(page, 'Lizenznummer')).toContainText('123.45.678.9');

	// Ist die Nummer voll, nimmt kein Kästchen eine weitere Ziffer an.
	await kachel(page, 'Lizenznummer').getByRole('button', { name: 'Ändern' }).click();
	await expect(teil(1)).toHaveValue('123');
	await teil(2).focus();
	await page.keyboard.type('6');
	await expect(teil(2)).toHaveValue('45');
	await expect(teil(3)).toHaveValue('678');

	// Bei doppelter Schrift brechen die Kästchen um, nichts ragt seitlich heraus.
	await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
	await page.evaluate(() => (document.documentElement.style.fontSize = ''));

	// Eingefügt verteilt sich eine ganze Nummer mit Punkten auf alle vier, egal in welchem Kästchen.
	await teil(3).evaluate((feld) => {
		const daten = new DataTransfer();
		daten.setData('text/plain', '987.65.432.1');
		feld.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: daten, bubbles: true, cancelable: true })
		);
	});
	await expect(teil(1)).toHaveValue('987');
	await expect(teil(2)).toHaveValue('65');
	await expect(teil(3)).toHaveValue('432');
	await expect(teil(4)).toHaveValue('1');
	await page.getByRole('button', { name: 'Lizenznummer speichern' }).click();
	await expect(kachel(page, 'Lizenznummer')).toContainText('987.65.432.1');
	expect(fehler).toEqual([]);
});

test('A-KONTO-01: eine Lizenznummer in alter Form bleibt, bis man sie ändert', async ({ page }) => {
	const fehler = sammleKonsolenfehler(page);
	await meldeAn(page, 'Ilse', (id) => setzeLizenznummer(id, '900001'));
	await oeffneProfil(page);
	await expect(kachel(page, 'Lizenznummer')).toContainText('900001');

	// Öffnen und unverändert speichern: Die alte Nummer bleibt, kein Fehler.
	await kachel(page, 'Lizenznummer').getByRole('button', { name: 'Ändern' }).click();
	await expect(page.locator('form[data-ungespeichert]')).toHaveCount(0);
	await page.getByRole('button', { name: 'Lizenznummer speichern' }).click();
	await expect(kachel(page, 'Lizenznummer')).toContainText('900001');
	expect(fehler).toEqual([]);
});

test('SI-09, A-KONTO-01: Mitglied wechselt die E-Mail mit zwei Codes', async ({ page }, info) => {
	const fehler = sammleKonsolenfehler(page);
	const konto = await meldeAn(page, 'Noah');
	await oeffneProfil(page);
	await kachel(page, 'E-Mail').getByRole('link', { name: 'Ändern' }).click();
	await expect(page).toHaveURL(/\/profil\/email$/);
	await expect(page.getByText('Schritt 1 von 2 · Neue Adresse')).toBeVisible();
	await expect(page.getByRole('link', { name: '‹ Profil' })).toBeVisible();
	await expect(page.getByText('Dann ändert die Mitgliederverwaltung sie für dich.')).toBeVisible();

	const neu = `neu-${randomUUID()}@example.org`;
	await page.getByLabel('Neue E-Mail-Adresse').fill(neu);
	await page.getByRole('button', { name: 'Codes senden' }).click();
	const codeAlt = page.getByLabel('Code an die bisherige Adresse');
	await expect(codeAlt).toBeFocused();
	await expect(page.getByText('Schritt 2 von 2 · Bestätigen')).toBeVisible();
	await expect(page.getByText(neu, { exact: true })).toBeVisible();
	// Formularschritt: Der Link nennt den Schritt (UI-Leitbild, Unterseiten).
	await expect(page.getByRole('link', { name: '‹ Andere Adresse' })).toBeVisible();
	await pruefeBildschirm(page, info, 'profil-email-codes');

	// Je ein Code an die bisherige und an die neue Adresse; erst beide zusammen ändern die E-Mail.
	const alt = await holeMailCode(konto.email);
	const neuCode = await holeMailCode(neu);
	await codeAlt.fill(alt);
	await page.getByLabel('Code an die neue Adresse').fill(neuCode);
	await page.getByRole('button', { name: 'E-Mail ändern' }).click();
	await expect(page).toHaveURL(/\/profil\?email=geaendert$/);
	const hinweis = page.getByRole('status').filter({ hasText: 'E-Mail geändert.' });
	await expect(hinweis).toContainText(`Ab sofort meldest du dich mit ${neu} an.`);
	await expect(kachel(page, 'E-Mail')).toContainText(neu);
	await hinweis.getByRole('button', { name: 'Schliessen' }).click();
	await expect(hinweis).toHaveCount(0);
	await expect(page).toHaveURL(/\/profil$/);

	// Die neue Adresse ist ab sofort das Login. Nur auf dem iPhone: Die Code-Anfrage zählt gegen
	// die Grenze pro IP, die der ganze Lauf teilt.
	if (info.project.name !== 'iphone') {
		expect(fehler).toEqual([]);
		return;
	}
	await page.getByRole('button', { name: 'Abmelden' }).click();
	await expect(page).toHaveURL(/\/login$/);
	await page.getByRole('link', { name: 'Kein Brief zur Hand? Code per E-Mail' }).click();
	await page.getByLabel('E-Mail-Adresse').fill(neu);
	await page.getByRole('button', { name: 'Code schicken' }).click();
	const feld = page.getByLabel('Code aus der Mail');
	await expect(feld).toBeVisible();
	// Die Login-Mail trifft kurz nach der Antwort ein; bis dahin ist die neueste Mail die des Wechsels.
	await expect.poll(() => holeMailCode(neu), { timeout: 10_000 }).not.toBe(neuCode);
	const loginCode = await holeMailCode(neu);
	await feld.fill(loginCode);
	await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Noah' })).toBeVisible();
	expect(fehler).toEqual([]);
});

test('#46: hinter dem Namen steht das Geburtsdatum statt des Jahrgangs', async ({ page }) => {
	await meldeAn(page, 'Gina', (id) => setzeGeburtsdatum(id, '1980-02-01'));
	await oeffneProfil(page);
	await expect(page.getByText('Geboren 01.02.1980', { exact: false })).toBeVisible();
	await expect(page.getByText('Jahrgang 1980', { exact: false })).toHaveCount(0);
});

test('Rufname setzen und löschen', async ({ page }, info) => {
	const fehler = sammleKonsolenfehler(page);
	await meldeAn(page, 'Johanna');
	await oeffneProfil(page);
	await expect(kachel(page, 'Rufname')).toContainText('nicht angegeben');

	await kachel(page, 'Rufname').getByRole('button', { name: 'Ändern' }).click();
	await expect(
		page.getByText('Freiwillig. Unter diesem Namen sehen dich die anderen im Club.')
	).toBeVisible();
	const feld = page.getByLabel('Rufname (freiwillig)');
	await feld.fill('Hannes');
	await page.getByRole('button', { name: 'Rufname speichern' }).click();
	await expect(kachel(page, 'Rufname')).toContainText('Hannes');

	// Die Namenszeile zeigt den Rufnamen, leise dahinter den amtlichen Namen.
	const namenszeile = page.locator('p').filter({ hasText: /^Hannes Johanna/ });
	await expect(namenszeile).toBeVisible();
	await expect(namenszeile.locator('.leise').first()).toContainText('Johanna');

	// Zu lang: Meldung, nichts wird gespeichert.
	await kachel(page, 'Rufname').getByRole('button', { name: 'Ändern' }).click();
	await feld.fill('Elfzeichen!');
	await page.getByRole('button', { name: 'Rufname speichern' }).click();
	await expect(page.getByText('Höchstens 10 Zeichen.')).toBeVisible();
	await pruefeBildschirm(page, info, 'profil-rufname');
	await feld.fill('Hannes');
	await page.getByRole('button', { name: 'Rufname speichern' }).click();
	await expect(kachel(page, 'Rufname')).toContainText('Hannes');

	// Die Startseite grüsst mit dem Rufnamen.
	await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link').first().click();
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Hannes' })).toBeVisible();

	// Löschen: leer speichern, dann grüsst die Startseite wieder mit dem Vornamen.
	await oeffneProfil(page);
	await kachel(page, 'Rufname').getByRole('button', { name: 'Ändern' }).click();
	await feld.fill('');
	await page.getByRole('button', { name: 'Rufname speichern' }).click();
	await expect(kachel(page, 'Rufname')).toContainText('nicht angegeben');
	await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link').first().click();
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Johanna' })).toBeVisible();
	await pruefeBildschirm(page, info, 'start-ohne-rufname');
	expect(fehler).toEqual([]);
});
