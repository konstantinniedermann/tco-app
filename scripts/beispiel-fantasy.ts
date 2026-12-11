// Beispiel-Saison für TCO Fantasy (#107): kopiert die neueste echte Interclub-Saison der Datenbank
// als nächste Saison mit verschobenen Daten, sodass Runde 1 und 2 vorbei sind und Runde 3 offen ist,
// und lässt sechs erfundene Mitglieder in den ersten beiden Runden mitspielen.
//   node scripts/beispiel-fantasy.ts                       legt die Beispiel-Saison an (ersetzt eine alte Kopie)
//   node scripts/beispiel-fantasy.ts --ohne-mitspielende   dasselbe ohne erfundene Mitglieder
//   node scripts/beispiel-fantasy.ts --weg                 entfernt die Kopie samt Teilnahmen, Aufstellungen, Vorgaben und Push-Merkern
// Lokal und im E2E kopiert sie die Beispieldaten 2026, auf Test die echten öffentlichen Daten.
// Welche Saison die Kopie ist, steht in den Daten, nicht im Kalender (`istBeispielKopie`): So
// trifft ein Lauf nach Neujahr dieselbe Kopie, und `--weg` löscht nie eine echte Saison.
// Vor dem echten Import der nächsten Saison auf Test immer `--weg` (sonst mischen sich echte und
// erfundene Spieler, und die Kopie ist danach nicht mehr erkennbar); Frist: betrieb/README.md.
// Verschoben wird um ganze Tage: das früheste Spiel von Runde 3 liegt auf heute + 4.
// Logs enthalten nur feste Texte.
import { desc, eq } from 'drizzle-orm';
import { parseArgs } from 'node:util';
import { erstelleDb, type Db } from '../src/lib/server/db/index.ts';
import {
	fantasyAufstellung,
	fantasyGemeldet,
	fantasyPlatz,
	fantasyTeilnahme,
	fantasyVorgabe,
	icBegegnung,
	icBericht,
	icEntscheid,
	icPartie,
	icRang,
	icSpieler,
	icStand,
	icTeam,
	mitglied
} from '../src/lib/server/db/schema.ts';
import { heuteInZuerich, plusTage } from '../src/lib/server/datum.ts';
import { ladeEinsaetze } from '../src/lib/server/fantasy/einsatz.ts';
import { ladeRunden, type Runde } from '../src/lib/server/fantasy/runde.ts';
import { MAX_PLAETZE } from '../src/lib/server/fantasy/aufstellung.ts';
import { ladeWaehlbareTeams, legeSchluesselAn } from '../src/lib/server/fantasy/spieler.ts';
import { ERFUNDENE_MITGLIEDER, legeErfundeneMitgliederAn } from './erfundene-mitglieder.ts';

const STUNDE = 3_600_000;
const BLOCK = 500;

// Drei Namen aus dem Bestand von `erfundene-mitglieder.ts`, drei weitere erfundene.
const MITSPIELENDE = [
	...ERFUNDENE_MITGLIEDER,
	{ vorname: 'Nora', nachname: 'Entwurf', email: 'nora.entwurf@example.org' },
	{ vorname: 'Ben', nachname: 'Skizze', email: 'ben.skizze@example.org' },
	{ vorname: 'Lia', nachname: 'Vorschau', email: 'lia.vorschau@example.org' }
];

const TAG_MS = 86_400_000;
const tageSeit = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / TAG_MS;

async function inBloecken<T>(
	zeilen: T[],
	schreibe: (teil: T[]) => Promise<unknown>
): Promise<void> {
	for (let i = 0; i < zeilen.length; i += BLOCK) await schreibe(zeilen.slice(i, i + BLOCK));
}

