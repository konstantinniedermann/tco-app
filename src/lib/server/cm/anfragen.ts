// Offene Partner-Anfragen löschen, wenn sie hinfällig sind (FR-48); stellen, annehmen und ablehnen
// in `doppel.ts`.
import { and, eq, inArray, or } from 'drizzle-orm';
import { nameText, type Namensteile } from '../../name.ts';
import type { DbOderTx } from '../db/index.ts';
import { partnerAnfrage } from '../db/schema.ts';

/**
 * Verfallene Anfragen eines Spielers: an wen die Meldung geht, dass sie hinfällig sind; `mitName`
 * in der kurzen Textform.
 */
export type Hinfaellig = { anIds: number[]; mitName: string };

/**
 * Löscht alle offenen Anfragen von und an die `spieler` (ein Paar oder ein Suchender) in der
 * Kategorie. Dritte, die eine davon gestellt oder bekommen haben, stehen in der Antwort beim
 * Namen des Spielers.
 */
export async function loescheAnfragenDer(
	tx: DbOderTx,
	kategorieId: number,
	spieler: (Namensteile & { id: number })[]
): Promise<Hinfaellig[]> {
	const ids = spieler.map((s) => s.id);
	const weg = await tx
		.delete(partnerAnfrage)
		.where(
			and(
				eq(partnerAnfrage.kategorieId, kategorieId),
				or(inArray(partnerAnfrage.vonId, ids), inArray(partnerAnfrage.anId, ids))
			)
		)
		.returning({ vonId: partnerAnfrage.vonId, anId: partnerAnfrage.anId });
	const hinfaellig: Hinfaellig[] = [];
	for (const s of spieler) {
		const andere = new Set<number>();
		for (const a of weg) {
			const gegenueber = a.vonId === s.id ? a.anId : a.anId === s.id ? a.vonId : null;
			if (gegenueber !== null && !ids.includes(gegenueber)) andere.add(gegenueber);
		}
		if (andere.size > 0) {
			hinfaellig.push({
				anIds: [...andere].sort((x, y) => x - y),
				mitName: nameText(s, 'vorname-zuerst')
			});
		}
	}
	return hinfaellig;
}
