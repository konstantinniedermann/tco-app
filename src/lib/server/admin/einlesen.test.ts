import { describe, expect, it } from 'vitest';
import { MAX_BYTES, MAX_ZEILEN, PFLICHT_SPALTEN, pruefeDatei } from './einlesen.ts';

// Kopfzeile wie im «Aktualisierungsexport Privatpersonen» von Fairgate; Daten erfunden (DS-08).
const KOPF =
	'Kontakt-ID;Vorname;Nachname;Geschlecht;Primäre E-Mail;Handy;Geburtsdatum;Mitgliedschaft;PLZ (Rg.);Ort (Rg.);Strasse (Rg.);Lizenzen [2/2]';
const PFLICHT = 'Kontakt-ID;Vorname;Nachname;Strasse (Rg.);PLZ (Rg.);Ort (Rg.);Primäre E-Mail';
/** Zeile zum Kopf `KOPF`; leere Felder für alles, was nicht angegeben ist. */
const fg = (z: {
	id?: string;
	vorname?: string;
	nachname?: string;
	geschlecht?: string;
	email?: string;
	handy?: string;
	geburtsdatum?: string;
	plz?: string;
}) =>
	[
		z.id ?? '1000001',
		z.vorname ?? 'Erika',
		z.nachname ?? 'Beispiel',
		z.geschlecht ?? '',
		z.email ?? 'Erika.Beispiel@example.org',
		z.handy ?? '',
		z.geburtsdatum ?? '',
		'Aktivmitglied',
		z.plz ?? '4600',
		'Olten',
		'Musterweg 1',
		''
	].join(';');
const ERIKA = fg({});
const MAX = fg({
	id: '1000002',
	vorname: 'Max',
	nachname: 'Muster',
	email: 'max.muster@example.org'
});

function ok(text: string) {
	const r = pruefeDatei(text, 2026);
	if (!r.ok) throw new Error(`erwartet: ok, war ${r.grund}`);
	return r;
}

