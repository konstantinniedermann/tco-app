// TCO Fantasy melden (#108): Nach einer fertigen Runde bekommt jede Person aus der Rangliste einen
// Push mit eigenen Punkten und eigenem Rang; am Vortag des Stichtags ab 18 Uhr erinnert ein Push alle
// ohne eigene Aufstellung für die Runde. Nur Push, nur mit Thema «Fantasy». Je Saison, Runde und
// Art ein Merker: erst eintragen, dann senden; scheitert der Versand, gibt es keinen zweiten Versuch.
// Der Text nennt keine anderen Personen (DS-05). Keine HTTP-Kenntnis; Zeit und Versender kommen
// hinein. Die Funktion wirft nie und loggt nur feste Texte (DS-06).
import { and, asc, eq, inArray, isNull, max } from 'drizzle-orm';
import { zuerichZuUtc } from '../../anlass/zeit.ts';
import { heuteInZuerich, plusTage } from '../datum.ts';
import type { Db } from '../db/index.ts';
import {
	fantasyAufstellung,
	fantasyGemeldet,
	fantasyPlatz,
	fantasyTeilnahme,
	konto,
	mitglied,
	pushAbo,
	type GemeldetArt
} from '../db/schema.ts';
import { sendePush, type PushSender } from '../mitteilung/versand.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from './runde.ts';
import { ladeWertung } from './wertung.ts';

const TAG_MS = 24 * 60 * 60 * 1000;
// Ein Resultat geht nur raus, solange der Stichtag der Runde höchstens so lange zurückliegt.
const FRISCH_TAGE = 21;
const TITEL = 'TCO Fantasy';
const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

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
 * Sind mehrere Runden zugleich neu fertig, gelten die älteren als gemeldet, ohne Push; ebenso eine
 * Runde, die erst fertig wird, nachdem eine neuere schon gemeldet ist. Gibt die gemeldete Runde
 * zurück, sonst `null`.
 */
export async function meldeResultat(
	d: FantasyMeldeDienste,
	saison: number
): Promise<number | null> {
	const jetzt = d.jetzt();
	// Ohne frische Runde gibt es nichts zu melden: die Wertung bleibt ungelesen.
	const frisch = (await ladeRunden(d.db, saison)).some(
		(r) => r.stichtag <= jetzt && jetzt.getTime() - r.stichtag.getTime() <= FRISCH_TAGE * TAG_MS
	);
	if (!frisch) return null;
	const wertung = await ladeWertung(d.db, saison, jetzt);
	const kandidaten = wertung.runden.filter(
		(r) => r.fertig && jetzt.getTime() - r.stichtag.getTime() <= FRISCH_TAGE * TAG_MS
	);
	if (kandidaten.length === 0) return null;
	const [bisher] = await d.db
		.select({ runde: max(fantasyGemeldet.runde) })
		.from(fantasyGemeldet)
		.where(and(eq(fantasyGemeldet.saison, saison), eq(fantasyGemeldet.art, 'resultat')));
	const neu = await trageEin(
		d.db,
		saison,
		kandidaten.map((r) => r.nummer),
		'resultat',
		jetzt
	);
	const runde = kandidaten.filter((r) => neu.has(r.nummer)).sort((a, b) => b.nummer - a.nummer)[0];
	if (!runde || runde.nummer < (bisher?.runde ?? 0)) return null;
	await sende(
		d,
		runde.rangliste.map((z) => ({
			mitgliedId: z.mitgliedId,
			text: `Runde ${runde.nummer}: ${punkte(z.zehntel)} Punkte, Rang ${z.rang}`
		}))
	);
	return runde.nummer;
}

/** Letzter Tag vor dem Spieltag `YYYY-MM-DD` wie in der App, z. B. «Fr 07.05.». */
function stichtagText(spieltag: string): string {
	const tag = plusTage(spieltag, -1);
	const [j, m, t] = tag.split('-').map(Number);
	return `${WOCHENTAGE[new Date(Date.UTC(j, m - 1, t)).getUTCDay()]} ${tag.slice(8, 10)}.${tag.slice(5, 7)}.`;
}

/**
 * Erinnert für die offene Runde, wenn der Lauf zwischen dem Vortag des Stichtags um 18 Uhr (Zürich)
 * und dem Stichtag liegt. Der Stichtag ist 0 Uhr am Spieltag, das Fenster beginnt also zwei
 * Kalendertage vor dem Spieltag. Empfänger: alle Teilnahmen der Saison ohne eigene Aufstellung für
 * die Runde. Eigen ist eine Zeile der Runde mit Plätzen, die nicht übernommen ist (eine leere oder
 * übernommene Zeile zählt nicht). Gibt die erinnerte Runde zurück, sonst `null`.
 */
export async function meldeErinnerung(
	d: FantasyMeldeDienste,
	saison: number
): Promise<number | null> {
	const jetzt = d.jetzt();
	const runde = offeneRunde(await ladeRunden(d.db, saison), jetzt);
	if (runde === null) return null;
	const spieltag = heuteInZuerich(runde.stichtag);
	const ab = zuerichZuUtc(`${plusTage(spieltag, -2)}T18:00`);
	if (ab === null || jetzt < ab) return null;
	const neu = await trageEin(d.db, saison, [runde.nummer], 'erinnerung', jetzt);
	if (!neu.has(runde.nummer)) return null;

	const teilnahmen = await d.db
		.select({ id: fantasyTeilnahme.id, mitgliedId: fantasyTeilnahme.mitgliedId })
		.from(fantasyTeilnahme)
		.where(eq(fantasyTeilnahme.saison, saison));
	const mitEigener = new Set(
		(
			await d.db
				.selectDistinct({ teilnahmeId: fantasyAufstellung.teilnahmeId })
				.from(fantasyAufstellung)
				.innerJoin(fantasyTeilnahme, eq(fantasyTeilnahme.id, fantasyAufstellung.teilnahmeId))
				.innerJoin(fantasyPlatz, eq(fantasyPlatz.aufstellungId, fantasyAufstellung.id))
				.where(
					and(
						eq(fantasyTeilnahme.saison, saison),
						eq(fantasyAufstellung.runde, runde.nummer),
						isNull(fantasyAufstellung.uebernommenAus)
					)
				)
		).map((a) => a.teilnahmeId)
	);
	const text = `Runde ${runde.nummer}: Aufstellung bis ${stichtagText(spieltag)}, 24 Uhr`;
	await sende(
		d,
		teilnahmen.filter((t) => !mitEigener.has(t.id)).map((t) => ({ mitgliedId: t.mitgliedId, text }))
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
	// Resultat und Erinnerung bleiben unabhängig: Scheitert das eine, läuft das andere trotzdem.
	try {
		await meldeResultat(d, saison);
	} catch {
		console.error('Fantasy-Resultat melden fehlgeschlagen');
	}
	try {
		await meldeErinnerung(d, saison);
	} catch {
		console.error('Fantasy-Erinnerung fehlgeschlagen');
	}
}
