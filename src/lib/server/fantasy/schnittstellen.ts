// Schnittstellen der Mitglieder zu TCO Fantasy: Runde, Teilnahme und Aufstellung. Personennummern
// (st_id) verlassen den Server nie; die Oberfläche kennt nur den Schlüssel eines Spielers.
import type { RequestEvent } from '@sveltejs/kit';
import type { Db } from '../db/index.ts';
import {
	aenderndMitKoerper,
	antwort,
	eingabeFehler,
	jetzt,
	mitSitzung,
	nichtGefunden,
	type Ereignis
} from '../http.ts';
import {
	ladeGueltigeAufstellung,
	MAX_PLAETZE,
	ladeTeilnahme,
	machMit,
	speichereAufstellung
} from './aufstellung.ts';
import type { Platz } from './aufstellung.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from './runde.ts';
import type { Runde } from './runde.ts';
import { ladeWaehlbareTeams, schluesselFuer, stIdsFuer } from './spieler.ts';
import type { FantasyDienste } from './typen.ts';

export type FantasyEreignis = Ereignis & Pick<RequestEvent, 'params'>;

// Die Aufstellung für die Oberfläche: Prios als Schlüssel, auch für Spieler, die in der
// aktuellen Runde nicht mehr wählbar sind.
async function alsAntwort(
	db: Db,
	teilnahmeId: number,
	runde: Runde
): Promise<{ herkunft: string; runde: number; plaetze: Platz[] } | null> {
	const a = await ladeGueltigeAufstellung(db, teilnahmeId, runde);
	if (!a) return null;
	const schluessel = await schluesselFuer(
		db,
		a.plaetze.flatMap((p) => [p.prio1, p.prio2])
	);
	return {
		herkunft: a.herkunft,
		runde: a.runde,
		plaetze: a.plaetze.map((p) => ({
			teamId: p.teamId,
			prio1: schluessel.get(p.prio1)!,
			prio2: schluessel.get(p.prio2)!,
			captain: p.captain
		}))
	};
}

export function getFantasy(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return mitSitzung(e, async (konto) => {
		if (!d.an) return nichtGefunden();
		const saison = await ladeFantasySaison(d.db);
		if (saison === null) return nichtGefunden();
		const runde = offeneRunde(await ladeRunden(d.db, saison), jetzt(d));
		const teilnahme = await ladeTeilnahme(d.db, konto.mitgliedId, saison);
		if (!runde) {
			return antwort(200, {
				saison,
				runde: null,
				dabei: teilnahme !== null,
				aufstellung: null,
				teams: []
			});
		}
		const teams = await ladeWaehlbareTeams(d.db, saison, runde);
		return antwort(200, {
			saison,
			runde: { nummer: runde.nummer, stichtag: runde.stichtag.toISOString() },
			dabei: teilnahme !== null,
			aufstellung: teilnahme ? await alsAntwort(d.db, teilnahme.id, runde) : null,
			teams: teams.map((t) => ({
				teamId: t.teamId,
				teamName: t.teamName,
				liga: t.liga,
				spieler: t.spieler.map((s) => ({
					schluessel: s.schluessel,
					name: s.name,
					klassierung: s.klassierung
				}))
			}))
		});
	});
}

export function postFantasyTeilnahme(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto) => {
		if (!d.an) return nichtGefunden();
		const r = await machMit(d.db, konto.mitgliedId, jetzt(d));
		if (r === 'keine-saison') return nichtGefunden();
		if (r === 'geschlossen') return antwort(409, { fehler: 'frist-abgelaufen' });
		return antwort(200, { dabei: true });
	});
}

// Schlüssel und Team-Nummern liegen im Bereich von int4 (`fantasy_spieler.id`); grösser wäre ein 500.
const INT4_MAX = 2147483647;
const ganzzahl = (x: unknown): x is number =>
	typeof x === 'number' && Number.isSafeInteger(x) && x > 0 && x <= INT4_MAX;

// Prüft die Form des Körpers; die Prios bleiben Schlüssel.
function lesePlaetze(koerper: Record<string, unknown>): Platz[] | null {
	const roh = koerper.plaetze;
	if (!Array.isArray(roh) || roh.length < 1 || roh.length > MAX_PLAETZE) return null;
	const plaetze: Platz[] = [];
	for (const p of roh as unknown[]) {
		if (typeof p !== 'object' || p === null) return null;
		const { teamId, prio1, prio2, captain } = p as Record<string, unknown>;
		if (!ganzzahl(teamId) || !ganzzahl(prio1) || !ganzzahl(prio2)) return null;
		if (typeof captain !== 'boolean') return null;
		plaetze.push({ teamId, prio1, prio2, captain });
	}
	return plaetze;
}

export function postFantasyAufstellung(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto, koerper) => {
		if (!d.an) return nichtGefunden();
		const schluessel = lesePlaetze(koerper);
		if (!schluessel) return eingabeFehler();
		if ((await ladeFantasySaison(d.db)) === null) return nichtGefunden();
		const stIds = await stIdsFuer(
			d.db,
			schluessel.flatMap((p) => [p.prio1, p.prio2])
		);
		const plaetze: Platz[] = [];
		for (const p of schluessel) {
			const prio1 = stIds.get(p.prio1);
			const prio2 = stIds.get(p.prio2);
			if (prio1 === undefined || prio2 === undefined) {
				return antwort(409, { fehler: 'passt-nicht' });
			}
			plaetze.push({ ...p, prio1, prio2 });
		}
		const zeit = jetzt(d);
		const r = await speichereAufstellung(d.db, konto.mitgliedId, plaetze, zeit);
		if (r === 'keine-saison') return nichtGefunden();
		if (r === 'geschlossen') return antwort(409, { fehler: 'frist-abgelaufen' });
		if (r === 'nicht-dabei') return antwort(409, { fehler: 'nicht-dabei' });
		if (r === 'unpassend') return antwort(409, { fehler: 'passt-nicht' });

		// Gespeichert: dieselbe Form wie in `getFantasy`.
		const saison = (await ladeFantasySaison(d.db))!;
		const runde = offeneRunde(await ladeRunden(d.db, saison), zeit)!;
		const teilnahme = (await ladeTeilnahme(d.db, konto.mitgliedId, saison))!;
		return antwort(200, (await alsAntwort(d.db, teilnahme.id, runde))!);
	});
}

// Alle Schnittstellen der Mitglieder zu TCO Fantasy; die Grundprüfung
// (`src/lib/server/grundpruefung.db.test.ts`) läuft über jeden Eintrag.
export const FANTASY_SCHNITTSTELLEN = {
	getFantasy,
	postFantasyTeilnahme,
	postFantasyAufstellung
} satisfies Record<string, (d: FantasyDienste, e: FantasyEreignis) => Promise<Response>>;