// Löscht eine Saison samt Teilnahmen (kaskadiert bis zu den Aufstellungen), Vorgaben und den Merkern
// der Fantasy-Pushes (#108; sonst meldete die echte Saison mit derselben Nummer ihre Runden nie). Nur
// für die Kopie: beim Ersetzen, beim Zurücknehmen eines halben Laufs und nach `istBeispielKopie`.
async function loescheSaison(db: Db, saison: number): Promise<void> {
	await db.delete(fantasyGemeldet).where(eq(fantasyGemeldet.saison, saison));
	await db.delete(fantasyTeilnahme).where(eq(fantasyTeilnahme.saison, saison));
	await db.delete(fantasyVorgabe).where(eq(fantasyVorgabe.saison, saison));
	await db.delete(icStand).where(eq(icStand.saison, saison));
	await db.delete(icTeam).where(eq(icTeam.saison, saison));
}

async function neuesteSaison(db: Db): Promise<number | null> {
	const [z] = await db
		.select({ saison: icTeam.saison })
		.from(icTeam)
		.orderBy(desc(icTeam.saison))
		.limit(1);
	return z?.saison ?? null;
}

// Alle Einzelpartien einer Saison als Schlüssel: Team, Begegnung, Art, Position, Sätze, Aufgabe.
async function partien(db: Db, saison: number): Promise<Set<string>> {
	const zeilen = await db
		.select({
			teamId: icPartie.teamId,
			begegnungId: icPartie.begegnungId,
			art: icPartie.art,
			position: icPartie.position,
			saetze: icPartie.saetze,
			aufgabe: icPartie.aufgabe
		})
		.from(icPartie)
		.where(eq(icPartie.saison, saison));
	return new Set(zeilen.map((z) => JSON.stringify(z)));
}

/**
 * Ist `saison` die Kopie der Saison davor? Die Kopie übernimmt die Einzelpartien 1:1, auch die
 * Begegnungsnummern von Swiss Tennis; nur die Daten verschiebt sie. Darum: Beide Saisons haben
 * Einzelpartien, und die Mengen (Team, Begegnung, Art, Position, Sätze, Aufgabe) sind gleich. Eine
 * echte Folgesaison erfüllt das nie, weil Swiss Tennis jede Begegnung neu nummeriert.
 */
export async function istBeispielKopie(db: Db, saison: number): Promise<boolean> {
	const [diese, davor] = [await partien(db, saison), await partien(db, saison - 1)];
	if (diese.size === 0 || diese.size !== davor.size) return false;
	for (const k of diese) if (!davor.has(k)) return false;
	return true;
}

/**
 * Entfernt die Beispiel-Saison (Interclub-Daten, Teilnahmen, Aufstellungen, Vorgaben), wenn die
 * neueste Saison eine Kopie ist. Gibt die entfernte Saison zurück, sonst null (nichts gelöscht).
 * Die erfundenen Mitglieder bleiben.
 */
export async function entferneBeispielFantasy(db: Db): Promise<number | null> {
	const neueste = await neuesteSaison(db);
	if (neueste === null || !(await istBeispielKopie(db, neueste))) return null;
	await loescheSaison(db, neueste);
	return neueste;
}

async function kopiere(db: Db, quelle: number, ziel: number, jetzt: Date, tage: number) {
	const verschiebe = (datum: string) => plusTage(datum, tage);
	const teams = await db.select().from(icTeam).where(eq(icTeam.saison, quelle));
	await inBloecken(teams, (t) => db.insert(icTeam).values(t.map((z) => ({ ...z, saison: ziel }))));
	const begegnungen = await db.select().from(icBegegnung).where(eq(icBegegnung.saison, quelle));
	await inBloecken(begegnungen, (t) =>
		db
			.insert(icBegegnung)
			.values(t.map((z) => ({ ...z, saison: ziel, datum: verschiebe(z.datum) })))
	);
	const entscheide = await db.select().from(icEntscheid).where(eq(icEntscheid.saison, quelle));
	await inBloecken(entscheide, (t) =>
		db
			.insert(icEntscheid)
			.values(t.map((z) => ({ ...z, saison: ziel, datum: verschiebe(z.datum) })))
	);
	const raenge = await db.select().from(icRang).where(eq(icRang.saison, quelle));
	await inBloecken(raenge, (t) => db.insert(icRang).values(t.map((z) => ({ ...z, saison: ziel }))));
	const staende = await db.select().from(icStand).where(eq(icStand.saison, quelle));
	await inBloecken(staende, (t) =>
		db.insert(icStand).values(t.map((z) => ({ ...z, saison: ziel, abgerufenAm: jetzt })))
	);
	const berichte = await db.select().from(icBericht).where(eq(icBericht.saison, quelle));
	await inBloecken(berichte, (t) =>
		db.insert(icBericht).values(t.map((z) => ({ ...z, saison: ziel })))
	);
	const partien = await db.select().from(icPartie).where(eq(icPartie.saison, quelle));
	await inBloecken(partien, (t) =>
		db.insert(icPartie).values(t.map((z) => ({ ...z, saison: ziel })))
	);
	const spieler = await db.select().from(icSpieler).where(eq(icSpieler.saison, quelle));
	await inBloecken(spieler, (t) =>
		db.insert(icSpieler).values(t.map((z) => ({ ...z, saison: ziel })))
	);
}

