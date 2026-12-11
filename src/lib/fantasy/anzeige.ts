// Anzeige-Regeln für TCO Fantasy: Tage und Daten in Zürcher Zeit und was Startseite und
// Interclub-Seite zeigen (Leitbild, «Einstieg in der offiziellen App»). Reine Funktionen.
import { utcZuZuerich } from '../anlass/zeit.ts';
import type { Namensteile } from '../name.ts';
import { datumText as interclubDatumText } from '../interclub/anzeige.ts';
import type { Aufstellung, AufstellungDetail, Einstieg, Fantasy, PartieDetail } from './api.ts';

const TAG_MS = 24 * 60 * 60 * 1000;
const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

// Kalendertag in Zürich als Tageszahl (UTC-Mitternacht dieses Datums).
function tagInZuerich(d: Date): number {
	const [jahr, monat, tag] = utcZuZuerich(d).slice(0, 10).split('-').map(Number);
	return Date.UTC(jahr, monat - 1, tag);
}

/** Kalendertage in Zürich von heute bis zum Spieltag (der Stichtag ist 0 Uhr am Spieltag). */
export function tageBis(stichtag: string, jetzt: Date): number {
	return Math.round((tagInZuerich(new Date(stichtag)) - tagInZuerich(jetzt)) / TAG_MS);
}

function datumText(tageszahl: number): string {
	const d = new Date(tageszahl);
	const zweistellig = (n: number) => String(n).padStart(2, '0');
	return `${WOCHENTAGE[d.getUTCDay()]} ${zweistellig(d.getUTCDate())}.${zweistellig(d.getUTCMonth() + 1)}.`;
}

/** Der Spieltag, z. B. «Sa 14.03.». */
export function spieltagText(stichtag: string): string {
	return datumText(tagInZuerich(new Date(stichtag)));
}

