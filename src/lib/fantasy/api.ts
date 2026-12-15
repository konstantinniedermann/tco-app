// Anfragen der Mitglieder an `/api/fantasy/…` und ihre Antworten als typisierte Ergebnisse. Die
// Formen der Antworten stehen hier, weil die Schnittstellen sie inline bauen
// (`src/lib/server/fantasy/schnittstellen.ts`); Schlüssel und Namen der Spieler kommen so an, wie
// der Server sie sendet (Personennummern verlassen ihn nie).
import { rufeAb, woerterAus, type Holen, type Vertrag } from '../abruf.ts';
import { jsonPost } from '../json-post.ts';
import type { FantasyPhase } from '../server/fantasy/einstieg.ts';

/** Ein Platz der Aufstellung: Team, die zwei Prios als Spielerschlüssel und der Captain. */
export type PlatzWahl = { teamId: number; prio1: number; prio2: number; captain: boolean };

/** Ein gespeicherter Platz: dazu die Namen der Prios, auch wenn sie nicht mehr wählbar sind. */
export type GespeicherterPlatz = PlatzWahl & { prio1Name: string; prio2Name: string };

/** Die eigene Aufstellung einer Runde; `vorrunde`: gilt aus einer früheren Runde weiter. */
export type Aufstellung = {
	herkunft: 'eigene' | 'vorrunde';
	runde: number;
	plaetze: GespeicherterPlatz[];
};

export type WaehlbarerSpieler = {
	schluessel: number;
	name: string;
	klassierung: string;
	/** Punkte dieser Saison je Runde mit Einsatz; `null`: noch kein Einsatz. */
	schnitt: number | null;
};

export type WaehlbaresTeam = {
	teamId: number;
	teamName: string;
	liga: string;
	spieler: WaehlbarerSpieler[];
};

/** Die offene Runde mit ihren wählbaren Teams und der eigenen Aufstellung. */
export type Fantasy = {
	saison: number;
	runde: { nummer: number; stichtag: string } | null;
	dabei: boolean;
	aufstellung: Aufstellung | null;
	teams: WaehlbaresTeam[];
};

export type Auszeichnung = {
	titel: 'Spielerin der Runde' | 'Spieler der Runde';
	name: string;
	runde: number;
};

/** Stand der Saison für Startseite, Interclub-Seite und Profil. */
export type Einstieg = {
	saison: number;
	phase: FantasyPhase;
	dabei: boolean;
	runde: { nummer: number; stichtag: string } | null;
	ersteRunde: { stichtag: string };
	/** Für die offene Runde ist eine eigene Aufstellung gespeichert. */
	angepasst: boolean;
	/** Runde, aus der die geltende Aufstellung der offenen Runde stammt; `null`, wenn keine gilt. */
	gilt: number | null;
	auszeichnung: Auszeichnung | null;
	rang: number | null;
	teilnehmende: number;
};

export type RanglisteEintrag = {
	teilnahme: number;
	rang: number;
	name: string;
	rufname: string | null;
	punkte: number;
	captainPunkte: number;
	eigene: boolean;
};

export type Rangliste = {
	saison: number;
	/** Nach dem Jahr der Saison nur noch die Spitze. */
	voll: boolean;
	runden: {
		nummer: number;
		stichtag: string;
		fertig: boolean;
		fehlend: number;
		rangliste: RanglisteEintrag[];
	}[];
	gesamt: RanglisteEintrag[];
	eigene: RanglisteEintrag | null;
};

export type SpielerRunde = {
	nummer: number;
	/** Das Team, für das er in dieser Runde gespielt hat. */
	teamId: number;
	klassierung: string;
	einzel: number | null;
	doppel: number | null;
	punkte: number;
};

export type Spieler = {
	saison: number;
	/** Alle Teams der Saison, in der Reihenfolge der Seite; `liga` ist der Titel in der Oberfläche. */
	teams: { teamId: number; teamName: string; liga: string }[];
	runden: { nummer: number; fertig: boolean; spieler: number[]; spielerinnen: number[] }[];
	spieler: {
		schluessel: number;
		name: string;
		teams: number[];
		runden: SpielerRunde[];
		total: number;
	}[];
};

/** Eine gezählte Partie mit ihrer Rechnung; `punkte` sind die Punkte der Partie vor dem Captain. */
export type PartieDetail = {
	position: number;
	/** Klassierung des gezählten Spielers. */
	klassierung: string;
	saetze: string[];
	aufgabe: 'tco' | 'gegner' | null;
	/** Nur im Doppel: der andere TCO-Spieler. */
	partner: { name: string; klassierung: string } | null;
	gegner: string[];
	games: number;
	gewonneneSaetze: number;
	sieg: boolean;
	wo: boolean;
	grund: number;
	/** Tausendstel, 400 bis 2000. */
	faktor: number;
	klassierungFehlt: boolean;
	halb: boolean;
	punkte: number;
};

