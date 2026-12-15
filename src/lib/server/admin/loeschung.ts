// Löschfristen (FR-04, docs/datenschutz.md «Löschen»): Konten nach Frist oder Bedenkzeit,
// Änderungsverlauf nach 12 Monaten, Antworten zu Anlässen ein Jahr nach Beginn des Anlasses, Gespräche mit der
// Turnierleitung und offene Partner-Anfragen nach dem Turnierjahr.
import { and, getTableColumns, inArray, lt, or, sql } from 'drizzle-orm';
import type { Db, DbOderTx } from '../db/index.ts';
import {
	aenderung,
	anlass,
	anlassAnmeldung,
	anmeldung,
	anmeldungSpieler,
	gespraech,
	kategorie,
	konto,
	mitglied,
	mitteilung,
	nachricht,
	partnerAnfrage,
	turnier
} from '../db/schema.ts';
import type { MitgliedStatus } from './mitglieder.ts';
import { jahrInZuerich } from '../datum.ts';
import { loeschtAm } from './mitgliedschaft.ts';
import { sperreRollen } from './rollen.ts';

// Ein Lauf zur Zeit (Neustart, zwei Prozesse); 4301 ist die Rollen-Sperre.
const SPERRE_LOESCHLAUF = 4302;

// Änderungsverlauf: 12 Monate (docs/datenschutz.md).
const VERLAUF_MONATE = 12;
// Vorschlag K-50.3: Antworten zu Anlässen bleiben ein Jahr nach Beginn des Anlasses.
const ANTWORTEN_MONATE = 12;

// Von einem gelöschten Mitglied bleiben nur diese Spalten; jede andere wird leer, auch künftige.
const BLEIBT = new Set(['id', 'vorname', 'nachname', 'status']);
const LEER = Object.fromEntries(
	Object.keys(getTableColumns(mitglied))
		.filter((spalte) => !BLEIBT.has(spalte))
		.map((spalte) => [spalte, null])
);

export type Loeschlauf = {
	/** `false`: ein anderer Lauf hält die Sperre; dieser hat nichts getan. */
	lief: boolean;
	/** Mitglied-IDs der gelöschten Konten. */
	konten: number[];
	/** Gelöschte Einträge im Änderungsverlauf: abgelaufene und die der gelöschten Konten. */
	verlauf: number;
	/** Gelöschte Antworten zu Anlässen: abgelaufene und die der gelöschten Konten. */
	antworten: number;
	/** Gelöschte Gespräche (mit ihren Nachrichten): abgelaufene Turnierjahre und die der gelöschten Konten. */
	gespraeche: number;
	/** Gelöschte offene Partner-Anfragen: abgelaufene Turnierjahre und die der gelöschten Konten. */
	anfragen: number;
};

// Gleiche Uhrzeit (UTC), `monate` Kalendermonate früher. Gibt es den Tag dort nicht (29.2.2028
// → Februar 2027), gilt der letzte Tag des Monats: die Grenze liegt früher, gelöscht wird nie
// vor dem Jahrestag.
function vorMonaten(jetzt: Date, monate: number): Date {
	const r = new Date(jetzt);
	r.setUTCMonth(r.getUTCMonth() - monate);
	if (r.getUTCDate() !== jetzt.getUTCDate()) r.setUTCDate(0);
	return r;
}

const faellig = (
	m: { status: string; austrittAm: Date | null; vorgemerktAm: Date | null },
	jetzt: Date
) => {
	const ende = loeschtAm({ ...m, status: m.status as MitgliedStatus });
	return ende !== null && jetzt.getTime() >= ende.getTime();
};

const kandidaten = (tx: DbOderTx, nur?: number[]) =>
	tx
		.select({
			id: mitglied.id,
			status: mitglied.status,
			austrittAm: mitglied.austrittAm,
			vorgemerktAm: mitglied.vorgemerktAm
		})
		.from(mitglied)
		.where(
			and(
				inArray(mitglied.status, ['ausgetreten', 'vorgemerkt']),
				nur === undefined ? undefined : inArray(mitglied.id, nur)
			)
		)
		.orderBy(mitglied.id);