/** Fantasy-Punkte mit einer Nachkommastelle in Schweizer Schreibweise, z. B. «131.0». */
export function punkteText(punkte: number): string {
	return punkte.toLocaleString('de-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Warum ein Stand noch vorläufig ist. */
export function spieleFehlenText(fehlend: number): string {
	return fehlend === 1 ? 'Ein Spiel fehlt noch.' : `Es fehlen noch ${fehlend} Spiele.`;
}

/** Bis wann man die Aufstellung ändert, z. B. «Fr 13.03., 24 Uhr» (der Vortag des Spieltags). */
export function aendernBisText(stichtag: string): string {
	return `${datumText(tagInZuerich(new Date(stichtag)) - TAG_MS)}, 24 Uhr`;
}

/** Hinweis unter dem Kartenkopf der Rangliste, solange Spiele fehlen. */
export function ranglisteHinweis(fehlend: number): string {
	const wer = fehlend === 1 ? 'Es fehlt noch ein Spiel' : `Es fehlen noch ${fehlend} Spiele`;
	return `${wer}, die Rangliste kann sich noch ändern.`;
}

/** Der amtliche Name der Rangliste («Vorname Nachname») in Teilen für den Baustein *Name*. */
export function namensteile(name: string, rufname: string | null): Namensteile {
	const i = name.indexOf(' ');
	return i < 0
		? { rufname, vorname: name, nachname: '' }
		: { rufname, vorname: name.slice(0, i), nachname: name.slice(i + 1) };
}

type Platz = AufstellungDetail['plaetze'][number];

/** Faktor aus Tausendsteln, ohne überflüssige Nullen: 1150 → «1.15», 1000 → «1». */
export function faktorZahl(tausendstel: number): string {
	return String(tausendstel / 1000);
}

/**
 * «Einzel 1 gegen R5», «Doppel 2 gegen R7 / R8»; eine unbekannte Klassierung steht als «?».
 * Vor « / » steht ein geschütztes Leerzeichen: Bei grosser Schrift steht der Strich nie allein
 * auf einer Zeile.
 */
export function partieZeile(art: 'einzel' | 'doppel', p: PartieDetail): string {
	const kopf = `${art === 'einzel' ? 'Einzel' : 'Doppel'} ${p.position}`;
	return p.gegner.length === 0
		? kopf
		: `${kopf} gegen ${p.gegner.map((g) => g || '?').join('\u00a0/ ')}`;
}

/** «1:6 6:3 2:6», mit Aufgabe «6:0 4:3 Aufgabe», kampflos «w.o.». */
export function saetzeText(p: PartieDetail): string {
	if (p.wo) return 'w.o.';
	return p.aufgabe ? `${p.saetze.join(' ')} Aufgabe`.trim() : p.saetze.join(' ');
}

/** Die erste Rechenzeile einer Partie: «9 Games · 1 Satz · ohne Sieg = 12» bzw. «w.o.: 5 Punkte». */
export function rechnungZeile(p: PartieDetail): string {
	if (p.wo) return `w.o.: ${p.grund} Punkte`;
	const saetze = `${p.gewonneneSaetze} ${p.gewonneneSaetze === 1 ? 'Satz' : 'Sätze'}`;
	return `${p.games} Games · ${saetze} · ${p.sieg ? 'Sieg' : 'ohne Sieg'} = ${p.grund}`;
}

/**
 * Die zweite Rechenzeile: Faktor aus der Klassierung, «halb» bei halber Wertung, Ergebnis. Bei w.o.
 * ohne gemeldeten Gegner fehlt die Klassierung, weil es keinen Gegner gibt: «Gegner unbekannt».
 */
export function faktorZeile(p: PartieDetail): string {
	const wort = p.klassierungFehlt
		? p.wo
			? 'Gegner unbekannt'
			: 'Klassierung fehlt'
		: p.faktor > 1000
			? 'Gegner stärker'
			: p.faktor < 1000
				? 'Gegner schwächer'
				: 'Gegner gleich stark';
	return `${wort} × ${faktorZahl(p.faktor)}${p.halb ? ' · halb' : ''} = ${punkteText(p.punkte)}`;
}

/** Warum bei einer Art die Prio 2 zählt oder keine Prio, und wer aufgegeben hat. */
export function gruendeDerArt(platz: Platz, art: 'einzel' | 'doppel', name: string): string[] {
	const wort = art === 'einzel' ? 'Einzel' : 'Doppel';
	const gruende: string[] = [];
	if (platz.punkte === null) return [];
	if (platz[art] === null) return [`Prio 1 und Prio 2 ohne ${wort}`];
	if (platz[art] === 2) {
		gruende.push(
			platz.prio1Gespielt ? `Prio 1 ohne ${wort} → Prio 2` : 'Prio 1 spielte nicht → Prio 2'
		);
	}
	for (const p of platz.rechnung[art]) {
		// Bei w.o. (keine Sätze) erklärt die Zeile «w.o.» der Partie, warum es keine Punkte gibt.
		if (p.aufgabe === 'tco' && !p.wo && p.saetze.length > 0) {
			gruende.push(`${art === 'einzel' ? name : wort} gab im ${p.saetze.length}. Satz auf`);
		}
	}
	return gruende;
}

/** Warum ein Platz null Punkte hat; leer, wenn das nicht zutrifft oder das Spiel noch fehlt. */
export function nullGruende(platz: Platz, runde: number, uebernommenAus: number | null): string[] {
	if (platz.punkte === null || platz.spielFehlt || platz.einzel !== null || platz.doppel !== null)
		return [];
	if (platz.spiel) {
		return [
			`Team spielte: ${interclubDatumText(platz.spiel.datum)} gegen ${platz.spiel.gegner}`,
			`${platz.prio1.name} (Prio 1) nicht eingesetzt`,
			`${platz.prio2.name} (Prio 2) nicht eingesetzt`
		];
	}
	return [
		`${platz.teamName} ist in Runde ${runde} spielfrei.`,
		...(uebernommenAus === null ? [] : [`Aufstellung aus Runde ${uebernommenAus} galt weiter.`]),
		'Team ohne Spiel: 0 Punkte'
	];
}

/** Die Verdopplung des Captains mit den Zahlen des Servers; `null` ohne Captain oder Punkte. */
export function captainZeile(platz: Platz): string | null {
	if (!platz.captain || !platz.punkte) return null;
	const teile = [platz.einzelPunkte, platz.doppelPunkte]
		.filter((x): x is number => x !== null)
		.map(punkteText);
	if (teile.length === 0) return null;
	const summe = teile.length === 2 ? `(${teile[0]} + ${teile[1]})` : teile[0];
	return `Captain: ${summe} × 2 = ${punkteText(platz.punkte)}`;
}

/** Kopf des Hinweises vor der ersten Runde: «Noch 12 Tage: TCO Fantasy startet.», am Vortag «Noch 1 Tag». */
export function countdownKopf(tage: number): string {
	const n = Math.max(1, tage);
	return `Noch ${n} ${n === 1 ? 'Tag' : 'Tage'}: TCO Fantasy startet.`;
}

export type StartEinstieg =
	{ art: 'countdown'; tage: number; spieltag: string } | { art: 'kachel'; text: string } | null;

/**
 * Was die Startseite zeigt: vor der ersten Runde der Hinweis mit Countdown (nicht dabei, ohne
 * «Nein, danke»); wer dabei ist, die Kachel, solange für die nächste Runde nichts gespeichert ist.
 */
export function einstiegStart(
	e: Einstieg | null,
	abgelehnt: boolean,
	jetzt: Date = new Date()
): StartEinstieg {
	if (e === null) return null;
	if (!e.dabei) {
		if (e.phase !== 'vor' || abgelehnt) return null;
		return {
			art: 'countdown',
			tage: tageBis(e.ersteRunde.stichtag, jetzt),
			spieltag: spieltagText(e.ersteRunde.stichtag)
		};
	}
	if ((e.phase !== 'vor' && e.phase !== 'laeuft') || e.runde === null || e.angepasst) return null;
	const bis = aendernBisText(e.runde.stichtag);
	const n = e.runde.nummer;
	return {
		art: 'kachel',
		text:
			e.gilt === null
				? `Runde ${n}: noch nicht aufgestellt · bis ${bis}`
				: `Runde ${n}: noch nicht angepasst, sonst gilt Runde ${e.gilt} · bis ${bis}`
	};
}

export type InterclubEinstieg =
	| { art: 'hinweis' }
	| { art: 'kachel'; text: string }
	| { art: 'zeile'; text: string; ziel: 'zuschauen' | 'gesamt' }
	| null;

/**
 * Was die Interclub-Seite zeigt: der Hinweis (nicht dabei, ohne «Nein, danke», bis zur letzten
 * Runde), die Kachel (dabei) oder die stille Zeile (nicht dabei, nach «Nein, danke» oder wenn kein
 * Hinweis mehr steht); ab dem 1.1. nichts.
 */
export function einstiegInterclub(e: Einstieg | null, abgelehnt: boolean): InterclubEinstieg {
	if (e === null || e.phase === 'rueckblick') return null;
	if (e.dabei) {
		if (e.phase === 'vorbei') {
			return {
				art: 'kachel',
				text: e.rang === null ? 'Endrangliste' : `Endrangliste · Rang ${e.rang}`
			};
		}
		if (e.runde === null) return null;
		return {
			art: 'kachel',
			text: `Runde ${e.runde.nummer} · ändern bis ${aendernBisText(e.runde.stichtag)}`
		};
	}
	if (e.phase === 'vor') return abgelehnt ? null : { art: 'hinweis' };
	if (e.phase === 'laeuft') {
		if (!abgelehnt) return { art: 'hinweis' };
		if (e.auszeichnung) {
			return {
				art: 'zeile',
				text: `${e.auszeichnung.titel}: ${e.auszeichnung.name}`,
				ziel: 'zuschauen'
			};
		}
		// Die offene Runde ist die nächste; gespielt ist die davor.
		return { art: 'zeile', text: `Runde ${(e.runde?.nummer ?? 2) - 1} läuft`, ziel: 'zuschauen' };
	}
	return { art: 'zeile', text: 'Endrangliste', ziel: 'gesamt' };
}

/** Die Kachel im Profil: nach dem Jahr der Saison für alle, die mitgespielt haben (Rückblick). */
export function einstiegProfil(e: Einstieg | null): { saison: number; text: string } | null {
	if (e === null || e.phase !== 'rueckblick' || !e.dabei) return null;
	return { saison: e.saison, text: e.rang === null ? 'Rückblick' : `Rückblick · Rang ${e.rang}` };
}

/** Ein Platz, wie die Seite ihn hält: Prios als Schlüssel, `null` solange nicht gewählt. */
export type PlatzEntwurf = {
	teamId: number;
	prio1: number | null;
	prio2: number | null;
	captain: boolean;
};

export type GewaehlterSpieler = {
	schluessel: number;
	name: string;
	klassierung: string | null;
	schnitt: number | null;
	/** `false`: in der offenen Runde nicht mehr wählbar (Name aus der gespeicherten Aufstellung). */
	waehlbar: boolean;
};

export type Platzzeile = {
	teamId: number;
	teamName: string;
	liga: string;
	captain: boolean;
	prio1: GewaehlterSpieler | null;
	prio2: GewaehlterSpieler | null;
};

/**
 * Die Platzzeilen der offenen Runde in der Reihenfolge der Teams, aus den Plätzen der Seite. Eine
 * Prio, die in den Teams fehlt, nimmt ihren Namen aus der gespeicherten Aufstellung (Antwort von
 * `holeFantasy`), ist aber nicht wählbar; Speichern schickt sie trotzdem mit, und der Server
 * antwortet dann `passt-nicht`. Plätze für Teams, die nicht in `teams` stehen, entfallen.
 */
export function plaetzeFuerAnzeige(
	plaetze: readonly PlatzEntwurf[],
	teams: Fantasy['teams'],
	gespeichert: Aufstellung | null
): Platzzeile[] {
	const namen = new Map<number, string>();
	for (const p of gespeichert?.plaetze ?? []) {
		namen.set(p.prio1, p.prio1Name);
		namen.set(p.prio2, p.prio2Name);
	}
	return teams.map((team) => {
		const platz = plaetze.find((p) => p.teamId === team.teamId);
		const wahl = (schluessel: number | null | undefined): GewaehlterSpieler | null => {
			if (schluessel === null || schluessel === undefined) return null;
			const s = team.spieler.find((x) => x.schluessel === schluessel);
			return s
				? {
						schluessel,
						name: s.name,
						klassierung: s.klassierung,
						schnitt: s.schnitt,
						waehlbar: true
					}
				: {
						schluessel,
						name: namen.get(schluessel) ?? '',
						klassierung: null,
						schnitt: null,
						waehlbar: false
					};
		};
		return {
			teamId: team.teamId,
			teamName: team.teamName,
			liga: team.liga,
			captain: platz?.captain ?? false,
			prio1: wahl(platz?.prio1),
			prio2: wahl(platz?.prio2)
		};
	});
}
