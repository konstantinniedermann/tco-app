import { LIZENZNUMMER_FEHLER, lizenznummerInForm } from '../../lizenznummer.ts';

export const FELDER = [
	'mitgliedernummer',
	'vorname',
	'nachname',
	'strasse',
	'plz',
	'ort',
	'email',
	'telefon',
	'geschlecht',
	'geburtsdatum',
	'jahrgang',
	'lizenznummer'
] as const;

export type Feld = (typeof FELDER)[number];

// Annahme K-19.2: Diese Felder führt der Verein zusätzlich in Fairgate; ändert sie das Mitglied
// selbst (oder merkt die Verwaltung ihre Änderung vor), steht es auf der Liste «Für Fairgate».
// Die Lizenznummer gehört nicht dazu.
export const FAIRGATE_FELDER: readonly Feld[] = ['email', 'telefon', 'strasse', 'plz', 'ort'];

export type Angaben = {
	mitgliedernummer: string | null;
	vorname: string;
	nachname: string;
	strasse: string;
	plz: string;
	ort: string;
	email: string;
	telefon: string | null;
	geschlecht: 'w' | 'm' | null;
	/** ISO `JJJJ-MM-TT`. */
	geburtsdatum: string | null;
	jahrgang: number | null;
	lizenznummer: string | null;
};

export type Pruefung =
	{ ok: true; angaben: Angaben } | { ok: false; fehler: Partial<Record<Feld, string>> };

const MAX_TEXT = 100;
const MAX_EMAIL = 254;

// Domain aus Teilen ohne Punkt: keine leeren Teile wie in «a@example..org».
const ADRESSE = /^[^\s@,;<>]+@[^\s@,;<>.]+(?:\.[^\s@,;<>.]+)+$/;
// Steuerzeichen (Cc) und unsichtbare Formatzeichen (Cf, z. B. Nullbreite, Schreibrichtung).
const STEUERZEICHEN = /[\p{Cc}\p{Cf}]/u;

/** Fehlertext für eine getrimmte, klein geschriebene E-Mail-Adresse, `null` wenn sie gültig ist. */
export function emailFehler(email: string): string | null {
	if (email === '') return 'fehlt';
	if (email.length > MAX_EMAIL || !ADRESSE.test(email) || STEUERZEICHEN.test(email)) {
		return 'keine gültige E-Mail-Adresse';
	}
	return null;
}

const DATUM_FEHLER = 'TT.MM.JJJJ, ein echtes Datum ab 1900';

/** Form einer Telefonnummer; das Einlesen lässt ein Handy, das nicht passt, leer. */
export const TELEFON = /^[\d +]{6,20}$/;

/**
 * Liest ein Geburtsdatum als `TT.MM.JJJJ`, `T.M.JJJJ` (Fairgate, Excel) oder `JJJJ-MM-TT` (wie
 * gespeichert). Ergibt ISO, `null` für leer oder `'ungueltig'`: kein echtes Datum, vor 1900 oder
 * nach dem Jahr `jahr`.
 */
