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
	ladeAufstellungenDerSaison,
	ladeGueltigeAufstellung,
	MAX_PLAETZE,
	ladeTeilnahme,
	ladeTeilnahmeNachId,
	machMit,
	speichereAufstellung,
	waehleGueltige
} from './aufstellung.ts';
import type { Platz } from './aufstellung.ts';
import { aufstellungPunkte } from './platz.ts';
import type { GezaehltePartie } from './platz.ts';
import { ladeFantasyStand } from './einstieg.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from './runde.ts';
import type { Runde } from './runde.ts';
import {
	ladeTeamNamen,
	ladeWaehlbareTeams,
	neuesteEintraege,
	ladeSchluessel,
	stIdsFuer
} from './spieler.ts';
import { ladeRundenUndEinsaetze, ladeWertung } from './wertung.ts';
import type { Wertung, Zeile } from './wertung.ts';
import { ladeSpieleDerRunde, ladeTeamsOhneBericht, type Einsatz } from './einsatz.ts';
import type { FantasyDienste } from './typen.ts';

export type FantasyEreignis = Ereignis & Pick<RequestEvent, 'params'>;

// Die Aufstellung für die Oberfläche: Prios als Schlüssel mit Namen, auch für Spieler, die in der
// aktuellen Runde nicht mehr wählbar sind (so braucht die Seite keinen zweiten Abruf).
async function alsAntwort(
	db: Db,
	teilnahmeId: number,
	runde: Runde
): Promise<{
	herkunft: string;
	runde: number;
	plaetze: (Platz & { prio1Name: string; prio2Name: string })[];
} | null> {
	const a = await ladeGueltigeAufstellung(db, teilnahmeId, runde);
	if (!a) return null;
	const stIds = a.plaetze.flatMap((p) => [p.prio1, p.prio2]);
	const schluessel = await ladeSchluessel(db, stIds);
	const namen = await neuesteEintraege(db, stIds);
	return {
		herkunft: a.herkunft,
		runde: a.runde,
		// Ein Platz, dessen Spieler noch keinen Schlüssel hat, fehlt in der Antwort.
		plaetze: a.plaetze.flatMap((p) => {
			const prio1 = schluessel.get(p.prio1);
			const prio2 = schluessel.get(p.prio2);
			if (prio1 === undefined || prio2 === undefined) return [];
			return [
				{
					teamId: p.teamId,
					prio1,
					prio2,
					captain: p.captain,
					prio1Name: namen.get(p.prio1)?.name ?? '',
					prio2Name: namen.get(p.prio2)?.name ?? ''
				}
			];
		})
	};
}

