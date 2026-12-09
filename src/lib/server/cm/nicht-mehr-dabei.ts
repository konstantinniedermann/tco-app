// «Nicht mehr dabei» einer Kategorie (#110): Personen, die angemeldet waren und es nicht mehr
// sind (zurückgezogen oder Wildcard abgelehnt). Ohne Kontaktdaten und Kommentare.
import { asc, eq } from 'drizzle-orm';
import type { Namensteile } from '../../name.ts';
import type { MitgliedStatus } from '../admin/mitglieder.ts';
import type { DbOderTx } from '../db/index.ts';
import { anmeldung, anmeldungSpieler, kategorie, mitglied } from '../db/schema.ts';
import { namensSpalten } from '../namen.ts';
import { namensteile } from './anmeldungen.ts';

export type NichtMehrDabeiZeile = {
	mitgliedId: number;
	name: Namensteile;
	mitgliedStatus: MitgliedStatus;
	/** Früheste geschlossene Anmeldung der Person in der Kategorie. */
	angemeldetAm: Date;
	/** Späteste geschlossene (`geaendertAm`). */
	zurueckgezogenAm: Date;
	/** Die späteste geschlossene Anmeldung ist eine abgelehnte Wildcard. */
	abgelehnt: boolean;
};

const namenOrdnung = new Intl.Collator('de-CH');

/**
 * Wer in der Kategorie eine Anmeldung zurückgezogen hat oder abgelehnt bekam und keine aktive
 * hat, neueste zuerst, bei Gleichstand nach Name. `null`, wenn es die Kategorie nicht gibt.
 */
export async function ladeNichtMehrDabei(
	db: DbOderTx,
	kategorieId: number
): Promise<NichtMehrDabeiZeile[] | null> {
	const [k] = await db
		.select({ id: kategorie.id })
		.from(kategorie)
		.where(eq(kategorie.id, kategorieId));
	if (!k) return null;

	const zeilen = await db
		.select({
			status: anmeldung.status,
			angemeldetAm: anmeldung.angemeldetAm,
			geaendertAm: anmeldung.geaendertAm,
			mitgliedId: mitglied.id,
			...namensSpalten,
			mitgliedStatus: mitglied.status
		})
		.from(anmeldung)
		.innerJoin(anmeldungSpieler, eq(anmeldungSpieler.anmeldungId, anmeldung.id))
		.innerJoin(mitglied, eq(mitglied.id, anmeldungSpieler.mitgliedId))
		.where(eq(anmeldung.kategorieId, kategorieId))
		.orderBy(asc(anmeldung.id));

	const aktiv = new Set<number>();
	const personen = new Map<number, NichtMehrDabeiZeile>();
	for (const z of zeilen) {
		if (z.status === 'bestaetigt' || z.status === 'beantragt') {
			aktiv.add(z.mitgliedId);
			continue;
		}
		const p = personen.get(z.mitgliedId);
		const abgelehnt = z.status === 'abgelehnt';
		if (!p) {
			personen.set(z.mitgliedId, {
				mitgliedId: z.mitgliedId,
				name: namensteile(z),
				mitgliedStatus: z.mitgliedStatus as MitgliedStatus,
				angemeldetAm: z.angemeldetAm,
				zurueckgezogenAm: z.geaendertAm,
				abgelehnt
			});
			continue;
		}
		if (z.angemeldetAm < p.angemeldetAm) p.angemeldetAm = z.angemeldetAm;
		// Bei gleichem Zeitpunkt entscheidet die spätere Anmeldung (höhere Id).
		if (z.geaendertAm >= p.zurueckgezogenAm) {
			p.zurueckgezogenAm = z.geaendertAm;
			p.abgelehnt = abgelehnt;
		}
	}

	return [...personen.values()]
		.filter((p) => !aktiv.has(p.mitgliedId))
		.sort(
			(a, b) =>
				b.zurueckgezogenAm.getTime() - a.zurueckgezogenAm.getTime() ||
				namenOrdnung.compare(a.name.nachname, b.name.nachname) ||
				namenOrdnung.compare(a.name.vorname, b.name.vorname) ||
				a.mitgliedId - b.mitgliedId
		);
}
