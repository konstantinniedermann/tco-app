import { eq } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import { mitglied } from '../db/schema.ts';
import {
	abgemeldet,
	antwort,
	eingabeFehler,
	formatFehler,
	istJson,
	jetzt,
	leseBenachrichtigen,
	leseHaekchen,
	leseKoerper,
	nichtGefunden
} from '../http.ts';
import type { WortOhneZusatz } from '../../fehler.ts';
import { beginnDesTagesInZuerich, jahrInZuerich, plusTage } from '../datum.ts';
import { INTEGER_MAX, parseId } from '../parse-id.ts';
import { listeFuerFairgate, markiereUebertragen } from './fairgate.ts';
import { leseStand, pruefeAngaben } from './angaben.ts';
import {
	aendereAngaben,
	beendeSitzungenVon,
	legeMitgliedAn,
	ladeMitglied,
	listeMitglieder,
	type MitgliedStatus
} from './mitglieder.ts';
import { listeBriefEmpfaenger, MAX_BRIEFE, stelleBriefeAus } from './briefe.ts';
import { liesEin, nurFehler, zeigeVorschau } from './einlesen.ts';
import { ladeAuskunft } from './auskunft.ts';
import { setzeAnsicht } from './ansicht.ts';
import {
	erfasseAustritt,
	erfasseWiedereintritt,
	merkeZumLoeschenVor,
	nimmLoeschungZurueck,
	type MitRueckzug
} from './mitgliedschaft.ts';
import {
	liest,
	mitKonto,
	schreibt,
	type AdminDienste,
	type AdminEreignis,
	type AdminUrheber
} from './rechte.ts';
import {
	ROLLEN,
	entziehRolle,
	istAnsichtRolle,
	listeRollen,
	vergibRolle,
	type Rolle
} from './rollen.ts';
import { istAktion, ladeVerlauf, schreibeVerlauf } from './verlauf.ts';
import { meldeVerwaltung, profilMeldung, rolleMeldung, zugangMeldung } from './meldung.ts';
import type { Rueckzug } from '../cm/austritt.ts';
import {
	austrittAnfrageMeldung,
	austrittMeldung,
	type DoppelMeldung
} from '../cm/doppel-meldung.ts';
import { meldeMitgliedern } from '../mitteilung/meldung.ts';
import type { MitteilungAdminDienste } from '../mitteilung/typen.ts';

// Record statt Liste: Kommt ein Status dazu, meldet der Compiler die Lücke hier.
const STATUS: Record<MitgliedStatus, true> = {
	aktiv: true,
	ausgetreten: true,
	vorgemerkt: true,
	geloescht: true
};
const istStatus = (s: string): s is MitgliedStatus => Object.hasOwn(STATUS, s);
const VERLAUF_STANDARD = 100;
const VERLAUF_MAX = 500;
const VERLAUF_TEXT_MAX = 100;
// `bis` + 1 Tag; ein ungültiger Tag bleibt ungültig (beginnDesTagesInZuerich gibt dann null).
const plusTageSicher = (iso: string) =>
	/^\d{4}-\d{2}-\d{2}$/.test(iso) && beginnDesTagesInZuerich(iso) ? plusTage(iso, 1) : 'ungueltig';

// RR-07: `rollen` sagt der Oberfläche, welche Bereiche sie zeigt; durchgesetzt wird an den Schnittstellen.
export async function getZugang(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	const z = await d.zugang.pruefe(e.locals.konto);
	if (z.stufe === 'abgemeldet') return abgemeldet();
	if (z.stufe === 'keine-rolle') return antwort(403, { fehler: 'kein-admin' });
	// Nur die Nummer des Angemeldeten, damit die Seite eine Rückfrage beim eigenen Konto stellen kann.
	if (z.stufe === 'bestaetigt') {
		return antwort(200, { bestaetigt: true, mitgliedId: z.mitgliedId, rollen: z.rollen });
	}
	return antwort(200, { bestaetigt: false, rollen: z.rollen });
}

