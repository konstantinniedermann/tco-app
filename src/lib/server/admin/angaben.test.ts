import { describe, expect, it } from 'vitest';
import { leseStand, pruefeAngaben } from './angaben.ts';

const OPT = { nummerPflicht: false, jahr: 2026 };

const gueltig = {
	vorname: 'Erika',
	nachname: 'Beispiel',
	strasse: 'Musterweg 1',
	plz: '4600',
	ort: 'Olten',
	email: 'erika.beispiel@example.org'
};

function fehlerVon(roh: unknown, opt = OPT) {
	const r = pruefeAngaben(roh, opt);
	if (r.ok) throw new Error('erwartet: ok false');
	return r.fehler;
}

describe('pruefeAngaben', () => {
	it('A-MITGLIED-01: vollständige Angaben werden angenommen, Ränder getrimmt, E-Mail klein', () => {
		const r = pruefeAngaben(
			{
				...gueltig,
				mitgliedernummer: ' 123 ',
				vorname: ' Erika ',
				email: ' Erika.Beispiel@Example.org ',
				telefon: '+41 00 000 00 00',
				geschlecht: 'w',
				jahrgang: 1962,
				lizenznummer: '123456789',
				unbekannt: 'x'
			},
			OPT
		);
		expect(r).toEqual({
			ok: true,
			angaben: {
				mitgliedernummer: '123',
				vorname: 'Erika',
				nachname: 'Beispiel',
				strasse: 'Musterweg 1',
				plz: '4600',
				ort: 'Olten',
				email: 'erika.beispiel@example.org',
				telefon: '+41 00 000 00 00',
				geschlecht: 'w',
				geburtsdatum: null,
				jahrgang: 1962,
				lizenznummer: '123.45.678.9'
			}
		});
	});

	it('Pflichtfelder fehlen → je Feld "fehlt"', () => {
		expect(fehlerVon({}, { ...OPT, nummerPflicht: true })).toEqual({
			mitgliedernummer: 'fehlt',
			vorname: 'fehlt',
			nachname: 'fehlt',
			strasse: 'fehlt',
			plz: 'fehlt',
			ort: 'fehlt',
			email: 'fehlt'
		});
		expect(fehlerVon({ vorname: '  ' })).toEqual({
			vorname: 'fehlt',
			nachname: 'fehlt',
			strasse: 'fehlt',
			plz: 'fehlt',
			ort: 'fehlt',
			email: 'fehlt'
		});
	});

	it('PLZ braucht 4 Ziffern', () => {
		for (const plz of ['460', 'D-79100']) {
			expect(fehlerVon({ ...gueltig, plz }).plz).toBe('4 Ziffern');
		}
	});

	it('E-Mail ohne @ oder über 254 Zeichen → "keine gültige E-Mail-Adresse"', () => {
		const lang = `${'a'.repeat(250)}@example.org`;
		for (const email of ['erika.example.org', lang]) {
			expect(fehlerVon({ ...gueltig, email }).email).toBe('keine gültige E-Mail-Adresse');
		}
	});

	it('Jahrgang vierstellig zwischen 1900 und dem aktuellen Jahr', () => {
		for (const jahrgang of [1899, 2027, '19a2', 1962.5]) {
			expect(fehlerVon({ ...gueltig, jahrgang }).jahrgang).toBeTruthy();
		}
		const ok = (jahrgang: unknown) => {
			const r = pruefeAngaben({ ...gueltig, jahrgang }, OPT);
			return r.ok ? r.angaben.jahrgang : 'fehler';
		};
		expect(ok('1962')).toBe(1962);
		expect(ok(1900)).toBe(1900);
		expect(ok(2026)).toBe(2026);
	});

	it('Geschlecht nur w, m oder leer', () => {
		expect(fehlerVon({ ...gueltig, geschlecht: 'x' }).geschlecht).toBeTruthy();
		expect(fehlerVon({ ...gueltig, geschlecht: 'W' }).geschlecht).toBeTruthy();
		for (const g of ['w', 'm']) {
			const r = pruefeAngaben({ ...gueltig, geschlecht: g }, OPT);
			expect(r.ok && r.angaben.geschlecht).toBe(g);
		}
	});

	it('Telefon 6–20 Zeichen aus Ziffern, Leerzeichen, +', () => {
		for (const telefon of ['12345', '1'.repeat(21), '000-123 45 67', 'abc def gh']) {
			expect(fehlerVon({ ...gueltig, telefon }).telefon).toBeTruthy();
		}
		const r = pruefeAngaben({ ...gueltig, telefon: '123456' }, OPT);
		expect(r.ok && r.angaben.telefon).toBe('123456');
	});

	it('Mitgliedernummer 1–20 Ziffern oder Buchstaben', () => {
		for (const mitgliedernummer of ['a-b', 'x'.repeat(21), 'ä1', '12.3']) {
			expect(fehlerVon({ ...gueltig, mitgliedernummer }).mitgliedernummer).toBeTruthy();
		}
		const r = pruefeAngaben({ ...gueltig, mitgliedernummer: 'A1' }, OPT);
		expect(r.ok).toBe(true);
	});

	it('Lizenznummer: neun Ziffern, gespeichert wie bei Swiss Tennis 123.45.678.9', () => {
		const r = pruefeAngaben({ ...gueltig, lizenznummer: '123 45 678 9' }, OPT);
		expect(r.ok && r.angaben.lizenznummer).toBe('123.45.678.9');
		for (const lizenznummer of ['12345678', 'AB123', '9'.repeat(20), '123.45.678.X']) {
			expect(fehlerVon({ ...gueltig, lizenznummer }).lizenznummer).toBe(
				'9 Ziffern, z. B. 123.45.678.9'
			);
		}
	});

	it('Lizenznummer als Zahl statt Text ist ungültig (führende Null ginge verloren)', () => {
		expect(fehlerVon({ ...gueltig, lizenznummer: 12345678 }).lizenznummer).toBe('ungültig');
	});

	it('Lizenznummer: der bisherige Wert bleibt unverändert gültig, auch in alter Form', () => {
		for (const bisher of ['AB123', '900001', '123456789']) {
			const r = pruefeAngaben(
				{ ...gueltig, lizenznummer: ` ${bisher} ` },
				{ ...OPT, lizenznummerBisher: bisher }
			);
			expect(r.ok && r.angaben.lizenznummer).toBe(bisher);
		}
		const neu = pruefeAngaben(
			{ ...gueltig, lizenznummer: 'AB124' },
			{ ...OPT, lizenznummerBisher: 'AB123' }
		);
		expect(neu.ok).toBe(false);
	});

	it('Texte höchstens 100 Zeichen', () => {
		const lang = 'a'.repeat(101);
		const f = fehlerVon({ ...gueltig, vorname: lang, nachname: lang, strasse: lang, ort: lang });
		expect(Object.keys(f).sort()).toEqual(['nachname', 'ort', 'strasse', 'vorname']);
		expect(pruefeAngaben({ ...gueltig, vorname: 'a'.repeat(100) }, OPT).ok).toBe(true);
	});

	it('freiwillige Felder leer → null', () => {
		for (const leer of ['', '  ', undefined, null]) {
			const r = pruefeAngaben(
				{
					...gueltig,
					mitgliedernummer: leer,
					telefon: leer,
					geschlecht: leer,
					jahrgang: leer,
					lizenznummer: leer
				},
				OPT
			);
			expect(r.ok && r.angaben).toMatchObject({
				mitgliedernummer: null,
				telefon: null,
				geschlecht: null,
				jahrgang: null,
				lizenznummer: null
			});
		}
		const r = pruefeAngaben(gueltig, OPT);
		expect(r.ok && r.angaben.telefon).toBeNull();
	});

	it('Kein Objekt (null, Array, String) → ok: false, ohne Ausnahme', () => {
		for (const roh of [null, [], 'text', 5, undefined]) {
			expect(pruefeAngaben(roh, OPT).ok).toBe(false);
		}
	});

	it('SI-08: E-Mail ist genau eine Adresse, keine Mehrfach- oder Header-Einschleusung', () => {
		const schlecht = [
			'@',
			'a@b@c',
			'a b@example.org',
			'a@example.org\r\nBcc: b@example.org',
			'a@example.org, b@example.org',
			'a@example.org;b@example.org',
			'<a@example.org>',
			'a@localhost',
			'@example.org',
			'a@example.org\u0000',
			'a@example..org',
			'a@.example.org',
			'a@example.org.'
		];
		for (const email of schlecht) {
			expect(fehlerVon({ ...gueltig, email }).email, email).toBe('keine gültige E-Mail-Adresse');
		}
		const grenze = `${'a'.repeat(242)}@example.org`;
		expect(grenze).toHaveLength(254);
		expect(pruefeAngaben({ ...gueltig, email: grenze }, OPT).ok).toBe(true);
		expect(fehlerVon({ ...gueltig, email: `a${grenze}` }).email).toBe(
			'keine gültige E-Mail-Adresse'
		);
	});

	it('freiwillige Felder: falscher Typ → "ungültig" statt stillem null', () => {
		const f = fehlerVon({
			...gueltig,
			telefon: 123456,
			geschlecht: true,
			jahrgang: [],
			mitgliedernummer: {},
			lizenznummer: false
		});
		expect(f).toEqual({
			telefon: 'ungültig',
			geschlecht: 'ungültig',
			jahrgang: 'ungültig',
			mitgliedernummer: 'ungültig',
			lizenznummer: 'ungültig'
		});
	});

	it('Pflichtfelder: falscher Typ → "ungültig" statt "fehlt"', () => {
		const f = fehlerVon({
			...gueltig,
			vorname: 5,
			nachname: [],
			strasse: {},
			plz: 4600,
			ort: true,
			email: 1
		});
		expect(f).toEqual({
			vorname: 'ungültig',
			nachname: 'ungültig',
			strasse: 'ungültig',
			plz: 'ungültig',
			ort: 'ungültig',
			email: 'ungültig'
		});
	});

	it('Mitgliedernummer als nicht negative ganze Zahl → Dezimalzeichenkette', () => {
		const r = pruefeAngaben({ ...gueltig, mitgliedernummer: 42 }, OPT);
		expect(r.ok && r.angaben.mitgliedernummer).toBe('42');
		for (const n of [-1, 1.5, NaN, 2 ** 60]) {
			expect(
				fehlerVon({ ...gueltig, mitgliedernummer: n }).mitgliedernummer,
				String(n)
			).toBeTruthy();
		}
	});

	it('Jahrgang als unendliche Zahl → Fehler', () => {
		expect(fehlerVon({ ...gueltig, jahrgang: Infinity }).jahrgang).toBeTruthy();
	});

	it('Steuer- und unsichtbare Formatzeichen in Name, Strasse und Ort → Fehler beim Feld', () => {
		for (const zeichen of ['\u0000', '\u0007', '\u001b', '\u007f', '\u200b', '\u202e']) {
			const f = fehlerVon({
				...gueltig,
				vorname: `Er${zeichen}ika`,
				nachname: `Bei${zeichen}spiel`,
				strasse: `Muster${zeichen}weg 1`,
				ort: `Ol${zeichen}ten`
			});
			expect(f).toEqual({
				vorname: 'unsichtbares Sonderzeichen, bitte neu eintippen',
				nachname: 'unsichtbares Sonderzeichen, bitte neu eintippen',
				strasse: 'unsichtbares Sonderzeichen, bitte neu eintippen',
				ort: 'unsichtbares Sonderzeichen, bitte neu eintippen'
			});
		}
	});

	it('Umlaute, Akzente, Bindestrich und Apostroph bleiben erlaubt', () => {
		const r = pruefeAngaben(
			{ ...gueltig, vorname: 'Zoë-Anaïs', nachname: "D'Ämmerli", ort: 'Saint-Ursanne' },
			OPT
		);
		expect(r.ok).toBe(true);
	});
});

