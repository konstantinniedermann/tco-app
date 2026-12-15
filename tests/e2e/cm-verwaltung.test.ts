import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { formatiereBriefCode } from '../../src/lib/server/login/codes.ts';
import type { KategorieWerte } from '../../src/lib/server/turnier/angaben.ts';
import { startetVomSymbol } from './hilfen/geraet.ts';
import {
	legeCmMitBriefCodeAn,
	legeKontoAn,
	legeKontoMitBriefCodeAn,
	legeRollenkontoMitBriefCodeAn,
	schliesseLoginHilfen,
	setzeAusgetreten
} from './hilfen/login.ts';
import {
	beantrageWildcardDirekt,
	legeOffenesTurnierAn,
	meldeAbDirekt,
	meldeZurCmAn,
	setzeSpielerangaben
} from './hilfen/turnier.ts';
import { holeMailCode, mailTexte, warteAufMail } from './hilfen/mail.ts';
import {
	klappeAuf,
	pruefeBildschirm,
	sammleKonsolenfehler,
	waehleAktion,
	wartetAufMitgliederliste,
	wartetAufVorladen
} from './hilfen/seite.ts';

// CM Teil 4: Der CM-Admin verwaltet die Einzel-Anmeldungen einer Kategorie (A-ANMELDUNG-06,
// FR-46) und entscheidet über Wildcard-Anträge (A-ANMELDUNG-10, FR-08); die Spieler und die
// CM-Admins bekommen eine Meldung (FR-47). Ohne Push-Abo kommt sie als Mail in Mailpit an.

test.afterAll(async () => {
	await schliesseLoginHilfen();
});

const einzel = (name: string, von: 'R1' | 'R7', bis: 'R6' | 'R9'): KategorieWerte => ({
	name,
	geschlecht: 'herren',
	art: 'einzel',
	jahrgangVon: null,
	jahrgangBis: null,
	klassierungVon: von,
	klassierungBis: bis,
	mindestsumme: null
});

const KATEGORIEN = [einzel('Herren R1–R6', 'R1', 'R6'), einzel('Herren R7–R9', 'R7', 'R9')];

type Konto = Awaited<ReturnType<typeof legeKontoMitBriefCodeAn>>;

