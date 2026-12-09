// Anzeigehilfen für Turniere und Kategorien: reine Funktionen, ohne Zeitzonenverschiebung.
import type { AnmeldungZeile, SpielerTreffer, Warnung } from '../server/cm/verwaltung.ts';
import type { KategorieWerte } from '../server/turnier/angaben.ts';
import type { Geschlecht, TurnierStatus } from '../server/db/schema.ts';
import { nameText, type Namensteile } from '../name.ts';
import { klassierungName } from '../turnier/klassierung.ts';
import { plakette } from './anzeige.ts';
import type { Pendenz } from './turnier-api.ts';

const STATUS: Record<
	TurnierStatus,
	{ text: string; klasse: 'plakette-offen' | 'plakette-ok' | 'plakette-gesperrt' }
> = {
	vorbereitung: { text: 'in Vorbereitung', klasse: 'plakette-offen' },
	offen: { text: 'Anmeldung offen', klasse: 'plakette-ok' },
	geschlossen: { text: 'Anmeldung geschlossen', klasse: 'plakette-gesperrt' }
};

export const statusText = (s: TurnierStatus) => STATUS[s];

/** Kalendertag `YYYY-MM-DD` als Mittag UTC, damit keine Zeitzone den Tag verschiebt. */
function mittag(datum: string): Date {
	const [j, m, t] = datum.split('-').map(Number);
	return new Date(Date.UTC(j, m - 1, t, 12));
}

const LANG = new Intl.DateTimeFormat('de-CH', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC'
});

const KURZ = new Intl.DateTimeFormat('de-CH', {
	day: 'numeric',
	month: 'numeric',
	year: 'numeric',
	timeZone: 'UTC'
});

/** `'2027-05-31'` → `'Montag, 31. Mai 2027'`. */
export const datumLang = (datum: string) => LANG.format(mittag(datum));

/** `'2027-05-31'` → `'31.5.2027'`. */
export const datumKurz = (datum: string) => KURZ.format(mittag(datum));

const GESCHLECHT: Record<Geschlecht, string> = {
	herren: 'Herren',
	damen: 'Damen',
	mixed: 'Mixed',
	offen: 'offen'
};

export const geschlechtText = (g: Geschlecht) => GESCHLECHT[g];

export function jahrgangText(von: number | null, bis: number | null): string {
	if (von !== null && bis !== null) return `${von}–${bis}`;
	if (von !== null) return `ab ${von}`;
	if (bis !== null) return `bis ${bis}`;
	return '';
}

/**
 * FR-34: Was die Jahrgang-Felder des Kategorieformulars bedeuten, in Worten, solange man tippt
 * («von 1971» heisst 1971 und jünger). Leer, unfertig oder von nach bis: keine Zeile (`null`).
 */
export function jahrgangWirkung(von: string, bis: string): string | null {
	const zahl = (v: string) => (/^\d{4}$/.test(v.trim()) ? Number(v.trim()) : null);
	const [v, b] = [zahl(von), zahl(bis)];
	if ((von.trim() !== '' && v === null) || (bis.trim() !== '' && b === null)) return null;
	if (v !== null && b !== null) {
		if (v > b) return null;
		return v === b ? `Passt nur für Jahrgang ${v}.` : `Passt für Jahrgang ${v} bis ${b}.`;
	}
	if (v !== null) return `Passt für Jahrgang ${v} und jünger.`;
	if (b !== null) return `Passt für Jahrgang ${b} und älter.`;
	return null;
}

export function klassierungText(
	k: Pick<KategorieWerte, 'art' | 'klassierungVon' | 'klassierungBis' | 'mindestsumme'>
): string {
	if (k.art === 'doppel') return `Summe ab ${k.mindestsumme}`;
	return `${k.klassierungVon}–${k.klassierungBis}`;
}

/** FR-36: Rückfrage beim Ändern einer Kategorie, deren Anmeldungen nicht mehr passen. */
export const unpassendText = (n: number) =>
	n === 1
		? '1 Anmeldung passt nach der Änderung nicht mehr zu dieser Kategorie. Sie bleibt trotzdem stehen.'
		: `${n} Anmeldungen passen nach der Änderung nicht mehr zu dieser Kategorie. Sie bleiben trotzdem stehen.`;

/** FR-36: Einzel oder Doppel wechseln geht nur ohne aktive Anmeldungen (409 `art-gesperrt`). */
export const ART_GESPERRT =
	'Einzel oder Doppel lässt sich nur ändern, solange niemand angemeldet ist.';

/** FR-35: Absagen geht erst ohne aktive Anmeldungen. */
export const absageSperreText = (n: number) =>
	n === 1
		? 'Diese Kategorie hat 1 aktive Anmeldung. Absagen geht erst, wenn keine mehr da ist.'
		: `Diese Kategorie hat ${n} aktive Anmeldungen. Absagen geht erst, wenn keine mehr da sind.`;

const WARNUNG: Record<Warnung, string> = {
	'angaben-fehlen': 'Angaben fehlen.',
	'passt-nicht': 'Passt nicht zur Kategorie.',
	voll: 'Hat schon 3 Anmeldungen.',
	geschlossen: 'Anmeldung ist geschlossen.'
};

/**
 * FR-46: Warnungen für Einzel und Doppel als Liste von Sätzen. Der Server sagt bei `voll` nicht, wer
 * die Grenze erreicht hat; der Satz nennt darum die Spieler, für die es gelten kann.
 */
