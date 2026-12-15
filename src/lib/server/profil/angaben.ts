import { and, eq, isNull } from 'drizzle-orm';
import { FAIRGATE_FELDER, pruefeAngaben, type Angaben, type Feld } from '../admin/angaben.ts';
import { angabenAusZeile } from '../admin/mitglieder.ts';
import { geaenderteFelder, schreibeVerlauf } from '../admin/verlauf.ts';
import type { Db, DbOderTx } from '../db/index.ts';
import { konto, mitglied } from '../db/schema.ts';
import { jahrInZuerich } from '../datum.ts';
import { pruefeRufname } from '../../name.ts';

// Annahme K-19.1: Telefon und Lizenznummer pflegt das Mitglied selbst.
// Annahme K-19.2: Die Adresse (Strasse, PLZ, Ort) pflegt das Mitglied selbst.
// Name, Jahrgang, Geschlecht, Mitgliedernummer und E-Mail bleiben beim Admin bzw. beim Wechsel-Ablauf.
export const EIGENE_FELDER = ['telefon', 'strasse', 'plz', 'ort', 'lizenznummer'] as const;
export type EigenesFeld = (typeof EIGENE_FELDER)[number];

export type EigeneAngaben = Angaben;

/** Schlüssel ausserhalb von `EIGENE_FELDER` fallen weg. */
function nurEigene(
	neu: Partial<Record<EigenesFeld, unknown>>
): Partial<Record<EigenesFeld, unknown>> {
	return Object.fromEntries(EIGENE_FELDER.filter((f) => f in neu).map((f) => [f, neu[f]]));
}

export async function ladeEigeneAngaben(
	db: DbOderTx,
	mitgliedId: number
): Promise<EigeneAngaben | null> {
	const [zeile] = await db.select().from(mitglied).where(eq(mitglied.id, mitgliedId));
	return zeile ? angabenAusZeile(zeile) : null;
}

/** Klassierung und Rufname des Mitglieds, je `null`, wenn leer oder das Mitglied fehlt. */
export async function ladeKlassierungUndRufname(
	db: Db,
	mitgliedId: number
): Promise<{ klassierung: string | null; rufname: string | null }> {
	const [m] = await db
		.select({ klassierung: mitglied.klassierung, rufname: mitglied.rufname })
		.from(mitglied)
		.where(eq(mitglied.id, mitgliedId));
	return { klassierung: m?.klassierung ?? null, rufname: m?.rufname ?? null };
}

export async function ladeRufname(db: Db, mitgliedId: number): Promise<string | null> {
	const [m] = await db
		.select({ rufname: mitglied.rufname })
		.from(mitglied)
		.where(eq(mitglied.id, mitgliedId));
	return m?.rufname ?? null;
}

/**
 * Speichert die eigenen Angaben, wenn das Mitglied noch so aussieht wie `vorher` (der Stand,
 * den die Seite geladen hat). Sonst `veraltet`, z. B. wenn ein zweiter Tab inzwischen gespeichert
 * hat. Schlüssel ausserhalb von `EIGENE_FELDER` werden still ignoriert.
 */
export async function aendereEigeneAngaben(
	db: Db,
	mitgliedId: number,
	neu: Partial<Record<EigenesFeld, unknown>>,
	vorher: EigeneAngaben,
	jetzt: Date
): Promise<
	| { ergebnis: 'ok'; geaendert: Feld[] }
	| { ergebnis: 'eingabe'; fehler: Partial<Record<Feld, string>> }
	| { ergebnis: 'veraltet' }
	| { ergebnis: 'nicht-gefunden' }
> {
	return db.transaction(async (tx) => {
		const [alt] = await tx.select().from(mitglied).where(eq(mitglied.id, mitgliedId)).for('update');
		if (!alt) return { ergebnis: 'nicht-gefunden' as const };
		const gespeichert = angabenAusZeile(alt);
		if (geaenderteFelder(gespeichert, vorher).length > 0) return { ergebnis: 'veraltet' as const };

		const pruefung = pruefeAngaben(
			{ ...gespeichert, ...nurEigene(neu) },
			{
				nummerPflicht: false,
				jahr: jahrInZuerich(jetzt),
				lizenznummerBisher: gespeichert.lizenznummer
			}
		);
		if (!pruefung.ok) return { ergebnis: 'eingabe' as const, fehler: pruefung.fehler };

		// FR-02: Telefon ist Pflicht; ein gespeichertes lässt sich ändern, nicht leeren.
		if (gespeichert.telefon !== null && pruefung.angaben.telefon === null) {
			return { ergebnis: 'eingabe' as const, fehler: { telefon: 'fehlt' } };
		}
		const geaendert = await speichereEigene(tx, mitgliedId, gespeichert, pruefung.angaben, jetzt);
		return { ergebnis: 'ok' as const, geaendert };
	});
}

/**
 * Speichert die eigenen Felder, die sich gegenüber `gespeichert` geändert haben, mit Verlauf und
 * Markierung für Fairgate (Annahme K-19.2), und nennt sie. Nur eigene Felder zählen: Normalisierung
 * fremder Felder soll nichts verändern.
 */