async function lasseMitspielen(db: Db, ziel: number, runden: Runde[]): Promise<void> {
	await legeErfundeneMitgliederAn(db, MITSPIELENDE);
	const mitglieder = [];
	for (const m of MITSPIELENDE) {
		const [z] = await db
			.select({ id: mitglied.id })
			.from(mitglied)
			.where(eq(mitglied.email, m.email));
		mitglieder.push(z.id);
	}
	const einsaetze = await ladeEinsaetze(db, ziel);
	const vorErsterRunde = new Date(runden[0].stichtag.getTime() - 24 * STUNDE);
	for (const [i, mitgliedId] of mitglieder.entries()) {
		const [teilnahme] = await db
			.insert(fantasyTeilnahme)
			.values({ mitgliedId, saison: ziel, seit: vorErsterRunde })
			.returning({ id: fantasyTeilnahme.id });
		for (const runde of runden.filter((r) => r.nummer <= 2)) {
			// Ein Team mit nur einem wählbaren Spieler lässt sich nicht besetzen (zwei verschiedene Wahlen).
			const teams = (await ladeWaehlbareTeams(db, ziel, runde))
				.filter((t) => t.spieler.length >= 2)
				.slice(0, MAX_PLAETZE);
			if (teams.length === 0) continue;
			const [aufstellung] = await db
				.insert(fantasyAufstellung)
				.values({
					teilnahmeId: teilnahme.id,
					runde: runde.nummer,
					gespeichertAm: new Date(runde.stichtag.getTime() - 12 * STUNDE)
				})
				.returning({ id: fantasyAufstellung.id });
			const plaetze = teams.map((t, k) => {
				// Wer in dieser Runde gespielt hat, kommt zuerst; je Mitspielendem eine andere Wahl.
				const gespielt = new Set(
					einsaetze
						.filter((e) => e.runde === runde.nummer && e.teamId === t.teamId)
						.map((e) => e.stId)
				);
				const reihe = [
					...t.spieler.filter((s) => gespielt.has(s.stId)),
					...t.spieler.filter((s) => !gespielt.has(s.stId))
				].map((s) => s.stId);
				const n = reihe.length;
				const erste = Math.min(i, n - 1) % n;
				return {
					aufstellungId: aufstellung.id,
					teamId: t.teamId,
					prio1: reihe[erste],
					prio2: reihe[(erste + 1) % n],
					captain: k === 0
				};
			});
			await db.insert(fantasyPlatz).values(plaetze);
		}
	}
}

/**
 * Legt die Beispiel-Saison an: Ist die neueste Saison schon eine Kopie, wird sie aus ihrer Quelle
 * neu angelegt, sonst kopiert sie die neueste Saison als nächste. Scheitert mit festem Text, wenn keine Quelle da ist oder die Runden
 * nach dem Verschieben nicht passen (Runde 1 und 2 vorbei, Runde 3 offen).
 */
