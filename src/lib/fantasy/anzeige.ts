// Anzeige-Regeln für TCO Fantasy: Tage und Daten in Zürcher Zeit und was Startseite und
// Interclub-Seite zeigen (Leitbild, «Einstieg in der offiziellen App»). Reine Funktionen.
import { utcZuZuerich } from '../anlass/zeit.ts';
import type { Namensteile } from '../name.ts';
import type { Aufstellung, AufstellungDetail, Einstieg, Fantasy } from './api.ts';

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

export type FestSpiel = { art: 'Einzel' | 'Doppel'; prio: 1 | 2; name: string; punkte: number };

/**
 * Was eine Platzzeile nach dem Stichtag sagt: wer das Einzel und das Doppel gespielt hat (die Prio,
 * die gespielt hat) und was leise dazugehört. Prio 2 darf fehlen, sie springt nur ein.
 */
export function festZeilen(
	platz: AufstellungDetail['plaetze'][number],
	runde: number
): { spiele: FestSpiel[]; hinweise: string[] } {
	const name = (prio: 1 | 2) => (prio === 1 ? platz.prio1.name : platz.prio2.name);
	const spiele: FestSpiel[] = [];
	if (platz.einzel) {
		spiele.push({
			art: 'Einzel',
			prio: platz.einzel,
			name: name(platz.einzel),
			punkte: platz.einzelPunkte ?? 0
		});
	}
	if (platz.doppel) {
		spiele.push({
			art: 'Doppel',
			prio: platz.doppel,
			name: name(platz.doppel),
			punkte: platz.doppelPunkte ?? 0
		});
	}
	const hinweise: string[] = [];
	// Fehlt das Spiel noch ganz, sagt das die Plakette «Spiel fehlt»; sonst spielt der Platz nicht.
	if (spiele.length === 0) {
		if (!platz.spielFehlt) hinweise.push(`spielt in Runde ${runde} nicht`);
	} else {
		if (!spiele.some((s) => s.prio === 1)) hinweise.push('Prio 1 hat nicht gespielt');
		if (platz.captain) hinweise.push('Captain: doppelt');
	}
	return { spiele, hinweise };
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
			n === 1
				? `Runde 1: noch nicht aufgestellt · bis ${bis}`
				: `Runde ${n}: noch nicht angepasst, sonst gilt Runde ${n - 1} · bis ${bis}`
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
