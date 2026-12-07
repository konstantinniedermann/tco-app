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
import { jahrInZuerich } from '../datum.ts';
import {
	ladeGueltigeAufstellung,
	MAX_PLAETZE,
	ladeTeilnahme,
	ladeTeilnahmeNachId,
	machMit,
	speichereAufstellung
} from './aufstellung.ts';
import type { Platz } from './aufstellung.ts';
import { aufstellungPunkte } from './platz.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from './runde.ts';
import type { Runde } from './runde.ts';
import {
	ladeTeamNamen,
	ladeWaehlbareTeams,
	neuesteEintraege,
	schluesselFuer,
	stIdsFuer
} from './spieler.ts';
import { ladeWertung } from './wertung.ts';
import type { Zeile } from './wertung.ts';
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

const punkte = (zehntel: number): number => zehntel / 10;

// Nach dem Jahr der Saison ist nur noch die Spitze der Rangliste zu sehen (Datenschutz).
const istVoll = (d: FantasyDienste, saison: number): boolean => jahrInZuerich(jetzt(d)) <= saison;

function eintrag(z: Zeile, eigeneMitgliedId: number) {
	return {
		teilnahme: z.teilnahmeId,
		rang: z.rang,
		name: `${z.vorname} ${z.nachname}`,
		rufname: z.rufname,
		punkte: punkte(z.zehntel),
		captainPunkte: punkte(z.captainZehntel),
		eigene: z.mitgliedId === eigeneMitgliedId
	};
}

export function getFantasyRangliste(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return mitSitzung(e, async (konto) => {
		if (!d.an) return nichtGefunden();
		const saison = await ladeFantasySaison(d.db);
		if (saison === null) return nichtGefunden();
		const voll = istVoll(d, saison);
		const w = await ladeWertung(d.db, saison, jetzt(d));
		// Vor dem ersten Stichtag gibt es nichts zu ranken (wie in der Auskunft).
		const alle = w.runden.length === 0 ? [] : w.gesamt.map((z) => eintrag(z, konto.mitgliedId));
		return antwort(200, {
			saison,
			voll,
			runden: w.runden.map((r) => ({
				nummer: r.nummer,
				stichtag: r.stichtag.toISOString(),
				fertig: r.fertig,
				fehlend: r.fehlend,
				rangliste: voll ? r.rangliste.map((z) => eintrag(z, konto.mitgliedId)) : []
			})),
			gesamt: voll ? alle : alle.filter((z) => z.rang <= 10),
			eigene: alle.find((z) => z.eigene) ?? null
		});
	});
}

export function getFantasySpieler(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return mitSitzung(e, async () => {
		if (!d.an) return nichtGefunden();
		const saison = await ladeFantasySaison(d.db);
		if (saison === null) return nichtGefunden();
		const w = await ladeWertung(d.db, saison, jetzt(d));
		const schluessel = await schluesselFuer(d.db, [
			...w.einsaetze.map((x) => x.stId),
			...w.runden.flatMap((r) => [...r.spielerDerRunde, ...r.spielerinDerRunde])
		]);
		const stIds = [...new Set(w.einsaetze.map((x) => x.stId))];
		const spieler = stIds.map((stId) => {
			const seine = w.einsaetze.filter((x) => x.stId === stId);
			const neueste = seine.reduce((a, b) => (b.runde > a.runde ? b : a));
			const runden = [...new Set(seine.map((x) => x.runde))]
				.sort((a, b) => a - b)
				.map((nummer) => {
					const inRunde = seine.filter((x) => x.runde === nummer);
					const summe = (art: 'einzel' | 'doppel') => {
						const arten = inRunde.filter((x) => x.art === art);
						return arten.length === 0 ? null : punkte(arten.reduce((s, x) => s + x.zehntel, 0));
					};
					return {
						nummer,
						klassierung: inRunde[0].klassierung,
						einzel: summe('einzel'),
						doppel: summe('doppel'),
						punkte: punkte(inRunde.reduce((s, x) => s + x.zehntel, 0))
					};
				});
			return {
				schluessel: schluessel.get(stId)!,
				name: neueste.name,
				teams: [...new Set(seine.map((x) => x.teamId))].sort((a, b) => a - b),
				runden,
				total: punkte(seine.reduce((s, x) => s + x.zehntel, 0))
			};
		});
		spieler.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'de'));
		const keys = (liste: number[]) => liste.map((s) => schluessel.get(s)!);
		return antwort(200, {
			saison,
			runden: w.runden.map((r) => ({
				nummer: r.nummer,
				fertig: r.fertig,
				spieler: keys(r.spielerDerRunde),
				spielerinnen: keys(r.spielerinDerRunde)
			})),
			spieler
		});
	});
}