export async function postZugangCode(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	if (!istJson(e)) return formatFehler();
	return mitKonto(d, e, async (konto) => {
		// Nicht auf `arbeit` warten (wie beim Login-Code).
		const { annahme } = await d.zugang.fordereCodeAn(konto);
		return annahme === 'ok' ? antwort(202, {}) : antwort(429, { fehler: 'zu-viele' });
	});
}

export async function postZugang(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	if (!istJson(e)) return formatFehler();
	return mitKonto(d, e, async (konto) => {
		const { code } = await leseKoerper(e);
		const r = await d.zugang.bestaetige(konto, code);
		return r === 'ok' ? antwort(200, {}) : antwort(400, { fehler: 'falsch' });
	});
}

// «Ansicht als …»: nur der MyTCO-Admin mit bestätigter Sitzung, geprüft mit den echten Rollen,
// nicht mit denen einer laufenden Ansicht. Kein Verlaufseintrag: Es ändert sich nur diese Sitzung.
export async function postAnsicht(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	if (!istJson(e)) return formatFehler();
	const konto = e.locals.konto;
	if (!konto) return abgemeldet();
	const z = await d.zugang.pruefe({ ...konto, ansicht: null });
	if (z.stufe === 'abgemeldet') return abgemeldet();
	if (z.stufe === 'keine-rolle' || !z.rollen.includes('mytco')) {
		return antwort(403, { fehler: 'kein-admin' });
	}
	if (z.stufe === 'unbestaetigt') return antwort(403, { fehler: 'unbestaetigt' });
	const { rolle } = await leseKoerper(e);
	if (!istAnsichtRolle(rolle)) return eingabeFehler();
	await setzeAnsicht(d.db, konto.sitzungHash, rolle);
	return antwort(200, {});
}

// Beenden geht immer, auch ohne Rolle und ohne laufende Ansicht: Es kann nur zurück zu den echten Rollen.
export async function postAnsichtBeenden(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	if (!istJson(e)) return formatFehler();
	const konto = e.locals.konto;
	if (!konto) return abgemeldet();
	await setzeAnsicht(d.db, konto.sitzungHash, null);
	return antwort(200, {});
}

export function getMitglieder(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return liest(d, e, 'mitglieder', async () => {
		const suche = e.url.searchParams.get('suche') ?? undefined;
		// Leer heisst «Alle» (Filter der Oberfläche) und wirkt wie ein fehlender Status.
		const status = e.url.searchParams.get('status') || undefined;
		if (status !== undefined && !istStatus(status)) return eingabeFehler();
		const zeilen = await listeMitglieder(d.db, { suche, status }, jetzt(d));
		return antwort(200, zeilen);
	});
}

export function postMitglieder(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber, koerper) => {
		const t = jetzt(d);
		const p = pruefeAngaben(koerper, { nummerPflicht: false, jahr: jahrInZuerich(t) });
		if (!p.ok) return antwort(400, { fehler: 'eingabe', felder: p.fehler });
		const r = await legeMitgliedAn(d.db, urheber, p.angaben, t);
		return r.ergebnis === 'ok'
			? antwort(201, { id: r.id })
			: antwort(409, { fehler: 'vergeben', feld: r.feld });
	});
}

export function getMitglied(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return liest(d, e, 'mitglieder', async () => {
		const id = parseId(e.params.id);
		const detail = id === null ? null : await ladeMitglied(d.db, id, jetzt(d));
		return detail ? antwort(200, detail) : nichtGefunden();
	});
}

