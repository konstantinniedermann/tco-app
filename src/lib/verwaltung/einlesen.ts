// A-MITGLIED-07: Einleseschema für Seite und Server. Durchgesetzt wird auf dem Server
// (`server/admin/einlesen.ts`); die Seite prüft die Grösse nur, um sich die Anfrage zu sparen.
import type { Feld } from '../server/admin/angaben.ts';
import type { DateiFehler } from '../server/admin/einlesen.ts';
import { FELD_NAMEN } from '../feld-namen.ts';

// Unter der Grenze des Servers für eine Anfrage (512 KB), samt JSON-Hülle (Projektleiter, 08.11.2026).
export const MAX_BYTES = 400 * 1024;
export const MAX_ZEILEN = 2000;

/**
 * #46: Die Spalten des Fairgate-Exports «Aktualisierungsexport Privatpersonen», in der Reihenfolge
 * des Exports, mit dem Feld in MyTCO und der Regel für die Seite. Weitere Spalten übernimmt MyTCO
 * nicht.
 */
export const SPALTEN: readonly { spalte: string; feld: Feld; pflicht: boolean; form: string }[] = [
	{
		spalte: 'Kontakt-ID',
		feld: 'mitgliedernummer',
		pflicht: true,
		form: 'die Kontakt-ID, nicht «Kontakt-ID Verein»'
	},
	{ spalte: 'Vorname', feld: 'vorname', pflicht: true, form: 'höchstens 100 Zeichen' },
	{ spalte: 'Nachname', feld: 'nachname', pflicht: true, form: 'höchstens 100 Zeichen' },
	{
		spalte: 'Geschlecht',
		feld: 'geschlecht',
		pflicht: false,
		form: '1 männlich, 2 weiblich; 3 oder leer bleibt leer'
	},
	{ spalte: 'Primäre E-Mail', feld: 'email', pflicht: true, form: 'eine Adresse je Mitglied' },
	{
		spalte: 'Handy',
		feld: 'telefon',
		pflicht: false,
		form: 'passt die Nummer nicht, bleibt das Telefon leer'
	},
	{
		spalte: 'Geburtsdatum',
		feld: 'geburtsdatum',
		pflicht: false,
		form: 'TT.MM.JJJJ; der Jahrgang folgt daraus'
	},
	{ spalte: 'PLZ (Rg.)', feld: 'plz', pflicht: true, form: '4 Ziffern' },
	{ spalte: 'Ort (Rg.)', feld: 'ort', pflicht: true, form: 'höchstens 100 Zeichen' },
	{ spalte: 'Strasse (Rg.)', feld: 'strasse', pflicht: true, form: 'höchstens 100 Zeichen' }
];

/** Die Pflichtspalten mit Fairgate-Namen, in der Reihenfolge der Angaben. */
export const PFLICHT_SPALTEN: readonly string[] = (
	['mitgliedernummer', 'vorname', 'nachname', 'strasse', 'plz', 'ort', 'email'] as const
).map((f) => SPALTEN.find((s) => s.feld === f)!.spalte);

/** Satz zum Fehler der ganzen Datei (UI-06: was tun). */
export function dateiFehlerText(f: DateiFehler): string {
	switch (f.grund) {
		case 'leer':
			return 'Die Datei ist leer.';
		case 'keine-zeilen':
			return 'Die Datei enthält nur die Kopfzeile, keine Mitglieder.';
		case 'zu-gross':
			return 'Die Datei ist grösser als 400 KB. Teile sie auf und lies die Teile nacheinander ein.';
		case 'zu-viele-zeilen':
			return `Die Datei hat mehr als ${MAX_ZEILEN} Zeilen. Teile sie auf und lies die Teile nacheinander ein.`;
		case 'kodierung':
			return 'Die Datei ist nicht als UTF-8 gespeichert, Umlaute gingen verloren. In Excel: Datei › Speichern unter › «CSV UTF-8».';
		case 'anfuehrungszeichen':
			return 'In der Datei ist ein Anführungszeichen nicht geschlossen.';
		case 'spalten': {
			const teile = [
				f.fehlend.length
					? `Im Fairgate-Export fehlen Spalten: ${f.fehlend.join(', ')}. In Fairgate die Spalten in der Kontakttabelle einblenden und neu exportieren.`
					: '',
				f.doppelt.length
					? `Im Fairgate-Export kommen Spalten mehrfach vor: ${f.doppelt.join(', ')}.`
					: ''
			].filter(Boolean);
			return teile.join(' ');
		}
	}
}

/** Fairgate-Name der Spalte eines Felds; Felder ohne Spalte (Jahrgang) mit ihrem Namen in MyTCO. */
const spaltenName = (feld: Feld) =>
	SPALTEN.find((s) => s.feld === feld)?.spalte ?? FELD_NAMEN[feld];

/** «PLZ (Rg.): 4 Ziffern · Primäre E-Mail: fehlt»; eine falsche Feldzahl steht ohne Feldname. */
export function zeilenFehlerText(fehler: Partial<Record<Feld | 'zeile', string>>): string {
	return Object.entries(fehler)
		.map(([feld, text]) => (feld === 'zeile' ? text : `${spaltenName(feld as Feld)}: ${text}`))
		.join(' · ');
}

export const VORHANDEN_GRUND = {
	nummer: 'gleiche Kontakt-ID',
	email: 'gleiche E-Mail',
	beides: 'gleiche Kontakt-ID und E-Mail'
} as const;