// Punkte dieser Saison je Spieler geteilt durch die Zahl seiner Runden mit Einsatz, eine
// Nachkommastelle. Die Einsätze enthalten nur Runden mit erreichtem Stichtag.
function schnittJeSpieler(einsaetze: Einsatz[]): Map<number, number> {
	const summe = new Map<number, { zehntel: number; runden: Set<number> }>();
	for (const x of einsaetze) {
		const s = summe.get(x.stId) ?? { zehntel: 0, runden: new Set<number>() };
		s.zehntel += x.zehntel;
		s.runden.add(x.runde);
		summe.set(x.stId, s);
	}
	return new Map([...summe].map(([stId, s]) => [stId, Math.round(s.zehntel / s.runden.size) / 10]));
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
		const schnitte = schnittJeSpieler(
			(await ladeRundenUndEinsaetze(d.db, saison, jetzt(d))).einsaetze
		);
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
					klassierung: s.klassierung,
					schnitt: schnitte.get(s.stId) ?? null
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
		const w = await ladeRundenUndEinsaetze(d.db, saison, jetzt(d));
		const schluessel = await ladeSchluessel(d.db, [
			...w.einsaetze.map((x) => x.stId),
			...w.runden.flatMap((r) => [...r.spielerDerRunde, ...r.spielerinDerRunde])
		]);
		const teamNamen = await ladeTeamNamen(d.db, saison);
		// Stelle in der Team-Reihenfolge (die Map ist so geordnet); unbekannte Teams zuletzt.
		const stelle = new Map([...teamNamen.keys()].map((id, i) => [id, i]));
		const imTeamOrdnung = (a: number, b: number) =>
			(stelle.get(a) ?? stelle.size) - (stelle.get(b) ?? stelle.size) || a - b;
		const stIds = [...new Set(w.einsaetze.map((x) => x.stId))];
		// Wer noch keinen Schlüssel hat, fehlt in der Antwort (der stündliche Lauf legt ihn an).
		const spieler = stIds.flatMap((stId) => {
			const key = schluessel.get(stId);
			if (key === undefined) return [];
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
						// Ein Spieler spielt je Runde nur in einem Team (FR-57).
						teamId: inRunde[0].teamId,
						klassierung: inRunde[0].klassierung,
						einzel: summe('einzel'),
						doppel: summe('doppel'),
						punkte: punkte(inRunde.reduce((s, x) => s + x.zehntel, 0))
					};
				});
			return [
				{
					schluessel: key,
					name: neueste.name,
					teams: [...new Set(seine.map((x) => x.teamId))].sort(imTeamOrdnung),
					runden,
					total: punkte(seine.reduce((s, x) => s + x.zehntel, 0))
				}
			];
		});
		spieler.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'de'));
		const keys = (liste: number[]) =>
			liste.flatMap((s) => (schluessel.has(s) ? [schluessel.get(s)!] : []));
		return antwort(200, {
			saison,
			teams: [...teamNamen].map(([teamId, t]) => ({
				teamId,
				teamName: t.teamName,
				liga: t.liga
			})),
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
// voll ist; die eigene immer. Vor dem Stichtag gibt es noch keine Punkte. Hat die eigene Teilnahme
// für die Runde keine gültige Aufstellung, sagt die Antwort das (`keine`); bei einer fremden bleibt
// es `nicht-gefunden`, ohne Auskunft, ob es sie gibt.
export function getFantasyAufstellung(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return mitSitzung(e, async (konto) => {
		if (!d.an) return nichtGefunden();
		const saison = await ladeFantasySaison(d.db);
		if (saison === null) return nichtGefunden();
		const teilnahmeNr = Number(e.params.teilnahme);
		const rundeNr = Number(e.params.runde);
		if (!ganzzahl(teilnahmeNr) || !ganzzahl(rundeNr)) return nichtGefunden();
		const alleRunden = await ladeRunden(d.db, saison);
		const runde = alleRunden.find((r) => r.nummer === rundeNr);
		const teilnahme = await ladeTeilnahmeNachId(d.db, teilnahmeNr, saison);
		if (!runde || !teilnahme) return nichtGefunden();
		const zeit = jetzt(d);
		const gespielt = runde.stichtag <= zeit;
		const eigene = teilnahme.mitgliedId === konto.mitgliedId;
		if (!eigene && !(gespielt && istVoll(d, saison))) return nichtGefunden();
		// Alle Aufstellungen der Teilnahme in einem Zug: für diese Runde und für die Rundenwahl.
		const [daten] = await ladeAufstellungenDerSaison(d.db, saison, teilnahme.id);
		const a = daten ? waehleGueltige(daten.zeilen, daten.stand, runde) : null;
		if (!daten || !a)
			return eigene ? antwort(200, { keine: true, runde: runde.nummer }) : nichtGefunden();

		// Die Wertung rechnet einmal für Einsätze, Rang und Stand der Runde; die Seite braucht die
		// Rangliste nicht mehr dazu (FR-62: Rang und Name nur, wo die Rangliste sie zeigt).
		const w = await ladeWertung(d.db, saison, zeit);
		const einsaetze = gespielt ? w.einsaetze.filter((x) => x.runde === runde.nummer) : [];
		const voll = istVoll(d, saison);
		const rundeW = w.runden.find((r) => r.nummer === runde.nummer);
		const imRang = (z: { teilnahmeId: number }) => z.teilnahmeId === teilnahme.id;
		const inRunde = voll ? rundeW?.rangliste.find(imRang) : undefined;
		const gesamtZeile =
			w.runden.length === 0
				? undefined
				: eigene
					? w.gesamt.find(imRang)
					: w.gesamt.find((z) => imRang(z) && (voll || z.rang <= 10));
		const zeile = inRunde ?? gesamtZeile;
		const person = {
			eigene,
			name: zeile ? `${zeile.vorname} ${zeile.nachname}` : '',
			rang: inRunde?.rang ?? null,
			// Wie viele die Rangliste der Runde zählt (wo sie sichtbar ist).
			von: voll && rundeW && rundeW.rangliste.length > 0 ? rundeW.rangliste.length : null
		};
		const rundeStand = rundeW
			? { stichtag: rundeW.stichtag.toISOString(), fertig: rundeW.fertig, fehlend: rundeW.fehlend }
			: null;
		const berechnet = aufstellungPunkte(a.plaetze, einsaetze);
		const stIds = a.plaetze.flatMap((p) => [p.prio1, p.prio2]);
		const schluessel = await ladeSchluessel(d.db, stIds);
		const namen = await neuesteEintraege(d.db, stIds);
		const teamNamen = await ladeTeamNamen(d.db, saison);
		const spiele = await ladeSpieleDerRunde(d.db, saison, runde.nummer);
		const ohneBericht = gespielt
			? ((await ladeTeamsOhneBericht(d.db, saison)).get(runde.nummer) ?? new Set<number>())
			: new Set<number>();
		// Runden der Rundenwahl: nach ihrem Stichtag, mit gültiger Aufstellung dieser Teilnahme.
		const runden = alleRunden
			.filter((r) => r.stichtag <= zeit && waehleGueltige(daten.zeilen, daten.stand, r))
			.map((r) => r.nummer);
		const spieler = (stId: number) => ({
			schluessel: schluessel.get(stId)!,
			name: namen.get(stId)?.name ?? ''
		});
		// Ein Platz, dessen Spieler noch keinen Schlüssel hat, fehlt in der Antwort.
		const hatSchluessel = (p: Platz) => schluessel.has(p.prio1) && schluessel.has(p.prio2);
		// Feld für Feld gebaut: die begegnungId der Partie bleibt im Server.
		const partieDetail = (g: GezaehltePartie) => ({
			position: g.position,
			klassierung: g.klassierung,
			saetze: g.saetze,
			aufgabe: g.aufgabe,
			partner: g.partner ? { name: g.partner.name, klassierung: g.partner.klassierung } : null,
			gegner: g.gegner,
			games: g.rechnung.games,
			gewonneneSaetze: g.rechnung.saetze,
			sieg: g.rechnung.sieg,
			wo: g.rechnung.wo,
			grund: g.rechnung.grund,
			faktor: g.rechnung.faktor,
			klassierungFehlt: g.rechnung.klassierungFehlt,
			halb: g.rechnung.halb,
			punkte: punkte(g.rechnung.zehntel)
		});
		// Team-Reihenfolge; nach dem Stichtag stabil nach Punkten absteigend.
		const reihenfolge = [...teamNamen.keys()];
		const rang = (teamId: number) => {
			const i = reihenfolge.indexOf(teamId);
			return i < 0 ? reihenfolge.length : i;
		};
		const geordnet = a.plaetze
			.map((p, i) => ({ p, b: berechnet.plaetze[i] }))
			.filter(({ p }) => hatSchluessel(p))
			.sort((x, y) => rang(x.p.teamId) - rang(y.p.teamId));
		if (gespielt) geordnet.sort((x, y) => y.b.zehntel - x.b.zehntel);
		return antwort(200, {
			herkunft: a.herkunft,
			runde: a.runde,
			punkte: gespielt ? punkte(berechnet.zehntel) : null,
			runden,
			person,
			rundeStand,
			plaetze: geordnet.map(({ p, b }) => {
				const spiel = spiele.get(p.teamId);
				const captainVerdoppelt = (zehntel: number) => punkte(p.captain ? zehntel * 2 : zehntel);
				return {
					teamId: p.teamId,
					teamName: teamNamen.get(p.teamId)?.teamName ?? '',
					liga: teamNamen.get(p.teamId)?.liga ?? '',
					captain: p.captain,
					prio1: spieler(p.prio1),
					prio2: spieler(p.prio2),
					einzel: gespielt ? b.einzel : null,
					doppel: gespielt ? b.doppel : null,
					einzelPunkte: gespielt && b.einzel !== null ? punkte(b.einzelZehntel) : null,
					doppelPunkte: gespielt && b.doppel !== null ? punkte(b.doppelZehntel) : null,
					einzelSpalte: gespielt && b.einzel !== null ? captainVerdoppelt(b.einzelZehntel) : null,
					doppelSpalte: gespielt && b.doppel !== null ? captainVerdoppelt(b.doppelZehntel) : null,
					prio1Gespielt: gespielt && b.prio1Gespielt,
					prio2Gespielt: gespielt && b.prio2Gespielt,
					rechnung: {
						einzel: gespielt ? b.einzelPartien.map(partieDetail) : [],
						doppel: gespielt ? b.doppelPartien.map(partieDetail) : []
					},
					spiel: spiel ? { datum: spiel.datum, gegner: spiel.gegner } : null,
					spielFehlt: ohneBericht.has(p.teamId),
					punkte: gespielt ? punkte(b.zehntel) : null
				};
			})
		});
	});
}

type Auszeichnung = {
	titel: 'Spielerin der Runde' | 'Spieler der Runde';
	name: string;
	runde: number;
} | null;

// Die Person der neuesten Runde mit den meisten Punkten aus Spielerin und Spieler der Runde;
// bei Gleichstand der erste Name.
function auszeichnungDerLetzten(w: Wertung): Auszeichnung {
	const letzte = w.runden.at(-1);
	if (!letzte) return null;
	const namen = new Map(w.einsaetze.map((x) => [x.stId, x.name]));
	const kandidaten = [
		...letzte.spielerinDerRunde.map((stId) => ({ stId, titel: 'Spielerin der Runde' as const })),
		...letzte.spielerDerRunde.map((stId) => ({ stId, titel: 'Spieler der Runde' as const }))
	].map((k) => ({
		...k,
		name: namen.get(k.stId) ?? '',
		zehntel: w.einsaetze
			.filter((x) => x.runde === letzte.nummer && x.stId === k.stId)
			.reduce((s, x) => s + x.zehntel, 0)
	}));
	kandidaten.sort((a, b) => b.zehntel - a.zehntel || a.name.localeCompare(b.name, 'de'));
	const beste = kandidaten[0];
	return beste ? { titel: beste.titel, name: beste.name, runde: letzte.nummer } : null;
}

// Für Startseite, Interclub-Seite und Profil: Stand der Saison und was das Mitglied davon sieht.
export function getFantasyEinstieg(d: FantasyDienste, e: FantasyEreignis): Promise<Response> {
	return mitSitzung(e, async (konto) => {
		if (!d.an) return nichtGefunden();
		const zeit = jetzt(d);
		const stand = await ladeFantasyStand(d.db, zeit);
		if (stand === null) return nichtGefunden();
		const offene = offeneRunde(stand.runden, zeit);
		const teilnahme = await ladeTeilnahme(d.db, konto.mitgliedId, stand.saison);
		const eigene =
			teilnahme && offene ? await ladeGueltigeAufstellung(d.db, teilnahme.id, offene) : null;
		const w = await ladeWertung(d.db, stand.saison, zeit);
		const meine = teilnahme ? w.gesamt.find((z) => z.mitgliedId === konto.mitgliedId) : undefined;
		return antwort(200, {
			saison: stand.saison,
			phase: stand.phase,
			dabei: teilnahme !== null,
			runde: offene ? { nummer: offene.nummer, stichtag: offene.stichtag.toISOString() } : null,
			ersteRunde: { stichtag: stand.runden[0].stichtag.toISOString() },
			angepasst: eigene?.herkunft === 'eigene',
			gilt: eigene?.herkunft === 'vorrunde' ? eigene.runde : null,
			auszeichnung: auszeichnungDerLetzten(w),
			rang: w.runden.length > 0 && meine ? meine.rang : null,
			teilnehmende: stand.teilnehmende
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
	getFantasyAufstellung,
	getFantasyEinstieg
} satisfies Record<string, (d: FantasyDienste, e: FantasyEreignis) => Promise<Response>>;