async function speichereEigene(
	tx: DbOderTx,
	mitgliedId: number,
	gespeichert: EigeneAngaben,
	neu: EigeneAngaben,
	jetzt: Date
): Promise<Feld[]> {
	const geaendert = geaenderteFelder(gespeichert, neu).filter((f) =>
		(EIGENE_FELDER as readonly Feld[]).includes(f)
	);
	if (geaendert.length === 0) return geaendert;
	const werte = Object.fromEntries(EIGENE_FELDER.map((f) => [f, neu[f]]));
	const fuerFairgate = geaendert.some((f) => FAIRGATE_FELDER.includes(f));
	await tx
		.update(mitglied)
		.set(fuerFairgate ? { ...werte, fairgateOffenSeit: jetzt } : werte)
		.where(eq(mitglied.id, mitgliedId));
	await schreibeVerlauf(
		tx,
		mitgliedId,
		{ art: 'mitglied', mitgliedId },
		geaendert.map((feld) => ({ aktion: 'feld-geaendert' as const, detail: feld })),
		jetzt
	);
	return geaendert;
}

// Gültige Platzhalter für alles, was das Mitglied nicht selbst ändern kann: So kann die Prüfung nur
// an eigenen Feldern scheitern.
const FREMDE_FELDER_GUELTIG = {
	mitgliedernummer: null,
	vorname: 'x',
	nachname: 'x',
	email: 'x@example.org',
	geschlecht: null,
	geburtsdatum: null,
	jahrgang: null
} as const;

/**
 * FR-02: Das Mitglied bestätigt seine Angaben nach dem ersten Login und ergänzt, was fehlt. Pflicht
 * sind Adresse und Telefon; die Lizenznummer ist freiwillig, fehlt sie, muss `spaeter` gesetzt sein.
 * Eine gespeicherte Lizenznummer geht hier nie verloren (löschen nur im Profil). Altdaten in Feldern,
 * die das Mitglied nicht selbst ändert, halten die Bestätigung nicht auf. Ein zweites Mal ist `ok`,
 * der erste Zeitpunkt bleibt.
 */
export async function bestaetigeEigeneAngaben(
	db: Db,
	mitgliedId: number,
	neu: Partial<Record<EigenesFeld, unknown>>,
	vorher: EigeneAngaben,
	spaeter: boolean,
	jetzt: Date
): ReturnType<typeof aendereEigeneAngaben> {
	return db.transaction(async (tx) => {
		const [alt] = await tx.select().from(mitglied).where(eq(mitglied.id, mitgliedId)).for('update');
		if (!alt) return { ergebnis: 'nicht-gefunden' as const };
		const gespeichert = angabenAusZeile(alt);
		if (geaenderteFelder(gespeichert, vorher).length > 0) return { ergebnis: 'veraltet' as const };

		const pruefung = pruefeAngaben(
			{ ...gespeichert, ...nurEigene(neu), ...FREMDE_FELDER_GUELTIG },
			{
				nummerPflicht: false,
				jahr: jahrInZuerich(jetzt),
				lizenznummerBisher: gespeichert.lizenznummer
			}
		);
		const fehler: Partial<Record<Feld, string>> = pruefung.ok ? {} : { ...pruefung.fehler };
		const leer = (feld: EigenesFeld) => {
			const wert = feld in neu ? neu[feld] : gespeichert[feld];
			return wert === null || wert === undefined || (typeof wert === 'string' && !wert.trim());
		};
		if (leer('telefon')) fehler.telefon = 'fehlt';
		if (leer('lizenznummer')) {
			if (!spaeter || gespeichert.lizenznummer !== null) fehler.lizenznummer = 'fehlt';
		} else if (spaeter) fehler.lizenznummer = 'ungültig';
		if (!pruefung.ok || Object.keys(fehler).length > 0) {
			return { ergebnis: 'eingabe' as const, fehler };
		}

		const geaendert = await speichereEigene(tx, mitgliedId, gespeichert, pruefung.angaben, jetzt);
		await tx
			.update(konto)
			.set({ angabenBestaetigtAm: jetzt })
			.where(and(eq(konto.mitgliedId, mitgliedId), isNull(konto.angabenBestaetigtAm)));
		return { ergebnis: 'ok' as const, geaendert };
	});
}

/**
 * Rufname setzen, ändern oder löschen (leer ist `null`); nur das Mitglied selbst, über das Profil.
 * Der gleiche Wert ist `ok` ohne Verlauf. Der Rufname gehört nicht zu den Fairgate-Feldern.
 */
export async function setzeRufname(
	db: Db,
	mitgliedId: number,
	roh: unknown,
	jetzt: Date
): Promise<
	{ ergebnis: 'ok' } | { ergebnis: 'eingabe'; fehler: string } | { ergebnis: 'nicht-gefunden' }
> {
	const pruefung = pruefeRufname(roh);
	if (!pruefung.ok) return { ergebnis: 'eingabe', fehler: pruefung.fehler };
	const rufname = pruefung.rufname;
	return db.transaction(async (tx) => {
		const [z] = await tx
			.select({ rufname: mitglied.rufname, status: mitglied.status })
			.from(mitglied)
			.where(eq(mitglied.id, mitgliedId))
			.for('update');
		// Von einem gelöschten Mitglied bleibt nur der Name (FR-04).
		if (!z || z.status === 'geloescht') return { ergebnis: 'nicht-gefunden' as const };
		if (z.rufname === rufname) return { ergebnis: 'ok' as const };
		await tx.update(mitglied).set({ rufname }).where(eq(mitglied.id, mitgliedId));
		await schreibeVerlauf(
			tx,
			mitgliedId,
			{ art: 'mitglied', mitgliedId },
			[{ aktion: 'feld-geaendert', detail: 'rufname' }],
			jetzt
		);
		return { ergebnis: 'ok' as const };
	});
}
