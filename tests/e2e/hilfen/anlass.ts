// Hilfen der E2E-Tests für Anlässe: legen einen erfundenen Anlass an und melden Mitglieder dazu an,
// über dieselbe Fachlogik wie der Server.
import type { AnlassWerte } from '../../../src/lib/server/anlass/angaben.ts';
import { aendereAnlass, legeAnlassAn, melde } from '../../../src/lib/server/anlass/anlaesse.ts';
import { hole } from './verbindung.ts';

const offenerAnlass = (titel: string, teil: Partial<AnlassWerte> = {}): AnlassWerte => ({
	titel,
	beginn: new Date('2099-05-20T17:00:00Z'),
	ort: 'Clubhaus, Musterweg 1, Olten',
	einladung: '',
	anmeldeschluss: new Date('2099-05-17T21:59:00Z'),
	...teil
});

/** Erfundener Anlass weit in der Zukunft mit offener Anmeldung; gibt seine Nummer zurück. */
export async function legeOffenenAnlassAn(
	erstelltVon: number,
	titel: string,
	teil: Partial<AnlassWerte> = {}
): Promise<number> {
	return legeAnlassAn(hole().db, erstelltVon, offenerAnlass(titel, teil), new Date());
}

/** Ändert einen Anlass aus `legeOffenenAnlassAn`, wie es der Admin in der Verwaltung täte. */
export async function aendereOffenenAnlass(
	anlassId: number,
	titel: string,
	teil: Partial<AnlassWerte>
): Promise<void> {
	const r = await aendereAnlass(hole().db, anlassId, offenerAnlass(titel, teil), new Date());
	if (r !== 'ok') throw new Error(`Anlass ${anlassId}: ${r}`);
}

/** Das Mitglied antwortet auf den Anlass, auf Wunsch mit Bemerkung und (bei «kommt») Essen. */
export async function meldeZumAnlass(
	anlassId: number,
	mitgliedId: number,
	antwort: 'kommt' | 'kommt-nicht',
	bemerkung: string | null = null,
	essen?: boolean | null
): Promise<void> {
	const r = await melde(hole().db, anlassId, mitgliedId, { antwort, bemerkung, essen }, new Date());
	if (r !== 'ok') throw new Error(`Antwort auf Anlass ${anlassId}: ${r}`);
}
