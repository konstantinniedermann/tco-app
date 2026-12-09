// Zustand der Aufstellung vor dem Stichtag (Leitbild, Rahmen «Fantasy», «Aufstellung» und «Spieler
// wählen»): Prios wählen, Captain setzen, Team herausnehmen, was noch fehlt und was gespeichert
// würde. Reine Funktionen; sie ändern nie den Stand, den sie bekommen.
import type { Aufstellung, PlatzWahl } from './api.ts';
import type { PlatzEntwurf } from './anzeige.ts';

/** Höchstens so viele Teams in einer Aufstellung; spielen weniger, wählt man alle. */
export const MAX_TEAMS = 6;

/** Wie viele Teams man in dieser Runde wählt. */
const zuWaehlen = (teamIds: readonly number[]): number => Math.min(MAX_TEAMS, teamIds.length);

const vollstaendig = (p: PlatzEntwurf): boolean => p.prio1 !== null && p.prio2 !== null;

// Ein Platz ohne Spieler und ohne Captain ist keiner.
const bereinigt = (plaetze: PlatzEntwurf[]): PlatzEntwurf[] =>
	plaetze.filter((p) => p.prio1 !== null || p.prio2 !== null || p.captain);

/** Die Plätze, mit denen die Seite startet: die gespeicherte Aufstellung ohne Teams, die nicht spielen. */
export function startPlaetze(
	gespeichert: Aufstellung | null,
	teamIds: readonly number[]
): PlatzEntwurf[] {
	return (gespeichert?.plaetze ?? [])
		.filter((p) => teamIds.includes(p.teamId))
		.map(({ teamId, prio1, prio2, captain }) => ({ teamId, prio1, prio2, captain }));
}

/**
 * Gibt dem Spieler die Prio im Team. Eine Prio gehört genau einem Spieler: Sie geht dem bisherigen
 * verloren; derselbe Spieler verliert seine andere Prio. Hat er die Prio schon, verliert er sie.
 */
export function waehleSpieler(
	plaetze: readonly PlatzEntwurf[],
	teamId: number,
	prio: 1 | 2,
	schluessel: number
): PlatzEntwurf[] {
	const alt = plaetze.find((p) => p.teamId === teamId) ?? {
		teamId,
		prio1: null,
		prio2: null,
		captain: false
	};
	const [diese, andere] =
		prio === 1 ? (['prio1', 'prio2'] as const) : (['prio2', 'prio1'] as const);
	const neu: PlatzEntwurf = { ...alt };
	if (alt[diese] === schluessel) {
		neu[diese] = null;
	} else {
		neu[diese] = schluessel;
		if (alt[andere] === schluessel) neu[andere] = null;
	}
	const ersetzt = plaetze.some((p) => p.teamId === teamId)
		? plaetze.map((p) => (p.teamId === teamId ? neu : p))
		: [...plaetze, neu];
	return bereinigt(ersetzt);
}

/** Macht das Team zum Captain (genau einer); `an = false` nimmt ihm den Captain. */
export function setzeCaptain(
	plaetze: readonly PlatzEntwurf[],
	teamId: number,
	an = true
): PlatzEntwurf[] {
	const mit = plaetze.some((p) => p.teamId === teamId)
		? [...plaetze]
		: [...plaetze, { teamId, prio1: null, prio2: null, captain: false }];
	return bereinigt(
		mit.map((p) => ({ ...p, captain: p.teamId === teamId ? an : an ? false : p.captain }))
	);
}

/** Nimmt das Team aus der Aufstellung. */
export function nimmTeamRaus(plaetze: readonly PlatzEntwurf[], teamId: number): PlatzEntwurf[] {
	return plaetze.filter((p) => p.teamId !== teamId);
}

/** Wie viele Teams mit zwei Spielern noch fehlen (bis sechs, bei weniger Teams bis alle). */
export function fehlt(plaetze: readonly PlatzEntwurf[], teamIds: readonly number[]): number {
	const fertig = plaetze.filter((p) => teamIds.includes(p.teamId) && vollstaendig(p)).length;
	return Math.max(0, zuWaehlen(teamIds) - fertig);
}

/** Mehr Teams in der Aufstellung, als man wählen darf. */
export function zuViele(plaetze: readonly PlatzEntwurf[], teamIds: readonly number[]): boolean {
	return plaetze.filter((p) => teamIds.includes(p.teamId)).length > zuWaehlen(teamIds);
}

