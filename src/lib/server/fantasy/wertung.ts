// TCO Fantasy: Ranglisten je Runde und gesamt, Stand der Runden, Spielerin und Spieler der Runde
// (FR-59, FR-60). Keine HTTP-Kenntnis; Datenbank und Zeit kommen hinein.
import type { Db } from '../db/index.ts';
import { ladeAufstellungenDerSaison, waehleGueltige } from './aufstellung.ts';
import type { TeilnahmeDaten } from './aufstellung.ts';
import { ladeEigene, ladeEinsaetze, ladeRundenStand } from './einsatz.ts';
import type { Einsatz } from './einsatz.ts';
import { aufstellungPunkte } from './platz.ts';
import { ladeRunden } from './runde.ts';

export type Zeile = {
	teilnahmeId: number;
	mitgliedId: number;
	vorname: string;
	nachname: string;
	rufname: string | null;
	zehntel: number;
	captainZehntel: number;
	rang: number;
};

// `spielerDerRunde` und `spielerinDerRunde`: Personennummern (st_id), nie für die Oberfläche.
export type RundeWertung = {
	nummer: number;
	stichtag: Date;
	fertig: boolean;
	fehlend: number;
	rangliste: Zeile[];
	spielerDerRunde: number[];
	spielerinDerRunde: number[];
};

export type Wertung = {
	saison: number;
	runden: RundeWertung[];
	gesamt: Zeile[];
	einsaetze: Einsatz[];
};

// Rang = 1 + Zahl der Zeilen mit mehr Zehnteln oder gleich vielen und mehr Captain-Zehnteln.
// Reihenfolge: Rang, dann Nachname, Vorname.
export function rangiere<
	T extends { zehntel: number; captainZehntel: number; nachname: string; vorname: string }
>(zeilen: T[]): (T & { rang: number })[] {
	const mehr = (a: T, b: T) =>
		a.zehntel > b.zehntel || (a.zehntel === b.zehntel && a.captainZehntel > b.captainZehntel);
	return zeilen
		.map((z) => ({ ...z, rang: 1 + zeilen.filter((o) => mehr(o, z)).length }))
		.sort(
			(a, b) =>
				a.rang - b.rang ||
				a.nachname.localeCompare(b.nachname, 'de') ||
				a.vorname.localeCompare(b.vorname, 'de')
		);
}

// Alle Spieler mit der höchsten Summe (> 0) aus den Einsätzen der Runde, je Geschlecht getrennt.
function besteDerRunde(einsaetze: Einsatz[], damen: boolean): number[] {
	const summe = new Map<number, number>();
	for (const e of einsaetze) {
		if (e.damen === damen) summe.set(e.stId, (summe.get(e.stId) ?? 0) + e.zehntel);
	}
	const hoechst = Math.max(0, ...summe.values());
	if (hoechst <= 0) return [];
	return [...summe].filter(([, z]) => z === hoechst).map(([stId]) => stId);
}

const person = ({ teilnahmeId, mitgliedId, vorname, nachname, rufname }: TeilnahmeDaten) => ({
	teilnahmeId,
	mitgliedId,
	vorname,
	nachname,
	rufname
});

// Runden mit erreichtem Stichtag samt Stand und Spielerin/Spieler der Runde, dazu die Einsätze:
// alles, was nicht von den Teilnahmen abhängt (Schnittstellen ohne Rangliste laden nur das).
export async function ladeRundenUndEinsaetze(
	db: Db,
	saison: number,
	jetzt: Date
): Promise<Pick<Wertung, 'saison' | 'einsaetze'> & { runden: Omit<RundeWertung, 'rangliste'>[] }> {
	const runden = (await ladeRunden(db, saison)).filter((r) => r.stichtag <= jetzt);
	const nummern = new Set(runden.map((r) => r.nummer));
	const eigene = await ladeEigene(db, saison);
	const einsaetze = (await ladeEinsaetze(db, saison, eigene)).filter((e) => nummern.has(e.runde));
	const stand = await ladeRundenStand(db, saison, eigene);
	return {
		saison,
		einsaetze,
		runden: runden.map((runde) => {
			const derRunde = einsaetze.filter((e) => e.runde === runde.nummer);
			const fehlend = stand.get(runde.nummer)?.fehlend ?? 0;
			return {
				nummer: runde.nummer,
				stichtag: runde.stichtag,
				fertig: fehlend === 0,
				fehlend,
				spielerDerRunde: besteDerRunde(derRunde, false),
				spielerinDerRunde: besteDerRunde(derRunde, true)
			};
		})
	};
}

export async function ladeWertung(db: Db, saison: number, jetzt: Date): Promise<Wertung> {
	const { runden, einsaetze } = await ladeRundenUndEinsaetze(db, saison, jetzt);
	const teilnahmen = await ladeAufstellungenDerSaison(db, saison);

	const summe = new Map<number, { zehntel: number; captainZehntel: number }>();
	for (const t of teilnahmen) summe.set(t.teilnahmeId, { zehntel: 0, captainZehntel: 0 });

	const ergebnis: RundeWertung[] = [];
	for (const runde of runden) {
		const derRunde = einsaetze.filter((e) => e.runde === runde.nummer);
		const zeilen: Omit<Zeile, 'rang'>[] = [];
		for (const t of teilnahmen) {
			const gueltig = waehleGueltige(t.zeilen, t.stand, runde);
			if (!gueltig) continue;
			const p = aufstellungPunkte(gueltig.plaetze, derRunde);
			zeilen.push({ ...person(t), zehntel: p.zehntel, captainZehntel: p.captainZehntel });
			const s = summe.get(t.teilnahmeId)!;
			s.zehntel += p.zehntel;
			s.captainZehntel += p.captainZehntel;
		}
		ergebnis.push({ ...runde, rangliste: rangiere(zeilen) });
	}

	const gesamt = rangiere(teilnahmen.map((t) => ({ ...person(t), ...summe.get(t.teilnahmeId)! })));
	return { saison, runden: ergebnis, gesamt, einsaetze };
}