export async function legeBeispielFantasyAn(
	db: Db,
	jetzt: Date,
	o: { mitspielende?: boolean } = {}
): Promise<{ saison: number }> {
	const neueste = await neuesteSaison(db);
	if (neueste === null) throw new Error('Beispiel-Saison: keine Interclub-Daten als Quelle');
	const kopie = await istBeispielKopie(db, neueste);
	const quelle = kopie ? neueste - 1 : neueste;
	const ziel = quelle + 1;
	if (kopie) await loescheSaison(db, ziel);
	const quellRunden = await ladeRunden(db, quelle);
	const runde3 = quellRunden.find((r) => r.nummer === 3);
	if (!runde3) throw new Error('Beispiel-Saison passt nicht');
	// Um ganze Tage verschoben: das früheste eigene Spiel von Runde 3 fällt auf heute + 4 (Zürich).
	// Runde 2 liegt dann (bei einer Woche Abstand) 3 Tage zurück, Runde 3 bleibt gut 3 Tage offen.
	const tage = tageSeit(heuteInZuerich(jetzt)) + 4 - tageSeit(heuteInZuerich(runde3.stichtag));
	try {
		await kopiere(db, quelle, ziel, jetzt, tage);
		const runden = await ladeRunden(db, ziel);
		const [r1, r2, r3] = [1, 2, 3].map((n) => runden.find((r) => r.nummer === n));
		if (!r1 || !r2 || !r3 || !(r1.stichtag < jetzt && r2.stichtag < jetzt && jetzt < r3.stichtag))
			throw new Error('Beispiel-Saison passt nicht');
		// Die Schlüssel legt sonst der stündliche Lauf an; die Wahl der Mitspielenden braucht sie.
		await legeSchluesselAn(db);
		if (o.mitspielende ?? true) await lasseMitspielen(db, ziel, runden);
	} catch (e) {
		await loescheSaison(db, ziel);
		throw e;
	}
	return { saison: ziel };
}

const HILFE = `beispiel-fantasy: legt die Beispiel-Saison für TCO Fantasy an.
  (ohne Angabe)          Beispiel-Saison anlegen, eine alte Kopie ersetzen
  --ohne-mitspielende    ohne erfundene Mitglieder anlegen
  --weg                  Beispiel-Saison entfernen (vor dem echten Import der Saison);
                         ohne erkennbare Kopie wird nichts gelöscht
  --hilfe                diesen Text zeigen`;

if (import.meta.main) {
	let werte: { weg?: boolean; hilfe?: boolean; 'ohne-mitspielende'?: boolean };
	try {
		werte = parseArgs({
			args: process.argv.slice(2),
			options: {
				weg: { type: 'boolean' },
				hilfe: { type: 'boolean' },
				'ohne-mitspielende': { type: 'boolean' }
			},
			strict: true
		}).values;
	} catch {
		console.error(HILFE);
		process.exit(1);
	}
	if (werte.hilfe) {
		console.log(HILFE);
		process.exit(0);
	}
	const url = process.env.DATABASE_URL;
	if (!url) {
		console.error('beispiel-fantasy: DATABASE_URL fehlt');
		process.exit(1);
	}
	const db = erstelleDb(url);
	try {
		if (werte.weg) {
			if ((await entferneBeispielFantasy(db)) === null) {
				console.error('beispiel-fantasy: keine Beispiel-Saison gefunden, nichts entfernt');
				process.exitCode = 1;
			} else console.log('beispiel-fantasy: Beispiel-Saison entfernt');
		} else {
			await legeBeispielFantasyAn(db, new Date(), {
				mitspielende: !werte['ohne-mitspielende']
			});
			console.log('beispiel-fantasy: Beispiel-Saison angelegt');
		}
	} catch {
		// Fehler aus der Datenbank nennen in der Meldung Werte: nichts davon ausgeben.
		console.error('beispiel-fantasy: abgebrochen');
		process.exitCode = 1;
	} finally {
		await db.$client.end();
	}
}