// FR-56: `benachrichtigen` (Standard nein) meldet dem Mitglied die geänderten Felder ohne Wert.
// A-KONTO-02: `fuerFairgate` (Standard nein) setzt geänderte Kontaktangaben auf die Liste «Für Fairgate».
export function postMitglied(d: MitteilungAdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber, koerper) => {
		const id = parseId(e.params.id);
		if (id === null) return nichtGefunden();
		const t = jetzt(d);
		// Der Stand, den die Seite geladen hat: schützt vor dem Überschreiben fremder Änderungen.
		const vorher = leseStand(koerper.vorher);
		const p = pruefeAngaben(koerper, {
			nummerPflicht: false,
			jahr: jahrInZuerich(t),
			lizenznummerBisher: vorher?.lizenznummer
		});
		if (!p.ok) return antwort(400, { fehler: 'eingabe', felder: p.fehler });
		const benachrichtigen = leseBenachrichtigen(koerper, false);
		const fuerFairgate = leseHaekchen(koerper, 'fuerFairgate', false);
		if (vorher === null || benachrichtigen === null || fuerFairgate === null)
			return eingabeFehler();
		const r = await aendereAngaben(d.db, urheber, id, p.angaben, vorher, t, fuerFairgate);
		switch (r.ergebnis) {
			case 'ok':
				// Nach dem Commit und ohne Warten: Die Antwortzeit verrät nichts, ein Mailfehler ändert sie nicht.
				// SI-09: Der Hinweis an die alte Adresse geht unabhängig vom Häkchen.
				if (r.alteEmail !== null) void d.hinweis(r.alteEmail);
				if (benachrichtigen && r.geaendert.length > 0)
					meldeVerwaltung(d, urheber, id, profilMeldung(r.geaendert));
				return antwort(200, { geaendert: r.geaendert });
			case 'vergeben':
				return antwort(409, { fehler: 'vergeben', feld: r.feld });
			case 'veraltet':
				return antwort(409, { fehler: 'veraltet' });
			default:
				return nichtGefunden();
		}
	});
}

const istRolle = (r: unknown): r is Rolle => (ROLLEN as readonly unknown[]).includes(r);

/** Mitglied und Rolle aus dem Körper der Rollen-Schnittstellen; sonst `null`. */
function leseRollenAuftrag(koerper: Record<string, unknown>) {
	const { mitgliedId, rolle } = koerper;
	const nummerOk =
		typeof mitgliedId === 'number' &&
		Number.isSafeInteger(mitgliedId) &&
		mitgliedId > 0 &&
		mitgliedId <= INTEGER_MAX;
	return nummerOk && istRolle(rolle) ? { mitgliedId, rolle } : null;
}

// A-ROLLE-01, Regel 2: Nur der MyTCO-Admin vergibt Rollen, einzeln auf der Seite «Rollen» (#96).
// FR-56: `benachrichtigen` (Standard nein) meldet dem Mitglied die neue Rolle.
export function postRolleVergeben(d: MitteilungAdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'rollen', async (urheber, koerper) => {
		const auftrag = leseRollenAuftrag(koerper);
		const benachrichtigen = leseBenachrichtigen(koerper, false);
		if (auftrag === null || benachrichtigen === null) return eingabeFehler();
		const r = await vergibRolle(d.db, urheber, auftrag.mitgliedId, auftrag.rolle, jetzt(d));
		if (r !== 'ok') return nichtGefunden();
		if (benachrichtigen)
			meldeVerwaltung(d, urheber, auftrag.mitgliedId, rolleMeldung(auftrag.rolle, 'vergeben'));
		return antwort(200, {});
	});
}

// A-ROLLE-01, RR-03: Entziehen; der letzte MyTCO-Admin behält seine Rolle (409 letzter-mytco).
export function postRolleEntziehen(d: MitteilungAdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'rollen', async (urheber, koerper) => {
		const auftrag = leseRollenAuftrag(koerper);
		const benachrichtigen = leseBenachrichtigen(koerper, false);
		if (auftrag === null || benachrichtigen === null) return eingabeFehler();
		const r = await entziehRolle(d.db, urheber, auftrag.mitgliedId, auftrag.rolle, jetzt(d));
		if (r === 'ok') {
			if (benachrichtigen)
				meldeVerwaltung(d, urheber, auftrag.mitgliedId, rolleMeldung(auftrag.rolle, 'entzogen'));
			return antwort(200, {});
		}
		if (r === 'letzter-mytco') return antwort(409, { fehler: r });
		return nichtGefunden();
	});
}

// Regel 2: Übersicht, wer welche Rolle hat; nur für den, der die Rollen vergibt.
export function getRollen(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return liest(d, e, 'rollen', async () => antwort(200, await listeRollen(d.db)));
}

