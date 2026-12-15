import { randomUUID } from 'node:crypto';
import { expect, test, type Locator, type Page, type Request } from '@playwright/test';
import { MELDUNG } from '../../src/lib/fantasy/aufstellung.ts';
import { formatiereBriefCode } from '../../src/lib/server/login/codes.ts';
import { BEISPIEL_SAISON, spieltBeispielSaisonMit } from './hilfen/fantasy.ts';
import { startetVomSymbol } from './hilfen/geraet.ts';
import {
	bestaetigeVerwaltungDirekt,
	legeKontoMitBriefCodeAn,
	legeRollenkontoMitBriefCodeAn,
	schliesseLoginHilfen
} from './hilfen/login.ts';
import { pruefeBildschirm, sammleKonsolenfehler, wartetAufVorladen } from './hilfen/seite.ts';

// TCO Fantasy (#107): Bereich, Einstieg und Beispiel-Saison. Jeder E2E-Lauf spielt die
// Beispiel-Saison ein (playwright.config.ts, FANTASY an): eine Kopie der Beispieldaten 2026 als
// nächste Saison (2027), Runde 1 und 2 vorbei, Runde 3 offen (Stichtag in vier Tagen), sechs erfundene
// Mitspielende. Die Projekte teilen sich diese Saison und legen eigene Teilnahmen an: Kein Test
// zählt Mitspielende oder Ränge genau. Zustände, die die Beispiel-Saison nicht hat (Runde 1,
// «Spiel fehlt», Saison vorbei), entstehen aus der echten Antwort des Servers, abgeändert mit
// `page.route`. Die Anmeldung geht per Brief-Code (kein Mail-Code, Budget pro IP).
// Läuft auf iPhone und PC (Rahmen «Fantasy» ist für beide gezeichnet); die Tastatur nur am PC.

test.afterAll(async () => {
	await schliesseLoginHilfen();
});

const SAISON = BEISPIEL_SAISON;
const MITSPIELENDE = [
	'Erika Beispiel',
	'Kurt Erfunden',
	'Hanna Muster',
	'Nora Entwurf',
	'Ben Skizze',
	'Lia Vorschau'
];

const RESULTAT_TIPP = 'Tippe auf ein Team: wer gezählt hat und woher die Punkte kommen.';

type Konto = Awaited<ReturnType<typeof legeKontoMitBriefCodeAn>>;

async function meldeAn(page: Page, isMobile: boolean, konto: Konto) {
	if (isMobile) await startetVomSymbol(page);
	await page.goto('/login');
	await page.getByLabel('Code aus dem Brief').fill(formatiereBriefCode(konto.code));
	await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${konto.vorname}` })).toBeVisible();
	await wartetAufVorladen(page);
}

/** Ein Konto mit eindeutigem Nachnamen: Die eigene Zeile der Rangliste ist so zu finden. */
async function neuesKonto(vorname: string) {
	const nachname = `Probe${randomUUID().slice(0, 8)}`;
	return { ...(await legeKontoMitBriefCodeAn(vorname, nachname)), nachname };
}

const hauptnavigation = (page: Page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const fantasyReiter = (page: Page) => page.getByRole('navigation', { name: 'TCO Fantasy' });
// Die Reiter trennen lange Wörter mit weichen Trennstrichen («Auf&shy;stel&shy;lung»).
const reiterName = (text: string) => new RegExp(`^${[...text].join('­?')}$`);
const reiter = (page: Page, text: string) =>
	fantasyReiter(page).getByRole('link', { name: reiterName(text) });
const fantasyHinweis = (page: Page) =>
	page.locator('.hinweis').filter({ hasText: 'Neu: TCO Fantasy.' });
const teamsKarte = (page: Page) => page.getByRole('region', { name: /^\d+ Teams? spiel(t|en)$/ });

/** Ändert die echte Antwort einer Lese-Schnittstelle (nur GET) mit `aendere`. */
async function aendereAntwort(
	page: Page,
	muster: string,
	aendere: (daten: Record<string, unknown>) => Record<string, unknown>
) {
	await page.route(muster, async (route) => {
		if (route.request().method() !== 'GET') return route.fallback();
		const echt = await route.fetch();
		await route.fulfill({ response: echt, json: aendere(await echt.json()) });
	});
}

/** Wählt im Blatt Prio 1 und 2 (zwei verschiedene Spieler) und übernimmt. */
async function besetzeTeam(page: Page, zeile: Locator, captain: boolean) {
	await zeile.click();
	const blatt = page.getByRole('dialog');
	await expect(blatt).toBeVisible();
	await blatt
		.getByRole('button', { name: /^Prio 1: / })
		.first()
		.click();
	await blatt
		.getByRole('button', { name: /^Prio 2: / })
		.nth(1)
		.click();
	await expect(blatt.getByRole('button', { name: /^Prio 1: / }).first()).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	if (captain) await blatt.getByRole('checkbox', { name: /^Captain/ }).check();
	await blatt.getByRole('button', { name: 'Übernehmen', exact: true }).click();
	await expect(blatt).toBeHidden();
}

/**
 * Besetzt Teams ohne Wahl, bis die Aufstellung voll ist: Die übernommene Aufstellung einer
 * Vorrunde fehlt bei Teams, die in der offenen Runde nicht mehr spielen.
 */
async function fuelleAuf(page: Page) {
	const karte = teamsKarte(page);
	const zeilen = karte.getByRole('button');
	const anzahl = await zeilen.count();
	const voll = karte.getByText(`${Math.min(6, anzahl)} von ${Math.min(6, anzahl)}`, {
		exact: true
	});
	for (let i = 0; i < anzahl && (await voll.count()) === 0; i++) {
		if ((await zeilen.nth(i).textContent())?.includes('nicht gewählt')) {
			await besetzeTeam(page, zeilen.nth(i), false);
		}
	}
	await expect(voll).toBeVisible();
}

test('#107: Mitglied steigt über die Interclub-Seite ein, stellt Runde 3 auf und speichert', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Vreni');
	await meldeAn(page, isMobile, konto);

	await hauptnavigation(page).getByRole('link', { name: 'IC', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Interclub ${SAISON}` })).toBeVisible();
	await expect(fantasyHinweis(page)).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-einstieg-interclub');
	await fantasyHinweis(page).getByRole('link', { name: 'Ansehen' }).click();

	await expect(page).toHaveURL(/\/fantasy\/mitmachen$/);
	await expect(
		page.getByRole('heading', { level: 1, name: `TCO Fantasy ${SAISON}` })
	).toBeVisible();
	await expect(
		page.getByText('Dein Name steht in der Rangliste, die alle Mitglieder sehen.')
	).toBeVisible();
	await expect(
		page.getByText('6 Teams, je 2 Spieler · ein Captain zählt doppelt · ändern bis zum Stichtag', {
			exact: true
		})
	).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-mitmachen');
	await page.getByRole('button', { name: 'Mitmachen', exact: true }).click();

	await expect(page).toHaveURL(/\/fantasy$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Aufstellung' })).toBeVisible();
	await expect(
		page.getByText(/^Runde 3 · ändern bis \p{L}{2} \d{2}\.\d{2}\., 24 Uhr$/u)
	).toBeVisible();
	await expect(reiter(page, 'Aufstellung')).toHaveAttribute('aria-current', 'page');
	const karte = teamsKarte(page);
	const zeilen = karte.getByRole('button');
	const teams = await zeilen.count();
	const zuWaehlen = Math.min(6, teams);
	await expect(karte.getByText(`0 von ${zuWaehlen}`, { exact: true })).toBeVisible();

	await zeilen.first().click();
	await expect(page.getByRole('dialog')).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-blatt');
	await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	for (let i = 0; i < zuWaehlen; i++) {
		await besetzeTeam(page, zeilen.nth(i), i === 0);
		await expect(karte.getByText(`${i + 1} von ${zuWaehlen}`, { exact: true })).toBeVisible();
	}
	await pruefeBildschirm(page, info, 'fantasy-aufstellung-gewaehlt');

	// Ungespeichert einen Link nehmen: Die App fragt nach.
	await reiter(page, 'Rangliste').click();
	const rueckfrage = page.getByRole('dialog', { name: 'Nicht gespeichert – trotzdem verlassen?' });
	await expect(rueckfrage).toBeVisible();
	await rueckfrage.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(rueckfrage).toBeHidden();
	await expect(page).toHaveURL(/\/fantasy$/);

	// Ein Spieler passt nicht mehr (z. B. inzwischen in einem anderen Team): Meldung in der Karte.
	await page.route('**/api/fantasy/aufstellung', (route) =>
		route.request().method() === 'POST'
			? route.fulfill({ status: 409, json: { fehler: 'passt-nicht' } })
			: route.fallback()
	);
	await page.getByRole('button', { name: 'Aufstellung speichern' }).click();
	await expect(karte.getByRole('alert')).toHaveText(MELDUNG.passtNicht);
	await page.unroute('**/api/fantasy/aufstellung');

	await page.getByRole('button', { name: 'Aufstellung speichern' }).click();
	await expect(karte.getByText('gespeichert', { exact: true })).toBeVisible();
	await expect(karte.getByRole('alert')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Aufstellung speichern' })).toHaveCount(0);
	await pruefeBildschirm(page, info, 'fantasy-aufstellung-gespeichert');
	await page.reload();
	await expect(teamsKarte(page).getByText('gespeichert', { exact: true })).toBeVisible();
	await expect(
		teamsKarte(page).getByText('Ändern bis zum Stichtag: Tippe auf ein Team.')
	).toBeVisible();
	expect(fehler).toEqual([]);
});