/** Eine Aufstellung mit Namen und, nach dem Stichtag, Punkten (`punkte` sonst `null`). */
export type AufstellungDetail = {
	herkunft: 'eigene' | 'vorrunde';
	runde: number;
	punkte: number | null;
	/** Runden nach ihrem Stichtag mit gültiger Aufstellung dieser Teilnahme, aufsteigend. */
	runden: number[];
	/** Wer die Person ist und wo sie in dieser Runde steht; `rang` nur, wo die Rangliste ihn zeigt. */
	person: { eigene: boolean; name: string; rang: number | null; von: number | null };
	/** Stand der Runde; `null` vor ihrem Stichtag. */
	rundeStand: { stichtag: string; fertig: boolean; fehlend: number } | null;
	plaetze: {
		teamId: number;
		teamName: string;
		/** Der Titel des Teams in der Oberfläche («2L Herren 1»); `teamName` wiederholt sich. */
		liga: string;
		captain: boolean;
		prio1: { schluessel: number; name: string };
		prio2: { schluessel: number; name: string };
		/** Welche Prio das Einzel (bzw. Doppel) gespielt hat; `null`: keines (oder vor dem Stichtag). */
		einzel: 1 | 2 | null;
		doppel: 1 | 2 | null;
		/** Punkte des Einzels bzw. Doppels vor der Captain-Verdopplung; `null`: nicht gespielt. */
		einzelPunkte: number | null;
		doppelPunkte: number | null;
		/** Titelzeile: Einzel bzw. Doppel samt Captain-Verdopplung; `null`: keine Punkte dieser Art oder vor dem Stichtag. */
		einzelSpalte: number | null;
		doppelSpalte: number | null;
		/** Hat Prio 1 bzw. 2 irgendeine Partie für das Team in der Runde gespielt. */
		prio1Gespielt: boolean;
		prio2Gespielt: boolean;
		/** Die gezählten Partien; leer vor dem Stichtag. */
		rechnung: { einzel: PartieDetail[]; doppel: PartieDetail[] };
		/** Frühestes Spiel des Teams in der Runde; `null`: spielfrei. */
		spiel: { datum: string; gegner: string } | null;
		/** Das eigene Spiel des Teams in dieser Runde hat noch keinen Spielbericht. */
		spielFehlt: boolean;
		/** Summe des Platzes mit Captain; `null` vor dem Stichtag. */
		punkte: number | null;
	}[];
};

export type Ergebnis<T> =
	{ art: 'ok'; daten: T } | { art: 'abgemeldet' } | { art: 'nicht-gefunden' } | { art: 'stoerung' };

/** Beim Lesen: `nicht-gefunden` heisst, der Bereich ist aus oder es gibt keine Saison. */
type Wort = Exclude<Ergebnis<unknown>['art'], 'ok' | 'stoerung'>;
const LESEN: Vertrag<Wort> = {
	woerter: woerterAus<Wort>({ abgemeldet: true, 'nicht-gefunden': true }),
	koerper: 'pflicht'
};

async function hole<T>(pfad: string, holen: Holen): Promise<Ergebnis<T>> {
	const r = await rufeAb<T, Wort>(pfad, { method: 'GET' }, holen, LESEN);
	return r.art === 'ok' || r.art === 'stoerung' ? r : { art: r.art };
}

export const holeFantasy = (holen: Holen = fetch) => hole<Fantasy>('/api/fantasy', holen);

export const holeFantasyEinstieg = (holen: Holen = fetch) =>
	hole<Einstieg>('/api/fantasy/einstieg', holen);

export const holeFantasyRangliste = (holen: Holen = fetch) =>
	hole<Rangliste>('/api/fantasy/rangliste', holen);

export const holeFantasySpieler = (holen: Holen = fetch) =>
	hole<Spieler>('/api/fantasy/spieler', holen);

/** Die eigene Teilnahme hat für die Runde keine gültige Aufstellung. */
export type KeineAufstellung = { keine: true; runde: number };

/**
 * `nicht-gefunden`: Diese Aufstellung darf das Konto nicht sehen oder es gibt sie nicht. Fehlt die
 * eigene, kommt `KeineAufstellung` (bei einer fremden nie).
 */
export const holeFantasyAufstellung = (teilnahme: number, runde: number, holen: Holen = fetch) =>
	hole<AufstellungDetail | KeineAufstellung>(
		`/api/fantasy/aufstellung/${teilnahme}/${runde}`,
		holen
	);

type MitmachenWort = 'frist-abgelaufen' | 'abgemeldet';
const MITMACHEN: Vertrag<MitmachenWort> = {
	woerter: woerterAus<MitmachenWort>({ 'frist-abgelaufen': true, abgemeldet: true }),
	koerper: 'pflicht'
};

export type MitmachenErgebnis = { art: 'ok' } | { art: MitmachenWort } | { art: 'stoerung' };

/** `frist-abgelaufen`: Die Saison ist vorbei, die Teilnahme geschlossen. */
export async function machMit(holen: Holen = fetch): Promise<MitmachenErgebnis> {
	const r = await rufeAb<{ dabei: true }, MitmachenWort>(
		'/api/fantasy/teilnahme',
		jsonPost({}),
		holen,
		MITMACHEN
	);
	return r.art === 'ok' ? { art: 'ok' } : r.art === 'stoerung' ? r : { art: r.art };
}

type SpeichernWort = 'frist-abgelaufen' | 'nicht-dabei' | 'passt-nicht' | 'abgemeldet';
const SPEICHERN: Vertrag<SpeichernWort> = {
	woerter: woerterAus<SpeichernWort>({
		'frist-abgelaufen': true,
		'nicht-dabei': true,
		'passt-nicht': true,
		abgemeldet: true
	}),
	koerper: 'pflicht'
};

export type SpeichernErgebnis =
	{ art: 'ok'; daten: Aufstellung } | { art: SpeichernWort } | { art: 'stoerung' };

/**
 * Speichert die Aufstellung der offenen Runde. `frist-abgelaufen`: der Stichtag ist vorbei;
 * `nicht-dabei`: keine Teilnahme; `passt-nicht`: ein Spieler oder Platz gilt nicht (mehr).
 */
export async function speichereAufstellung(
	plaetze: PlatzWahl[],
	holen: Holen = fetch
): Promise<SpeichernErgebnis> {
	const r = await rufeAb<Aufstellung, SpeichernWort>(
		'/api/fantasy/aufstellung',
		jsonPost({ plaetze }),
		holen,
		SPEICHERN
	);
	return r.art === 'ok' || r.art === 'stoerung' ? r : { art: r.art };
}
