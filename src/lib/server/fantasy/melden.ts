// TCO Fantasy melden (#108): Nach einer fertigen Runde bekommt jede Person aus der Rangliste einen
// Push mit eigenen Punkten und eigenem Rang. Nur Push, nur mit Thema «Fantasy». Je Saison, Runde und
// Art ein Merker: erst eintragen, dann senden; scheitert der Versand, gibt es keinen zweiten Versuch.
// Der Text nennt keine anderen Personen (DS-05). Keine HTTP-Kenntnis; Zeit und Versender kommen
// hinein. Die Funktion wirft nie und loggt nur feste Texte (DS-06).
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import { fantasyGemeldet, konto, mitglied, pushAbo, type GemeldetArt } from '../db/schema.ts';
import { sendePush, type PushSender } from '../mitteilung/versand.ts';
import { ladeFantasySaison } from './runde.ts';
import { ladeWertung } from './wertung.ts';

const TAG_MS = 24 * 60 * 60 * 1000;
// Ein Resultat geht nur raus, solange der Stichtag der Runde höchstens so lange zurückliegt.
const FRISCH_TAGE = 21;
const TITEL = 'TCO Fantasy';

export type FantasyMeldeDienste = {
	db: Db;
	push: PushSender | null;
	adresse: string;
	jetzt: () => Date;
};

type Empfaenger = { mitgliedId: number; text: string };

/** Punkte mit einer Nachkommastelle, wie die App sie zeigt (`punkteText`), z. B. «47.0». */
const punkte = (zehntel: number) =>
	(zehntel / 10).toLocaleString('de-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Trägt die Merker ein; zurück kommen nur die Runden, deren Merker neu ist. */
async function trageEin(
	db: Db,
	saison: number,
	runden: number[],
	art: GemeldetArt,
	jetzt: Date
): Promise<Set<number>> {
	if (runden.length === 0) return new Set();
	const neu = await db
		.insert(fantasyGemeldet)
		.values(runden.map((runde) => ({ saison, runde, art, gemeldetAm: jetzt })))
		.onConflictDoNothing()
		.returning({ runde: fantasyGemeldet.runde });
	return new Set(neu.map((z) => z.runde));
}

/** Je Empfänger ein Push an alle Geräte, nur aktive Mitglieder mit Thema «Fantasy». */
async function sende(d: FantasyMeldeDienste, empfaenger: Empfaenger[]): Promise<void> {
	const push = d.push;
	if (push === null || empfaenger.length === 0) return;
	const konten = await d.db
		.select({ kontoId: konto.id, mitgliedId: konto.mitgliedId })
		.from(konto)
		.innerJoin(mitglied, eq(mitglied.id, konto.mitgliedId))
		.where(
			and(
				inArray(
					konto.mitgliedId,
					empfaenger.map((e) => e.mitgliedId)
				),
				eq(mitglied.status, 'aktiv'),
				eq(konto.gesperrt, false),
				eq(konto.themaFantasy, true)
			)
		);
	if (konten.length === 0) return;
	const abos = await d.db
		.select({
			kontoId: pushAbo.kontoId,
			endpunkt: pushAbo.endpunkt,
			p256dh: pushAbo.p256dh,
			auth: pushAbo.auth
		})
		.from(pushAbo)
		.where(
			inArray(
				pushAbo.kontoId,
				konten.map((k) => k.kontoId)
			)
		)
		.orderBy(asc(pushAbo.endpunkt));
	const link = `${d.adresse.replace(/\/+$/, '')}/fantasy`;
	const text = new Map(empfaenger.map((e) => [e.mitgliedId, e.text]));
	for (const k of konten) {
		const nutzlast = JSON.stringify({ titel: TITEL, text: text.get(k.mitgliedId), link });
		await Promise.all(
			abos
				.filter((a) => a.kontoId === k.kontoId)
				.map((a) =>
					sendePush(d.db, push, { endpunkt: a.endpunkt, p256dh: a.p256dh, auth: a.auth }, nutzlast)
				)
		);
	}
}

/**
 * Meldet das Resultat der neuesten fertigen Runde, deren Stichtag höchstens 21 Tage zurückliegt.
 * Sind mehrere Runden zugleich neu fertig, gelten die älteren als gemeldet, ohne Push.
 * Gibt die gemeldete Runde zurück, sonst `null`.
 */
export async function meldeResultat(
	d: FantasyMeldeDienste,
	saison: number
): Promise<number | null> {
	const jetzt = d.jetzt();
	const wertung = await ladeWertung(d.db, saison, jetzt);
	const kandidaten = wertung.runden.filter(
		(r) => r.fertig && jetzt.getTime() - r.stichtag.getTime() <= FRISCH_TAGE * TAG_MS
	);
	const neu = await trageEin(
		d.db,
		saison,
		kandidaten.map((r) => r.nummer),
		'resultat',
		jetzt
	);
	const runde = kandidaten.filter((r) => neu.has(r.nummer)).sort((a, b) => b.nummer - a.nummer)[0];
	if (!runde) return null;
	await sende(
		d,
		runde.rangliste.map((z) => ({
			mitgliedId: z.mitgliedId,
			text: `Runde ${runde.nummer}: ${punkte(z.zehntel)} Punkte, Rang ${z.rang}`
		}))
	);
	return runde.nummer;
}

/** Läuft stündlich im Fantasy-Takt. Wirft nie. */
export async function meldeFantasy(d: FantasyMeldeDienste): Promise<void> {
	let saison: number | null;
	try {
		saison = await ladeFantasySaison(d.db);
	} catch {
		console.error('Fantasy-Melden fehlgeschlagen');
		return;
	}
	if (saison === null) return;
	try {
		await meldeResultat(d, saison);
	} catch {
		console.error('Fantasy-Resultat melden fehlgeschlagen');
	}
}
