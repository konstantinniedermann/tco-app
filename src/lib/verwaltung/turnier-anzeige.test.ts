import { describe, expect, it } from 'vitest';
import {
	absageSperreText,
	anmeldungenText,
	ART_GESPERRT,
	anmeldungStatus,
	datumKurz,
	datumLang,
	warnungsSaetze,
	geschlechtText,
	jahrgangText,
	jahrgangWirkung,
	mitgliedVermerk,
	pendenzText,
	zuErledigenText,
	nichtAktivGrund,
	verschiebenGesperrt,
	klassierungText,
	paarText,
	spielerGeschlechtText,
	statusText,
	summeText,
	trefferText,
	unpassendText
} from './turnier-anzeige.ts';

describe('Anzeigehilfen für Turniere', () => {
	it('FR-33: Status als Plakette mit Wort', () => {
		expect(statusText('vorbereitung')).toEqual({
			text: 'in Vorbereitung',
			klasse: 'plakette-offen'
		});
		expect(statusText('offen')).toEqual({ text: 'Anmeldung offen', klasse: 'plakette-ok' });
		expect(statusText('geschlossen')).toEqual({
			text: 'Anmeldung geschlossen',
			klasse: 'plakette-gesperrt'
		});
	});

	it('FR-33: Datum aus dem Kalendertag, ohne Zeitzonenverschiebung', () => {
		expect(datumLang('2027-05-31')).toBe('Montag, 31. Mai 2027');
		expect(datumKurz('2027-05-31')).toBe('31.5.2027');
		expect(datumKurz('2027-01-01')).toBe('1.1.2027');
	});

	it('FR-34: Jahrgang und Klassierung als Kurztext', () => {
		expect(jahrgangText(null, null)).toBe('');
		expect(jahrgangText(2009, null)).toBe('ab 2009');
		expect(jahrgangText(null, 1982)).toBe('bis 1982');
		expect(jahrgangText(1990, 1999)).toBe('1990–1999');
	});

	it('FR-34: Kategorieformular sagt in Worten, wer nach dem Jahrgang passt', () => {
		expect(jahrgangWirkung('', '')).toBeNull();
		expect(jahrgangWirkung('1971', '')).toBe('Passt für Jahrgang 1971 und jünger.');
		expect(jahrgangWirkung('', '1971')).toBe('Passt für Jahrgang 1971 und älter.');
		expect(jahrgangWirkung(' 1960 ', '1971')).toBe('Passt für Jahrgang 1960 bis 1971.');
		expect(jahrgangWirkung('1971', '1971')).toBe('Passt nur für Jahrgang 1971.');
		// Unfertig oder unmöglich: keine Zeile, die Prüfung beim Speichern meldet den Fehler.
		expect(jahrgangWirkung('197', '')).toBeNull();
		expect(jahrgangWirkung('', 'abcd')).toBeNull();
		expect(jahrgangWirkung('1980', '1970')).toBeNull();
		expect(
			klassierungText({
				art: 'einzel',
				klassierungVon: 'R1',
				klassierungBis: 'R6',
				mindestsumme: null
			})
		).toBe('R1–R6');
		expect(
			klassierungText({
				art: 'doppel',
				klassierungVon: null,
				klassierungBis: null,
				mindestsumme: 9
			})
		).toBe('Summe ab 9');
	});

	it('FR-34: Geschlecht als Wort', () => {
		expect(geschlechtText('herren')).toBe('Herren');
		expect(geschlechtText('damen')).toBe('Damen');
		expect(geschlechtText('mixed')).toBe('Mixed');
		expect(geschlechtText('offen')).toBe('offen');
	});

	it('FR-35, FR-36: Texte zu Anmeldungen mit richtiger Einzahl und Mehrzahl', () => {
		expect(unpassendText(1)).toBe(
			'1 Anmeldung passt nach der Änderung nicht mehr zu dieser Kategorie. Sie bleibt trotzdem stehen.'
		);
		expect(unpassendText(3)).toBe(
			'3 Anmeldungen passen nach der Änderung nicht mehr zu dieser Kategorie. Sie bleiben trotzdem stehen.'
		);
		expect(absageSperreText(1)).toBe(
			'Diese Kategorie hat 1 aktive Anmeldung. Absagen geht erst, wenn keine mehr da ist.'
		);
		expect(absageSperreText(2)).toBe(
			'Diese Kategorie hat 2 aktive Anmeldungen. Absagen geht erst, wenn keine mehr da sind.'
		);
		expect(ART_GESPERRT).toBe(
			'Einzel oder Doppel lässt sich nur ändern, solange niemand angemeldet ist.'
		);
	});

	it('A-ANMELDUNG-06: Zähler der Anmeldungen nennt die Wildcard-Anträge', () => {
		const z = (status: 'bestaetigt' | 'beantragt') => ({ status });
		expect(anmeldungenText([])).toBe('Noch keine Anmeldungen.');
		expect(anmeldungenText([z('bestaetigt')])).toBe('1 Anmeldung');
		expect(anmeldungenText([z('beantragt')])).toBe('1 Anmeldung, 1 Wildcard-Antrag');
		expect(
			anmeldungenText([
				z('bestaetigt'),
				z('bestaetigt'),
				z('bestaetigt'),
				z('bestaetigt'),
				z('beantragt')
			])
		).toBe('5 Anmeldungen, 1 Wildcard-Antrag');
		expect(anmeldungenText([z('beantragt'), z('beantragt')])).toBe(
			'2 Anmeldungen, 2 Wildcard-Anträge'
		);
	});

	it('A-ANMELDUNG-06, FR-08: Status der Anmeldung als Plakette mit Text', () => {
		expect(anmeldungStatus('bestaetigt')).toEqual({ text: 'bestätigt', klasse: 'plakette-ok' });
		expect(anmeldungStatus('beantragt')).toEqual({
			text: 'Wildcard beantragt',
			klasse: 'plakette-offen'
		});
	});

	it('FR-04: Vermerk am Namen nur bei Austritt, Löschvormerkung und Löschung', () => {
		expect(mitgliedVermerk('aktiv')).toBeNull();
		expect(mitgliedVermerk('ausgetreten')).toEqual({ text: 'ausgetreten', klasse: 'plakette' });
		expect(mitgliedVermerk('vorgemerkt')).toEqual({
			text: 'wird gelöscht',
			klasse: 'plakette plakette-gesperrt'
		});
		expect(mitgliedVermerk('geloescht')).toEqual({ text: 'gelöscht', klasse: 'plakette' });
	});

	it('A-ANMELDUNG-06: Geschlecht und Angaben eines Spielers, Fehlendes als Strich', () => {
		expect(spielerGeschlechtText('w')).toBe('weiblich');
		expect(spielerGeschlechtText('m')).toBe('männlich');
		expect(spielerGeschlechtText(null)).toBe('–');
		expect(trefferText({ klassierung: 'R7', geschlecht: 'w', jahrgang: 1990 })).toBe(
			'R7 · weiblich · 1990'
		);
		expect(trefferText({ klassierung: 'keine', geschlecht: 'm', jahrgang: null })).toBe(
			'keine Lizenz · männlich · Jahrgang fehlt'
		);
		expect(trefferText({ klassierung: null, geschlecht: null, jahrgang: 2001 })).toBe(
			'Klassierung fehlt · Geschlecht fehlt · 2001'
		);
	});

	it('A-ANMELDUNG-06: Paar als Text, Vorname zuerst, Rufname wie in der kurzen Textform', () => {
		const n = (rufname: string | null, vorname: string, nachname: string) => ({
			name: { rufname, vorname, nachname }
		});
		expect(paarText({ spieler: [n(null, 'Lena', 'Muster'), n(null, 'Max', 'Beispiel')] })).toBe(
			'Lena Muster / Max Beispiel'
		);
		expect(paarText({ spieler: [n('Leni', 'Lena', 'Muster'), n('Max', 'Max', 'Beispiel')] })).toBe(
			'Leni (Lena Muster) / Max Beispiel'
		);
	});

	it('A-ANMELDUNG-06: Summe des Paars, offen ohne beide Klassierungen', () => {
		expect(summeText(9)).toBe('Summe 9');
		expect(summeText(0)).toBe('Summe 0');
		expect(summeText(null)).toBe('Summe offen');
	});

	it('FR-46: Warnungen im Doppel als Liste wie im Einzel, «voll» nennt die Spieler', () => {
		expect(warnungsSaetze(['passt-nicht', 'voll', 'geschlossen'], ['Max Beispiel'])).toEqual([
			'Passt nicht zur Kategorie.',
			'Max Beispiel hat schon 3 Anmeldungen.',
			'Anmeldung ist geschlossen.'
		]);
		expect(warnungsSaetze(['voll'], ['Lena Muster', 'Max Beispiel'])).toEqual([
			'Lena Muster oder Max Beispiel hat schon 3 Anmeldungen.'
		]);
		expect(warnungsSaetze(['angaben-fehlen'], [])).toEqual(['Angaben fehlen.']);
		expect(warnungsSaetze([], ['Max Beispiel'])).toEqual([]);
	});

	it('FR-46: wer nicht aktiv ist, bleibt nicht im Paar und wird nicht verschoben', () => {
		expect(nichtAktivGrund('aktiv')).toBeNull();
		expect(nichtAktivGrund('ausgetreten')).toBe('nicht mehr aktiv');
		expect(nichtAktivGrund('vorgemerkt')).toBe('nicht mehr aktiv');
		expect(nichtAktivGrund('geloescht')).toBe('nicht mehr aktiv');

		const s = (mitgliedStatus: 'aktiv' | 'ausgetreten' | 'vorgemerkt') => ({ mitgliedStatus });
		expect(verschiebenGesperrt([s('aktiv'), s('aktiv')])).toBeNull();
		expect(verschiebenGesperrt([s('aktiv')])).toBeNull();
		expect(verschiebenGesperrt([s('aktiv'), s('ausgetreten')])).toBe(
			'Ein Spieler ist nicht mehr aktiv. Verschieben geht nicht; ändere zuerst den Partner oder lösche die Anmeldung.'
		);
		expect(verschiebenGesperrt([s('vorgemerkt'), s('ausgetreten')])).toBe(
			'Ein Spieler ist nicht mehr aktiv. Verschieben geht nicht; ändere zuerst den Partner oder lösche die Anmeldung.'
		);
		expect(verschiebenGesperrt([s('vorgemerkt')])).toBe(
			'Der Spieler ist nicht mehr aktiv. Verschieben geht nicht; lösche die Anmeldung.'
		);
	});

	it('#110: Text je Art eines offenen Punkts «Zu erledigen»', () => {
		const an = { rufname: null, vorname: 'Anna', nachname: 'Beispiel' };
		expect(pendenzText({ art: 'wildcard', an: null, mitgliedStatus: 'aktiv' })).toBe(
			'Wildcard-Antrag'
		);
		expect(pendenzText({ art: 'sucht-partner', an: null, mitgliedStatus: 'aktiv' })).toBe(
			'sucht Partner'
		);
		expect(pendenzText({ art: 'anfrage', an, mitgliedStatus: 'aktiv' })).toBe(
			'Anfrage an Anna Beispiel'
		);
		expect(pendenzText({ art: 'klassierung-fehlt', an: null, mitgliedStatus: 'aktiv' })).toBe(
			'Klassierung fehlt'
		);
		expect(pendenzText({ art: 'mitgliedstatus', an: null, mitgliedStatus: 'vorgemerkt' })).toBe(
			'wird gelöscht'
		);
		expect(pendenzText({ art: 'mitgliedstatus', an: null, mitgliedStatus: 'ausgetreten' })).toBe(
			'ausgetreten'
		);
	});

	it('#110: Zahl der offenen Punkte als Wort', () => {
		expect(zuErledigenText(1)).toBe('1 offen');
		expect(zuErledigenText(3)).toBe('3 offen');
	});
});