// Fremde Aufstellungen sieht man erst nach dem Stichtag ihrer Runde und nur, solange die Rangliste
// voll ist; die eigene immer. Vor dem Stichtag gibt es noch keine Punkte.
export function getFantasyAufstellung(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return mitSitzung(e, async (konto) => {
		if (!d.an) return nichtGefunden();
		const saison = await ladeFantasySaison(d.db);
		if (saison === null) return nichtGefunden();
		const teilnahmeNr = Number(e.params.teilnahme);
		const rundeNr = Number(e.params.runde);
		if (!ganzzahl(teilnahmeNr) || !ganzzahl(rundeNr)) return nichtGefunden();
		const runde = (await ladeRunden(d.db, saison)).find((r) => r.nummer === rundeNr);
		const teilnahme = await ladeTeilnahmeNachId(d.db, teilnahmeNr, saison);
		if (!runde || !teilnahme) return nichtGefunden();
		const zeit = jetzt(d);
		const gespielt = runde.stichtag <= zeit;
		const eigene = teilnahme.mitgliedId === konto.mitgliedId;
		if (!eigene && !(gespielt && istVoll(d, saison))) return nichtGefunden();
		const a = await ladeGueltigeAufstellung(d.db, teilnahme.id, runde);
		if (!a) return nichtGefunden();

		const einsaetze = gespielt
			? (await ladeWertung(d.db, saison, zeit)).einsaetze.filter((x) => x.runde === runde.nummer)
			: [];
		const berechnet = aufstellungPunkte(a.plaetze, einsaetze);
		const stIds = a.plaetze.flatMap((p) => [p.prio1, p.prio2]);
		const schluessel = await schluesselFuer(d.db, stIds);
		const namen = await neuesteEintraege(d.db, stIds);
		const teamNamen = await ladeTeamNamen(d.db, saison);
		const spieler = (stId: number) => ({
			schluessel: schluessel.get(stId)!,
			name: namen.get(stId)?.name ?? ''
		});
		return antwort(200, {
			herkunft: a.herkunft,
			runde: a.runde,
			punkte: gespielt ? punkte(berechnet.zehntel) : null,
			plaetze: a.plaetze.map((p, i) => ({
				teamId: p.teamId,
				teamName: teamNamen.get(p.teamId) ?? '',
				captain: p.captain,
				prio1: spieler(p.prio1),
				prio2: spieler(p.prio2),
				einzel: gespielt ? berechnet.plaetze[i].einzel : null,
				doppel: gespielt ? berechnet.plaetze[i].doppel : null,
				punkte: gespielt ? punkte(berechnet.plaetze[i].zehntel) : null
			}))
		});
	});
}

// Alle Schnittstellen der Mitglieder zu TCO Fantasy; die Grundprüfung
// (`src/lib/server/grundpruefung.db.test.ts`) läuft über jeden Eintrag.
export const FANTASY_SCHNITTSTELLEN = {
	getFantasy,
	postFantasyTeilnahme,
	postFantasyAufstellung,
	getFantasyRangliste,
	getFantasySpieler,
	getFantasyAufstellung
} satisfies Record<string, (d: FantasyDienste, e: FantasyEreignis) => Promise<Response>>;