export function leseDatum(text: string, jahr: number): string | null | 'ungueltig' {
	if (text === '') return null;
	const punkt = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
	const [t, m, j] = punkt
		? [punkt[1], punkt[2], punkt[3]]
		: iso
			? [iso[3], iso[2], iso[1]]
			: ['', '', ''];
	const [tag, monat, jj] = [Number(t), Number(m), Number(j)];
	if (!punkt && !iso) return 'ungueltig';
	const datum = new Date(Date.UTC(jj, monat - 1, tag));
	const echt =
		datum.getUTCFullYear() === jj &&
		datum.getUTCMonth() === monat - 1 &&
		datum.getUTCDate() === tag;
	if (!echt || jj < 1900 || jj > jahr) return 'ungueltig';
	return `${j}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
}

/**
 * Prüft und normalisiert Mitgliederangaben aus Formular, CSV oder Befehl. Leere freiwillige
 * Felder werden `null` (die Datenbank kennt keine leeren Zeichenketten). Unbekannte Schlüssel
 * werden ignoriert. `lizenznummerBisher` ist die gespeicherte Lizenznummer: Bleibt sie
 * unverändert, gilt sie auch in einer älteren Form, damit sie das Speichern anderer Angaben nicht
 * sperrt.
 */
export function pruefeAngaben(
	roh: unknown,
	opt: { nummerPflicht: boolean; jahr: number; lizenznummerBisher?: string | null }
): Pruefung {
	if (roh === null || typeof roh !== 'object' || Array.isArray(roh)) {
		return { ok: false, fehler: { vorname: 'fehlt' } };
	}
	const eingabe = roh as Record<string, unknown>;
	const fehler: Partial<Record<Feld, string>> = {};

	/**
	 * Liest ein Feld als getrimmte Zeichenkette. `undefined`/`null` ergeben `''`. Zahlen gelten
	 * nur, wo `zahl` es erlaubt ('jahr': endliche Zahl, 'nummer': nicht negative ganze Zahl);
	 * jeder andere Typ setzt den Fehler `'ungültig'` und ergibt `''`.
	 */
	const lies = (feld: Feld, zahl?: 'jahr' | 'nummer'): string => {
		const wert = eingabe[feld];
		if (wert === undefined || wert === null) return '';
		if (typeof wert === 'string') return wert.trim();
		if (
			typeof wert === 'number' &&
			((zahl === 'jahr' && Number.isFinite(wert)) ||
				(zahl === 'nummer' && Number.isSafeInteger(wert) && wert >= 0))
		) {
			return String(wert);
		}
		fehler[feld] = 'ungültig';
		return '';
	};

	const pflicht = (feld: Feld, max = MAX_TEXT): string => {
		const wert = lies(feld);
		if (fehler[feld]) return '';
		if (wert === '') fehler[feld] = 'fehlt';
		else if (wert.length > max) fehler[feld] = `höchstens ${max} Zeichen`;
		else if (STEUERZEICHEN.test(wert))
			fehler[feld] = 'unsichtbares Sonderzeichen, bitte neu eintippen';
		return wert;
	};

	const kennung = (feld: Feld, pflichtig: boolean): string | null => {
		const wert = lies(feld, 'nummer');
		if (fehler[feld]) return null;
		if (wert === '') {
			if (pflichtig) fehler[feld] = 'fehlt';
			return null;
		}
		if (!/^[A-Za-z0-9]{1,20}$/.test(wert)) {
			fehler[feld] = '1–20 Ziffern oder Buchstaben';
			return null;
		}
		return wert;
	};

	const mitgliedernummer = kennung('mitgliedernummer', opt.nummerPflicht);
	const vorname = pflicht('vorname');
	const nachname = pflicht('nachname');
	const strasse = pflicht('strasse');
	const ort = pflicht('ort');

	const plz = lies('plz');
	if (fehler.plz) {
		// bereits als ungültig markiert
	} else if (plz === '') fehler.plz = 'fehlt';
	else if (!/^\d{4}$/.test(plz)) fehler.plz = '4 Ziffern';

	const email = lies('email').toLowerCase();
	if (!fehler.email) {
		const f = emailFehler(email);
		if (f) fehler.email = f;
	}

	let telefon: string | null = lies('telefon');
	if (telefon === '') telefon = null;
	else if (!TELEFON.test(telefon)) {
		fehler.telefon = '6–20 Zeichen aus Ziffern, Leerzeichen und +';
		telefon = null;
	}

	let geschlecht: 'w' | 'm' | null = null;
	const g = lies('geschlecht');
	if (g === 'w' || g === 'm') geschlecht = g;
	else if (g !== '') fehler.geschlecht = 'w, m oder leer';

	let geburtsdatum: string | null = null;
	const dText = lies('geburtsdatum');
	if (!fehler.geburtsdatum) {
		const d = leseDatum(dText, opt.jahr);
		if (d === 'ungueltig') fehler.geburtsdatum = DATUM_FEHLER;
		else geburtsdatum = d;
	}

	let jahrgang: number | null = null;
	const jText = lies('jahrgang', 'jahr');
	if (jText !== '') {
		const zahl = /^\d{4}$/.test(jText) ? Number(jText) : NaN;
		if (zahl >= 1900 && zahl <= opt.jahr) jahrgang = zahl;
		else fehler.jahrgang = `vierstellig, zwischen 1900 und ${opt.jahr}`;
	}
	// Ist ein Geburtsdatum gesetzt, ist der Jahrgang sein Jahr.
	if (geburtsdatum !== null && !fehler.jahrgang) {
		const jahrDesDatums = Number(geburtsdatum.slice(0, 4));
		if (jahrgang === null) jahrgang = jahrDesDatums;
		else if (jahrgang !== jahrDesDatums) fehler.jahrgang = 'passt nicht zum Geburtsdatum';
	}

	// Nur Text: Als Zahl ginge eine führende Null verloren.
	let lizenznummer: string | null = lies('lizenznummer');
	if (fehler.lizenznummer || lizenznummer === '') lizenznummer = null;
	else if (lizenznummer !== opt.lizenznummerBisher) {
		lizenznummer = lizenznummerInForm(lizenznummer);
		if (lizenznummer === null) fehler.lizenznummer = LIZENZNUMMER_FEHLER;
	}

	if (Object.keys(fehler).length > 0) return { ok: false, fehler };
	return {
		ok: true,
		angaben: {
			mitgliedernummer,
			vorname,
			nachname,
			strasse,
			plz,
			ort,
			email,
			telefon,
			geschlecht,
			geburtsdatum,
			jahrgang,
			lizenznummer
		}
	};
}

const TEXT_ODER_LEER = new Set<Feld>([
	'mitgliedernummer',
	'telefon',
	'geburtsdatum',
	'lizenznummer'
]);

/**
 * Liest den Stand, den die Seite beim Laden erhalten hat (`Detail.angaben`, mitgeschickt beim
 * Speichern). Er wird nur verglichen, nicht gespeichert, darum ohne Normalisierung; `null`, wenn
 * die Form nicht stimmt.
 */
export function leseStand(roh: unknown): Angaben | null {
	if (roh === null || typeof roh !== 'object' || Array.isArray(roh)) return null;
	const s = roh as Record<string, unknown>;
	for (const feld of FELDER) {
		// Eine Seite, die vor dem Update geladen wurde, kennt das Geburtsdatum noch nicht (#46).
		const wert = feld === 'geburtsdatum' ? (s[feld] ?? null) : s[feld];
		const ok =
			feld === 'jahrgang'
				? wert === null || typeof wert === 'number'
				: feld === 'geschlecht'
					? wert === null || wert === 'w' || wert === 'm'
					: typeof wert === 'string' || (wert === null && TEXT_ODER_LEER.has(feld));
		if (!ok) return null;
	}
	return {
		...Object.fromEntries(FELDER.map((f) => [f, s[f]])),
		geburtsdatum: s.geburtsdatum ?? null
	} as Angaben;
}
