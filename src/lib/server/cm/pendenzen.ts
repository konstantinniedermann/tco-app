// Offene Punkte des CM-Admins je Turnier (#110): was er noch entscheiden, klären oder ansehen
// muss. Ohne Kontaktdaten und Kommentare; jeder Punkt nennt die Zeile, zu der die Oberfläche springt.
import { and, asc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Namensteile } from '../../name.ts';
import type { MitgliedStatus } from '../admin/mitglieder.ts';
import type { DbOderTx } from '../db/index.ts';
import { anmeldung, anmeldungSpieler, kategorie, mitglied, partnerAnfrage } from '../db/schema.ts';
import { namensSpalten } from '../namen.ts';
import { istAktiv, namensteile } from './anmeldungen.ts';
import { kontaktSichtbar } from './kontaktfrist.ts';

/** Reihenfolge der Arten ist die der Sortierung. */
export type PendenzArt =
	'wildcard' | 'sucht-partner' | 'anfrage' | 'klassierung-fehlt' | 'mitgliedstatus';

const ARTEN: PendenzArt[] = [
	'wildcard',
	'sucht-partner',
	'anfrage',
	'klassierung-fehlt',
	'mitgliedstatus'
];

export type Pendenz = {
	art: PendenzArt;
	kategorieId: number;
	/** Name der Kategorie. */
	kategorie: string;
	/** Betroffener Spieler, Suchender oder Anfragender. */
	name: Namensteile;
	/** Mitglied in `name`; mit Art und Ziel der eindeutige Schlüssel eines Punkts. */
	mitgliedId: number;
	/** Nur bei `anfrage`: der Angefragte. */
	an: Namensteile | null;
	/** Mitgliedsstatus des Spielers in `name`; bei `mitgliedstatus` die Plakette. */
	mitgliedStatus: MitgliedStatus;
	/** Id der Zeile in der Kategorie: `anmeldung-{id}`, `paar-{id}`, `suchend-{id}`, `anfrage-von-{id}`. */
	ziel: string;
	/** `false` nur bei `mitgliedstatus`: ein Hinweis, kein Auftrag. */
	zaehlt: boolean;
};

const HINWEIS_STATUS: MitgliedStatus[] = ['ausgetreten', 'vorgemerkt', 'geloescht'];

const namenOrdnung = new Intl.Collator('de-CH');

const spielerSpalten = {
	mitgliedId: mitglied.id,
	...namensSpalten,
	status: mitglied.status,
	klassierung: mitglied.klassierung
};

/**
 * Offene Punkte der aktiven Kategorien eines Turniers: beantragte Wildcards, Suchende, offene
 * Partner-Anfragen, fehlende Klassierungen und Spieler, die nicht mehr aktiv sind (Hinweis, zählt
 * nicht). Zuerst die zählenden nach Art, dann nach Kategorie und Name. `null` bei einem
 * vergangenen Turnier (dieselbe Frist wie die Kontaktdaten, K-42).
 */
export async function ladePendenzen(
	db: DbOderTx,
	turnierId: number,
	turnierjahr: number,
	jetzt: Date
): Promise<Pendenz[] | null> {
	if (!kontaktSichtbar(turnierjahr, jetzt)) return null;

	const zeilen = await db
		.select({
			anmeldungId: anmeldung.id,
			anmeldungStatus: anmeldung.status,
			kategorieId: kategorie.id,
			kategorieName: kategorie.name,
			kategorieArt: kategorie.art,
			...spielerSpalten
		})
		.from(anmeldung)
		.innerJoin(kategorie, eq(kategorie.id, anmeldung.kategorieId))
		.innerJoin(anmeldungSpieler, eq(anmeldungSpieler.anmeldungId, anmeldung.id))
		.innerJoin(mitglied, eq(mitglied.id, anmeldungSpieler.mitgliedId))
		.where(and(eq(kategorie.turnierId, turnierId), eq(kategorie.status, 'aktiv'), istAktiv))
		.orderBy(asc(anmeldung.id));
	const gruppen = new Map<number, typeof zeilen>();
	for (const z of zeilen) gruppen.set(z.anmeldungId, [...(gruppen.get(z.anmeldungId) ?? []), z]);

	const liste: Pendenz[] = [];
	const punkt = (
		z: (typeof zeilen)[number],
		art: PendenzArt,
		ziel: string,
		zaehlt = true
	): Pendenz => ({
		art,
		kategorieId: z.kategorieId,
		kategorie: z.kategorieName,
		name: namensteile(z),
		mitgliedId: z.mitgliedId,
		an: null,
		mitgliedStatus: z.status as MitgliedStatus,
		ziel,
		zaehlt
	});
	for (const [anmeldungId, spieler] of gruppen) {
		const doppel = spieler[0].kategorieArt === 'doppel';
		const sucht = doppel && spieler.length === 1;
		const zeile = doppel
			? `${sucht ? 'suchend' : 'paar'}-${anmeldungId}`
			: `anmeldung-${anmeldungId}`;
		if (!doppel && spieler[0].anmeldungStatus === 'beantragt') {
			liste.push(punkt(spieler[0], 'wildcard', zeile));
		}
		if (sucht) liste.push(punkt(spieler[0], 'sucht-partner', zeile));
		for (const z of spieler) {
			// Die Löschung leert die Klassierung; sie lässt sich dort nicht mehr nachtragen.
			if (z.klassierung === null && z.status !== 'geloescht')
				liste.push(punkt(z, 'klassierung-fehlt', zeile));
			if (HINWEIS_STATUS.includes(z.status as MitgliedStatus)) {
				liste.push(punkt(z, 'mitgliedstatus', zeile, false));
			}
		}
	}

	const an = alias(mitglied, 'angefragt');
	const anfragen = await db
		.select({
			anfrageId: partnerAnfrage.id,
			kategorieId: kategorie.id,
			kategorieName: kategorie.name,
			vonId: mitglied.id,
			vonVorname: mitglied.vorname,
			vonNachname: mitglied.nachname,
			vonRufname: mitglied.rufname,
			vonStatus: mitglied.status,
			anVorname: an.vorname,
			anNachname: an.nachname,
			anRufname: an.rufname
		})
		.from(partnerAnfrage)
		.innerJoin(kategorie, eq(kategorie.id, partnerAnfrage.kategorieId))
		.innerJoin(mitglied, eq(mitglied.id, partnerAnfrage.vonId))
		.innerJoin(an, eq(an.id, partnerAnfrage.anId))
		.where(
			and(
				eq(kategorie.turnierId, turnierId),
				eq(kategorie.status, 'aktiv'),
				eq(kategorie.art, 'doppel')
			)
		);
	for (const a of anfragen) {
		liste.push({
			art: 'anfrage',
			kategorieId: a.kategorieId,
			kategorie: a.kategorieName,
			name: { rufname: a.vonRufname, vorname: a.vonVorname, nachname: a.vonNachname },
			mitgliedId: a.vonId,
			an: { rufname: a.anRufname, vorname: a.anVorname, nachname: a.anNachname },
			mitgliedStatus: a.vonStatus as MitgliedStatus,
			ziel: `anfrage-von-${a.anfrageId}`,
			zaehlt: true
		});
	}

	return liste.sort(
		(a, b) =>
			Number(b.zaehlt) - Number(a.zaehlt) ||
			ARTEN.indexOf(a.art) - ARTEN.indexOf(b.art) ||
			a.kategorieId - b.kategorieId ||
			namenOrdnung.compare(a.name.nachname, b.name.nachname) ||
			namenOrdnung.compare(a.name.vorname, b.name.vorname)
	);
}