/**
 * Löscht die Mitglieder, deren Frist abgelaufen ist, unter der Zeilensperre. Die Übergänge
 * (Wiedereintritt, Rücknahme) sperren dieselbe Zeile: wer zuerst kommt, gewinnt, und der
 * Status wird nach dem Sperren nochmals geprüft.
 */
async function loescheKonten(tx: DbOderTx, jetzt: Date) {
	const vorab = (await kandidaten(tx)).filter((m) => faellig(m, jetzt)).map((m) => m.id);
	if (vorab.length === 0) return { ids: [], verlauf: 0, antworten: 0, gespraeche: 0, anfragen: 0 };
	const gesperrt = await kandidaten(tx, vorab).for('update');
	const ids = gesperrt.filter((m) => faellig(m, jetzt)).map((m) => m.id);
	if (ids.length === 0) return { ids: [], verlauf: 0, antworten: 0, gespraeche: 0, anfragen: 0 };

	// 1. Verweise leeren: der Name erscheint nirgends mehr als Handelnde (→ «gelöschtes Konto»).
	await tx
		.update(aenderung)
		.set({ urheberMitgliedId: null })
		.where(inArray(aenderung.urheberMitgliedId, ids));
	await tx.update(anlass).set({ erstelltVon: null }).where(inArray(anlass.erstelltVon, ids));
	await tx.update(mitteilung).set({ absenderId: null }).where(inArray(mitteilung.absenderId, ids));
	await tx
		.update(nachricht)
		.set({ adminMitgliedId: null })
		.where(inArray(nachricht.adminMitgliedId, ids));
	await tx
		.update(turnier)
		.set({ kontaktMitgliedId: null })
		.where(inArray(turnier.kontaktMitgliedId, ids));
	// 2. Konto (mit Sitzungen, Passkeys, Rollen, Push-Abos), Antworten und eigener Verlauf. Von
	// den CM-Anmeldungen bleibt nur der Name: ohne Wildcard-Begründung und ohne Kommentar *sucht
	// Partner*; offene Partner-Anfragen von und an die Gelöschten sind weg.
	await tx.delete(konto).where(inArray(konto.mitgliedId, ids));
	await tx
		.update(anmeldung)
		.set({ kommentar: null, suchtext: null })
		.where(
			inArray(
				anmeldung.id,
				tx
					.select({ id: anmeldungSpieler.anmeldungId })
					.from(anmeldungSpieler)
					.where(inArray(anmeldungSpieler.mitgliedId, ids))
			)
		);
	const anfragen = await tx
		.delete(partnerAnfrage)
		.where(or(inArray(partnerAnfrage.vonId, ids), inArray(partnerAnfrage.anId, ids)))
		.returning({ id: partnerAnfrage.id });
	// Gespräche mit der Turnierleitung (FR-54); die Nachrichten gehen per Cascade mit.
	const gespraeche = await tx
		.delete(gespraech)
		.where(inArray(gespraech.mitgliedId, ids))
		.returning({ id: gespraech.id });
	const antworten = await tx
		.delete(anlassAnmeldung)
		.where(inArray(anlassAnmeldung.mitgliedId, ids))
		.returning({ anlassId: anlassAnmeldung.anlassId });
	const verlauf = await tx
		.delete(aenderung)
		.where(inArray(aenderung.mitgliedId, ids))
		.returning({ id: aenderung.id });
	// 3. Mitglied leeren; CM-Anmeldungen (`anmeldung_spieler`) bleiben mit dem Namen.
	await tx
		.update(mitglied)
		.set({ ...LEER, status: 'geloescht' })
		.where(inArray(mitglied.id, ids));
	return {
		ids,
		verlauf: verlauf.length,
		antworten: antworten.length,
		gespraeche: gespraeche.length,
		anfragen: anfragen.length
	};
}