async function meldeAn(page: Page, konto: Konto) {
	await page.goto('/login');
	await page.getByLabel('Code aus dem Brief').fill(formatiereBriefCode(konto.code));
	await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${konto.vorname}` })).toBeVisible();
	// Die Reiter laden den Code ihrer Seiten vor; ein folgendes page.goto bräche das ab.
	await wartetAufVorladen(page);
}

/** Schickt den Code der Verwaltung, liest ihn aus Mailpit und bestätigt (SI-08). */
async function bestaetige(page: Page, konto: Konto, titel: string) {
	await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung öffnen' })).toBeVisible();
	await page.getByRole('button', { name: 'Code schicken' }).click();
	await page.getByLabel('Code aus der Mail').fill(await holeMailCode(konto.email));
	await page.getByRole('button', { name: 'Bestätigen' }).click();
	// Erst weiter, wenn die Seite steht: ein folgendes page.goto bricht sonst die laufende
	// Zugangsprüfung ab, und WebKit unter Linux meldet das als Konsolenfehler.
	await expect(page.getByRole('heading', { level: 1, name: titel })).toBeVisible();
}

/** CM-Admin vom Startbildschirm über die Verwaltung bis zur Seite der Kategorie. */
async function oeffneKategorieAlsCm(page: Page, cm: Konto, turnier: string, kategorie: string) {
	await meldeAn(page, cm);
	await page.getByRole('link', { name: 'Verwaltung' }).click();
	await bestaetige(page, cm, 'Clubmeisterschaft');
	await page.getByRole('link', { name: turnier }).click();
	await expect(page.getByRole('heading', { level: 1, name: turnier })).toBeVisible();
	// exact: Die Karte «Zu erledigen» verlinkt die Kategorie auch, mit längerem Namen.
	await page.getByRole('link', { name: kategorie, exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: kategorie })).toBeVisible();
}

/** Zeile eines Spielers in der Anmeldungsliste der Verwaltung. */
const zeile = (page: Page, nachname: string) =>
	page.getByRole('row', { name: new RegExp(nachname) });

/** Karte einer Kategorie auf der CM-Seite des Mitglieds, gefunden über ihren Namen. */
const karte = (page: Page, name: string) =>
	page.locator('div.karte').filter({ has: page.getByText(name, { exact: true }) });

test('A-ANMELDUNG-06, FR-46, FR-47, FR-10: CM-Admin meldet von Hand an, verschiebt, korrigiert die Klassierung und löscht', async ({
	page
}, info) => {
	test.skip(info.project.name === 'desktop', 'nur Handy'); // skip: Nachweis mit Screenshots auf iPhone und Android; die Verwaltung am Computer prüft turnier.test.ts
	test.setTimeout(120_000);
	const fehler = sammleKonsolenfehler(page);
	const { jahr } = await legeOffenesTurnierAn(KATEGORIEN);
	const turnier = `Clubmeisterschaft ${jahr}`;
	const nachname = `Probe${randomUUID().slice(0, 6)}`;
	const spieler = await legeKontoAn('Bruno', nachname);
	await setzeSpielerangaben(spieler.mitgliedId, {
		geschlecht: 'm',
		jahrgang: 1985,
		klassierung: 'R8'
	});
	const cm = await legeCmMitBriefCodeAn('Cyrill');
	await oeffneKategorieAlsCm(page, cm, turnier, 'Herren R1–R6');
	await expect(page.getByText('Noch keine Anmeldungen.')).toBeVisible();

	// FR-46: Von Hand anmelden; R8 passt nicht zu R1–R6, der CM-Admin meldet trotzdem an.
	// FR-56: Er nimmt das vorbelegte Häkchen weg; auch «Trotzdem anmelden» meldet dann nichts
	// (geprüft nach der Meldung zum Verschieben).
	await page.getByRole('button', { name: 'Von Hand anmelden' }).click();
	const anmelden = page.getByRole('dialog', { name: 'Von Hand anmelden' });
	const anmeldenHaekchen = anmelden.getByRole('checkbox', { name: 'Mitglied benachrichtigen' });
	await expect(anmeldenHaekchen).toBeChecked();
	await anmeldenHaekchen.uncheck();
	await anmelden.getByLabel('Mitglied suchen').fill(nachname);
	await anmelden.getByRole('radio', { name: new RegExp(`${nachname}, Bruno`) }).check();
	// Eine Wahl danach lässt das Häkchen, wie der CM-Admin es gesetzt hat.
	await expect(anmeldenHaekchen).not.toBeChecked();
	await expect(anmelden).toContainText('R8 · männlich · 1985');
	await anmelden.getByRole('button', { name: 'Anmelden', exact: true }).click();
	await expect(anmelden.getByRole('alert')).toHaveText('Passt nicht zur Kategorie.');
	await expect(anmeldenHaekchen).not.toBeChecked();
	await pruefeBildschirm(page, info, 'cm-von-hand-warnung');
	await anmelden.getByRole('button', { name: 'Trotzdem anmelden' }).click();
	await expect(anmelden).toBeHidden();
	await expect(page.getByText('Angemeldet.', { exact: true })).toBeVisible();
	await expect(page.getByText('1 Anmeldung', { exact: true })).toBeVisible();
	await expect(zeile(page, nachname)).toContainText('R8');
	await expect(zeile(page, nachname)).toContainText('bestätigt');
	await pruefeBildschirm(page, info, 'cm-anmeldungen-liste');

	// FR-46: Verschieben in die passende Kategorie, ohne Warnung, mit vorbelegtem Häkchen.
	await waehleAktion(page, zeile(page, nachname), 'Verschieben');
	const verschieben = page.getByRole('dialog', { name: 'Verschieben' });
	await expect(
		verschieben.getByRole('checkbox', { name: 'Mitglied benachrichtigen' })
	).toBeChecked();
	await verschieben.getByRole('radio', { name: 'Herren R7–R9' }).check();
	await verschieben.getByRole('button', { name: 'Verschieben', exact: true }).click();
	await expect(verschieben).toBeHidden();
	await expect(page.getByText('Verschoben.', { exact: true })).toBeVisible();
	await expect(page.getByText('Noch keine Anmeldungen.')).toBeVisible();
	// FR-47, DS-05: Die Meldung an den Spieler nennt keinen anderen Namen.
	const verschoben = await warteAufMail(
		spieler.email,
		'Clubmeisterschaft',
		'Der CM-Admin hat dich von «Herren R1–R6» nach «Herren R7–R9» verschoben.'
	);
	expect(verschoben).not.toContain('Cyrill');
	// FR-56: Das Anmelden ohne Häkchen (über «Trotzdem anmelden») hat nichts gemeldet.
	expect(
		(await mailTexte(spieler.email, 'Clubmeisterschaft')).filter((t) => t.includes('angemeldet'))
	).toEqual([]);

	await page.getByRole('link', { name: `‹ ${turnier}` }).click();
	await expect(page.getByRole('heading', { level: 1, name: turnier })).toBeVisible();
	await page.getByRole('link', { name: 'Herren R7–R9' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Herren R7–R9' })).toBeVisible();
	await expect(zeile(page, nachname)).toContainText('R8');

	// Teil 4: Der CM-Admin korrigiert die Klassierung; die Liste zeigt sie gleich. FR-56: Das
	// Häkchen ist hier leer, der Spieler bekommt keine Meldung.
	await waehleAktion(page, zeile(page, nachname), 'Klassierung');
	const klassierung = page.getByRole('dialog', { name: 'Klassierung korrigieren' });
	await expect(
		klassierung.getByRole('checkbox', { name: 'Mitglied benachrichtigen' })
	).not.toBeChecked();
	await klassierung.getByLabel('Klassierung').selectOption('R7');
	await klassierung.getByRole('button', { name: 'Klassierung speichern' }).click();
	await expect(klassierung).toBeHidden();
	await expect(page.getByText('Klassierung gespeichert.', { exact: true })).toBeVisible();
	await expect(zeile(page, nachname)).toContainText('R7');

	// FR-46, FR-10: Löschen zieht die Anmeldung zurück, auch durch den CM-Admin.
	await waehleAktion(page, zeile(page, nachname), 'Löschen');
	const loeschen = page.getByRole('dialog', { name: 'Anmeldung löschen?' });
	await expect(loeschen.getByRole('checkbox', { name: 'Mitglied benachrichtigen' })).toBeChecked();
	await loeschen.getByRole('button', { name: 'Löschen', exact: true }).click();
	await expect(loeschen).toBeHidden();
	await expect(page.getByText('Gelöscht.', { exact: true })).toBeVisible();
	await expect(page.getByText('Noch keine Anmeldungen.')).toBeVisible();
	await warteAufMail(
		spieler.email,
		'Clubmeisterschaft',
		'Der CM-Admin hat deine Anmeldung für «Herren R7–R9» gelöscht.'
	);
	// FR-56: genau die zwei Meldungen mit Häkchen (Verschieben, Löschen); keine zum Anmelden ohne
	// Häkchen und keine zur Klassierung (Häkchen leer).
	const meldungen = await mailTexte(spieler.email, 'Clubmeisterschaft');
	expect(meldungen.filter((t) => t.includes('verschoben.'))).toHaveLength(1);
	expect(meldungen.filter((t) => t.includes('gelöscht.'))).toHaveLength(1);
	expect(meldungen.filter((t) => t.includes('Klassierung'))).toEqual([]);
	expect(meldungen).toHaveLength(2);

	// FR-35: Ohne aktive Anmeldung lässt sich die Kategorie wieder absagen.
	await page.getByRole('button', { name: 'Kategorie absagen' }).click();
	const rueckfrage = page.getByRole('dialog', { name: 'Kategorie absagen?' });
	await rueckfrage.getByRole('button', { name: 'Absagen', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: turnier })).toBeVisible();
	await expect(
		page.getByRole('row', { name: /Herren R7–R9/ }).getByText('abgesagt', { exact: true })
	).toBeVisible();
	expect(fehler).toEqual([]);
});

test('A-ANMELDUNG-10, FR-08: Mitglied beantragt eine Wildcard, CM-Admin lehnt mit Grund ab', async ({
	page
}, info) => {
	test.skip(info.project.name === 'desktop', 'nur Handy'); // skip: Mitglieder beantragen am Handy; der Nachweis mit Screenshots läuft auf iPhone und Android
	// Die Meldung an die CM-Admins (FR-47) geht an alle der gemeinsamen Testdatenbank, nach der
	// Antwort und der Reihe nach; lokal sind das Hunderte aus früheren Läufen, der neue zuletzt.
	test.setTimeout(180_000);
	const fehler = sammleKonsolenfehler(page);
	const {
		jahr,
		kategorieIds: [kategorieId]
	} = await legeOffenesTurnierAn(KATEGORIEN);
	const turnier = `Clubmeisterschaft ${jahr}`;
	const nachname = `Probe${randomUUID().slice(0, 6)}`;
	const mitglied = await legeKontoMitBriefCodeAn('Moritz', nachname);
	await setzeSpielerangaben(mitglied.mitgliedId, {
		geschlecht: 'm',
		jahrgang: 1990,
		klassierung: 'R8'
	});
	const cm = await legeCmMitBriefCodeAn('Carla');
	const kommentar = 'Ich trainiere viel und will es versuchen.';

	// Das Mitglied am Handy: R7–R9 passt, für R1–R6 geht ein Wildcard-Antrag.
	await startetVomSymbol(page);
	await meldeAn(page, mitglied);
	await page.getByRole('link', { name: new RegExp(turnier) }).click();
	await expect(page.getByRole('heading', { level: 1, name: turnier })).toBeVisible();
	await expect(karte(page, 'Herren R7–R9')).toBeVisible();
	await klappeAuf(page, 'Weitere Kategorien mit Wildcard-Antrag');
	await pruefeBildschirm(page, info, 'cm-wildcard-klappe');
	await karte(page, 'Herren R1–R6').getByRole('button', { name: 'Wildcard beantragen' }).click();
	const hinweis = page.getByRole('dialog', { name: 'Bevor du dich anmeldest' });
	await expect(hinweis).toContainText('E-Mail-Adresse und Telefonnummer');
	await hinweis.getByRole('button', { name: 'Weiter' }).click();
	const antrag = page.getByRole('dialog', { name: 'Wildcard beantragen' });
	await expect(antrag).not.toContainText('Gesundheit');
	await antrag.getByLabel('Warum möchtest du hier spielen?').fill(kommentar);
	await pruefeBildschirm(page, info, 'cm-wildcard-antrag');
	await antrag.getByRole('button', { name: 'Beantragen' }).click();
	await expect(page.getByRole('status')).toHaveText('Wildcard beantragt. Du bekommst Bescheid.');
	await expect(karte(page, 'Herren R1–R6').getByText('Wildcard beantragt')).toBeVisible();
	await expect(
		karte(page, 'Herren R1–R6').locator('.karte-kopf .plakette', { hasText: 'Wildcard beantragt' })
	).toBeVisible();

	// FR-47, DS-05: Die CM-Admins erfahren vom Antrag, ohne den Namen des Mitglieds.
	const meldung = await warteAufMail(
		cm.email,
		'Wildcard-Antrag',
		`/kategorien/${kategorieId}`,
		120_000
	);
	expect(meldung).toContain('Neuer Wildcard-Antrag für «Herren R1–R6».');
	expect(meldung).not.toContain(nachname);

	// Der CM-Admin am selben Gerät: sieht den Antrag mit Kommentar und lehnt mit Grund ab.
	await page.context().clearCookies();
	await oeffneKategorieAlsCm(page, cm, turnier, 'Herren R1–R6');
	await expect(page.getByText('1 Anmeldung, 1 Wildcard-Antrag', { exact: true })).toBeVisible();
	await expect(zeile(page, nachname)).toContainText(kommentar);
	await expect(zeile(page, nachname)).toContainText('Wildcard beantragt');
	// Verschieben bestätigt einen Antrag; der Dialog sagt es, hier nur angesehen.
	await waehleAktion(page, zeile(page, nachname), 'Verschieben');
	const verschieben = page.getByRole('dialog', { name: 'Verschieben' });
	await expect(verschieben).toContainText('Der Antrag gilt danach als bestätigt.');
	await verschieben.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(verschieben).toBeHidden();
	await waehleAktion(page, zeile(page, nachname), 'Entscheiden');
	const entscheid = page.getByRole('dialog', { name: 'Wildcard-Antrag' });
	await expect(entscheid).toContainText(kommentar);
	await expect(entscheid).not.toContainText('Gesundheit');
	await entscheid.getByLabel('Grund (freiwillig)').fill('Das Feld ist schon voll.');
	await pruefeBildschirm(page, info, 'cm-wildcard-entscheid');
	await entscheid.getByRole('button', { name: 'Ablehnen' }).click();
	await expect(entscheid).toBeHidden();
	await expect(page.getByText('Abgelehnt.', { exact: true })).toBeVisible();
	await expect(page.getByText('Noch keine Anmeldungen.')).toBeVisible();

	// FR-47: Die Ablehnung erreicht das Mitglied samt Grund.
	const abgelehnt = await warteAufMail(mitglied.email, 'Clubmeisterschaft', 'ist abgelehnt.');
	expect(abgelehnt).toContain(
		'Deine Wildcard für «Herren R1–R6» ist abgelehnt. Grund: Das Feld ist schon voll.'
	);
	expect(fehler).toEqual([]);
});

test('RR-07, FR-08: MyTCO-Admin sieht die Anmeldungen mit Kommentar, ohne Tasten', async ({
	page
}, info) => {
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const {
		turnierId,
		kategorieIds: [kategorieId]
	} = await legeOffenesTurnierAn(KATEGORIEN);
	const nachname = `Probe${randomUUID().slice(0, 6)}`;
	const spieler = await legeKontoAn('Rolf', nachname);
	await setzeSpielerangaben(spieler.mitgliedId, {
		geschlecht: 'm',
		jahrgang: 1980,
		klassierung: 'R8'
	});
	const kommentar = 'Ich will mich steigern.';
	await beantrageWildcardDirekt(kategorieId, spieler.mitgliedId, kommentar);
	const mytco = await legeRollenkontoMitBriefCodeAn('Tobias', ['mytco']);

	await meldeAn(page, mytco);
	await page.goto('/verwaltung');
	await bestaetige(page, mytco, 'Mitglieder');
	await wartetAufMitgliederliste(page);
	await page.goto(`/verwaltung/turniere/${turnierId}/kategorien/${kategorieId}`);
	await expect(page.getByRole('heading', { level: 1, name: 'Herren R1–R6' })).toBeVisible();
	await expect(page.getByText('1 Anmeldung, 1 Wildcard-Antrag', { exact: true })).toBeVisible();
	if (info.project.name === 'desktop') {
		// Am PC klebt der Seitenkopf; er beginnt unter dem Hinweis «Nur ansehen», statt ihn unten
		// zu überdecken.
		const hinweis = page.locator('main .hinweis', { hasText: 'Nur ansehen.' });
		await expect(hinweis).toBeVisible();
		const unten = await hinweis.evaluate((e) => e.getBoundingClientRect().bottom);
		const oben = await page.locator('.seitenkopf').evaluate((e) => e.getBoundingClientRect().top);
		expect(unten).toBeLessThanOrEqual(oben);
	}
	await expect(zeile(page, nachname)).toContainText(kommentar);
	await expect(zeile(page, nachname)).toContainText('Wildcard beantragt');
	// K-42: Kontaktdaten des Spielers im Turnierjahr, als Link zum Mailen.
	await expect(
		zeile(page, nachname).getByRole('link', { name: `E-Mail ${spieler.email}` })
	).toHaveAttribute('href', `mailto:${spieler.email}`);
	for (const taste of [
		'Von Hand anmelden',
		'Entscheiden',
		'Verschieben',
		'Klassierung',
		'Löschen',
		'Ändern',
		'Kategorie absagen'
	]) {
		await expect(page.getByRole('button', { name: taste })).toHaveCount(0);
	}
	await pruefeBildschirm(page, info, 'cm-anmeldungen-nur-lesen');
	expect(fehler).toEqual([]);
});

test('PC: Pfad und Titel der Kategorie bleiben beim Scrollen sichtbar', async ({ page }, info) => {
	test.skip(info.project.name !== 'desktop', 'nur PC'); // skip: am Handy klebt nur die Kopfleiste (Titel blendet dort ein)
	test.setTimeout(120_000);
	const { jahr } = await legeOffenesTurnierAn(KATEGORIEN);
	const turnier = `Clubmeisterschaft ${jahr}`;
	const cm = await legeCmMitBriefCodeAn('Cyrill');
	await page.setViewportSize({ width: 1280, height: 300 });
	await oeffneKategorieAlsCm(page, cm, turnier, 'Herren R1–R6');
	await expect(page.getByText('Noch keine Anmeldungen.')).toBeVisible();

	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
	await expect(page.getByRole('navigation', { name: 'Pfad' })).toBeInViewport();
});

test('PC: Ein Fokussprung landet nicht unter dem klebenden Seitenkopf', async ({ page }, info) => {
	test.skip(info.project.name !== 'desktop', 'nur PC'); // skip: am Handy klebt nur die Kopfleiste
	test.setTimeout(120_000);
	const { jahr } = await legeOffenesTurnierAn(KATEGORIEN);
	const turnier = `Clubmeisterschaft ${jahr}`;
	const cm = await legeCmMitBriefCodeAn('Cyrill');
	await page.setViewportSize({ width: 1280, height: 260 });
	await oeffneKategorieAlsCm(page, cm, turnier, 'Herren R1–R6');
	await page.getByRole('navigation', { name: 'Pfad' }).getByRole('link', { name: turnier }).click();
	await page.getByRole('link', { name: 'Neue Kategorie' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Neue Kategorie' })).toBeVisible();

	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	// Mit Shift+Tab von unten zurück zum Namen: der Browser scrollt nur so weit wie nötig
	const erstes = page.getByLabel('Name', { exact: true });
	await page
		.getByRole('button', { name: /speichern|anlegen|erstellen/i })
		.last()
		.focus();
	for (let i = 0; i < 40 && !(await erstes.evaluate((e) => e === document.activeElement)); i++) {
		await page.keyboard.press('Shift+Tab');
	}
	await expect(erstes).toBeFocused();
	const kopfUnten = await page
		.locator('.seitenkopf')
		.evaluate((e) => e.getBoundingClientRect().bottom);
	const feldOben = await erstes.evaluate((e) => e.getBoundingClientRect().top);
	expect(feldOben).toBeGreaterThanOrEqual(kopfUnten);
});

test('#110, FR-63: Zu erledigen führt zum Wildcard-Antrag, Nicht mehr dabei zeigt die Abmeldung', async ({
	page
}, info) => {
	test.skip(info.project.name !== 'desktop', 'nur PC'); // skip: Verwaltung am Computer; die Seiten sind am Handy dieselben, der klebende Seitenkopf nur am PC
	test.setTimeout(120_000);
	const fehler = sammleKonsolenfehler(page);
	const {
		jahr,
		kategorieIds: [hoch, tief, doppel]
	} = await legeOffenesTurnierAn([
		...KATEGORIEN,
		{
			name: 'Offenes Doppel',
			geschlecht: 'offen',
			art: 'doppel',
			jahrgangVon: null,
			jahrgangBis: null,
			klassierungVon: null,
			klassierungBis: null,
			mindestsumme: 5
		}
	]);
	const turnier = `Clubmeisterschaft ${jahr}`;
	const nachnameAntrag = `Probe${randomUUID().slice(0, 6)}`;
	const antragsteller = await legeKontoAn('Anton', nachnameAntrag);
	await setzeSpielerangaben(antragsteller.mitgliedId, {
		geschlecht: 'm',
		jahrgang: 1990,
		klassierung: 'R8'
	});
	await beantrageWildcardDirekt(hoch, antragsteller.mitgliedId, 'Ich will es versuchen.');
	const nachnameWeg = `Probe${randomUUID().slice(0, 6)}`;
	const weg = await legeKontoAn('Berta', nachnameWeg);
	await setzeSpielerangaben(weg.mitgliedId, { geschlecht: 'm', jahrgang: 1991, klassierung: 'R8' });
	await meldeZurCmAn(tief, weg.mitgliedId);
	await meldeAbDirekt(tief, weg.mitgliedId);
	// Suchende im Doppel, deren Klassierung nach der Anmeldung fehlt: zwei Punkte mit demselben Ziel.
	const nachnameSucht = `Probe${randomUUID().slice(0, 6)}`;
	const sucht = await legeKontoAn('Dora', nachnameSucht);
	await setzeSpielerangaben(sucht.mitgliedId, {
		geschlecht: 'w',
		jahrgang: 1992,
		klassierung: 'R6'
	});
	await meldeZurCmAn(doppel, sucht.mitgliedId);
	await setzeSpielerangaben(sucht.mitgliedId, { klassierung: null });
	const cm = await legeCmMitBriefCodeAn('Cyrill');

	await meldeAn(page, cm);
	await page.getByRole('link', { name: 'Verwaltung' }).click();
	await bestaetige(page, cm, 'Clubmeisterschaft');

	// Turnierliste: Zahl in der Spalte «Zu erledigen».
	const spalte = (await page.locator('thead th').allTextContents()).indexOf('Zu erledigen');
	expect(spalte).toBeGreaterThanOrEqual(0);
	const zeile = page.getByRole('row').filter({ has: page.getByRole('link', { name: turnier }) });
	await expect(zeile.getByRole('cell').nth(spalte)).toHaveText('3');

	// Turnierseite: Karte nennt den Antrag; der Link springt zur Zeile in der Kategorie.
	await page.getByRole('link', { name: turnier }).click();
	await expect(page.getByRole('heading', { level: 1, name: turnier })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Zu erledigen' })).toBeVisible();
	const antrag = page.getByRole('link', { name: /Herren R1–R6 ·.*Wildcard-Antrag/ });
	await expect(antrag).toContainText(nachnameAntrag);
	// Dieselbe Zeile, zwei Punkte: beide stehen in der Karte.
	await expect(page.getByRole('link', { name: /Offenes Doppel ·.*sucht Partner/ })).toContainText(
		nachnameSucht
	);
	await expect(
		page.getByRole('link', { name: /Offenes Doppel ·.*Klassierung fehlt/ })
	).toContainText(nachnameSucht);
	await pruefeBildschirm(page, info, 'cm-zu-erledigen-karte');
	await antrag.click();
	await expect(page.getByRole('heading', { level: 1, name: 'Herren R1–R6' })).toBeVisible();
	const ziel = new URL(page.url()).hash.slice(1);
	expect(ziel).toMatch(/^anmeldung-\d+$/);
	const zielZeile = page.locator(`#${ziel}`);
	await expect(zielZeile).toContainText(nachnameAntrag);
	await expect(zielZeile).toBeInViewport();
	const kopfUnten = await page
		.locator('.seitenkopf')
		.evaluate((e) => e.getBoundingClientRect().bottom);
	const zeileOben = await zielZeile.evaluate((e) => e.getBoundingClientRect().top);
	expect(zeileOben).toBeGreaterThanOrEqual(kopfUnten);

	// Kategorie R7–R9: «Nicht mehr dabei» zeigt die Abmeldung.
	await page.getByRole('navigation', { name: 'Pfad' }).getByRole('link', { name: turnier }).click();
	await page.getByRole('link', { name: 'Herren R7–R9' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Herren R7–R9' })).toBeVisible();
	await klappeAuf(page, 'Nicht mehr dabei');
	await expect(page.getByRole('region', { name: 'Nicht mehr dabei' })).toContainText(nachnameWeg);
	await pruefeBildschirm(page, info, 'cm-nicht-mehr-dabei-klappe');
	expect(fehler).toEqual([]);
});

test('Spielersuche springt nicht', async ({ page }, info) => {
	test.setTimeout(120_000);
	const { jahr } = await legeOffenesTurnierAn(KATEGORIEN);
	const turnier = `Clubmeisterschaft ${jahr}`;
	const nachname = `Probe${randomUUID().slice(0, 6)}`;
	await legeKontoAn('Bruno', nachname);
	const cm = await legeCmMitBriefCodeAn('Cyrill');
	await oeffneKategorieAlsCm(page, cm, turnier, 'Herren R1–R6');
	await page.getByRole('button', { name: 'Von Hand anmelden' }).click();
	const dialog = page.getByRole('dialog', { name: 'Von Hand anmelden' });
	await expect(dialog.getByText('Ab 2 Buchstaben.')).toHaveCount(1);
	// Screenreader hören den Hinweis beim Fokus auf das Feld
	const beschreibung = await dialog.getByLabel('Mitglied suchen').getAttribute('aria-describedby');
	expect(beschreibung).toBeTruthy();
	await expect(page.locator(`#${beschreibung}`)).toContainText('Ab 2 Buchstaben.');
	if (info.project.name !== 'desktop') {
		// Handy: Die Tasten des Dialogs liegen ohne Scrollen im Bild
		await expect(dialog.getByRole('button', { name: 'Abbrechen' })).toBeInViewport();
	}
	// offsetHeight statt boundingBox: Das Einblenden des Dialogs skaliert ihn (transform).
	const hoehe = () => dialog.evaluate((e) => (e as HTMLElement).offsetHeight);
	const h0 = await hoehe();

	await dialog.getByLabel('Mitglied suchen').fill(nachname);
	await expect(dialog.getByRole('radio', { name: new RegExp(`${nachname}, Bruno`) })).toBeVisible();
	expect(Math.abs((await hoehe()) - h0)).toBeLessThanOrEqual(1);

	// Mit «#»: Zufällige Testnamen anderer Tests bestehen nur aus Buchstaben und Ziffern.
	await dialog.getByLabel('Mitglied suchen').fill('zzq#');
	await expect(dialog.getByText('Keine Treffer.')).toBeVisible();
	expect(Math.abs((await hoehe()) - h0)).toBeLessThanOrEqual(1);
	await expect(dialog.getByLabel('Mitglied suchen')).not.toHaveAttribute('aria-describedby');
});

test('PC: Anmeldungen einzeilig, Aktionen über «Ändern»', async ({ page }, info) => {
	test.skip(info.project.name !== 'desktop', 'nur PC'); // skip: einzeilig erst ab 60rem; am Handy scrollt die Tabelle waagrecht
	test.setTimeout(120_000);
	const fehler = sammleKonsolenfehler(page);
	const {
		jahr,
		kategorieIds: [kategorieId]
	} = await legeOffenesTurnierAn(KATEGORIEN);
	const turnier = `Clubmeisterschaft ${jahr}`;
	const nachname = `Probe${randomUUID().slice(0, 6)}`;
	const spieler = await legeKontoAn('Rolf', nachname);
	await setzeSpielerangaben(spieler.mitgliedId, {
		geschlecht: 'm',
		jahrgang: 1980,
		klassierung: 'R8'
	});
	// Wildcard-Antrag mit 200 Zeichen Kommentar: Status beantragt, also vier Aktionen.
	const kommentar = 'Ich spiele seit Jahren am Montag und möchte mich mit Stärkeren messen. '
		.repeat(3)
		.slice(0, 199)
		.concat('.');
	expect(kommentar).toHaveLength(200);
	await beantrageWildcardDirekt(kategorieId, spieler.mitgliedId, kommentar);
	// Ein langer Name (erfunden): Er kürzt sich in der Namensspalte statt die Zeile zu verbreitern.
	const langname = `Lang${randomUUID().slice(0, 6)}-Vonderweid-Hochstrasser-Bürgisser-Zimmerli`;
	const lang = await legeKontoAn('Annemarie-Josefine', langname);
	await setzeSpielerangaben(lang.mitgliedId, {
		geschlecht: 'm',
		jahrgang: 1975,
		klassierung: 'R5',
		// K-42: mit Telefon und E-Mail, der breiteste Fall der Spalte «Kontakt».
		telefon: '+41 00 123 45 67'
	});
	await meldeZurCmAn(kategorieId, lang.mitgliedId);
	const cm = await legeCmMitBriefCodeAn('Cyrill');
	await oeffneKategorieAlsCm(page, cm, turnier, 'Herren R1–R6');

	const z = zeile(page, nachname);
	const taste = z.getByRole('button', { name: 'Ändern', exact: true });
	await expect(z.getByRole('button')).toHaveCount(1);
	await expect(taste).toBeVisible();
	// Bei 1280 Breite scrollt weder die Seite noch die Tabelle zur Seite; «Ändern» liegt ganz im Bild.
	expect(page.viewportSize()?.width).toBe(1280);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
	const tabelle = page.locator('.tabelle').filter({ has: z });
	expect(await tabelle.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
	// Nur senkrecht zur Tabelle scrollen: waagrecht muss «Ändern» ohne Scrollen im Bild liegen.
	await tabelle.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 200));
	expect(await page.evaluate(() => window.scrollX)).toBe(0);
	await expect(taste).toBeInViewport({ ratio: 1 });
	const zLang = zeile(page, langname);
	await expect(zLang.getByRole('button', { name: 'Ändern', exact: true })).toBeInViewport({
		ratio: 1
	});
	// Der Name hat Vorrang vor dem Kommentar: «Probe…, Rolf» steht ganz da, der Kommentar kürzt sich.
	expect(
		await z.locator('[id^="anmeldung-"]').evaluate((e) => e.scrollWidth <= e.clientWidth)
	).toBe(true);
	const name = zLang.locator('[id^="anmeldung-"]');
	expect(await name.evaluate((e) => e.getClientRects().length)).toBe(1);
	expect(await name.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
	expect((await z.boundingBox())?.height).toBeLessThanOrEqual(72);
	// Der Kommentar steht gekürzt in einer Zeile.
	const hinweis = z.locator('.zelle-kurz', { hasText: 'Ich spiele seit Jahren' });
	await expect(hinweis).toHaveCount(1);
	expect(await hinweis.evaluate((e) => e.getClientRects().length)).toBe(1);
	expect(await hinweis.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);

	// «Ändern»: Name, voller Kommentar und die Aktionen, die gerade gehen.
	await taste.click();
	const aendern = page.getByRole('dialog', { name: 'Ändern', exact: true });
	await expect(aendern).toContainText(`${nachname}, Rolf`);
	await expect(aendern).toContainText(kommentar);
	await expect(aendern.getByRole('button')).toHaveText([
		'Entscheiden',
		'Verschieben',
		'Klassierung',
		'Löschen',
		'Abbrechen'
	]);
	await pruefeBildschirm(page, info, 'cm-anmeldung-aendern');
	await aendern.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(aendern).toBeHidden();
	await expect(taste).toBeFocused();

	// Eine Aktion schliesst «Ändern» und öffnet ihren Dialog; Abbrechen führt zur Zeile zurück.
	await taste.click();
	await aendern.getByRole('button', { name: 'Klassierung', exact: true }).click();
	const klassierung = page.getByRole('dialog', { name: 'Klassierung korrigieren' });
	await expect(klassierung).toBeVisible();
	await expect(aendern).toBeHidden();
	await klassierung.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(klassierung).toBeHidden();
	await expect(taste).toBeFocused();
	expect(fehler).toEqual([]);
});

test('FR-46: Verschieben im Einzel ist für einen nicht mehr aktiven Spieler gesperrt', async ({
	page
}, info) => {
	test.skip(info.project.name === 'desktop', 'nur Handy'); // skip: Nachweis der Sperre auf iPhone und Android genügt
	test.setTimeout(120_000);
	const fehler = sammleKonsolenfehler(page);
	const {
		jahr,
		kategorieIds: [kategorieId]
	} = await legeOffenesTurnierAn(KATEGORIEN);
	const nachname = `Probe${randomUUID().slice(0, 6)}`;
	const spieler = await legeKontoAn('Aaron', nachname);
	await setzeSpielerangaben(spieler.mitgliedId, {
		geschlecht: 'm',
		jahrgang: 1985,
		klassierung: 'R5'
	});
	const cm = await legeCmMitBriefCodeAn('Cyrill');
	await meldeZurCmAn(kategorieId, spieler.mitgliedId);
	// Er tritt nach der Anmeldung aus: Die Anmeldung bleibt, er ist nicht mehr aktiv.
	await setzeAusgetreten(spieler.mitgliedId);
	await oeffneKategorieAlsCm(page, cm, `Clubmeisterschaft ${jahr}`, 'Herren R1–R6');
	await expect(zeile(page, nachname)).toContainText('ausgetreten');

	await waehleAktion(page, zeile(page, nachname), 'Verschieben');
	const verschieben = page.getByRole('dialog', { name: 'Verschieben' });
	await expect(verschieben).toContainText(
		'Der Spieler ist nicht mehr aktiv. Verschieben geht nicht; lösche die Anmeldung.'
	);
	await expect(verschieben.getByRole('radio')).toHaveCount(0);
	await expect(
		verschieben.getByRole('button', { name: 'Verschieben', exact: true })
	).toBeDisabled();
	await verschieben.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(verschieben).toBeHidden();
	expect(fehler).toEqual([]);
});
