// TCO Fantasy: Stand der Saison für den Einstieg (Startseite, Interclub-Seite, Profil). Keine
// HTTP-Kenntnis; Datenbank und Zeit kommen hinein.
import { count, eq } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import { fantasyTeilnahme } from '../db/schema.ts';
import { jahrInZuerich } from '../datum.ts';
import { ladeFantasySaison, ladeRunden, offeneRunde } from './runde.ts';
import type { Runde } from './runde.ts';

export type FantasyPhase = 'vor' | 'laeuft' | 'vorbei' | 'rueckblick';

export type FantasyStand = {
	saison: number;
	phase: FantasyPhase;
	runden: Runde[];
	teilnehmende: number;
};

// `vor`: erster Stichtag noch nicht erreicht. `laeuft`: es gibt eine offene Runde. Danach `vorbei`
// bis zum Jahreswechsel (Zürich), dann `rueckblick`. Eine vergangene Saison ohne Teilnahme gibt es
// für den Einstieg nicht (`null`).
export async function ladeFantasyStand(db: Db, jetzt: Date): Promise<FantasyStand | null> {
	const saison = await ladeFantasySaison(db);
	if (saison === null) return null;
	const runden = await ladeRunden(db, saison);
	if (runden.length === 0) return null;
	const [{ n }] = await db
		.select({ n: count() })
		.from(fantasyTeilnahme)
		.where(eq(fantasyTeilnahme.saison, saison));
	const teilnehmende = Number(n);

	let phase: FantasyPhase;
	if (jetzt < runden[0].stichtag) phase = 'vor';
	else if (offeneRunde(runden, jetzt)) phase = 'laeuft';
	else phase = jahrInZuerich(jetzt) > saison ? 'rueckblick' : 'vorbei';

	if ((phase === 'vorbei' || phase === 'rueckblick') && teilnehmende === 0) return null;
	return { saison, phase, runden, teilnehmende };
}
