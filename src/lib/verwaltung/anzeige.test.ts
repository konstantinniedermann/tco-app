import { describe, expect, it } from 'vitest';
import { MELDUNG } from '../login/anmelden.ts';
import {
	aktionText,
	fehlerText,
	LETZTER_MYTCO,
	feldMeldung,
	geaendertText,
	neueAngaben,
	plakette,
	rollenStandPlakette,
	rollenZeile,
	kontoZustand,
	KONTO_ZUSTAENDE,
	rollenText,
	datumText,
	datumZeitText,
	tagText,
	zeitText,
	wiedereintrittBis,
	loeschungAm,
	auskunftTitel
} from './anzeige.ts';

describe('Texte der Verwaltung', () => {
	it('Ansicht als …: nur-ansehen und kein-recht sagen, warum nichts gespeichert ist', () => {
		expect(fehlerText({ art: 'nur-ansehen' })).toBe('In der Ansicht kannst du nichts speichern.');
		expect(fehlerText({ art: 'kein-recht' })).toBe('Das darfst du hier nur ansehen, nicht ändern.');
		expect(fehlerText({ art: 'stoerung' })).toBe(MELDUNG.stoerung);
		expect(fehlerText({ art: 'veraltet' })).toBe(MELDUNG.stoerung);
	});

	it('#96: Inhaber einer Rolle, die nicht aktiv sind, tragen eine Plakette; aktive keine', () => {
		expect(rollenStandPlakette('aktiv')).toBeNull();
		expect(rollenStandPlakette('ausgetreten')).toEqual({ text: 'ausgetreten', klasse: 'plakette' });
		expect(rollenStandPlakette('vorgemerkt')).toEqual({
			text: 'wird gelöscht',
			klasse: 'plakette plakette-gesperrt'
		});
		expect(rollenStandPlakette('gesperrt')).toEqual({
			text: 'gesperrt',
			klasse: 'plakette plakette-gesperrt'
		});
	});

	it('#96: die Zeile der Rollen beginnt mit Mitglied, dann in der Reihenfolge der Seite Rollen', () => {
		expect(rollenZeile([])).toBe('Mitglied');
		expect(rollenZeile(['cm', 'mytco'])).toBe('Mitglied · MyTCO-Admin · CM-Admin');
	});

	it('RR-03: der letzte MyTCO-Admin erfährt, was zuerst zu tun ist', () => {
		expect(fehlerText({ art: 'letzter-mytco' })).toBe(LETZTER_MYTCO);
		expect(LETZTER_MYTCO).toBe(
			'Du bist der letzte MyTCO-Admin. Gib zuerst jemand anderem die Rolle MyTCO-Admin.'
		);
	});

	it('FR-26: Verlaufstexte nennen Feld oder Rolle, nie einen Wert', () => {
		expect(aktionText({ aktion: 'feld-geaendert', detail: 'telefon' })).toBe('Telefon geändert');
		expect(aktionText({ aktion: 'feld-geaendert', detail: 'klassierung' })).toBe(
			'Klassierung geändert'
		);
		expect(aktionText({ aktion: 'rolle-vergeben', detail: 'cm' })).toBe('Rolle CM-Admin vergeben');
		expect(aktionText({ aktion: 'rolle-vergeben', detail: 'mytco' })).toBe(
			'Rolle MyTCO-Admin vergeben'
		);
		// Einträge von vor dem Umbau der Rollen nennen die alte Rolle.
		expect(aktionText({ aktion: 'rolle-entzogen', detail: 'admin' })).toBe('Rolle Admin entzogen');
		expect(aktionText({ aktion: 'angelegt', detail: null })).toBe('angelegt');
		expect(aktionText({ aktion: 'angelegt', detail: 'einlesen' })).toBe('angelegt (Einlesen)');
		expect(aktionText({ aktion: 'fairgate-vorgemerkt', detail: null })).toBe(
			'Für Fairgate vorgemerkt'
		);
		expect(aktionText({ aktion: 'fairgate-uebertragen', detail: null })).toBe(
			'In Fairgate übertragen'
		);
	});

	it('Verlaufstexte für Austritt, Löschen und Auskunft', () => {
		const text = (aktion: Parameters<typeof aktionText>[0]['aktion']) =>
			aktionText({ aktion, detail: null });
		expect(text('ausgetreten')).toBe('Austritt erfasst');
		expect(text('wiedereingetreten')).toBe('Wiedereintritt erfasst');
		expect(text('loeschung-vorgemerkt')).toBe('zum Löschen vorgemerkt');
		expect(text('loeschung-zurueckgenommen')).toBe('Löschung rückgängig gemacht');
		expect(text('auskunft-erstellt')).toBe('Auskunft erstellt');
		expect(plakette({ login: 'eingeloggt', status: 'vorgemerkt' })).toEqual({
			text: 'wird gelöscht',
			klasse: 'plakette plakette-gesperrt'
		});
	});

	it('FR-26: ausgestellter Brief-Code steht ohne Wert im Verlauf', () => {
		expect(aktionText({ aktion: 'brief-code-ausgestellt', detail: null })).toBe(
			'Brief-Code ausgestellt'
		);
	});

	it('FR-26, FR-46: Änderungen des CM-Admins an Anmeldungen stehen neutral im Verlauf', () => {
		expect(aktionText({ aktion: 'cm-anmeldung-geaendert', detail: null })).toBe(
			'CM-Anmeldung geändert (CM)'
		);
	});

	it('UI-06: Fehlertext des Servers wird ein Satz', () => {
		expect(feldMeldung('fehlt')).toBe('Fehlt.');
		expect(feldMeldung('4 Ziffern')).toBe('4 Ziffern.');
	});

	it('UI-05: Plakette immer mit Text', () => {
		expect(plakette({ login: 'brief-offen', status: 'aktiv' }).text).toBe('Brief offen');
		expect(plakette({ login: 'eingeloggt', status: 'aktiv' }).text).toBe('aktiv');
		expect(plakette({ login: 'eingeloggt', status: 'ausgetreten' }).text).toBe('ausgetreten');
		expect(plakette({ login: 'ohne-brief', status: 'aktiv' }).text).toBe('ohne Brief');
	});

	it('#92: Kontozustand als Schlüssel für den Filter, in der Reihenfolge der Plaketten', () => {
		expect(kontoZustand({ login: 'eingeloggt', status: 'aktiv' })).toBe('aktiv');
		expect(kontoZustand({ login: 'brief-offen', status: 'aktiv' })).toBe('brief-offen');
		expect(kontoZustand({ login: 'ohne-brief', status: 'aktiv' })).toBe('ohne-brief');
		expect(kontoZustand({ login: 'gesperrt', status: 'aktiv' })).toBe('gesperrt');
		expect(kontoZustand({ login: 'eingeloggt', status: 'ausgetreten' })).toBe('ausgetreten');
		expect(kontoZustand({ login: 'brief-offen', status: 'vorgemerkt' })).toBe('vorgemerkt');
		expect(KONTO_ZUSTAENDE.map((z) => z.text)).toEqual([
			'aktiv',
			'Brief offen',
			'ohne Brief',
			'gesperrt',
			'ausgetreten',
			'wird gelöscht'
		]);
	});

	it('A-KONTO-02: Geändert fasst die Adressfelder zusammen', () => {
		expect(geaendertText(['email', 'strasse', 'plz', 'ort'])).toBe('E-Mail, Adresse');
		expect(geaendertText(['strasse', 'plz', 'email'])).toBe('Adresse, E-Mail');
		expect(geaendertText(['telefon'])).toBe('Telefon');
	});

	it('A-KONTO-02: Neue Angaben zeigen nur geänderte Werte, Geleertes als «(leer)»', () => {
		const angaben = {
			email: 'lea@example.org',
			telefon: null,
			strasse: 'Neuweg 2',
			plz: '8000',
			ort: 'Zürich'
		};
		expect(neueAngaben({ felder: ['strasse', 'email'], angaben })).toEqual([
			'Neuweg 2, 8000 Zürich',
			'lea@example.org'
		]);
		expect(neueAngaben({ felder: ['telefon'], angaben })).toEqual(['(leer)']);
	});
});

