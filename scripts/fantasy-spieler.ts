// Serverbefehl für TCO Fantasy: Handliste für Teams ohne Vorsaison.
// `--liste` zeigt diese Teams und die TCO-Spieler mit Personennummer; `--team <nr> --spieler <a,b,…>`
// ersetzt die Handliste des Teams (leere Angabe `--spieler ''` löscht sie) und legt die
// Fantasy-Schlüssel gleich an (sonst erst der stündliche Lauf).
// Auf Live: `docker compose exec app node scripts/fantasy-spieler.ts --liste` (siehe betrieb/README.md);
// lokal über `make fantasy-spieler ARGS='--liste'`.
// Die Liste nennt Namen und Personennummern mit Absicht (Terminal der Projektleitung, kein Log);
// Fehlermeldungen nennen nie Werte.
import { parseArgs } from 'node:util';
import { erstelleDb, type Db } from '../src/lib/server/db/index.ts';
import { ladeFantasySaison } from '../src/lib/server/fantasy/runde.ts';
import { legeSchluesselAn } from '../src/lib/server/fantasy/spieler.ts';
import {
	ladeKandidaten,
	ladeTeamsOhneVorsaison,
	setzeVorgabe
} from '../src/lib/server/fantasy/vorgabe.ts';

const ERLAUBT = '--liste | --team <nr> --spieler <st_id,st_id,…>';

export async function fantasySpieler(args: string[], db: Db): Promise<void> {
	let werte: { liste?: boolean; team?: string; spieler?: string };
	try {
		werte = parseArgs({
			args,
			options: {
				liste: { type: 'boolean' },
				team: { type: 'string' },
				spieler: { type: 'string' }
			},
			strict: true
		}).values;
	} catch {
		console.error(`fantasy-spieler: ungültige Angaben; erlaubt: ${ERLAUBT}`);
		process.exitCode = 1;
		return;
	}
	const setzen = werte.team !== undefined || werte.spieler !== undefined;
	if (
		(werte.liste === true) === setzen ||
		(setzen && (werte.team === undefined || werte.spieler === undefined))
	) {
		console.error(`fantasy-spieler: ungültige Angaben; erlaubt: ${ERLAUBT}`);
		process.exitCode = 1;
		return;
	}
	let teamId = 0;
	let stIds: number[] = [];
	if (setzen) {
		const zahlen = werte.spieler!.split(',').filter((s) => s.trim() !== '');
		teamId = Number(werte.team);
		stIds = zahlen.map(Number);
		if (
			!Number.isInteger(teamId) ||
			teamId <= 0 ||
			!stIds.every((n) => Number.isInteger(n) && n > 0)
		) {
			console.error('fantasy-spieler: Team-Nummer und Personennummern müssen ganze Zahlen sein');
			process.exitCode = 1;
			return;
		}
	}
	try {
		const saison = await ladeFantasySaison(db);
		if (saison === null) {
			console.error('fantasy-spieler: keine Fantasy-Saison (noch keine Interclub-Teams geladen)');
			process.exitCode = 1;
			return;
		}
		if (!setzen) {
			console.log(`Teams ohne Vorsaison, Saison ${saison}:`);
			const teams = await ladeTeamsOhneVorsaison(db, saison);
			if (teams.length === 0) console.log('  keine');
			for (const t of teams) {
				console.log(`  ${t.teamId}\t${t.teamName}\t${t.liga}\tHandliste: ${t.vorgabe} Spieler`);
			}
			console.log('Spieler (Personennummer, Name, Klassierung, letztes Team):');
			for (const k of await ladeKandidaten(db)) {
				console.log(`  ${k.stId}\t${k.name}\t${k.klassierung}\t${k.teamName} (${k.saison})`);
			}
			return;
		}
		const r = await setzeVorgabe(db, saison, teamId, stIds);
		if (r === 'ok') {
			// Die neuen Spieler sind sofort wählbar, nicht erst nach dem stündlichen Lauf. Scheitert das,
			// ist die Handliste trotzdem gesetzt: kein Abbruch, der stündliche Lauf holt die Schlüssel nach.
			try {
				await legeSchluesselAn(db);
			} catch {
				console.log(
					'fantasy-spieler: Handliste gesetzt, Schlüssel folgen mit dem stündlichen Lauf'
				);
				return;
			}
			console.log(`fantasy-spieler: Handliste gesetzt (${new Set(stIds).size} Spieler)`);
			return;
		}
		console.error(
			r === 'nicht-gefunden'
				? 'fantasy-spieler: Team gibt es in der Fantasy-Saison nicht, nichts geändert'
				: 'fantasy-spieler: mindestens eine Personennummer ist im Interclub unbekannt, nichts geändert'
		);
		process.exitCode = 1;
	} catch {
		// Fehler aus der Datenbank nennen in der Meldung Parameter (= Werte): nichts davon ausgeben.
		console.error('fantasy-spieler: abgebrochen');
		process.exitCode = 1;
	}
}

export async function starte(args: string[], env: Record<string, string | undefined>) {
	if (!env.DATABASE_URL) {
		console.error('fantasy-spieler: DATABASE_URL fehlt');
		process.exitCode = 1;
		return;
	}
	const db = erstelleDb(env.DATABASE_URL);
	try {
		await fantasySpieler(args, db);
	} finally {
		await db.$client.end();
	}
}

if (import.meta.main) await starte(process.argv.slice(2), process.env);