test('#107: Nach dem Stichtag ist die Aufstellung fest; der Stichtag läuft beim Speichern ab', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Walo');
	await spieltBeispielSaisonMit(konto.mitgliedId);
	const name = `${konto.vorname} ${konto.nachname}`;
	await meldeAn(page, isMobile, konto);

	// Für Runde 3 ist nichts eigenes gespeichert: Die Startseite zeigt die Kachel.
	const kachel = page.getByRole('link', { name: /^TCO Fantasy/ });
	await expect(kachel).toContainText('Runde 3: noch nicht angepasst, sonst gilt Runde 1');
	await kachel.click();
	await expect(page).toHaveURL(/\/fantasy$/);
	await expect(
		page.getByText('Trägst du nichts ein, gilt deine Aufstellung aus Runde 1.', { exact: false })
	).toBeVisible();

	await reiter(page, 'Rangliste').click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	await page.getByRole('button', { name: 'Vorherige Runde' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 1' })).toBeVisible();
	await page.getByRole('link', { name, exact: true }).click();

	// Eigene Aufstellung der Runde 1: fest, mit Punkten, ohne Prio-Tasten; zurück zur Aufstellung.
	await expect(page.getByRole('heading', { level: 1, name: 'Aufstellung' })).toBeVisible();
	await expect(page.getByText(/^Runde 1 · fest seit /)).toBeVisible();
	const plaetze = page.getByRole('region', { name: 'Deine Plätze' });
	await expect(plaetze.getByText('fest', { exact: true })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Punktestand' })).toBeVisible();
	await expect(plaetze.getByText(RESULTAT_TIPP, { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: /^Prio/ })).toHaveCount(0);
	await expect(page.getByRole('link', { name: '‹ Aufstellung', exact: true })).toHaveAttribute(
		'href',
		'/fantasy'
	);
	// Der Reiter folgt dem Zurück-Link: die eigene Aufstellung steht unter «Aufstellung».
	await expect(reiter(page, 'Aufstellung')).toHaveAttribute('aria-current', 'page');
	await expect(reiter(page, 'Rangliste')).not.toHaveAttribute('aria-current', 'page');
	await pruefeBildschirm(page, info, 'fantasy-eigene-runde');

	// «Spiel fehlt»: Die Beispiel-Saison hat alle Berichte, darum die Antwort abgeändert.
	await aendereAntwort(page, '**/api/fantasy/aufstellung/*/*', (a) => {
		const [erster, ...rest] = a.plaetze as Record<string, unknown>[];
		return { ...a, plaetze: [{ ...erster, spielFehlt: true }, ...rest] };
	});
	await page.reload();
	await expect(plaetze.getByText('Spiel fehlt', { exact: true })).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-spiel-fehlt');
	await page.unroute('**/api/fantasy/aufstellung/*/*');

	// Fremde Aufstellung: Name als Titel, zurück zur Rangliste.
	await reiter(page, 'Rangliste').click();
	await page.getByRole('button', { name: 'Vorherige Runde' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 1' })).toBeVisible();
	await page.getByRole('link', { name: 'Nora Entwurf', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Nora Entwurf' })).toBeVisible();
	const fremd = page.getByRole('region', { name: 'Aufstellung Runde 1' });
	await expect(fremd.getByText('fest', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: '‹ Rangliste', exact: true })).toHaveAttribute(
		'href',
		'/fantasy/rangliste'
	);
	await expect(reiter(page, 'Rangliste')).toHaveAttribute('aria-current', 'page');
	await expect(reiter(page, 'Aufstellung')).not.toHaveAttribute('aria-current', 'page');
	await pruefeBildschirm(page, info, 'fantasy-fremde-aufstellung');

	// Der Stichtag läuft ab, während die Aufstellung offen ist (Review Focus 2): Meldung in der
	// Karte, die Seite lädt neu, die Änderung verfällt. Der Server hat Runde 3 noch offen; er
	// lädt darum dieselbe Runde, nur ohne die Änderung.
	await reiter(page, 'Aufstellung').click();
	const karte = teamsKarte(page);
	const zeilen = karte.getByRole('button');
	await expect(zeilen.first()).toBeVisible();
	const vorher = await zeilen.allTextContents();
	const captainVorher = vorher.findIndex((t) => t.includes('Captain'));
	const ziel = vorher.findIndex((t) => !t.includes('Captain') && !t.includes('nicht gewählt'));
	expect(ziel).toBeGreaterThanOrEqual(0);
	await zeilen.nth(ziel).click();
	const blatt = page.getByRole('dialog');
	await blatt.getByRole('checkbox', { name: /^Captain/ }).check();
	await blatt.getByRole('button', { name: 'Übernehmen', exact: true }).click();
	await expect(zeilen.nth(ziel)).toContainText('Captain');
	await fuelleAuf(page);
	await page.route('**/api/fantasy/aufstellung', (route) =>
		route.request().method() === 'POST'
			? route.fulfill({ status: 409, json: { fehler: 'frist-abgelaufen' } })
			: route.fallback()
	);
	const neuGeladen = page.waitForRequest(
		(r: Request) => new URL(r.url()).pathname === '/api/fantasy' && r.method() === 'GET'
	);
	await page.getByRole('button', { name: 'Aufstellung speichern' }).click();
	await expect(karte.getByRole('alert')).toHaveText(MELDUNG.fristAbgelaufen(3));
	await neuGeladen;
	await expect(zeilen.nth(ziel)).not.toContainText('Captain');
	if (captainVorher >= 0) await expect(zeilen.nth(captainVorher)).toContainText('Captain');
	await expect(karte.getByRole('alert')).toHaveText(MELDUNG.fristAbgelaufen(3));
	await pruefeBildschirm(page, info, 'fantasy-frist-abgelaufen');
	await page.unroute('**/api/fantasy/aufstellung');

	// Saison vorbei (keine offene Runde): Gesamt und je Runde die eigene Aufstellung.
	await aendereAntwort(page, '**/api/fantasy', (f) => ({ ...f, runde: null }));
	await page.reload();
	await expect(page.getByText(`Saison ${SAISON} vorbei`, { exact: true })).toBeVisible();
	const gesamt = page.getByRole('region', { name: 'Gesamt' });
	await expect(gesamt.getByRole('link', { name: /^Deine Aufstellung in Runde 1/ })).toBeVisible();
	await expect(gesamt.getByRole('link', { name: /^Deine Aufstellung in Runde 2/ })).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-saison-vorbei');
	expect(fehler).toEqual([]);
});

test('#111: Resultat einer Runde: Tabelle nach Punkten, aufgeklappt die Rechnung', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Marta');
	const teilnahme = await spieltBeispielSaisonMit(konto.mitgliedId);
	await meldeAn(page, isMobile, konto);
	await page.goto(`/fantasy/aufstellung/${teilnahme}/1`);

	const plaetze = page.getByRole('region', { name: 'Deine Plätze' });
	await expect(plaetze.getByText(RESULTAT_TIPP, { exact: true })).toBeVisible();
	// Die Kopfzeile ist für Screenreader verborgen (jede Zahl trägt ihren Vorlesetext).
	const kopf = plaetze.locator('.resultat-kopf');
	for (const spalte of ['Team', 'Einzel', 'Doppel', 'Total']) {
		await expect(kopf.getByText(spalte, { exact: true })).toBeVisible();
	}
	// Sortiert nach Total, das beste zuoberst (Total hat keine Rolle, darum die Klasse).
	const totals = (await plaetze.locator('.resultat-total').allTextContents()).map((t) =>
		Number(t.replace(/[^\d.]/g, ''))
	);
	expect(totals.length).toBeGreaterThan(1);
	expect(totals).toEqual([...totals].sort((a, b) => b - a));

	const teams = plaetze.getByRole('group');
	const titel = teams.first().locator('summary');
	await expect(titel).toHaveAccessibleName(/Einzel.*Doppel.*Total/);
	await pruefeBildschirm(page, info, 'fantasy-resultat-zu');

	await titel.click();
	await expect(teams.first()).toHaveAttribute('open', '');
	await expect(
		teams
			.first()
			.getByText(/^\d+ Games · \d+ (Satz|Sätze) · (Sieg|ohne Sieg) = \d+$|^w\.o\.: [05] Punkte$/)
			.first()
	).toBeVisible();
	await expect(
		teams
			.first()
			.getByText(/× [\d.]+( · halb)? = \d+\.\d$/)
			.first()
	).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-resultat-auf');

	// Grosse Schrift (App-Rahmen schmaler als 22rem): Team oben, Einzel, Doppel und Total darunter
	// je auf einer Zeile; keine Zeile ragt aus der Karte, der Vorlesename bleibt gleich.
	const fenster = page.viewportSize()!;
	await page.setViewportSize({ width: 390, height: 800 });
	await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
	await expect(titel).toBeVisible();
	// Jedes Wort genau einmal (der Pfeil der Klappe kommt aus `::after` mit).
	await expect(titel).toHaveAccessibleName(
		/^(?:(?!Einzel|Doppel|Total).)+ Einzel \S+ Doppel \S+ Total \S+(?: ›)?$/
	);
	expect(await plaetze.evaluate((k) => k.scrollWidth <= k.clientWidth)).toBe(true);
	// Das Total (keine Rolle, darum die Klasse) endet innerhalb der Karte.
	const totalRand = (await titel.locator('.resultat-total').boundingBox())!;
	const kartenRand = (await plaetze.boundingBox())!;
	expect(totalRand.x + totalRand.width).toBeLessThanOrEqual(kartenRand.x + kartenRand.width);
	await pruefeBildschirm(page, info, 'fantasy-resultat-gross');
	await page.evaluate(() => (document.documentElement.style.fontSize = ''));
	await page.setViewportSize(fenster);

	// Spielfrei: Die Beispiel-Saison hat für jedes Team ein Spiel, darum die Antwort abgeändert
	// (der letzte Platz, damit die Reihenfolge nach Punkten bleibt).
	let spielfrei = '';
	await aendereAntwort(page, '**/api/fantasy/aufstellung/*/*', (a) => {
		const alle = a.plaetze as Record<string, unknown>[];
		const letzter = alle[alle.length - 1];
		spielfrei = String(letzter.teamName);
		return {
			...a,
			plaetze: [
				...alle.slice(0, -1),
				{
					...letzter,
					einzel: null,
					doppel: null,
					einzelSpalte: null,
					doppelSpalte: null,
					punkte: 0,
					spiel: null,
					spielFehlt: false,
					rechnung: { einzel: [], doppel: [] }
				}
			]
		};
	});
	await page.reload();
	await teams.last().locator('summary').click();
	await expect(
		teams.last().getByText(`${spielfrei} ist in Runde 1 spielfrei.`, { exact: true })
	).toBeVisible();
	await expect(teams.last().getByText('Team ohne Spiel: 0 Punkte', { exact: true })).toBeVisible();
	await page.unroute('**/api/fantasy/aufstellung/*/*');

	// Team spielte, beide Prios nicht eingesetzt: Die Zeile mit dem langen Gegner bricht auf dem
	// schmalen iPhone (375 px) um, statt über den Kartenrand zu laufen.
	await aendereAntwort(page, '**/api/fantasy/aufstellung/*/*', (a) => {
		const alle = a.plaetze as Record<string, unknown>[];
		const letzter = alle[alle.length - 1];
		return {
			...a,
			plaetze: [
				...alle.slice(0, -1),
				{
					...letzter,
					einzel: null,
					doppel: null,
					einzelSpalte: null,
					doppelSpalte: null,
					punkte: 0,
					spiel: { ...(letzter.spiel as object), gegner: 'Tennishalle Grenchen AG 2' },
					spielFehlt: false,
					rechnung: { einzel: [], doppel: [] }
				}
			]
		};
	});
	await page.setViewportSize({ width: 375, height: 800 });
	await page.reload();
	await teams.last().locator('summary').click();
	await expect(teams.last()).toHaveAttribute('open', '');
	const gegnerZeile = teams.last().getByText(/^Team spielte: .+ gegen Tennishalle Grenchen AG 2$/);
	await expect(gegnerZeile).toBeVisible();
	// Die Zeile endet innerhalb der Karte (der Aufklappbereich wächst sonst mit ihr mit).
	const zeileRand = (await gegnerZeile.boundingBox())!;
	const karteRand = (await plaetze.boundingBox())!;
	expect(zeileRand.x + zeileRand.width).toBeLessThanOrEqual(karteRand.x + karteRand.width);
	expect(await plaetze.evaluate((k) => k.scrollWidth <= k.clientWidth)).toBe(true);
	await page.unroute('**/api/fantasy/aufstellung/*/*');
	await page.setViewportSize(fenster);

	// Spiel fehlt und noch nichts gezählt: aufgeklappt steht, warum nichts da ist.
	await aendereAntwort(page, '**/api/fantasy/aufstellung/*/*', (a) => {
		const [erster, ...rest] = a.plaetze as Record<string, unknown>[];
		return {
			...a,
			plaetze: [
				{
					...erster,
					spielFehlt: true,
					einzel: null,
					doppel: null,
					einzelSpalte: null,
					doppelSpalte: null,
					punkte: 0,
					rechnung: { einzel: [], doppel: [] }
				},
				...rest
			]
		};
	});
	await page.reload();
	await expect(teams.first().getByText('Spiel fehlt', { exact: true })).toBeVisible();
	await teams.first().locator('summary').click();
	await expect(
		teams.first().getByText('Der Spielbericht fehlt noch.', { exact: true })
	).toBeVisible();
	await page.unroute('**/api/fantasy/aufstellung/*/*');

	// Fremde Aufstellung: dieselbe Tabelle.
	await page.goto('/fantasy/rangliste');
	await page.getByRole('button', { name: 'Vorherige Runde' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 1' })).toBeVisible();
	await page.getByRole('link', { name: 'Nora Entwurf', exact: true }).click();
	await expect(
		page
			.getByRole('region', { name: 'Aufstellung Runde 1' })
			.getByText(RESULTAT_TIPP, { exact: true })
	).toBeVisible();

	// Runde 2 hat keine eigene Aufstellung: Die aus Runde 1 gilt weiter.
	await page.goto(`/fantasy/aufstellung/${teilnahme}/2`);
	await expect(
		page.getByText('Runde 2 · Aufstellung aus Runde 1 übernommen', { exact: true })
	).toBeVisible();
	expect(fehler).toEqual([]);
});

test('#118: Eigene Runde ohne Aufstellung bleibt bei den eigenen Reitern', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Gion');
	// Später Einstieg: erst ab Runde 2 dabei, für Runde 1 keine Aufstellung.
	const teilnahme = await spieltBeispielSaisonMit(konto.mitgliedId, 2);
	await meldeAn(page, isMobile, konto);
	await page.goto(`/fantasy/aufstellung/${teilnahme}/1`);

	await expect(page.getByRole('heading', { level: 1, name: 'Aufstellung' })).toBeVisible();
	await expect(
		page.getByText('Für Runde 1 hast du keine Aufstellung.', { exact: true })
	).toBeVisible();
	await expect(page.getByRole('link', { name: '‹ Aufstellung', exact: true })).toHaveAttribute(
		'href',
		'/fantasy'
	);
	await expect(reiter(page, 'Aufstellung')).toHaveAttribute('aria-current', 'page');
	await expect(reiter(page, 'Rangliste')).not.toHaveAttribute('aria-current', 'page');
	expect(fehler).toEqual([]);
});

test('#107: Runde 1 ohne Schnitt und ohne Vorrunde; wenige Teams', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Rahel');
	await spieltBeispielSaisonMit(konto.mitgliedId);
	// Die Beispiel-Saison hat Runde 3 offen: die Antwort als Runde 1 ohne Aufstellung.
	await aendereAntwort(page, '**/api/fantasy', (f) => ({
		...f,
		runde: { ...(f.runde as object), nummer: 1 },
		aufstellung: null
	}));
	await meldeAn(page, isMobile, konto);
	await page.goto('/fantasy');
	await expect(page.getByText(/^Runde 1 · ändern bis /)).toBeVisible();
	await expect(page.getByText(/Trägst du nichts ein/)).toHaveCount(0);
	await expect(page.getByRole('region', { name: /^Runde \d$/ })).toHaveCount(0);
	await teamsKarte(page).getByRole('button').first().click();
	const blatt = page.getByRole('dialog');
	await expect(
		blatt.getByText('Prio 1 spielt, Prio 2 springt ein.', { exact: true })
	).toBeVisible();
	await expect(blatt.getByText(/^Ø /)).toHaveCount(0);
	await pruefeBildschirm(page, info, 'fantasy-runde-1-blatt');
	await page.keyboard.press('Escape');
	await expect(blatt).toBeHidden();

	// Spielen weniger als 6 Teams, wählt man alle: die Antwort mit nur vier Teams.
	await page.unroute('**/api/fantasy');
	await aendereAntwort(page, '**/api/fantasy', (f) => ({
		...f,
		teams: (f.teams as unknown[]).slice(0, 4),
		aufstellung: null
	}));
	await page.reload();
	const karte = teamsKarte(page);
	await expect(karte.getByRole('heading', { name: '4 Teams spielen' })).toBeVisible();
	await expect(karte.getByText('0 von 4', { exact: true })).toBeVisible();
	await expect(
		karte.getByText('In Runde 3 spielen nur noch 4 Teams. Du wählst alle 4, also 8 Spieler.')
	).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-wenige-teams');
	expect(fehler).toEqual([]);
});

test('#107: Rangliste blättert, Spieler zeigt die Auszeichnungen, «Zurück zu MyTCO» führt zur Startseite', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Silvan');
	await meldeAn(page, isMobile, konto);

	await page.goto('/fantasy/rangliste');
	await expect(reiter(page, 'Rangliste')).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	await page.getByRole('button', { name: 'Vorherige Runde' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 1' })).toBeVisible();
	// Am Anfang ist «‹» unsichtbar und nicht erreichbar.
	await expect(page.getByRole('button', { name: 'Vorherige Runde' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Gesamt', exact: true }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Gesamt nach 2 Runden' })).toBeVisible();
	for (const name of MITSPIELENDE) {
		await expect(page.getByRole('link', { name, exact: true }).first()).toBeVisible();
	}
	await pruefeBildschirm(page, info, 'fantasy-rangliste-gesamt');

	// Vom Profil und von der Endrangliste her beginnt die Rangliste beim Gesamt.
	await page.goto('/fantasy/rangliste?wahl=gesamt');
	await expect(page.getByRole('button', { name: 'Gesamt', exact: true })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(page.getByRole('heading', { level: 2, name: 'Gesamt nach 2 Runden' })).toBeVisible();

	await reiter(page, 'Spieler').click();
	await expect(page.getByRole('heading', { level: 1, name: 'Spieler' })).toBeVisible();
	await expect(page.getByText(/^Spiel(er|erin) der Runde$/).first()).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-spieler');

	await reiter(page, 'Regeln').click();
	await expect(page.getByRole('heading', { level: 1, name: 'Regeln' })).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-regeln');

	await page.getByRole('link', { name: 'Zurück zu MyTCO' }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${konto.vorname}` })).toBeVisible();
	await expect(hauptnavigation(page)).toBeVisible();
	expect(fehler).toEqual([]);
});

/**
 * Ein Wisch auf der Wischfläche, waagrecht von `vonX` nach `bisX` (Finger, sonst `art`). Danach ein
 * Bild abwarten: Ein Wechsel ist dann sichtbar, «nichts geändert» ist also wirklich nichts. Gleitet
 * der Inhalt (#112), auch das Ende der Bewegung: Solange fängt sie Tipps ab.
 */
async function wische(page: Page, vonX: number, bisX: number, art = 'touch') {
	const flaeche = page.locator('.wischflaeche'); // Klasse: Die Wischfläche hat weder Rolle noch Beschriftung
	const zeiger = { pointerType: art, isPrimary: true, pointerId: 1, clientY: 400 };
	await flaeche.dispatchEvent('pointerdown', { ...zeiger, clientX: vonX });
	await flaeche.dispatchEvent('pointermove', { ...zeiger, clientX: (vonX + bisX) / 2 });
	await flaeche.dispatchEvent('pointerup', { ...zeiger, clientX: bisX });
	await page.evaluate(() => new Promise((fertig) => requestAnimationFrame(fertig)));
	await geglitten(page);
}

/** Wartet, bis die Wischfläche nicht mehr gleitet (#112): Solange fängt die Bewegung Tipps ab. */
async function geglitten(page: Page) {
	await expect
		.poll(() => page.evaluate(() => document.documentElement.dataset.blaettern ?? null))
		.toBeNull();
}

test('#111: Spieler: Wischen blättert die Runde, das Team bleibt offen, die Stelle bleibt', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Dario');
	await meldeAn(page, isMobile, konto);

	await page.goto('/fantasy/spieler');
	await expect(reiter(page, 'Spieler')).toHaveAttribute('aria-current', 'page');
	const runde = (n: number) => page.getByRole('button', { name: `Runde ${n}`, exact: true });
	await expect(runde(2)).toHaveAttribute('aria-pressed', 'true');

	// Das zweite Team öffnen, über seine Titelzeile.
	const titelzeilen = page.getByRole('group').locator('summary');
	const name = (await titelzeilen.nth(1).textContent())!.trim();
	const genau = new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
	const titel = page.locator('summary').filter({ hasText: genau });
	const team = page.getByRole('group').filter({ has: titel });
	await titel.click();
	await expect(team).toHaveAttribute('open', '');
	const hoehe = (await titel.boundingBox())!.y;

	// Mit der Maus wird nicht gewischt; am Rand beginnt die Zurück-Geste des Browsers: kein Wisch.
	await wische(page, 120, 260, 'mouse');
	await expect(runde(2)).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: 'Nächste Runde' })).toHaveCount(0);
	await wische(page, 10, 150);
	await expect(runde(2)).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: 'Nächste Runde' })).toHaveCount(0);

	await wische(page, 120, 260);
	await expect(runde(1)).toHaveAttribute('aria-pressed', 'true');
	await expect(team).toHaveAttribute('open', '');
	await expect
		.poll(async () => Math.abs((await titel.boundingBox())!.y - hoehe))
		.toBeLessThanOrEqual(2);

	// In der ersten Runde tut ein Wisch nach rechts nichts.
	await wische(page, 120, 260);
	await expect(runde(1)).toHaveAttribute('aria-pressed', 'true');

	await wische(page, 260, 120);
	await expect(runde(2)).toHaveAttribute('aria-pressed', 'true');
	await expect(team).toHaveAttribute('open', '');

	await reiter(page, 'Rangliste').click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	await wische(page, 120, 260);
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 1' })).toBeVisible();
	expect(fehler).toEqual([]);
});

test('#111: Aufstellung: Runden wählen, Team bleibt offen und gemerkt', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Ilse');
	await spieltBeispielSaisonMit(konto.mitgliedId);
	const name = `${konto.vorname} ${konto.nachname}`;
	await meldeAn(page, isMobile, konto);

	// Über die Rangliste zur eigenen Aufstellung der Runde 2 (aus Runde 1 übernommen, dieselben Teams).
	await page.goto('/fantasy/rangliste');
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	const runde2 = page.waitForResponse((r) =>
		/^\/api\/fantasy\/aufstellung\/\d+\/2$/.test(new URL(r.url()).pathname)
	);
	await page.getByRole('link', { name, exact: true }).click();
	await expect(page).toHaveURL(/\/fantasy\/aufstellung\/\d+\/2$/);
	// Erst wenn die Aufstellung steht und die Rangliste weg ist (auf langsamen Geräten stehen beide
	// kurz im Dokument), nennt nur noch die Rundenwahl «Runde 2».
	await expect(page.getByText(/^Runde 2 · /)).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toHaveCount(0);
	const rundeText = (n: number) => page.getByText(`Runde ${n}`, { exact: true });
	await expect(rundeText(2)).toBeVisible();
	await expect(page.getByRole('button', { name: 'Vorherige Runde' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Nächste Runde' })).toHaveCount(0);
	await pruefeBildschirm(page, info, 'fantasy-aufstellung-runden');

	// Das zweite Team öffnen, über seine Titelzeile (Team-Name aus der Antwort des Servers).
	const plaetze = (await (await runde2).json()).plaetze as { teamId: number; liga: string }[];
	const zweites = plaetze[1];
	const genau = new RegExp('^' + zweites.liga.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s');
	const titel = page.locator('summary').filter({ hasText: genau });
	const team = page.getByRole('group').filter({ has: titel });
	// Die Teams stehen je Runde nach Punkten, das Team rückt also; damit die Seite es an derselben
	// Höhe halten kann, muss sie rollen können (am PC passt sie sonst ganz ins Fenster).
	if (!isMobile) await page.setViewportSize({ width: page.viewportSize()!.width, height: 600 });
	await titel.click();
	await expect(team).toHaveAttribute('open', '');
	let hoehe = (await titel.boundingBox())!.y;

	await wische(page, 120, 260);
	await expect(page).toHaveURL(/\/fantasy\/aufstellung\/\d+\/1$/);
	await expect(page.getByText(/^Runde 1 · /)).toBeVisible();
	await expect(rundeText(1)).toBeVisible();
	await expect(team).toHaveAttribute('open', '');
	await expect
		.poll(async () => Math.abs((await titel.boundingBox())!.y - hoehe))
		.toBeLessThanOrEqual(2);

	// «Nächste Runde», die Antwort kommt verzögert: Bis sie da ist, bleibt Runde 1; danach steht das
	// Team an derselben Höhe.
	let freigeben = () => {};
	const freigegeben = new Promise<void>((weiter) => (freigeben = weiter));
	await page.route('**/api/fantasy/aufstellung/*/2', async (route) => {
		await freigegeben;
		await route.fallback();
	});
	const naechste = page.getByRole('button', { name: 'Nächste Runde' });
	// Auf der Aufstellung gleitet die Fläche erst, wenn die Runde geladen ist: nach dem Wisch.
	await geglitten(page);
	await naechste.scrollIntoViewIfNeeded();
	hoehe = (await titel.boundingBox())!.y;
	await naechste.click();
	await expect(rundeText(1)).toBeVisible();
	await expect(page).toHaveURL(/\/fantasy\/aufstellung\/\d+\/1$/);
	// Gleiten erst, wenn die neue Runde da ist (#112): Bis dahin steht die Seite nicht still.
	expect(await page.evaluate(() => document.documentElement.dataset.blaettern ?? null)).toBeNull();
	freigeben();
	await expect(page).toHaveURL(/\/fantasy\/aufstellung\/\d+\/2$/);
	await expect(page.getByText(/^Runde 2 · /)).toBeVisible();
	await expect(team).toHaveAttribute('open', '');
	await expect
		.poll(async () => Math.abs((await titel.boundingBox())!.y - hoehe))
		.toBeLessThanOrEqual(2);
	await page.unroute('**/api/fantasy/aufstellung/*/2');

	// Fehlt das Team in Runde 1, bleibt die Rundenwahl sichtbar; zurück in Runde 2 ist es wieder offen.
	await aendereAntwort(page, '**/api/fantasy/aufstellung/*/1', (a) => ({
		...a,
		plaetze: (a.plaetze as { teamId: number }[]).filter((p) => p.teamId !== zweites.teamId)
	}));
	await wische(page, 120, 260);
	await expect(page.getByText(/^Runde 1 · /)).toBeVisible();
	await expect(titel).toHaveCount(0);
	await expect(rundeText(1)).toBeInViewport();
	await wische(page, 260, 120);
	await expect(page.getByText(/^Runde 2 · /)).toBeVisible();
	await expect(team).toHaveAttribute('open', '');
	await page.unroute('**/api/fantasy/aufstellung/*/1');

	// Das Blättern hinterlässt keine Einträge im Verlauf; zurück auf der Seite steht die zuletzt
	// gezeigte Runde.
	await wische(page, 120, 260);
	await expect(page).toHaveURL(/\/fantasy\/aufstellung\/\d+\/1$/);
	await page.goBack();
	await expect(page).toHaveURL(/\/fantasy\/rangliste$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Rangliste' })).toBeVisible();
	await page.goForward();
	await expect(page).toHaveURL(/\/fantasy\/aufstellung\/\d+\/1$/);
	await expect(page.getByText(/^Runde 1 · /)).toBeVisible();

	// Wer die Seite verlässt, während eine Runde lädt, bleibt dort: Die späte Antwort ändert die
	// Adresse nicht mehr.
	let weiter = () => {};
	const spaeter = new Promise<void>((los) => (weiter = los));
	await page.route('**/api/fantasy/aufstellung/*/2', async (route) => {
		await spaeter;
		await route.fallback();
	});
	const spaeteAntwort = page.waitForResponse((r) =>
		/^\/api\/fantasy\/aufstellung\/\d+\/2$/.test(new URL(r.url()).pathname)
	);
	await page.getByRole('button', { name: 'Nächste Runde' }).click();
	await page.getByRole('link', { name: '‹ Aufstellung', exact: true }).click();
	await expect(page).toHaveURL(/\/fantasy$/);
	weiter();
	await (await spaeteAntwort).finished();
	await page.evaluate(() => new Promise((fertig) => requestAnimationFrame(fertig)));
	await expect(page).toHaveURL(/\/fantasy$/);
	await page.unroute('**/api/fantasy/aufstellung/*/2');
	expect(fehler).toEqual([]);
});

test('#111/#112: Regeln: je Thema ein Block, Einleitung zuerst, für Neue in ganzen Sätzen', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	const konto = await neuesKonto('Regula');
	await meldeAn(page, isMobile, konto);
	await page.goto('/fantasy/rangliste');
	await reiter(page, 'Regeln').click();
	await expect(page.getByRole('heading', { level: 1, name: 'Regeln' })).toBeVisible();

	// Die Blöcke in fester Reihenfolge; «Wer zählt» und die Punkte stehen in einem Block.
	const bloecke = page.getByRole('main').getByRole('group');
	await expect(bloecke.locator('summary')).toHaveText([
		'Was ist TCO Fantasy',
		'Aufstellen',
		'Wofür es Punkte gibt und wie viele',
		'Rangliste',
		'Wer sieht was'
	]);
	// Nur die Einleitung ist offen.
	await expect(bloecke.first()).toHaveAttribute('open', '');
	await expect(bloecke.first().getByText(/am Ende der Saison am meisten Punkte/)).toBeVisible();
	for (let i = 1; i < 5; i++) await expect(bloecke.nth(i)).not.toHaveAttribute('open');

	// «Aufstellen»: 6 Spieler aus 6 Teams, je ein Ersatz; die erste Runde braucht eine eigene
	// Aufstellung (ganzer Satz); keine Tabelle.
	const aufstellen = bloecke.nth(1);
	await aufstellen.locator('summary').click();
	await expect(
		aufstellen.getByText(/Die 6 Spieler müssen aus 6 verschiedenen\s+Teams kommen\./)
	).toBeVisible();
	await expect(
		aufstellen.getByText(/Für\s+jeden\s+Spieler\s+wählst\s+du\s+einen\s+Ersatz/)
	).toBeVisible();
	await expect(
		aufstellen.getByText(/Für\s+deine\s+erste\s+Runde\s+musst\s+du\s+selbst/)
	).toBeVisible();
	await expect(aufstellen.getByRole('table')).toHaveCount(0);

	// «Wofür es Punkte gibt und wie viele»: wer zählt, Grundpunkte, Faktoren je Stufe, Beispiel.
	const punkte = bloecke.nth(2);
	await punkte.locator('summary').click();
	for (const titel of ['Welcher Spieler zählt', 'Dafür gibt es Punkte', 'Faktoren']) {
		await expect(punkte.getByRole('heading', { level: 2, name: titel })).toBeVisible();
	}
	await expect(
		punkte.getByRole('row', {
			name: /Prio 1 spielt nur das Einzel.*Einzel von Prio 1, Doppel von Prio 2/
		})
	).toBeVisible();
	await expect(punkte.getByRole('row', { name: /2 Stufen stärker.*× 1\.32/ })).toBeVisible();
	await expect(punkte.getByRole('row', { name: /2 Stufen schwächer.*× 0\.72/ })).toBeVisible();
	await expect(punkte.getByText('12 Games + 2 Sätze + Sieg', { exact: true })).toBeVisible();
	await expect(punkte.getByText('= 12 + 6 + 10 = 28', { exact: true })).toBeVisible();
	await expect(punkte.getByText('28 × 0.85 = 23.8', { exact: true })).toBeVisible();
	await expect(punkte.getByText('28 × 1.32 = 37.0', { exact: true })).toBeVisible();
	// Nichts ragt aus dem Beispiel oder einer Tabelle (eine nowrap-Zeile, die hinausragt, macht
	// scrollWidth grösser als clientWidth).
	const ragtHeraus = () =>
		punkte
			.locator('.regel-beispiel, table')
			.evaluateAll((alle) => alle.filter((e) => e.scrollWidth > e.clientWidth).length);
	expect(await ragtHeraus()).toBe(0);

	// Wer mitspielt, bleibt in der Rangliste: steht bei der Rangliste, nicht bei «Wer sieht was».
	await bloecke.nth(3).locator('summary').click();
	await expect(bloecke.nth(3).getByText(/bis zum Ende der Saison/)).toBeVisible();
	await expect(bloecke.nth(4).getByText(/bis zum Ende der Saison/)).toHaveCount(0);
	await pruefeBildschirm(page, info, 'fantasy-regeln-tabellen');

	// Grosse Schrift (App-Rahmen schmaler als 22rem): Beispielzeilen und Tabellen brechen um.
	await page.setViewportSize({ width: 390, height: 800 });
	await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
	await expect(punkte.getByText('= 12 + 6 + 10 = 28', { exact: true })).toBeVisible();
	expect(await ragtHeraus()).toBe(0);
});

test('#112: Kopfleiste zeigt beim Scrollen den Seitentitel unter «TCO Fantasy» und bleibt gleich hoch', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	const konto = await neuesKonto('Kaspar');
	await meldeAn(page, isMobile, konto);
	await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 });
	await page.goto('/fantasy/regeln');
	await expect(page.getByRole('heading', { level: 1, name: 'Regeln' })).toBeVisible();

	const kopf = page.getByRole('banner');
	// Klasse: Der Titel ist für Screenreader verborgen (das <h1> steht auf der Seite).
	const titel = kopf.locator('.kopf-spiel-titel');
	const spiel = kopf.getByText('Fantasy', { exact: false }).first();
	const scrolle = (nach: 'unten' | 'oben') =>
		page.locator('.rollbereich').evaluate((e, n) => {
			e.scrollTop = n === 'unten' ? e.scrollHeight : 0;
		}, nach);
	const hoehe = (await kopf.boundingBox())!.height;

	await expect(titel).not.toHaveAttribute('data-sichtbar', '');
	// Der Titel wiederholt nicht den Reiter: Auf den Regeln steht der Abschnitt, der oben an der
	// Kopfleiste steht.
	const punkte = page.getByRole('main').getByRole('group').nth(2);
	await punkte.locator('summary').click();
	// Erst ganz aufgeklappt (weiches Aufklappen), sonst reicht die Seite nicht so weit.
	await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
	await page.locator('.rollbereich').evaluate((e, ziel) => {
		const oben = document.querySelectorAll('details')[ziel].getBoundingClientRect().top;
		e.scrollTop += oben - e.getBoundingClientRect().top + 4;
	}, 2);
	await expect(titel).toHaveAttribute('data-sichtbar', '');
	await expect(titel).toHaveText('Wofür es Punkte gibt und wie viele');
	await expect(titel).toHaveAttribute('aria-hidden', 'true');
	// Zurück nach oben: der Abschnitt davor.
	await page.locator('.rollbereich').evaluate((e, ziel) => {
		const oben = document.querySelectorAll('details')[ziel].getBoundingClientRect().top;
		e.scrollTop += oben - e.getBoundingClientRect().top + 4;
	}, 1);
	await expect(titel).toHaveText('Aufstellen');
	// Unter «TCO Fantasy», einzeilig, und die Kopfleiste springt nicht.
	await expect
		.poll(async () => (await titel.boundingBox())!.y > (await spiel.boundingBox())!.y)
		.toBe(true);
	const masse = await titel.evaluate((e) => ({
		hoehe: e.getBoundingClientRect().height,
		zeile: parseFloat(getComputedStyle(e).lineHeight)
	}));
	expect(masse.hoehe).toBeLessThan(masse.zeile * 1.5);
	expect((await kopf.boundingBox())!.height).toBe(hoehe);

	await scrolle('oben');
	await expect(titel).not.toHaveAttribute('data-sichtbar', '');
	expect((await kopf.boundingBox())!.height).toBe(hoehe);
});

test('#112: Kopfleiste sagt, was die Seite zeigt: Runde, Resultate, Rangliste, Punkte', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Titus');
	const teilnahme = await spieltBeispielSaisonMit(konto.mitgliedId);
	await meldeAn(page, isMobile, konto);
	await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 });
	// Klasse: Der Titel ist für Screenreader verborgen (das <h1> steht auf der Seite).
	const titel = page.getByRole('banner').locator('.kopf-spiel-titel');
	const nachUnten = () =>
		page.locator('.rollbereich').evaluate((e) => {
			e.scrollTop = e.scrollHeight;
		});

	await page.goto('/fantasy');
	await expect(page.getByRole('heading', { level: 1, name: 'Aufstellung' })).toBeVisible();
	await nachUnten();
	await expect(titel).toHaveAttribute('data-sichtbar', '');
	await expect(titel).toHaveText(/^Runde 3 · bis .+, 24 Uhr$/);

	await page.goto(`/fantasy/aufstellung/${teilnahme}/1`);
	await expect(page.getByRole('region', { name: 'Deine Plätze' })).toBeVisible();
	await nachUnten();
	await expect(titel).toHaveText('Resultate Runde 1');
	await expect(titel).toHaveAttribute('data-sichtbar', '');
	// Der Titel reicht bis zum rechten Rand der Kopfleiste: kein «…» bei einem kurzen Titel.
	expect(await titel.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);

	await page.goto('/fantasy/rangliste');
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	await nachUnten();
	await expect(titel).toHaveText('Rangliste Runde 2');
	await page.getByRole('button', { name: 'Gesamt', exact: true }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Gesamt nach 2 Runden' })).toBeVisible();
	await geglitten(page);
	await nachUnten();
	await expect(titel).toHaveAttribute('data-sichtbar', '');
	await expect(titel).toHaveText('Rangliste gesamt');

	await page.goto('/fantasy/spieler');
	await expect(page.getByRole('heading', { level: 1, name: 'Spieler' })).toBeVisible();
	await nachUnten();
	await expect(titel).toHaveAttribute('data-sichtbar', '');
	await expect(titel).toHaveText('Punkte Runde 2');
	// Per Tastatur bleibt die Seite unten, der Titel folgt der Rundenwahl ohne erneutes Scrollen
	// (dass ein Wechsel nur des Attributs genügt, belegen die Regeln im Test davor).
	await page.getByRole('button', { name: 'Gesamt', exact: true }).focus();
	await nachUnten();
	await page.keyboard.press('Enter');
	await geglitten(page);
	await expect(titel).toHaveText('Punkte gesamt');
	expect(fehler).toEqual([]);
});

test('#112: Spieler der Runde: Karten untereinander, jede Angabe einzeilig (320 px)', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	const konto = await neuesKonto('Paula');
	await meldeAn(page, isMobile, konto);
	await page.setViewportSize({ width: 320, height: 800 });
	await page.goto('/fantasy/spieler');
	await expect(page.getByRole('heading', { level: 1, name: 'Spieler' })).toBeVisible();

	const karten = page.getByRole('figure');
	await expect(karten.first()).toBeVisible();
	const anzahl = await karten.count();
	for (let i = 0; i < anzahl; i++) {
		const karte = karten.nth(i);
		// Klassen: Titel, Name und «Klassierung · Team» haben weder Rolle noch Beschriftung.
		for (const teil of ['.auszeichnung-titel', '.auszeichnung-name', '.auszeichnung-team']) {
			const zeilen = await karte.locator(teil).evaluate((e) => {
				const hoehe = e.getBoundingClientRect().height;
				return Math.round(hoehe / parseFloat(getComputedStyle(e).lineHeight));
			});
			expect(zeilen, `${teil} in Karte ${i + 1}`).toBe(1);
		}
		await expect(karte.locator('.auszeichnung-team')).toContainText(' · ');
	}
	// Untereinander: Die zweite Karte beginnt unter der ersten.
	if (anzahl > 1) {
		const erste = (await karten.nth(0).boundingBox())!;
		const zweite = (await karten.nth(1).boundingBox())!;
		expect(zweite.y).toBeGreaterThanOrEqual(erste.y + erste.height);
	}
});

/**
 * Zeichnet jeden Aufruf von document.startViewTransition mit der Richtung des Blätterns auf
 * (Attribut data-blaettern). Kennt der Browser keine View Transitions, bleibt die Liste leer.
 */
async function zeichneBlaetternAuf(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const liste: string[] = [];
		Object.assign(window, { __blaettern: liste });
		if (!('startViewTransition' in document)) return;
		const echt = document.startViewTransition.bind(document);
		document.startViewTransition = ((callback: ViewTransitionUpdateCallback) => {
			liste.push(document.documentElement.dataset.blaettern ?? '');
			return echt(callback);
		}) as typeof document.startViewTransition;
	});
}

const geblaettert = (page: Page) =>
	page.evaluate(() => (window as unknown as { __blaettern: string[] }).__blaettern);

test('#112: Blättern gleitet in Blätterrichtung, bei «Bewegung reduzieren» nicht', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	const fehler = sammleKonsolenfehler(page);
	await zeichneBlaetternAuf(page);
	const konto = await neuesKonto('Gion');
	await meldeAn(page, isMobile, konto);
	await page.goto('/fantasy/rangliste');
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	const kennt = await page.evaluate(() => 'startViewTransition' in document);
	const vorher = (await geblaettert(page)).length;

	await page.getByRole('button', { name: 'Vorherige Runde' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 1' })).toBeVisible();
	await wische(page, 260, 120);
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	await page.getByRole('button', { name: 'Gesamt', exact: true }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Gesamt nach 2 Runden' })).toBeVisible();
	const erwartet = kennt ? ['zurueck', 'vor', 'vor'] : [];
	expect((await geblaettert(page)).slice(vorher).filter((r) => r !== '')).toEqual(erwartet);
	// Nach dem Gleiten ist nichts mehr markiert.
	await expect
		.poll(() => page.evaluate(() => document.documentElement.dataset.blaettern ?? null))
		.toBeNull();

	// «Bewegung reduzieren»: Die Runde wechselt sofort, ohne Gleiten.
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const davor = (await geblaettert(page)).length;
	await page.getByRole('button', { name: 'Runde 2', exact: true }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Runde 2' })).toBeVisible();
	expect((await geblaettert(page)).slice(davor)).toEqual([]);
	expect(fehler).toEqual([]);
});

test('#111: Die Reiter bleiben gleich hoch, egal welcher aktiv ist (375 px)', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	const konto = await neuesKonto('Reto');
	await meldeAn(page, isMobile, konto);
	// Schmales iPhone (SE, mini): Ein fetter aktiver Reiter brach hier in «Aufstel-/lung» um.
	await page.setViewportSize({ width: 375, height: 800 });
	const leiste = page.getByRole('navigation', { name: 'TCO Fantasy' });

	await page.goto('/fantasy/rangliste');
	await expect(reiter(page, 'Rangliste')).toHaveAttribute('aria-current', 'page');
	const hoeheRangliste = (await leiste.boundingBox())!.height;

	await reiter(page, 'Aufstellung').click();
	await expect(reiter(page, 'Aufstellung')).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	expect((await leiste.boundingBox())!.height).toBe(hoeheRangliste);
});

test('#107: Tastatur: Reiter per Tab, im Blatt bis «Übernehmen», Esc schliesst', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name !== 'desktop', 'nur PC'); // skip: Safari springt mit Tab keine Links an; Android teilt den Code mit dem PC-Chrome
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Tobias');
	await spieltBeispielSaisonMit(konto.mitgliedId);
	await meldeAn(page, isMobile, konto);
	await page.goto('/fantasy');
	await expect(page.getByRole('heading', { level: 1, name: 'Aufstellung' })).toBeVisible();

	/** Drückt Tab, bis `ziel` den Fokus hat. */
	async function tabBis(ziel: Locator) {
		for (let i = 0; i < 80; i++) {
			await page.keyboard.press('Tab');
			if (await ziel.evaluate((el) => el === document.activeElement)) return;
		}
		throw new Error('Mit Tab nicht erreichbar');
	}

	for (const text of ['Aufstellung', 'Rangliste', 'Spieler', 'Regeln']) {
		await tabBis(reiter(page, text));
	}
	await expect(fantasyReiter(page).locator('[aria-current="page"]')).toHaveCount(1);
	await expect(reiter(page, 'Aufstellung')).toHaveAttribute('aria-current', 'page');

	const zeile = teamsKarte(page).getByRole('button').first();
	await zeile.focus();
	await page.keyboard.press('Enter');
	const blatt = page.getByRole('dialog');
	await expect(blatt).toBeVisible();
	await tabBis(blatt.getByRole('button', { name: 'Übernehmen', exact: true }));
	await page.keyboard.press('Escape');
	await expect(blatt).toBeHidden();
	await expect(zeile).toBeFocused();
	expect(fehler).toEqual([]);
});

test('#107: «Nein, danke» blendet den Hinweis aus; die stille Zeile führt zum Zuschauen', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await neuesKonto('Selina');
	await meldeAn(page, isMobile, konto);

	await hauptnavigation(page).getByRole('link', { name: 'IC', exact: true }).click();
	await expect(fantasyHinweis(page)).toBeVisible();
	const stilleZeile = page.getByRole('link', { name: /^TCO Fantasy · / });
	await expect(stilleZeile).toHaveCount(0);
	await fantasyHinweis(page).getByRole('button', { name: 'Nein, danke' }).click();
	await expect(fantasyHinweis(page)).toHaveCount(0);
	await expect(stilleZeile).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-stille-zeile');
	await page.reload();
	await expect(page.getByRole('heading', { level: 1, name: `Interclub ${SAISON}` })).toBeVisible();
	await expect(stilleZeile).toBeVisible();
	await expect(fantasyHinweis(page)).toHaveCount(0);

	await stilleZeile.click();
	await expect(page).toHaveURL(/\/fantasy$/);
	const zuschauen = page.getByRole('region', { name: 'Du spielst nicht mit' });
	await expect(zuschauen).toBeVisible();
	await expect(zuschauen.getByRole('link', { name: 'Mitmachen' })).toHaveAttribute(
		'href',
		'/fantasy/mitmachen'
	);
	await expect(page.getByRole('region', { name: 'Runde 2' })).toBeVisible();
	await pruefeBildschirm(page, info, 'fantasy-zuschauen');
	expect(fehler).toEqual([]);
});

test('#107: In der «Ansicht als Mitglied» steht kein Hinweis auf TCO Fantasy', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await legeRollenkontoMitBriefCodeAn(
		'Tamara',
		['mytco'],
		`Probe${randomUUID().slice(0, 8)}`
	);
	await meldeAn(page, isMobile, konto);
	await bestaetigeVerwaltungDirekt(konto.kontoId);

	await page.goto('/verwaltung/rollen');
	await expect(page.getByRole('heading', { level: 1, name: 'Rollen' })).toBeVisible();
	await page.getByRole('radio', { name: 'Mitglied', exact: true }).check();
	await page.getByRole('button', { name: 'Ansehen' }).click();
	const band = page.getByRole('complementary', { name: 'Ansicht' });
	await expect(band).toContainText('Ansicht als Mitglied — nur ansehen');
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Tamara' })).toBeVisible();

	await hauptnavigation(page).getByRole('link', { name: 'IC', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Interclub ${SAISON}` })).toBeVisible();
	await expect(fantasyHinweis(page)).toHaveCount(0);

	// Gegenprobe: Ohne Ansicht steht der Hinweis für dasselbe Konto.
	await band.getByRole('button', { name: 'Beenden' }).click();
	await expect(band).toHaveCount(0);
	await page.goto('/interclub');
	await expect(fantasyHinweis(page)).toBeVisible();
	expect(fehler).toEqual([]);
});

const ansichtBand = (page: Page) => page.getByRole('complementary', { name: 'Ansicht' });

/** Meldet einen MyTCO-Admin an und schaltet die «Ansicht als Mitglied» ein. */
async function schautAlsMitglied(page: Page, isMobile: boolean, konto: Konto) {
	await meldeAn(page, isMobile, konto);
	await bestaetigeVerwaltungDirekt(konto.kontoId);
	await page.goto('/verwaltung/rollen');
	await expect(page.getByRole('heading', { level: 1, name: 'Rollen' })).toBeVisible();
	await page.getByRole('radio', { name: 'Mitglied', exact: true }).check();
	await page.getByRole('button', { name: 'Ansehen' }).click();
	await expect(ansichtBand(page)).toContainText('Ansicht als Mitglied — nur ansehen');
	await expect(page.getByRole('heading', { level: 1, name: `Hoi ${konto.vorname}` })).toBeVisible();
}

test('#118: In der «Ansicht als Mitglied» ist die Aufstellung nur zu lesen', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await legeRollenkontoMitBriefCodeAn(
		'Tamara',
		['mytco'],
		`Probe${randomUUID().slice(0, 8)}`
	);
	// Runde 3 ist offen und übernimmt die Aufstellung aus Runde 1: ohne Ansicht stünde die Taste da.
	await spieltBeispielSaisonMit(konto.mitgliedId);
	await schautAlsMitglied(page, isMobile, konto);

	await page.goto('/fantasy');
	await expect(page.getByRole('heading', { level: 1, name: 'Aufstellung' })).toBeVisible();
	await expect(ansichtBand(page)).toBeVisible();
	const karte = teamsKarte(page);
	// Die Platzzeilen haben in der Ansicht weder Rolle noch Beschriftung: darum die Klasse.
	const zeilen = karte.locator('.platz-zeile');
	await expect(zeilen.first()).toBeVisible();
	await expect(karte.getByRole('button')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Aufstellung speichern' })).toHaveCount(0);
	await expect(karte.getByText(/Tippe auf ein Team/)).toHaveCount(0);

	// Ein Tipp auf ein Team öffnet kein Blatt.
	await zeilen.first().click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	// Kein Merker «nicht gespeichert»: Die Karte hat keine Rolle, darum das Attribut.
	await expect(karte).not.toHaveAttribute('data-ungespeichert');
	await pruefeBildschirm(page, info, 'fantasy-ansicht-aufstellung');

	// Verlassen ohne Rückfrage; Rangliste bleibt.
	await reiter(page, 'Rangliste').click();
	await expect(page.getByRole('heading', { level: 1, name: 'Rangliste' })).toBeVisible();
	await expect(
		page.getByRole('dialog', { name: 'Nicht gespeichert – trotzdem verlassen?' })
	).toHaveCount(0);
	expect(fehler).toEqual([]);
});

test('#118: In der «Ansicht als Mitglied» fehlt «Mitmachen»', async ({ page, isMobile }, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	const konto = await legeRollenkontoMitBriefCodeAn(
		'Tamara',
		['mytco'],
		`Probe${randomUUID().slice(0, 8)}`
	);
	await schautAlsMitglied(page, isMobile, konto);

	await page.goto('/fantasy');
	await expect(page.getByRole('region', { name: 'Du spielst nicht mit' })).toBeVisible();
	await expect(ansichtBand(page)).toBeVisible();
	await expect(page.getByRole('link', { name: 'Mitmachen', exact: true })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Mitmachen', exact: true })).toHaveCount(0);

	await page.goto('/fantasy/mitmachen');
	await expect(
		page.getByRole('heading', { level: 1, name: `TCO Fantasy ${SAISON}` })
	).toBeVisible();
	await expect(page.getByRole('link', { name: 'Alle Regeln lesen' })).toBeVisible();
	await expect(ansichtBand(page)).toBeVisible();
	await expect(page.getByRole('button', { name: 'Mitmachen', exact: true })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Mitmachen', exact: true })).toHaveCount(0);
	await pruefeBildschirm(page, info, 'fantasy-ansicht-mitmachen');
	expect(fehler).toEqual([]);
});

test('#107: Ist TCO Fantasy aus, fragen Startseite, Interclub und Profil nicht danach und /fantasy führt zur Startseite', async ({
	page,
	isMobile
}, info) => {
	test.skip(info.project.name === 'android', 'iPhone und PC'); // skip: Der Rahmen «Fantasy» ist für iPhone und PC gezeichnet; Android teilt den Code mit dem PC-Chrome
	test.setTimeout(90_000);
	const fehler = sammleKonsolenfehler(page);
	// Der E2E-Server läuft mit FANTASY an; die Sitzung meldet hier `fantasy: false` wie mit
	// FANTASY aus (Live). Andere Antworten als 200 gehen unverändert durch.
	await page.route('**/api/sitzung', async (route) => {
		if (route.request().method() !== 'GET') return route.fallback();
		const echt = await route.fetch();
		if (echt.status() !== 200) return route.fulfill({ response: echt });
		await route.fulfill({ response: echt, json: { ...(await echt.json()), fantasy: false } });
	});
	const fantasyAnfragen: string[] = [];
	page.on('request', (r) => {
		const pfad = new URL(r.url()).pathname;
		if (pfad.startsWith('/api/fantasy')) fantasyAnfragen.push(pfad);
	});
	const konto = await neuesKonto('Urs');
	await meldeAn(page, isMobile, konto);
	await page.reload();
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Urs' })).toBeVisible();
	await hauptnavigation(page).getByRole('link', { name: 'IC', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: `Interclub ${SAISON}` })).toBeVisible();
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('link', { name: /^TCO Fantasy/ })).toHaveCount(0);
	await expect(fantasyHinweis(page)).toHaveCount(0);
	await hauptnavigation(page).getByRole('link', { name: 'Profil', exact: true }).click();
	await expect(page).toHaveURL(/\/profil$/);
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('link', { name: /^TCO Fantasy/ })).toHaveCount(0);
	expect(fantasyAnfragen).toEqual([]);

	// Direkt aufgerufen: Den Bereich gibt es nicht.
	await page.goto('/fantasy');
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Hoi Urs' })).toBeVisible();
	expect(fehler).toEqual([]);
});