export function postSitzungen(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber) => {
		const id = parseId(e.params.id);
		if (id === null) return nichtGefunden();
		const r = await beendeSitzungenVon(d.db, urheber, id, jetzt(d));
		return r === 'ok' ? antwort(200, {}) : nichtGefunden();
	});
}

// A-LOGIN-01: Empfänger der Brief-Serie. Die Antworten der Brief-Schnittstellen enthalten Codes im
// Klartext und werden nirgends geloggt (SI-05).
export function getBriefe(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return liest(d, e, 'mitglieder', async () =>
		antwort(200, await listeBriefEmpfaenger(d.db, jetzt(d)))
	);
}

// 1 bis MAX_BRIEFE verschiedene ganze Zahlen von 1 bis INTEGER_MAX.
function leseIds(roh: unknown): number[] | null {
	if (!Array.isArray(roh) || roh.length < 1 || roh.length > MAX_BRIEFE) return null;
	if (!roh.every((x) => typeof x === 'number' && Number.isInteger(x) && x > 0 && x <= INTEGER_MAX))
		return null;
	return new Set(roh).size === roh.length ? (roh as number[]) : null;
}

export function postBriefe(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber, koerper) => {
		const ids = leseIds(koerper.ids);
		if (ids === null) return eingabeFehler();
		const r = await stelleBriefeAus(d.db, d.brief, urheber, ids, jetzt(d));
		return r.ergebnis === 'ok'
			? antwort(200, { briefe: r.briefe })
			: antwort(409, { fehler: 'nicht-moeglich', anzahl: r.anzahl });
	});
}

export function postBrief(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber) => {
		const id = parseId(e.params.id);
		if (id === null) return nichtGefunden();
		const [m] = await d.db
			.select({ status: mitglied.status })
			.from(mitglied)
			.where(eq(mitglied.id, id));
		if (!m || m.status === 'geloescht') return nichtGefunden();
		const r = await stelleBriefeAus(d.db, d.brief, urheber, [id], jetzt(d));
		return r.ergebnis === 'ok'
			? antwort(200, { briefe: r.briefe })
			: antwort(409, { fehler: 'nicht-moeglich', anzahl: r.anzahl });
	});
}

// Die vier Übergänge der Mitgliedschaft: die Funktion prüft den Ausgangszustand. Den Körper liest nur,
// wer ihn braucht (`mitZugangMeldung`); `'eingabe'` aus der Funktion heisst 400.
function uebergang<E extends WortOhneZusatz>(
	d: AdminDienste,
	e: AdminEreignis,
	fn: (
		db: Db,
		urheber: AdminUrheber,
		id: number,
		jetzt: Date,
		koerper: Record<string, unknown>
	) => Promise<'ok' | 'nicht-gefunden' | 'eingabe' | E>
): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber, koerper) => {
		const id = parseId(e.params.id);
		if (id === null) return nichtGefunden();
		const r = await fn(d.db, urheber, id, jetzt(d), koerper);
		if (r === 'ok') return antwort(200, {});
		if (r === 'eingabe') return eingabeFehler();
		return r === 'nicht-gefunden' ? nichtGefunden() : antwort(409, { fehler: r });
	});
}

/**
 * FR-04, FR-47: Meldungen nach Austritt oder Vormerken, erst nach dem Commit: an den Partner
 * eines zurückgezogenen Paars und an den anderen jeder gelöschten Anfrage. Ohne Grund und ohne
 * Namen des Ausgetretenen; betrifft es den Admin selbst, entfällt sie. Gleiche Meldungen an
 * denselben Empfänger gehen nur einmal (Anfragen in beide Richtungen). Die Antwort wartet nicht
 * auf Push und Mail; wirft `meldeMitgliedern` doch, bleibt das still (SI-05).
 */