describe('pruefeAngaben: Geburtsdatum', () => {
	const mit = (geburtsdatum: string, jahrgang: unknown = '') =>
		pruefeAngaben({ ...gueltig, geburtsdatum, jahrgang }, OPT);

	it('nimmt TT.MM.JJJJ, T.M.JJJJ und JJJJ-MM-TT, speichert ISO und setzt den Jahrgang', () => {
		for (const roh of ['01.02.1980', '1.2.1980', ' 1980-02-01 ']) {
			const r = mit(roh);
			expect(r.ok && r.angaben.geburtsdatum).toBe('1980-02-01');
			expect(r.ok && r.angaben.jahrgang).toBe(1980);
		}
	});

	it('gleicher Jahrgang wie das Datum ist ok, ein anderer ein Fehler am Jahrgang', () => {
		const r = mit('01.02.1980', 1980);
		expect(r.ok && r.angaben.jahrgang).toBe(1980);
		expect(fehlerVon({ ...gueltig, geburtsdatum: '01.02.1980', jahrgang: 1981 })).toEqual({
			jahrgang: 'passt nicht zum Geburtsdatum'
		});
	});

	it('leer → null, der Jahrgang bleibt, wie er ist', () => {
		const r = mit('', 1975);
		expect(r.ok && r.angaben.geburtsdatum).toBeNull();
		expect(r.ok && r.angaben.jahrgang).toBe(1975);
	});

	it('kein echtes Datum, vor 1900 oder nach dem laufenden Jahr → Fehler ohne den Wert', () => {
		for (const roh of [
			'29.02.2023',
			'31.04.1990',
			'01.01.1899',
			'01.01.2027',
			'1980',
			'1.2.80',
			'x'
		]) {
			const f = fehlerVon({ ...gueltig, geburtsdatum: roh });
			expect(f).toEqual({ geburtsdatum: 'TT.MM.JJJJ, ein echtes Datum ab 1900' });
		}
	});

	it('29.02. in einem Schaltjahr gilt', () => {
		const r = mit('29.02.2024');
		expect(r.ok && r.angaben.geburtsdatum).toBe('2024-02-29');
	});
});

