import { eq } from 'drizzle-orm';
import { mitglied } from '../db/schema.ts';
import { leseStand, type Feld } from '../admin/angaben.ts';
import {
	aenderndMitKoerper,
	antwort,
	eingabeFehler,
	jetzt,
	mitSitzung,
	nichtGefunden,
	type Ereignis
} from '../http.ts';
import { setzeKlassierung } from '../cm/angaben.ts';
import {
	EIGENE_FELDER,
	aendereEigeneAngaben,
	bestaetigeEigeneAngaben,
	ladeEigeneAngaben,
	setzeRufname,
	type EigeneAngaben
} from './angaben.ts';
import type { ProfilDienste } from './typen.ts';

// Nur die Sitzung zählt: Jedes angemeldete Mitglied bearbeitet ausschliesslich das eigene Konto
// (mitSitzung, aenderndMitKoerper aus http.ts).

export function getProfil(d: ProfilDienste, e: Ereignis): Promise<Response> {
	return mitSitzung(e, async (konto) => {
		const angaben = await ladeEigeneAngaben(d.db, konto.mitgliedId);
		if (!angaben) return nichtGefunden();
		// FR-37: Die Klassierung gehört nicht zu den Angaben der Verwaltung, das Profil zeigt sie extra.
		const [m] = await d.db
			.select({ klassierung: mitglied.klassierung, rufname: mitglied.rufname })
			.from(mitglied)
			.where(eq(mitglied.id, konto.mitgliedId));
		return antwort(200, {
			angaben,
			klassierung: m?.klassierung ?? null,
			rufname: m?.rufname ?? null
		});
	});
}

/** Neue Werte und geladener Stand aus dem Körper; `null`, wenn die Form nicht stimmt. */
function leseEingabe(
	koerper: Record<string, unknown>
): { neu: Record<string, unknown>; vorher: EigeneAngaben } | null {
	const vorher = leseStand(koerper.vorher);
	const neu = koerper.angaben;
	if (!vorher || typeof neu !== 'object' || neu === null || Array.isArray(neu)) return null;
	return { neu: neu as Record<string, unknown>, vorher };
}

const eigeneFehler = (fehler: Partial<Record<Feld, string>>) =>
	Object.fromEntries(
		EIGENE_FELDER.filter((f) => fehler[f] !== undefined).map((f) => [f, fehler[f]])
	);

export function postProfil(d: ProfilDienste, e: Ereignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto, koerper) => {
		const ein = leseEingabe(koerper);
		if (!ein) return antwort(400, { fehler: 'eingabe', felder: {} });
		const r = await aendereEigeneAngaben(d.db, konto.mitgliedId, ein.neu, ein.vorher, jetzt(d));
		switch (r.ergebnis) {
			case 'ok':
				return antwort(200, { geaendert: r.geaendert });
			case 'veraltet':
				return antwort(409, { fehler: 'veraltet' });
			case 'nicht-gefunden':
				return nichtGefunden();
			case 'eingabe': {
				// Nur eigene Felder an die Oberfläche. Scheitert die Prüfung an Altdaten in anderen
				// Feldern, meldet `fremd` das, ohne deren Namen oder Inhalt preiszugeben.
				const felder = eigeneFehler(r.fehler);
				return Object.keys(felder).length > 0
					? antwort(400, { fehler: 'eingabe', felder })
					: antwort(400, { fehler: 'eingabe', felder: {}, fremd: true });
			}
		}
	});
}

/** FR-02: eigene Angaben nach dem ersten Login ergänzen und bestätigen. */
export function postBestaetigen(d: ProfilDienste, e: Ereignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto, koerper) => {
		const ein = leseEingabe(koerper);
		if (!ein) return antwort(400, { fehler: 'eingabe', felder: {} });
		const r = await bestaetigeEigeneAngaben(
			d.db,
			konto.mitgliedId,
			ein.neu,
			ein.vorher,
			koerper.spaeter === true,
			jetzt(d)
		);
		switch (r.ergebnis) {
			case 'ok':
				return antwort(200, {});
			case 'veraltet':
				return antwort(409, { fehler: 'veraltet' });
			case 'nicht-gefunden':
				return nichtGefunden();
			case 'eingabe':
				return antwort(400, { fehler: 'eingabe', felder: eigeneFehler(r.fehler) });
		}
	});
}

export function postKlassierung(d: ProfilDienste, e: Ereignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto, koerper) => {
		const r = await setzeKlassierung(d.db, konto.mitgliedId, koerper.klassierung, jetzt(d));
		switch (r) {
			case 'ok':
				return antwort(200, {});
			case 'eingabe':
				return antwort(400, {
					fehler: 'eingabe',
					felder: { klassierung: 'Bitte deine Klassierung wählen.' }
				});
			case 'nicht-gefunden':
				return nichtGefunden();
		}
	});
}

export function postRufname(d: ProfilDienste, e: Ereignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto, koerper) => {
		const r = await setzeRufname(d.db, konto.mitgliedId, koerper.rufname, jetzt(d));
		switch (r.ergebnis) {
			case 'ok': {
				// Die Antwort nennt den gespeicherten Wert, so zeigt die Seite den getrimmten Rufnamen.
				const [m] = await d.db
					.select({ rufname: mitglied.rufname })
					.from(mitglied)
					.where(eq(mitglied.id, konto.mitgliedId));
				return antwort(200, { rufname: m?.rufname ?? null });
			}
			case 'eingabe':
				return antwort(400, { fehler: 'eingabe', felder: { rufname: r.fehler } });
			case 'nicht-gefunden':
				return nichtGefunden();
		}
	});
}

export function postEmail(d: ProfilDienste, e: Ereignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto, koerper) => {
		// SI-04: Nicht auf `arbeit` warten; die Antwortzeit verriete sonst, ob die Adresse vergeben ist.
		const { annahme } = await d.wechsel.starte(konto, koerper.email, e.getClientAddress());
		switch (annahme) {
			case 'ok':
				return antwort(202, {});
			case 'zu-viele':
				return antwort(429, { fehler: 'zu-viele' });
			case 'gleich':
				return antwort(400, { fehler: 'gleich' });
			default:
				return eingabeFehler();
		}
	});
}

export function postEmailBestaetigen(d: ProfilDienste, e: Ereignis): Promise<Response> {
	return aenderndMitKoerper(e, async (konto, koerper) => {
		const r = await d.wechsel.bestaetige(konto, koerper.codeAlt, koerper.codeNeu);
		return r === 'ok' ? antwort(200, {}) : antwort(400, { fehler: 'falsch' });
	});
}

// Alle Schnittstellen des eigenen Profils; die Grundprüfung
// (`src/lib/server/grundpruefung.db.test.ts`) läuft über jeden Eintrag.
export const PROFIL_SCHNITTSTELLEN = {
	getProfil,
	postProfil,
	postBestaetigen,
	postKlassierung,
	postRufname,
	postEmail,
	postEmailBestaetigen
} satisfies Record<string, (d: ProfilDienste, e: Ereignis) => Promise<Response>>;
