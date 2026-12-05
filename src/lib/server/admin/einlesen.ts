// A-MITGLIED-07, Etappe 2b: Mitglieder aus dem Fairgate-Export (CSV) einlesen (#46). Die Datei
// lebt nur im Arbeitsspeicher; sie wird weder gespeichert noch geloggt (SI-05, DS-06).
import { inArray, sql } from 'drizzle-orm';
import { jahrInZuerich } from '../datum.ts';
import type { Db, DbOderTx } from '../db/index.ts';
import { konto, mitglied } from '../db/schema.ts';
import { pruefeAngaben, TELEFON, type Angaben, type Feld } from './angaben.ts';
import { leseCsv } from './csv.ts';
import { vergebenesFeld } from './mitglieder.ts';
import { schreibeVerlaufFuer, type Urheber } from './verlauf.ts';
import { MAX_BYTES, MAX_ZEILEN, PFLICHT_SPALTEN, SPALTEN } from '../../verwaltung/einlesen.ts';

export { MAX_BYTES, MAX_ZEILEN, PFLICHT_SPALTEN };

export type DateiFehler =
	| {
			grund:
				| 'leer'
				| 'zu-gross'
				| 'zu-viele-zeilen'
				| 'kodierung'
				| 'anfuehrungszeichen'
				| 'keine-zeilen';
	  }
	| { grund: 'spalten'; fehlend: string[]; doppelt: string[] };

/** `handyLeer`: Fairgate hatte ein Handy, das nicht zur Regel passt; Telefon bleibt leer. */
export type GueltigeZeile = { zeile: number; angaben: Angaben; handyLeer: boolean };

/** Spalten, die MyTCO nicht übernimmt (`uebersprungen`) oder die als freiwillige fehlen (`ohne`). */
type Spaltenhinweise = { uebersprungen: string[]; ohne: string[] };

/** Fehler je Feld ohne den Wert; `zeile` für eine falsche Zahl der Felder. */
export type FehlerZeile = {
	zeile: number;
	name: string;
	fehler: Partial<Record<Feld | 'zeile', string>>;
};

export type Dateipruefung =
	| ({ ok: true; gueltig: GueltigeZeile[]; fehlerhaft: FehlerZeile[] } & Spaltenhinweise)
	| ({ ok: false } & DateiFehler);

const MEHRFACH = 'kommt in der Datei mehrfach vor';
const MAX_NAME = 100;
// Übersprungene Spaltennamen gehen gekürzt zurück, wie sie in der Datei stehen.
const MAX_UEBERSPRUNGEN = 5;
const MAX_SPALTENNAME = 30;
// Fairgate-Name (klein, wie `leseCsv` den Kopf liefert) → Feld.
const NACH_NAME = new Map(SPALTEN.map((s) => [s.spalte.toLowerCase(), s]));
const GESCHLECHT = new Map([
	['1', 'm'],
	['2', 'w'],
	['3', '']
]);

type Kopf = { felder: (Feld | null)[] } & Spaltenhinweise;

/** Bildet die Kopfzeile auf die Felder ab; `null` steht für eine übersprungene Spalte. */
function pruefeKopf(kopf: string[], original: string[]): Kopf | DateiFehler {
	const gesehen = new Set<string>();
	const doppelt = new Set<string>();
	const uebersprungen: string[] = [];
	const felder = kopf.map((s, i) => {
		const spalte = NACH_NAME.get(s);
		if (!spalte) {
			const name = original[i]?.trim() ?? s;
			uebersprungen.push(
				name.length > MAX_SPALTENNAME ? `${name.slice(0, MAX_SPALTENNAME - 1)}…` : name
			);
			return null;
		}
		(gesehen.has(spalte.spalte) ? doppelt : gesehen).add(spalte.spalte);
		return spalte.feld;
	});
	const fehlend = PFLICHT_SPALTEN.filter((s) => !gesehen.has(s));
	if (fehlend.length + doppelt.size > 0)
		return { grund: 'spalten', fehlend, doppelt: [...doppelt] };
	const ohne = SPALTEN.filter((s) => !s.pflicht && !gesehen.has(s.spalte)).map((s) => s.spalte);
	const benannt = uebersprungen.filter((s) => s !== '');
	const mehr = benannt.length - MAX_UEBERSPRUNGEN;
	return {
		felder,
		uebersprungen: [
			...benannt.slice(0, MAX_UEBERSPRUNGEN),
			...(mehr > 0 ? [`und ${mehr} weitere`] : [])
		],
		ohne
	};
}