const schluessel = (p: PlatzEntwurf) => `${p.teamId}:${p.prio1}:${p.prio2}:${p.captain}`;

/** Ob zwei Stände verschieden sind; die Reihenfolge der Plätze zählt nicht. */
export function geaendert(a: readonly PlatzEntwurf[], b: readonly PlatzEntwurf[]): boolean {
	if (a.length !== b.length) return true;
	const inB = new Set(b.map(schluessel));
	return a.some((p) => !inB.has(schluessel(p)));
}

export type ZumSpeichern =
	{ art: 'ok'; plaetze: PlatzWahl[] } | { art: 'fehlt'; anzahl: number } | { art: 'kein-captain' };

/** Was gespeichert würde, oder was dafür noch fehlt (der Server nähme es sonst nicht an). */
export function zumSpeichern(
	plaetze: readonly PlatzEntwurf[],
	teamIds: readonly number[]
): ZumSpeichern {
	const anzahl = fehlt(plaetze, teamIds);
	if (anzahl > 0) return { art: 'fehlt', anzahl };
	const fertig = plaetze.filter((p) => teamIds.includes(p.teamId) && vollstaendig(p));
	if (!fertig.some((p) => p.captain)) return { art: 'kein-captain' };
	return {
		art: 'ok',
		plaetze: fertig.map((p) => ({
			teamId: p.teamId,
			prio1: p.prio1!,
			prio2: p.prio2!,
			captain: p.captain
		}))
	};
}

const teamsText = (n: number) => (n === 1 ? '1 Team' : `${n} Teams`);

/**
 * Die leise Zeile unter dem Kartenkopf. `gespeichert`: eigene Aufstellung gespeichert und nichts
 * geändert; `vorrunde`: die Runde, deren Aufstellung sonst gilt (`null`, wenn keine gilt).
 */
export function hinweisText(stand: {
	runde: number;
	teams: number;
	fehlt: number;
	captain: boolean;
	gespeichert: boolean;
	vorrunde: number | null;
}): string {
	if (stand.gespeichert) return 'Ändern bis zum Stichtag: Tippe auf ein Team.';
	if (stand.teams < MAX_TEAMS) {
		const sonst =
			stand.vorrunde === null
				? ''
				: ` Trägst du nichts ein, gilt deine Aufstellung aus Runde ${stand.vorrunde}; Teams, die nicht mehr spielen, geben 0 Punkte.`;
		return `In Runde ${stand.runde} spielen nur noch ${stand.teams} Teams. Du wählst alle ${stand.teams}, also ${2 * stand.teams} Spieler.${sonst}`;
	}
	const offen =
		stand.fehlt > 0
			? ` Noch ${teamsText(stand.fehlt)}.`
			: stand.captain
				? ''
				: ' Noch kein Captain.';
	const sonst =
		stand.vorrunde === null
			? ''
			: ` Trägst du nichts ein, gilt deine Aufstellung aus Runde ${stand.vorrunde}.`;
	return `Tippe auf ein Team und wähle 2 Spieler.${offen}${sonst}`;
}

/** Meldungen der Aufstellung und von «Mitmachen». */
export const MELDUNG = {
	// Steht nach dem Neuladen meist schon über der nächsten Runde: darum mit der Nummer.
	fristAbgelaufen: (runde: number) =>
		`Runde ${runde} ist schon fest. Deine Änderung ist nicht gespeichert.`,
	passtNicht: 'Ein Spieler passt nicht mehr. Wähle das Team neu.',
	fehlt: (n: number) =>
		n === 1
			? 'Es fehlt noch ein Team. Tippe darauf und wähle 2 Spieler.'
			: `Es fehlen noch ${n} Teams. Tippe auf ein Team und wähle 2 Spieler.`,
	keinCaptain: 'Wähle noch einen Captain: Tippe auf ein Team.',
	zuViele: (n: number) =>
		`Du hast schon ${n} Teams. Nimm zuerst ein anderes Team aus der Aufstellung.`,
	saisonVorbei: 'Die Saison ist vorbei. Mitmachen geht nicht mehr.',
	// Netz weg oder Server gestört (wie beim Login).
	stoerung: 'Das hat nicht geklappt. Prüf die Verbindung und versuch es nochmals.'
} as const;