export const warnungsSaetze = (w: readonly Warnung[], namen: readonly string[]): string[] =>
	w.map((x) =>
		x === 'voll' && namen.length > 0
			? `${namen.join(' oder ')} hat schon 3 Anmeldungen.`
			: WARNUNG[x]
	);

/** A-ANMELDUNG-06: «Lena Muster / Max Beispiel», mit Rufname wie in der kurzen Textform. */
export const paarText = (p: { spieler: readonly { name: Namensteile }[] }) =>
	p.spieler.map((s) => nameText(s.name, 'vorname-zuerst')).join(' / ');

/** A-ANMELDUNG-06: Summe der Klassierungen eines Paars; `null`, wenn eine fehlt. */
export const summeText = (summe: number | null) =>
	summe === null ? 'Summe offen' : `Summe ${summe}`;

/** A-ANMELDUNG-06: «5 Anmeldungen, 1 Wildcard-Antrag»; Anträge zählen bei den Anmeldungen mit. */
export function anmeldungenText(zeilen: readonly Pick<AnmeldungZeile, 'status'>[]): string {
	if (zeilen.length === 0) return 'Noch keine Anmeldungen.';
	const n = zeilen.length;
	const antraege = zeilen.filter((z) => z.status === 'beantragt').length;
	const text = n === 1 ? '1 Anmeldung' : `${n} Anmeldungen`;
	if (antraege === 0) return text;
	return `${text}, ${antraege === 1 ? '1 Wildcard-Antrag' : `${antraege} Wildcard-Anträge`}`;
}

const ANMELDUNG_STATUS: Record<
	AnmeldungZeile['status'],
	{ text: string; klasse: 'plakette-ok' | 'plakette-offen' }
> = {
	bestaetigt: { text: 'bestätigt', klasse: 'plakette-ok' },
	beantragt: { text: 'Wildcard beantragt', klasse: 'plakette-offen' }
};

export const anmeldungStatus = (s: AnmeldungZeile['status']) => ANMELDUNG_STATUS[s];

/** FR-04: Plakette neben dem Namen für Austritt, Löschvormerkung und Löschung; sonst keine. */
export function mitgliedVermerk(status: AnmeldungZeile['mitgliedStatus']) {
	return status === 'aktiv' ? null : plakette({ login: 'ohne-brief', status });
}

/** #110: Was bei einem offenen Punkt der Karte «Zu erledigen» zu tun ist, in einem Wort oder Satz. */
export function pendenzText(p: Pick<Pendenz, 'art' | 'an' | 'mitgliedStatus'>): string {
	switch (p.art) {
		case 'wildcard':
			return 'Wildcard-Antrag';
		case 'sucht-partner':
			return 'sucht Partner';
		case 'anfrage':
			return p.an ? `Anfrage an ${nameText(p.an, 'vorname-zuerst')}` : 'Anfrage';
		case 'klassierung-fehlt':
			return 'Klassierung fehlt';
		case 'mitgliedstatus':
			return mitgliedVermerk(p.mitgliedStatus)?.text ?? '';
	}
}

/** #110: Zahl der offenen Punkte als Plakettentext. */
export const zuErledigenText = (n: number) => `${n} offen`;

/**
 * FR-46: Wer nicht *aktiv* ist (ausgetreten, zum Löschen vorgemerkt), bleibt beim Partner
 * ändern nicht im Paar; der Grund steht bei der gesperrten Wahl. Sonst `null`.
 */
export const nichtAktivGrund = (status: AnmeldungZeile['mitgliedStatus']) =>
	status === 'aktiv' ? null : 'nicht mehr aktiv';

/**
 * FR-46: Verschieben geht nur, wenn alle Spieler der Anmeldung *aktiv* sind (der Server lehnt
 * es sonst ab). Der Satz sagt vor dem Senden, warum und was stattdessen geht; sonst `null`.
 */
export function verschiebenGesperrt(
	spieler: readonly Pick<AnmeldungZeile, 'mitgliedStatus'>[]
): string | null {
	if (spieler.every((s) => s.mitgliedStatus === 'aktiv')) return null;
	return spieler.length > 1
		? 'Ein Spieler ist nicht mehr aktiv. Verschieben geht nicht; ändere zuerst den Partner oder lösche die Anmeldung.'
		: 'Der Spieler ist nicht mehr aktiv. Verschieben geht nicht; lösche die Anmeldung.';
}

/** Geschlecht eines Spielers wie in den Angaben der Mitglieder-Verwaltung. */
export const spielerGeschlechtText = (g: 'w' | 'm' | null) =>
	g === 'w' ? 'weiblich' : g === 'm' ? 'männlich' : '–';

/** Angaben eines Treffers der Spielersuche: «R7 · weiblich · 1990»; Fehlendes beim Namen. */
export const trefferText = (t: Pick<SpielerTreffer, 'klassierung' | 'geschlecht' | 'jahrgang'>) =>
	[
		t.klassierung === null ? 'Klassierung fehlt' : klassierungName(t.klassierung),
		t.geschlecht === null ? 'Geschlecht fehlt' : spielerGeschlechtText(t.geschlecht),
		t.jahrgang === null ? 'Jahrgang fehlt' : String(t.jahrgang)
	].join(' · ');