describe('leseStand', () => {
	const stand = {
		mitgliedernummer: null,
		vorname: 'Erika',
		nachname: 'Beispiel',
		strasse: 'Musterweg 1',
		plz: '4600',
		ort: 'Olten',
		email: 'erika.beispiel@example.org',
		telefon: null,
		geschlecht: 'w',
		geburtsdatum: '1990-02-01',
		jahrgang: 1990,
		lizenznummer: null
	};

	it('übernimmt den mitgeschickten Stand unverändert, ohne ihn zu normalisieren', () => {
		expect(leseStand({ ...stand, vorname: ' Erika ' })).toEqual({ ...stand, vorname: ' Erika ' });
	});

	it('#46: Stand ohne Geburtsdatum (Seite vor dem Update geladen) gilt als ohne Datum', () => {
		const alt: Record<string, unknown> = { ...stand };
		delete alt.geburtsdatum;
		expect(leseStand(alt)).toEqual({ ...stand, geburtsdatum: null });
	});

	it('kein Objekt, fehlendes Feld oder falscher Typ → null', () => {
		const ohneOrt: Record<string, unknown> = { ...stand };
		delete ohneOrt.ort;
		for (const roh of [
			undefined,
			null,
			'x',
			[],
			ohneOrt,
			{ ...stand, jahrgang: '1990' },
			{ ...stand, vorname: null },
			{ ...stand, telefon: 5 },
			{ ...stand, geschlecht: 'x' },
			{ ...stand, geburtsdatum: 19900201 }
		]) {
			expect(leseStand(roh)).toBeNull();
		}
	});
});