describe('Rollen als Text', () => {
	it('RR-08: Namen in fester Reihenfolge, durch Komma', () => {
		expect(rollenText(['cm', 'mitglieder'])).toBe('Mitglieder-Admin, CM-Admin');
		expect(rollenText(['lizenz'])).toBe('Lizenz-Admin');
		expect(rollenText([])).toBe('');
	});
});

describe('Datumstexte der Mitgliedschaft (Schweizer Zeit)', () => {
	it('Datum als «7.11.2026», nach Zürcher Kalender', () => {
		expect(datumText('2026-11-07T10:00:00Z')).toBe('7.11.2026');
		expect(datumText('2026-11-07T23:30:00Z')).toBe('8.11.2026');
		expect(datumText('2026-07-31T22:30:00Z')).toBe('1.8.2026');
	});

	it('«gültig bis» als «01.02.2027», nach Zürcher Kalender wie im Brief', () => {
		expect(tagText('2027-01-31T10:00:00Z')).toBe('31.01.2027');
		expect(tagText('2027-01-31T23:30:00Z')).toBe('01.02.2027');
	});

	it('Zeitpunkt im Verlauf in Zürcher Zeit, nicht in der des Browsers', () => {
		expect(zeitText('2027-01-31T23:30:00Z')).toBe('01.02.27, 00:30');
	});

	it('Datum mit Zeit als «7.11.2026, 09:12»', () => {
		expect(datumZeitText('2026-11-07T08:12:00Z')).toBe('7.11.2026, 09:12');
	});

	it('Frist des Wiedereintritts: ein Kalenderjahr, 29. Februar wird 1. März', () => {
		expect(wiedereintrittBis(new Date('2026-11-07T10:00:00Z'))).toBe('7.11.2027');
		expect(wiedereintrittBis(new Date('2026-11-07T23:30:00Z'))).toBe('8.11.2027');
		expect(wiedereintrittBis(new Date('2028-02-29T10:00:00Z'))).toBe('1.3.2029');
	});

	it('Löschung nach der Bedenkzeit: sieben Tage', () => {
		expect(loeschungAm(new Date('2026-11-07T10:00:00Z'))).toBe('14.11.2026');
		expect(loeschungAm(new Date('2026-10-25T10:00:00Z'))).toBe('1.11.2026');
	});

	it('Titel der Auskunft: Vorname Nachname', () => {
		expect(auskunftTitel({ vorname: 'Lea', nachname: 'Beispiel' })).toBe('Lea Beispiel');
	});
});