describe('pruefeDatei', () => {
	it('A-MITGLIED-07, #46: Fairgate-Export – Kontakt-ID, Primäre E-Mail, Adresse (Rg.) übernommen', () => {
		const r = ok(`\uFEFF${KOPF}\n${ERIKA}\n${MAX}\n`);
		expect(r.fehlerhaft).toEqual([]);
		expect(r.gueltig.map((g) => g.zeile)).toEqual([2, 3]);
		expect(r.gueltig[0].angaben).toMatchObject({
			mitgliedernummer: '1000001',
			strasse: 'Musterweg 1',
			plz: '4600',
			ort: 'Olten',
			email: 'erika.beispiel@example.org',
			telefon: null,
			geschlecht: null,
			geburtsdatum: null,
			jahrgang: null
		});
	});

	it('#46: Geschlecht 1 → m, 2 → w, 3 und leer → leer; anderes ist ein Zeilenfehler', () => {
		const r = ok(
			[
				KOPF,
				fg({ id: '1', email: 'a@example.org', geschlecht: '1' }),
				fg({ id: '2', email: 'b@example.org', geschlecht: '2' }),
				fg({ id: '3', email: 'c@example.org', geschlecht: '3' }),
				fg({ id: '4', email: 'd@example.org', geschlecht: '4' })
			].join('\n')
		);
		expect(r.gueltig.map((g) => g.angaben.geschlecht)).toEqual(['m', 'w', null]);
		expect(r.fehlerhaft).toEqual([
			{ zeile: 5, name: 'Erika Beispiel', fehler: { geschlecht: '1, 2, 3 oder leer' } }
		]);
	});

	it('#46: Geschlecht mit dem Namen einer Objekt-Eigenschaft ist derselbe Zeilenfehler', () => {
		const r = ok(`${KOPF}\n${fg({ geschlecht: 'constructor' })}\n`);
		expect(r.fehlerhaft[0].fehler).toEqual({ geschlecht: '1, 2, 3 oder leer' });
	});

	it('#46: Spaltennamen mit doppeltem Leerzeichen oder zerlegtem Umlaut werden erkannt', () => {
		const kopf =
			'Kontakt-ID;Vorname;Nachname;Strasse  (Rg.);PLZ (Rg.);Ort (Rg.);Prima\u0308re E-Mail';
		const r = ok(`${kopf}\n1000001;Erika;Beispiel;Weg 1;4600;Olten;e@example.org\n`);
		expect(r.gueltig[0].angaben).toMatchObject({ strasse: 'Weg 1', email: 'e@example.org' });
	});

	it('#46: Geburtsdatum TT.MM.JJJJ wird gespeichert, der Jahrgang folgt daraus', () => {
		const r = ok(`${KOPF}\n${fg({ geburtsdatum: '01.02.1980' })}\n`);
		expect(r.gueltig[0].angaben).toMatchObject({ geburtsdatum: '1980-02-01', jahrgang: 1980 });
	});

	it('#46: ungültiges Geburtsdatum ist ein Zeilenfehler ohne den Wert', () => {
		const r = ok(`${KOPF}\n${fg({ geburtsdatum: '31.04.1990' })}\n`);
		expect(r.fehlerhaft[0].fehler).toEqual({
			geburtsdatum: 'TT.MM.JJJJ, ein echtes Datum ab 1900'
		});
		expect(JSON.stringify(r.fehlerhaft)).not.toContain('31.04');
	});

	it('#46: Handy wird bereinigt; passt es nicht, bleibt Telefon leer und die Zeile gilt', () => {
		const r = ok(
			[
				KOPF,
				fg({ id: '1', email: 'a@example.org', handy: '+41 (0)00 000 00 00' }),
				fg({ id: '2', email: 'b@example.org', handy: 'abc' })
			].join('\n')
		);
		expect(r.fehlerhaft).toEqual([]);
		expect(r.gueltig.map((g) => [g.angaben.telefon, g.handyLeer])).toEqual([
			['+41 00 000 00 00', false],
			[null, true]
		]);
	});

	it('#46: Spaltennamen ohne Rücksicht auf Gross-/Kleinschreibung und Reihenfolge', () => {
		const r = ok(
			'primäre e-mail,KONTAKT-ID,nachname,vorname,ort (rg.),plz (rg.),strasse (rg.)\n' +
				'e@example.org,1000009,Beispiel,Erika,Olten,4600,Weg 1\n'
		);
		expect(r.gueltig[0].angaben).toMatchObject({ mitgliedernummer: '1000009', vorname: 'Erika' });
	});

	it('#46: Pflichtspalten sind die Fairgate-Namen der Pflichtfelder', () => {
		expect(PFLICHT_SPALTEN.join(';')).toBe(PFLICHT);
	});

	it('#46: weitere Spalten werden übersprungen und genannt, fehlende freiwillige auch', () => {
		const r = ok(
			`${PFLICHT};Mitgliedschaft;Lizenzen [2/2]\n1000001;Erika;Beispiel;Weg 1;4600;Olten;e@example.org;x;y\n`
		);
		expect(r.uebersprungen).toEqual(['Mitgliedschaft', 'Lizenzen [2/2]']);
		expect(r.ohne).toEqual(['Geschlecht', 'Handy', 'Geburtsdatum']);
		const voll = ok(`${KOPF}\n${ERIKA}\n`);
		expect(voll.ohne).toEqual([]);
	});

	it('#46: fehlende Pflichtspalten und doppelte Spalten sind ein Fehler der Datei, mit Fairgate-Namen', () => {
		expect(
			pruefeDatei('Kontakt-ID;Vorname;Vorname;Nachname;Primäre E-Mail\nx;y;z;w;v\n', 2026)
		).toEqual({
			ok: false,
			grund: 'spalten',
			fehlend: ['Strasse (Rg.)', 'PLZ (Rg.)', 'Ort (Rg.)'],
			doppelt: ['Vorname']
		});
	});

	it('#46: die alte MyTCO-Vorlage wird abgewiesen', () => {
		const r = pruefeDatei(
			'mitgliedernummer;vorname;nachname;strasse;plz;ort;email\nA1;Erika;Beispiel;Weg 1;4600;Olten;e@example.org\n',
			2026
		);
		expect(r).toMatchObject({ ok: false, grund: 'spalten' });
	});

	it('A-MITGLIED-07: leere Datei, nur Kopf, offenes Anführungszeichen', () => {
		expect(pruefeDatei('', 2026)).toEqual({ ok: false, grund: 'leer' });
		expect(pruefeDatei(`${KOPF}\n`, 2026)).toEqual({ ok: false, grund: 'keine-zeilen' });
		expect(pruefeDatei(`${KOPF}\n"A1;x\n`, 2026)).toEqual({
			ok: false,
			grund: 'anfuehrungszeichen'
		});
	});

	it('A-MITGLIED-07: Windows-1252 statt UTF-8 (Ersatzzeichen) ist ein Fehler der Datei', () => {
		const text = `${KOPF}\n${fg({ nachname: 'M\uFFFDller' })}\n`;
		expect(pruefeDatei(text, 2026)).toEqual({ ok: false, grund: 'kodierung' });
	});

	it('A-MITGLIED-07: höchstens 400 KB (UTF-8-Bytes)', () => {
		const kopf = `${KOPF}\n`;
		// Auf n Bytes auffüllen: «ä» in «Primäre» zählt schon zwei.
		const basis = `${kopf}${ERIKA}\n`;
		const mehr = new TextEncoder().encode(basis).length - basis.length;
		const fuellung = (n: number) => basis.padEnd(n - mehr, ' ');
		expect(MAX_BYTES).toBe(400 * 1024);
		expect(pruefeDatei(fuellung(MAX_BYTES), 2026).ok).toBe(true);
		expect(pruefeDatei(fuellung(MAX_BYTES + 1), 2026)).toEqual({ ok: false, grund: 'zu-gross' });
		// «ü» zählt zwei Bytes: gleich viele Zeichen, ein Byte zu viel
		expect(pruefeDatei(fuellung(MAX_BYTES).replace('Erika', 'Erikü'), 2026)).toEqual({
			ok: false,
			grund: 'zu-gross'
		});
	});

	it('A-MITGLIED-07: höchstens 2000 Datenzeilen', () => {
		const zeilen = (n: number) =>
			Array.from({ length: n }, (_, i) => fg({ id: `${i}`, email: `e${i}@example.org` }));
		expect(MAX_ZEILEN).toBe(2000);
		expect(pruefeDatei([KOPF, ...zeilen(2000)].join('\n'), 2026).ok).toBe(true);
		expect(pruefeDatei([KOPF, ...zeilen(2001)].join('\n'), 2026)).toEqual({
			ok: false,
			grund: 'zu-viele-zeilen'
		});
	});

	it('A-MITGLIED-07: Zeilenfehler je Feld, ohne den Wert im Text, mit Name', () => {
		const r = ok(`${KOPF}\n${MAX}\n${fg({ plz: '46', email: 'kein-at' })}\n`);
		expect(r.gueltig.map((g) => g.zeile)).toEqual([2]);
		expect(r.fehlerhaft).toEqual([
			{
				zeile: 3,
				name: 'Erika Beispiel',
				fehler: { plz: '4 Ziffern', email: 'keine gültige E-Mail-Adresse' }
			}
		]);
		expect(JSON.stringify(r.fehlerhaft)).not.toContain('kein-at');
	});

	it('A-MITGLIED-07: falsche Zahl der Felder', () => {
		const r = ok(`${KOPF}\nA1;Erika;Beispiel\n`);
		expect(r.fehlerhaft).toEqual([
			{ zeile: 2, name: 'Erika Beispiel', fehler: { zeile: '3 Felder statt 12' } }
		]);
	});

	it('A-MITGLIED-07: leere Spalten am Ende (Excel) sind erlaubt, solange sie leer sind', () => {
		const r = ok(`${KOPF};;\n${ERIKA};;\n${MAX};x\n`);
		expect(r.gueltig.map((g) => g.zeile)).toEqual([2]);
		expect(r.fehlerhaft).toEqual([
			{ zeile: 3, name: 'Max Muster', fehler: { zeile: '13 Felder statt 12' } }
		]);
	});

	it('A-MITGLIED-07: Nummer fehlt ist ein Fehler (Pflicht beim Einlesen)', () => {
		const r = ok(`${KOPF}\n${fg({ id: '' })}\n`);
		expect(r.fehlerhaft[0].fehler).toEqual({ mitgliedernummer: 'fehlt' });
	});

	it('A-MITGLIED-07: Nummer oder E-Mail doppelt in der Datei – alle betroffenen Zeilen', () => {
		const r = ok(
			[
				KOPF,
				fg({ id: 'A1' }),
				fg({ id: 'a1', vorname: 'Erik', nachname: 'Anders', email: 'erik@example.org' }),
				MAX,
				fg({ id: 'D4', vorname: 'Maxi', nachname: 'Muster', email: 'MAX.MUSTER@example.org' }),
				fg({ id: 'E5', vorname: 'Eva', nachname: 'Einzel', email: 'eva@example.org' })
			].join('\n')
		);
		expect(r.gueltig.map((g) => g.zeile)).toEqual([6]);
		expect(r.fehlerhaft.map((f) => [f.zeile, f.fehler])).toEqual([
			[2, { mitgliedernummer: 'kommt in der Datei mehrfach vor' }],
			[3, { mitgliedernummer: 'kommt in der Datei mehrfach vor' }],
			[4, { email: 'kommt in der Datei mehrfach vor' }],
			[5, { email: 'kommt in der Datei mehrfach vor' }]
		]);
	});

	it('A-MITGLIED-07: Doppel mit einer fehlerhaften Zeile hält auch die gültige zurück', () => {
		const r = ok(
			`${KOPF}\n${ERIKA}\n${fg({ id: 'X9', nachname: 'Zwei', plz: '46', email: ' erika.beispiel@EXAMPLE.org ' })}\n`
		);
		expect(r.gueltig).toEqual([]);
		expect(r.fehlerhaft.map((f) => [f.zeile, f.fehler])).toEqual([
			[2, { email: 'kommt in der Datei mehrfach vor' }],
			[3, { plz: '4 Ziffern', email: 'kommt in der Datei mehrfach vor' }]
		]);
	});

	it('A-MITGLIED-07: Kodierung vor Grösse – viele Ersatzzeichen melden «kodierung»', () => {
		const text = `${KOPF}\n${fg({ vorname: 'M\uFFFD' })}\n`.padEnd(MAX_BYTES - 10, '\uFFFD');
		expect(pruefeDatei(text, 2026)).toEqual({ ok: false, grund: 'kodierung' });
	});

	it('#46: ohne Kopfzeile nennt der Fehler nur Fairgate-Namen, keine Angaben', () => {
		const r = pruefeDatei(`${ERIKA}\n${MAX}\n`, 2026);
		if (r.ok || r.grund !== 'spalten') throw new Error('erwartet: spalten');
		expect(r.fehlend).toEqual([
			'Kontakt-ID',
			'Vorname',
			'Nachname',
			'Strasse (Rg.)',
			'PLZ (Rg.)',
			'Ort (Rg.)',
			'Primäre E-Mail'
		]);
		expect(JSON.stringify(r)).not.toContain('Beispiel');
	});

	it('#46: übersprungene Spalten höchstens fünf mit Namen, je höchstens 30 Zeichen, dann die Zahl', () => {
		const viele = Array.from(
			{ length: 8 },
			(_, i) => `Zusatzspalte ${i} mit einem sehr langen Namen`
		);
		const r = ok(
			`${PFLICHT};${viele.join(';')}\n1000001;Erika;Beispiel;Weg 1;4600;Olten;e@example.org${';'.repeat(8)}\n`
		);
		expect(r.uebersprungen).toHaveLength(6);
		expect(r.uebersprungen.every((s) => s.length <= 30)).toBe(true);
		expect(r.uebersprungen.at(-1)).toBe('und 3 weitere');
	});

	it('A-MITGLIED-07: Name höchstens 100 Zeichen, ohne Leerraum am Rand', () => {
		const lang = 'x'.repeat(150);
		const r = ok(`${KOPF}\n${fg({ vorname: ` ${lang} ` })}\n`);
		expect(r.fehlerhaft[0].name).toHaveLength(100);
		expect(r.fehlerhaft[0].name.startsWith('x')).toBe(true);
	});
});
