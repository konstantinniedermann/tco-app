// Werkzeug für den Probelauf der Testgruppe (#40): wandelt den Fairgate-Export «Aktualisierungsexport
// Privatpersonen» (CSV) in die Einlese-Vorlage von MyTCO (Verwaltung › Einlesen) um.
// Aufruf: make fairgate-vorlage EXPORT=intern/fairgate/<export>.csv ZIEL=intern/fairgate/<ziel>.csv
// Die Dateien enthalten echte Mitgliederdaten und liegen nur im gitignorierten Ordner intern/.
// Ausgabe: nur Anzahlen und Spaltennamen, nie ein Wert (DS-06, SI-05). Kein Ersatz für #46.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { leseCsv } from '../src/lib/server/admin/csv.ts';
import { pruefeDatei } from '../src/lib/server/admin/einlesen.ts';
import { SPALTEN } from '../src/lib/verwaltung/einlesen.ts';

type Feld = (typeof SPALTEN)[number]['spalte'];

export type Umwandlung =
	{ ok: true; csv: string; zeilen: number; telefonLeer: number } | { ok: false; fehler: string };

// Fairgate-Spalte → Feld der Vorlage, sofern 1:1. Geschlecht, Handy und Geburtsdatum werden umgeformt;
// Mitgliedschaft und Lizenzen (eine Art, keine Nummer) speichert MyTCO nicht.
const EINS_ZU_EINS: [string, Feld][] = [
	['Kontakt-ID', 'mitgliedernummer'],
	['Vorname', 'vorname'],
	['Nachname', 'nachname'],
	['Strasse (Rg.)', 'strasse'],
	['PLZ (Rg.)', 'plz'],
	['Ort (Rg.)', 'ort'],
	['Primäre E-Mail', 'email']
];
const NOETIG = [...EINS_ZU_EINS.map(([s]) => s), 'Geschlecht', 'Handy', 'Geburtsdatum'];
// Nur dieser Code ist bestätigt (PL, 30.11.2026); jeder andere bricht ab, statt zu raten.
const GESCHLECHT: Record<string, 'm'> = { '1': 'm' };

/** Wie die Vorlage es verlangt: nur Ziffern, Leerzeichen und +, 6–20 Zeichen; sonst leer. */
function telefon(roh: string): string {
	const sauber = roh
		.replace(/\(0\)/g, '')
		.replace(/[^\d +]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
	return sauber.length >= 6 && sauber.length <= 20 ? sauber : '';
}

function csvFeld(wert: string): string {
	return /[;"\r\n]/.test(wert) ? `"${wert.replace(/"/g, '""')}"` : wert;
}

/** Das Ziel enthält echte Daten: nur unter `<wurzel>/intern/`, dem gitignorierten Ordner. */
export function zielErlaubt(ziel: string, wurzel: string): boolean {
	return resolve(wurzel, ziel).startsWith(resolve(wurzel, 'intern') + sep);
}

export function wandleUm(text: string): Umwandlung {
	const csv = leseCsv(text);
	if (!csv.ok) return { ok: false, fehler: `Datei nicht lesbar (${csv.grund})` };
	// leseCsv liefert die Kopfzeile getrimmt und klein geschrieben.
	const kopf = csv.kopf;
	const fehlt = NOETIG.find((s) => !kopf.includes(s.toLowerCase()));
	if (fehlt) return { ok: false, fehler: `Spalte fehlt: ${fehlt}` };
	const spalte = (felder: string[], name: string) =>
		(felder[kopf.indexOf(name.toLowerCase())] ?? '').trim();

	const zeilen: string[] = [];
	let telefonLeer = 0;
	for (const { nummer, felder } of csv.zeilen) {
		const fehler = (text: string): Umwandlung => ({
			ok: false,
			fehler: `Zeile ${nummer}: ${text}`
		});
		const geschlecht = GESCHLECHT[spalte(felder, 'Geschlecht')];
		if (!geschlecht) return fehler('Geschlecht hat einen unbekannten Code');
		if (!/^\d{4}$/.test(spalte(felder, 'PLZ (Rg.)')))
			return fehler('PLZ (Rg.) hat nicht 4 Ziffern');
		const datum = /^\d{2}\.\d{2}\.(\d{4})$/.exec(spalte(felder, 'Geburtsdatum'));
		if (!datum) return fehler('Geburtsdatum nicht in der Form TT.MM.JJJJ');
		const handy = telefon(spalte(felder, 'Handy'));
		if (handy === '' && spalte(felder, 'Handy') !== '') telefonLeer++;

		const werte: Record<Feld, string> = {
			...(Object.fromEntries(SPALTEN.map((s) => [s.spalte, ''])) as Record<Feld, string>),
			...Object.fromEntries(EINS_ZU_EINS.map(([s, f]) => [f, spalte(felder, s)])),
			telefon: handy,
			geschlecht,
			jahrgang: datum[1]
		};
		zeilen.push(SPALTEN.map((s) => csvFeld(werte[s.spalte])).join(';'));
	}
	const kopfzeile = SPALTEN.map((s) => s.spalte).join(';');
	return {
		ok: true,
		csv: `${[kopfzeile, ...zeilen].join('\n')}\n`,
		zeilen: zeilen.length,
		telefonLeer
	};
}

function main(args: string[]): void {
	const [quelle, ziel] = args;
	if (!quelle || !ziel) {
		console.error('fairgate-vorlage: Aufruf mit EXPORT=<export.csv> ZIEL=<ziel.csv>');
		process.exitCode = 1;
		return;
	}
	if (!zielErlaubt(ziel, process.cwd())) {
		console.error('fairgate-vorlage: ZIEL muss unter intern/ liegen (gitignoriert)');
		process.exitCode = 1;
		return;
	}
	const r = wandleUm(readFileSync(quelle, 'utf8'));
	if (!r.ok) {
		console.error(`fairgate-vorlage: ${r.fehler}`);
		process.exitCode = 1;
		return;
	}
	writeFileSync(ziel, r.csv, { mode: 0o600 });
	const p = pruefeDatei(r.csv, new Date().getFullYear());
	console.log(
		`fairgate-vorlage: ${r.zeilen} Zeilen geschrieben, Telefon leer gelassen: ${r.telefonLeer}`
	);
	if (!p.ok) {
		console.log(`fairgate-vorlage: Prüfung der Vorlage: Datei-Fehler (${p.grund})`);
		process.exitCode = 1;
		return;
	}
	const felder = [...new Set(p.fehlerhaft.flatMap((z) => Object.keys(z.fehler)))];
	console.log(
		`fairgate-vorlage: gültig ${p.gueltig.length}, fehlerhaft ${p.fehlerhaft.length}` +
			(felder.length ? ` (Spalten: ${felder.join(', ')})` : '')
	);
}

if (import.meta.main) main(process.argv.slice(2));