function meldeRueckzug(d: MitteilungAdminDienste, urheber: AdminUrheber, cm: Rueckzug): void {
	const melder = { db: d.db, push: d.push, mailer: d.mailer, adresse: d.adresse };
	const gesendet = new Set<string>();
	const sende = (an: number, m: DoppelMeldung) => {
		if (an === urheber.mitgliedId) return;
		const schluessel = JSON.stringify([an, m.titel, m.text, m.pfad]);
		if (gesendet.has(schluessel)) return;
		gesendet.add(schluessel);
		void meldeMitgliedern(melder, [an], m).catch(() => {});
	};
	for (const p of cm.partner) sende(p.mitgliedId, austrittMeldung(p.kategorie, p.turnierId));
	for (const h of cm.hinfaellig) sende(h.anderer, austrittAnfrageMeldung(h.kategorie, h.turnierId));
}

// Austritt und Vormerken: wie `uebergang`, nach dem Erfolg die Meldungen zum Doppel.
function mitRueckzug<E extends WortOhneZusatz>(
	d: MitteilungAdminDienste,
	e: AdminEreignis,
	fn: (
		db: Db,
		urheber: AdminUrheber,
		id: number,
		jetzt: Date
	) => Promise<MitRueckzug | 'nicht-gefunden' | E>
): Promise<Response> {
	return uebergang(d, e, async (db, urheber, id, t) => {
		const r = await fn(db, urheber, id, t);
		if (typeof r === 'string') return r;
		meldeRueckzug(d, urheber, r.cm);
		return 'ok';
	});
}

// FR-56: Wiedereintritt und Rücknahme der Löschung lesen `benachrichtigen` (Standard nein) und
// melden nach dem Erfolg, dass der Zugang wieder offen ist. Austritt und Vormerken lesen es nicht.
function mitZugangMeldung<E extends WortOhneZusatz>(
	d: MitteilungAdminDienste,
	e: AdminEreignis,
	fn: (
		db: Db,
		urheber: AdminUrheber,
		id: number,
		jetzt: Date
	) => Promise<'ok' | 'nicht-gefunden' | E>
): Promise<Response> {
	return uebergang(d, e, async (db, urheber, id, t, koerper) => {
		const benachrichtigen = leseBenachrichtigen(koerper, false);
		if (benachrichtigen === null) return 'eingabe';
		const r = await fn(db, urheber, id, t);
		if (r === 'ok' && benachrichtigen) meldeVerwaltung(d, urheber, id, zugangMeldung());
		return r;
	});
}

export const postAustritt = (d: MitteilungAdminDienste, e: AdminEreignis) =>
	mitRueckzug(d, e, erfasseAustritt);
export const postWiedereintritt = (d: MitteilungAdminDienste, e: AdminEreignis) =>
	mitZugangMeldung(d, e, erfasseWiedereintritt);
export const postLoeschen = (d: MitteilungAdminDienste, e: AdminEreignis) =>
	mitRueckzug(d, e, merkeZumLoeschenVor);
export const postLoeschenRueckgaengig = (d: MitteilungAdminDienste, e: AdminEreignis) =>
	mitZugangMeldung(d, e, nimmLoeschungZurueck);

// DS-07: alles, was MyTCO zur Person speichert. Der Aufruf steht im Änderungsverlauf.
export function getAuskunft(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return liest(d, e, 'mitglieder', async (leseId) => {
		const id = parseId(e.params.id);
		const t = jetzt(d);
		const auskunft = id === null ? null : await ladeAuskunft(d.db, id, t);
		if (id === null || !auskunft) return nichtGefunden();
		await schreibeVerlauf(
			d.db,
			id,
			{ art: 'admin', mitgliedId: leseId },
			[{ aktion: 'auskunft-erstellt' }],
			t
		);
		return antwort(200, auskunft);
	});
}