/** Wie das Formular es verlangt: nur Ziffern, Leerzeichen und +; «(0)» fällt weg. */
function handy(roh: string): string {
	return roh
		.replace(/\(0\)/g, '')
		.replace(/[^\d +]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

type Gelesen = {
	zeile: number;
	name: string;
	roh: Record<string, string>;
	angaben: Angaben | null;
	fehler: FehlerZeile['fehler'];
	handyLeer: boolean;
};

/** Zeilen mit einem Wert, der in der Datei mehrfach vorkommt (getrimmt, ohne Gross-/Kleinschreibung). */
function mehrfache(zeilen: Gelesen[], feld: Feld): Set<number> {
	const nach = new Map<string, number[]>();
	for (const z of zeilen) {
		const w = (z.roh[feld] ?? '').trim().toLowerCase();
		if (w) nach.set(w, [...(nach.get(w) ?? []), z.zeile]);
	}
	return new Set([...nach.values()].filter((l) => l.length > 1).flat());
}

/** Prüft die Datei als Ganzes und jede Zeile mit derselben Prüfung wie das Formular. */
export function pruefeDatei(text: string, jahr: number): Dateipruefung {
	// Excel speichert «CSV» ohne «UTF-8» in Windows-1252; der Browser macht aus Umlauten U+FFFD.
	// Vor der Grösse prüfen: Jedes Ersatzzeichen braucht drei Bytes statt einem.
	if (text.includes('�')) return { ok: false, grund: 'kodierung' };
	if (new TextEncoder().encode(text).length > MAX_BYTES) return { ok: false, grund: 'zu-gross' };
	const csv = leseCsv(text);
	if (!csv.ok) return { ok: false, grund: csv.grund };

	const kopf = [...csv.kopf];
	while (kopf.length > 0 && kopf.at(-1) === '') kopf.pop();
	const k = pruefeKopf(kopf, csv.kopfOriginal);
	if ('grund' in k) return { ok: false, ...k };
	if (csv.zeilen.length === 0) return { ok: false, grund: 'keine-zeilen' };
	if (csv.zeilen.length > MAX_ZEILEN) return { ok: false, grund: 'zu-viele-zeilen' };

	const gelesen: Gelesen[] = csv.zeilen.map(({ nummer, felder }) => {
		const roh: Record<string, string> = {};
		k.felder.forEach((f, i) => {
			if (f) roh[f] = felder[i] ?? '';
		});
		const name = `${(roh.vorname ?? '').trim()} ${(roh.nachname ?? '').trim()}`
			.trim()
			.slice(0, MAX_NAME);
		const zuViel = felder.slice(kopf.length).some((f) => f.trim() !== '');
		if (felder.length < kopf.length || zuViel) {
			const fehler = { zeile: `${felder.length} Felder statt ${kopf.length}` };
			return { zeile: nummer, name, roh, angaben: null, fehler, handyLeer: false };
		}
		const eigene: FehlerZeile['fehler'] = {};
		const code = (roh.geschlecht ?? '').trim();
		const geschlecht = GESCHLECHT.get(code === '' ? '3' : code);
		if (geschlecht === undefined) eigene.geschlecht = '1, 2, 3 oder leer';
		const telefon = handy(roh.telefon ?? '');
		const handyPasst = TELEFON.test(telefon);
		const handyLeer = (roh.telefon ?? '').trim() !== '' && !handyPasst;
		const p = pruefeAngaben(
			{ ...roh, geschlecht: geschlecht ?? '', telefon: handyPasst ? telefon : '' },
			{ nummerPflicht: true, jahr }
		);
		const fehler = { ...(p.ok ? {} : p.fehler), ...eigene };
		return p.ok && Object.keys(eigene).length === 0
			? { zeile: nummer, name, roh, angaben: p.angaben, fehler: {}, handyLeer }
			: { zeile: nummer, name, roh, angaben: null, fehler, handyLeer };
	});

	// Eindeutigkeit über alle Zeilen, auch fehlerhafte: Sonst käme eine Zeile durch, deren Doppel
	// nur wegen eines anderen Fehlers zurückgehalten wird.
	const nummern = mehrfache(gelesen, 'mitgliedernummer');
	const emails = mehrfache(gelesen, 'email');
	const gueltig: GueltigeZeile[] = [];
	const fehlerhaft: FehlerZeile[] = [];
	for (const z of gelesen) {
		const fehler = { ...z.fehler };
		if (nummern.has(z.zeile)) fehler.mitgliedernummer ??= MEHRFACH;
		if (emails.has(z.zeile)) fehler.email ??= MEHRFACH;
		if (z.angaben && Object.keys(fehler).length === 0) {
			gueltig.push({ zeile: z.zeile, angaben: z.angaben, handyLeer: z.handyLeer });
		} else fehlerhaft.push({ zeile: z.zeile, name: z.name, fehler });
	}
	return { ok: true, gueltig, fehlerhaft, uebersprungen: k.uebersprungen, ohne: k.ohne };
}

export type Vorschau = {
	neu: { zeile: number; name: string }[];
	fehlerhaft: FehlerZeile[];
	vorhanden: { zeile: number; name: string; grund: 'nummer' | 'email' | 'beides' }[];
	/** Neue Zeilen, deren Handy nicht übernommen wird. */
	handyLeer: { zeile: number; name: string }[];
} & Spaltenhinweise;

type Aufteilung = Vorschau & { anzulegen: Angaben[] };

/** Nur der Fehler der Datei, ohne `ok` oder `ergebnis` (für Antworten). */
export function nurFehler(f: DateiFehler): DateiFehler {
	return f.grund === 'spalten'
		? { grund: 'spalten', fehlend: f.fehlend, doppelt: f.doppelt }
		: { grund: f.grund };
}

// Bekannte Nummern und Adressen (klein) unter allen Mitgliedern, jeder Status: Wer schon da ist,
// wird nicht geändert (Abgleich im Rest von #46).
async function bekannte(db: DbOderTx, gueltig: GueltigeZeile[]) {
	const nummern = gueltig.flatMap((z) =>
		z.angaben.mitgliedernummer ? [z.angaben.mitgliedernummer.toLowerCase()] : []
	);
	const emails = gueltig.map((z) => z.angaben.email);
	const kleinNummer = sql<string>`lower(${mitglied.mitgliedernummer})`;
	const kleinEmail = sql<string>`lower(${mitglied.email})`;
	const [n, e] = await Promise.all([
		nummern.length
			? db.select({ wert: kleinNummer }).from(mitglied).where(inArray(kleinNummer, nummern))
			: [],
		db.select({ wert: kleinEmail }).from(mitglied).where(inArray(kleinEmail, emails))
	]);
	return { nummern: new Set(n.map((x) => x.wert)), emails: new Set(e.map((x) => x.wert)) };
}

async function teileAuf(
	db: DbOderTx,
	text: string,
	jetzt: Date
): Promise<({ ok: true } & Aufteilung) | ({ ok: false } & DateiFehler)> {
	const p = pruefeDatei(text, jahrInZuerich(jetzt));
	if (!p.ok) return p;
	const schon = await bekannte(db, p.gueltig);
	const neu: Vorschau['neu'] = [];
	const vorhanden: Vorschau['vorhanden'] = [];
	const handyLeer: Vorschau['handyLeer'] = [];
	const anzulegen: Angaben[] = [];
	for (const { zeile, angaben, handyLeer: ohneHandy } of p.gueltig) {
		const name = `${angaben.vorname} ${angaben.nachname}`.slice(0, MAX_NAME);
		const nummer = schon.nummern.has(angaben.mitgliedernummer?.toLowerCase() ?? '');
		const email = schon.emails.has(angaben.email);
		if (nummer || email) {
			vorhanden.push({
				zeile,
				name,
				grund: nummer && email ? 'beides' : nummer ? 'nummer' : 'email'
			});
		} else {
			neu.push({ zeile, name });
			if (ohneHandy) handyLeer.push({ zeile, name });
			anzulegen.push(angaben);
		}
	}
	return {
		ok: true,
		neu,
		fehlerhaft: p.fehlerhaft,
		vorhanden,
		handyLeer,
		uebersprungen: p.uebersprungen,
		ohne: p.ohne,
		anzulegen
	};
}

/** Vorschau in drei Gruppen; liest nur. */
export async function zeigeVorschau(
	db: DbOderTx,
	text: string,
	jetzt: Date
): Promise<({ ok: true } & Vorschau) | ({ ok: false } & DateiFehler)> {
	const a = await teileAuf(db, text, jetzt);
	if (!a.ok) return a;
	const { neu, fehlerhaft, vorhanden, handyLeer, uebersprungen, ohne } = a;
	return { ok: true, neu, fehlerhaft, vorhanden, handyLeer, uebersprungen, ohne };
}

/**
 * FR-01: legt alle neuen Zeilen in einer Transaktion an (Mitglied und Konto ohne Brief-Code).
 * Die Datei wird dafür erneut geprüft; stimmt die Zahl der neuen Zeilen nicht mehr mit der
 * Vorschau überein (`erwartet`) oder kommt ein anderer zuvor, entsteht nichts (`veraltet`).
 */
export async function liesEin(
	db: Db,
	urheber: Urheber,
	text: string,
	erwartet: number,
	jetzt: Date
): Promise<
	| { ergebnis: 'ok'; angelegt: number }
	| { ergebnis: 'veraltet' }
	| ({ ergebnis: 'datei' } & DateiFehler)
> {
	const VERALTET = { ergebnis: 'veraltet' } as const;
	try {
		return await db.transaction(async (tx) => {
			const a = await teileAuf(tx, text, jetzt);
			if (!a.ok) return { ergebnis: 'datei' as const, ...nurFehler(a) };
			if (erwartet < 1 || a.anzulegen.length !== erwartet) return VERALTET;
			const ids = await tx.insert(mitglied).values(a.anzulegen).returning({ id: mitglied.id });
			await tx.insert(konto).values(ids.map(({ id }) => ({ mitgliedId: id })));
			await schreibeVerlaufFuer(
				tx,
				ids.map(({ id }) => id),
				urheber,
				{ aktion: 'angelegt', detail: 'einlesen' },
				jetzt
			);
			return { ergebnis: 'ok' as const, angelegt: ids.length };
		});
	} catch (fehler) {
		if (vergebenesFeld(fehler) !== null) return VERALTET;
		throw fehler;
	}
}
