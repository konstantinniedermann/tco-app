import { ladeSitzung } from '../lib/login/sitzung.ts';
import { leiteUmZuAngaben } from '../lib/login/waechter.ts';
import type { LayoutLoad } from './$types';

export const ssr = false;
export const prerender = false;

// «Ansicht als …» für das Band über der Kopfleiste (UI-Leitbild): Die Ansicht ist ein Zustand der
// Sitzung auf dem Server, darum fragt die App `/api/sitzung`. Ohne Sitzung oder bei einer Störung
// gibt es kein Band. Mit Sitzung und ohne laufende Ansicht lädt das Layout erst nach `refreshAll()`
// wieder (die Taste «Ansehen» löst es aus). Läuft eine Ansicht, prüft jeder Seitenwechsel neu: So
// verschwindet das Band auch nach dem Abmelden oder wenn jemand die Sitzungen beendet hat.
// `interclub`: Reiter IC nur, wenn es Interclub-Daten gibt. `fantasy`: TCO Fantasy ist eingeschaltet
// (sonst fragen Interclub-Seite und Profil gar nicht erst danach). Ohne Sitzung prüft jeder
// Seitenwechsel neu. Die Login-Seiten wechseln mit `refreshAll`: Meldet sich im selben Tab jemand
// anderes an, gilt dessen Stand.
// `angabenOffen` (FR-02): Vor dem Bestätigen der eigenen Angaben führt jede Seite zuerst auf «Stimmen
// deine Angaben?». Nur dann prüft jeder Seitenwechsel neu; für Bestätigte kommt keine Anfrage dazu.
export const load: LayoutLoad = async ({ fetch, url, route }) => {
	// Netz weg: kein Band; die Seiten melden die Störung selbst. Angemeldet heisst: Erfolg mit
	// lesbarem Körper, der nicht `null` ist (sonst prüft der nächste Wechsel neu, wie vorher).
	const r = await ladeSitzung(fetch);
	const sitzung = r.art === 'ok' && r.daten !== undefined && r.daten !== null ? r.daten : null;
	const ansicht = sitzung?.ansicht ?? null;
	const interclub = sitzung?.interclub === true;
	const fantasy = sitzung?.fantasy === true;
	const angabenOffen = sitzung?.angabenOffen === true;
	if (ansicht !== null || sitzung === null || angabenOffen) void url.pathname;
	if (angabenOffen) leiteUmZuAngaben(route.id, url);
	return { ansicht, interclub, fantasy, angabenOffen };
};