export function getVerlauf(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return liest(d, e, 'mitglieder', async () => {
		const q = e.url.searchParams;
		const mitgliedRoh = q.get('mitglied');
		const mitgliedId = mitgliedRoh === null ? undefined : parseId(mitgliedRoh);
		if (mitgliedId === null) return eingabeFehler();
		const grenzeRoh = q.get('grenze');
		const zahl = Number(grenzeRoh);
		const grenze =
			grenzeRoh === null || !Number.isInteger(zahl) || zahl < 1
				? VERLAUF_STANDARD
				: Math.min(zahl, VERLAUF_MAX);
		// #92: Filter über den ganzen Verlauf; `bis` zählt den ganzen Tag mit.
		const tag = (name: string): Date | null | undefined => {
			const roh = q.get(name);
			return roh === null ? undefined : beginnDesTagesInZuerich(roh);
		};
		const von = tag('von');
		const bisRoh = q.get('bis');
		const bisVor = bisRoh === null ? undefined : beginnDesTagesInZuerich(plusTageSicher(bisRoh));
		const text = (name: string): string | null | undefined => {
			const roh = q.get(name)?.trim();
			if (roh === undefined || roh === '') return undefined;
			return roh.length > VERLAUF_TEXT_MAX ? null : roh;
		};
		const wer = text('wer');
		const name = text('name');
		const was = q.getAll('was');
		if (von === null || bisVor === null || wer === null || name === null || !was.every(istAktion))
			return eingabeFehler();
		return antwort(
			200,
			await ladeVerlauf(d.db, { mitgliedId, grenze, von, bisVor, wer, name, was })
		);
	});
}

export function getFairgate(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return liest(d, e, 'mitglieder', async () => antwort(200, await listeFuerFairgate(d.db)));
}

// A-MITGLIED-07: Der Text der Datei kommt im JSON-Körper und wird weder gespeichert noch geloggt
// (SI-05). Schon die Vorschau ist schreibend: Nur der Mitglieder-Admin lädt Mitgliederdaten hoch.
export function postEinlesenVorschau(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (_urheber, koerper) => {
		if (typeof koerper.text !== 'string') return eingabeFehler();
		const v = await zeigeVorschau(d.db, koerper.text, jetzt(d));
		if (!v.ok) return antwort(400, { fehler: 'datei', datei: nurFehler(v) });
		const { neu, fehlerhaft, vorhanden, handyLeer, uebersprungen, ohne } = v;
		return antwort(200, { neu, fehlerhaft, vorhanden, handyLeer, uebersprungen, ohne });
	});
}

export function postEinlesen(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber, koerper) => {
		const { text, erwartet } = koerper;
		if (typeof text !== 'string' || typeof erwartet !== 'number' || !Number.isSafeInteger(erwartet))
			return eingabeFehler();
		const r = await liesEin(d.db, urheber, text, erwartet, jetzt(d));
		if (r.ergebnis === 'ok') return antwort(200, { angelegt: r.angelegt });
		if (r.ergebnis === 'veraltet') return antwort(409, { fehler: 'veraltet' });
		return antwort(400, { fehler: 'datei', datei: nurFehler(r) });
	});
}

export function postFairgate(d: AdminDienste, e: AdminEreignis): Promise<Response> {
	return schreibt(d, e, 'mitglieder', async (urheber, koerper) => {
		const id = parseId(e.params.id);
		if (id === null) return nichtGefunden();
		const seit = typeof koerper.seit === 'string' ? new Date(koerper.seit) : null;
		if (seit === null || Number.isNaN(seit.getTime())) return eingabeFehler();
		const r = await markiereUebertragen(d.db, urheber, id, seit, jetzt(d));
		if (r === 'veraltet') return antwort(409, { fehler: 'veraltet' });
		return r === 'ok' ? antwort(200, {}) : nichtGefunden();
	});
}

// Mit den Diensten der Mitteilungen: Austritt und Löschung melden den Doppelpartnern, die
// Profiländerung dem Mitglied (FR-56).
export const ADMIN_SCHNITTSTELLEN = {
	getZugang,
	postZugangCode,
	postZugang,
	postAnsicht,
	postAnsichtBeenden,
	getMitglieder,
	postMitglieder,
	getMitglied,
	postMitglied,
	postRolleVergeben,
	postRolleEntziehen,
	getRollen,
	postSitzungen,
	getBriefe,
	postBriefe,
	postBrief,
	postEinlesenVorschau,
	postEinlesen,
	postAustritt,
	postWiedereintritt,
	postLoeschen,
	postLoeschenRueckgaengig,
	getAuskunft,
	getVerlauf,
	getFairgate,
	postFairgate
} satisfies Record<string, (d: MitteilungAdminDienste, e: AdminEreignis) => Promise<Response>>;