/**
 * Ein Löschlauf in einer Transaktion: Konten, deren Frist nach Austritt oder Bedenkzeit
 * abgelaufen ist (`jetzt >= loeschtAm`), Verlauf älter als 12 Monate, Antworten zu Anlässen,
 * die mehr als ein Jahr zurückliegen, Gespräche mit der Turnierleitung und offene Partner-Anfragen
 * (nach dem Turnierjahr und mit dem Mitglied). Wiederholbar; hält ein anderer Lauf die Sperre, tut er
 * nichts. Das Log nennt nur Anzahlen, keine IDs (SI-05); die Rückgabe trägt die Mitglied-IDs.
 */
export async function raeumeAuf(db: Db, jetzt: Date): Promise<Loeschlauf> {
	const ergebnis = await db.transaction(async (tx): Promise<Loeschlauf> => {
		const sperre = await tx.execute<{ frei: boolean }>(
			sql`select pg_try_advisory_xact_lock(${SPERRE_LOESCHLAUF}) as frei`
		);
		if (!sperre.rows[0]?.frei)
			return { lief: false, konten: [], verlauf: 0, antworten: 0, gespraeche: 0, anfragen: 0 };
		// Wie Übergänge und Rollenänderungen: Rollen-Sperre vor jeder Zeilensperre.
		await sperreRollen(tx);

		const konten = await loescheKonten(tx, jetzt);
		const verlauf = await tx
			.delete(aenderung)
			.where(lt(aenderung.zeitpunkt, vorMonaten(jetzt, VERLAUF_MONATE)))
			.returning({ id: aenderung.id });
		const antworten = await tx
			.delete(anlassAnmeldung)
			.where(
				inArray(
					anlassAnmeldung.anlassId,
					tx
						.select({ id: anlass.id })
						.from(anlass)
						.where(lt(anlass.beginn, vorMonaten(jetzt, ANTWORTEN_MONATE)))
				)
			)
			.returning({ anlassId: anlassAnmeldung.anlassId });
		// Turniere vergangener Jahre: ab dem 1.1. nach dem Turnierjahr (Zürich), wie `kontaktSichtbar`.
		const vergangene = tx
			.select({ id: turnier.id })
			.from(turnier)
			.where(lt(turnier.jahr, jahrInZuerich(jetzt)));
		// FR-54.
		const gespraeche = await tx
			.delete(gespraech)
			.where(inArray(gespraech.turnierId, vergangene))
			.returning({ id: gespraech.id });
		// FR-19, FR-48: ohne Meldung, das Turnier ist vorbei.
		const anfragen = await tx
			.delete(partnerAnfrage)
			.where(
				inArray(
					partnerAnfrage.kategorieId,
					tx
						.select({ id: kategorie.id })
						.from(kategorie)
						.where(inArray(kategorie.turnierId, vergangene))
				)
			)
			.returning({ id: partnerAnfrage.id });
		return {
			lief: true,
			konten: konten.ids,
			verlauf: konten.verlauf + verlauf.length,
			antworten: konten.antworten + antworten.length,
			gespraeche: konten.gespraeche + gespraeche.length,
			anfragen: konten.anfragen + anfragen.length
		};
	});
	// Erst nach dem Commit: das Log nennt nur, was wirklich gelöscht ist, und nur Anzahlen. Die Form
	// (fester Text, Objekt nur aus Kurzschreib-Eigenschaften) ist die enge Ausnahme der Log-Regel in
	// eslint.config.js.
	if (ergebnis.lief) {
		const { verlauf, antworten, gespraeche, anfragen } = ergebnis;
		const konten = ergebnis.konten.length;
		console.info('Löschlauf', { konten, verlauf, antworten, gespraeche, anfragen });
	}
	return ergebnis;
}
