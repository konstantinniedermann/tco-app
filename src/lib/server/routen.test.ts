// Verdrahtung der Routen (Vertrag, Schritt 03 des Refactorings, B-28): Jede `+server.ts` unter
// `src/routes/` wird geladen, und je Methode steht in ROUTEN, welche Schnittstellen-Funktion sie
// mit welchen Diensten aufruft. Geprüft wird das Verhalten, nicht der Quelltext: Die Funktionen der
// Schnittstellen-Module sind durch Aufzeichner ersetzt, die Dienste kommen aus den echten Einstiegen.
//
// Wer eine Route umhängt oder den Zusammenbau der Dienste ändert (Schritte 07, 09 bis 11), passt
// nur ROUTEN und EINSTIEGE an. Zieht eine Funktion in ein anderes Modul, ändert sich nur ihr Import;
// das Modul muss auf `schnittstellen.ts` enden (sonst `schnittstellenModule` erweitern), und eine
// neue Liste der Verwaltung gehört in `VERWALTUNGS_LISTEN` (`tests/hilfen/verwaltungs-listen.ts`),
// eine der Mitglieder in `MITGLIEDER_LISTEN` (`tests/hilfen/mitglieder-listen.ts`). Der Name einer
// Funktion beginnt mit der Methode ihrer Route (`get…` zu GET, `post…` zu POST; vierter Test).
// Der Test liegt hier und nicht unter `src/routes/`: Dort gilt die Bauregel für jede Datei, und
// nur Admin-Routen dürfen die Verwaltung importieren.
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { ereignis } from '../../../tests/hilfen/anfrage.ts';
import { MITGLIEDER_LISTEN } from '../../../tests/hilfen/mitglieder-listen.ts';
import { VERWALTUNGS_LISTEN } from '../../../tests/hilfen/verwaltungs-listen.ts';
import {
	getAuskunft,
	getBriefe,
	getFairgate,
	getMitglied,
	getMitglieder,
	getRollen,
	getVerlauf,
	getZugang,
	postAnsicht,
	postAnsichtBeenden,
	postAustritt,
	postBrief as postBriefVerwaltung,
	postBriefe,
	postEinlesen,
	postEinlesenVorschau,
	postFairgate,
	postLoeschen,
	postLoeschenRueckgaengig,
	postMitglied,
	postMitglieder,
	postRolleEntziehen,
	postRolleVergeben,
	postSitzungen,
	postWiedereintritt,
	postZugang,
	postZugangCode
} from './admin/schnittstellen.ts';
import { getAnlaesse, getAnlass, getKalender, postAnmeldung } from './anlass/schnittstellen.ts';
import {
	getAdminAnlaesse,
	getAdminAnlass,
	postAdminAnlaesse,
	postAdminAnlass,
	postAdminAnlassLoeschen
} from './anlass/verwaltung-schnittstellen.ts';
import {
	getCmAnsicht,
	getCmPartner,
	getCmTurniere,
	postCmAbmeldung,
	postCmAnfrage,
	postCmAnfrageAblehnen,
	postCmAnfrageAnnehmen,
	postCmAnfrageZurueck,
	postCmAngaben,
	postCmAnmeldung,
	postCmSuchtext,
	postCmWildcard
} from './cm/schnittstellen.ts';
import {
	getAnmeldungen,
	getDoppel,
	getNichtMehrDabei,
	getSpieler,
	postAnfrageAlsPaar,
	postAnfrageLoeschen,
	postAnmeldungLoeschen,
	postAnmeldungVonHand,
	postDoppelVonHand,
	postEntscheid,
	postKlassierung as postKlassierungVerwaltung,
	postPartnerAendern,
	postVerschieben,
	postZusammenlegen
} from './cm/verwaltung-schnittstellen.ts';
import {
	holeAdminDienste,
	holeAnlassDienste,
	holeFantasyDienste,
	holeFantasyMelder,
	holeInterclubAbruf,
	holeInterclubDienste,
	holeCmDienste,
	holeLoginDienst,
	holeMitteilungAdminDienste,
	holeMitteilungDienste,
	holePasskeyDienst,
	holeProfilDienste,
	holeSitzungDienste,
	holeUhr
} from './dienste.ts';
import { getGespraech, postGelesen, postGespraech } from './gespraech/schnittstellen.ts';
import {
	getAdminGespraech,
	getGespraeche,
	postAntwort,
	postZustand
} from './gespraech/verwaltung-schnittstellen.ts';
import {
	getPasskeys,
	postAnmelden,
	postAnmeldenOptionen,
	postEinrichten,
	postEinrichtenOptionen,
	postEntfernen,
	postHinweis
} from './login/passkey-schnittstellen.ts';
import {
	postBrief as postBriefLogin,
	postLogout,
	postMail,
	postMailCode
} from './login/schnittstellen.ts';
import {
	getFantasy,
	getFantasyAufstellung,
	getFantasyEinstieg,
	getFantasyRangliste,
	getFantasySpieler,
	postFantasyAufstellung,
	postFantasyTeilnahme
} from './fantasy/schnittstellen.ts';
import {
	getInterclub,
	getInterclubBegegnung,
	getInterclubFolgen,
	getInterclubTeam,
	postInterclubFolgen
} from './interclub/schnittstellen.ts';
import { getSitzung } from './sitzung/schnittstellen.ts';
import {
	getBenachrichtigungen,
	postAbo,
	postAboLoeschen,
	postThemen
} from './mitteilung/schnittstellen.ts';
import {
	getAnlassMitteilungen,
	getTurnierMitteilungen,
	getVereinMitteilungen,
	postAnlassSenden,
	postAnlassVorschau,
	postTurnierSenden,
	postTurnierVorschau,
	postVereinSenden,
	postVereinVorschau
} from './mitteilung/verwaltung-schnittstellen.ts';
import {
	getProfil,
	postBestaetigen,
	postEmail,
	postEmailBestaetigen,
	postKlassierung as postKlassierungProfil,
	postProfil,
	postRufname
} from './profil/schnittstellen.ts';
import {
	getKategorie,
	getTurnier,
	getTurniere,
	postKategorie,
	postKategorieAbsagen,
	postKategorien,
	postTurnier,
	postTurnierStatus,
	postTurniere
} from './turnier/schnittstellen.ts';

/** Die Dienste-Einstiege; jede Route bekommt ihre Dienste von genau einem davon. */
const EINSTIEGE = {
	admin: holeAdminDienste,
	mitteilungAdmin: holeMitteilungAdminDienste,
	anlass: holeAnlassDienste,
	interclub: holeInterclubDienste,
	fantasy: holeFantasyDienste,
	cm: holeCmDienste,
	login: holeLoginDienst,
	passkey: holePasskeyDienst,
	mitteilung: holeMitteilungDienste,
	profil: holeProfilDienste,
	sitzung: holeSitzungDienste
} satisfies Record<string, () => unknown>;

type Methode =
	'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD' | 'QUERY' | 'fallback';
type Verdrahtung = [funktion: (...args: never[]) => unknown, einstieg: keyof typeof EINSTIEGE];
/** Route ohne Schnittstellen-Funktion; ihr Verhalten prüft ein eigener Test neben der Route. */
const EIGEN = { eigen: ['GET'] } as const;

// Die eine Tabelle: Adresse → Methode → [Schnittstellen-Funktion, Dienste-Einstieg].
const ROUTEN: Record<string, Partial<Record<Methode, Verdrahtung>> | typeof EIGEN> = {
	'/api/admin/anfragen/[id]/loeschen': { POST: [postAnfrageLoeschen, 'mitteilungAdmin'] },
	'/api/admin/anfragen/[id]/paar': { POST: [postAnfrageAlsPaar, 'mitteilungAdmin'] },
	'/api/admin/anlaesse': { GET: [getAdminAnlaesse, 'admin'], POST: [postAdminAnlaesse, 'admin'] },
	'/api/admin/anlaesse/[id]': { GET: [getAdminAnlass, 'admin'], POST: [postAdminAnlass, 'admin'] },
	'/api/admin/anlaesse/[id]/loeschen': { POST: [postAdminAnlassLoeschen, 'admin'] },
	'/api/admin/anlaesse/[id]/mitteilungen': { GET: [getAnlassMitteilungen, 'mitteilungAdmin'] },
	'/api/admin/anlaesse/[id]/mitteilungen/senden': { POST: [postAnlassSenden, 'mitteilungAdmin'] },
	'/api/admin/anlaesse/[id]/mitteilungen/vorschau': {
		POST: [postAnlassVorschau, 'mitteilungAdmin']
	},
	'/api/admin/anmeldungen/[id]': { POST: [postVerschieben, 'mitteilungAdmin'] },
	'/api/admin/anmeldungen/[id]/entscheid': { POST: [postEntscheid, 'mitteilungAdmin'] },
	'/api/admin/anmeldungen/[id]/loeschen': { POST: [postAnmeldungLoeschen, 'mitteilungAdmin'] },
	'/api/admin/anmeldungen/[id]/partner': { POST: [postPartnerAendern, 'mitteilungAdmin'] },
	'/api/admin/anmeldungen/[id]/zusammenlegen': { POST: [postZusammenlegen, 'mitteilungAdmin'] },
	'/api/admin/ansicht': { POST: [postAnsicht, 'admin'] },
	'/api/admin/ansicht/beenden': { POST: [postAnsichtBeenden, 'admin'] },
	'/api/admin/briefe': { GET: [getBriefe, 'admin'], POST: [postBriefe, 'admin'] },
	'/api/admin/einlesen': { POST: [postEinlesen, 'admin'] },
	'/api/admin/einlesen/vorschau': { POST: [postEinlesenVorschau, 'admin'] },
	'/api/admin/fairgate': { GET: [getFairgate, 'admin'] },
	'/api/admin/fairgate/[id]': { POST: [postFairgate, 'admin'] },
	'/api/admin/gespraeche/[id]': {
		GET: [getAdminGespraech, 'mitteilungAdmin'],
		POST: [postAntwort, 'mitteilungAdmin']
	},
	'/api/admin/gespraeche/[id]/zustand': { POST: [postZustand, 'mitteilungAdmin'] },
	'/api/admin/kategorien/[id]': {
		GET: [getKategorie, 'admin'],
		POST: [postKategorie, 'mitteilungAdmin']
	},
	'/api/admin/kategorien/[id]/absagen': { POST: [postKategorieAbsagen, 'mitteilungAdmin'] },
	'/api/admin/kategorien/[id]/anmeldungen': {
		GET: [getAnmeldungen, 'mitteilungAdmin'],
		POST: [postAnmeldungVonHand, 'mitteilungAdmin']
	},
	'/api/admin/kategorien/[id]/doppel': {
		GET: [getDoppel, 'mitteilungAdmin'],
		POST: [postDoppelVonHand, 'mitteilungAdmin']
	},
	'/api/admin/kategorien/[id]/nicht-mehr-dabei': { GET: [getNichtMehrDabei, 'mitteilungAdmin'] },
	'/api/admin/mitglieder': { GET: [getMitglieder, 'admin'], POST: [postMitglieder, 'admin'] },
	'/api/admin/mitglieder/[id]': {
		GET: [getMitglied, 'admin'],
		POST: [postMitglied, 'mitteilungAdmin']
	},
	'/api/admin/mitglieder/[id]/auskunft': { GET: [getAuskunft, 'admin'] },
	'/api/admin/mitglieder/[id]/austritt': { POST: [postAustritt, 'mitteilungAdmin'] },
	'/api/admin/mitglieder/[id]/brief': { POST: [postBriefVerwaltung, 'admin'] },
	'/api/admin/mitglieder/[id]/loeschen-rueckgaengig': {
		POST: [postLoeschenRueckgaengig, 'mitteilungAdmin']
	},
	'/api/admin/mitglieder/[id]/loeschen': { POST: [postLoeschen, 'mitteilungAdmin'] },
	'/api/admin/mitglieder/[id]/sitzungen': { POST: [postSitzungen, 'admin'] },
	'/api/admin/mitglieder/[id]/wiedereintritt': { POST: [postWiedereintritt, 'mitteilungAdmin'] },
	'/api/admin/mitteilungen': { GET: [getVereinMitteilungen, 'mitteilungAdmin'] },
	'/api/admin/mitteilungen/senden': { POST: [postVereinSenden, 'mitteilungAdmin'] },
	'/api/admin/mitteilungen/vorschau': { POST: [postVereinVorschau, 'mitteilungAdmin'] },
	'/api/admin/rollen': { GET: [getRollen, 'admin'] },
	'/api/admin/rollen/entziehen': { POST: [postRolleEntziehen, 'mitteilungAdmin'] },
	'/api/admin/rollen/vergeben': { POST: [postRolleVergeben, 'mitteilungAdmin'] },
	'/api/admin/spieler': { GET: [getSpieler, 'mitteilungAdmin'] },
	'/api/admin/spieler/[id]/klassierung': { POST: [postKlassierungVerwaltung, 'mitteilungAdmin'] },
	'/api/admin/turniere': { GET: [getTurniere, 'admin'], POST: [postTurniere, 'admin'] },
	'/api/admin/turniere/[id]': { GET: [getTurnier, 'admin'], POST: [postTurnier, 'admin'] },
	'/api/admin/turniere/[id]/gespraeche': { GET: [getGespraeche, 'mitteilungAdmin'] },
	'/api/admin/turniere/[id]/kategorien': { POST: [postKategorien, 'admin'] },
	'/api/admin/turniere/[id]/mitteilungen': { GET: [getTurnierMitteilungen, 'mitteilungAdmin'] },
	'/api/admin/turniere/[id]/mitteilungen/senden': {
		POST: [postTurnierSenden, 'mitteilungAdmin']
	},
	'/api/admin/turniere/[id]/mitteilungen/vorschau': {
		POST: [postTurnierVorschau, 'mitteilungAdmin']
	},
	'/api/admin/turniere/[id]/status': { POST: [postTurnierStatus, 'admin'] },
	'/api/admin/verlauf': { GET: [getVerlauf, 'admin'] },
	'/api/admin/zugang': { GET: [getZugang, 'admin'], POST: [postZugang, 'admin'] },
	'/api/admin/zugang/code': { POST: [postZugangCode, 'admin'] },
	'/api/anlaesse': { GET: [getAnlaesse, 'anlass'] },
	'/api/anlaesse/[id]': { GET: [getAnlass, 'anlass'] },
	'/api/anlaesse/[id]/anmeldung': { POST: [postAnmeldung, 'anlass'] },
	'/api/benachrichtigungen': {
		GET: [getBenachrichtigungen, 'mitteilung'],
		POST: [postThemen, 'mitteilung']
	},
	'/api/benachrichtigungen/abo': { POST: [postAbo, 'mitteilung'] },
	'/api/benachrichtigungen/abo/loeschen': { POST: [postAboLoeschen, 'mitteilung'] },
	'/api/cm': { GET: [getCmTurniere, 'cm'] },
	'/api/cm/[id]': { GET: [getCmAnsicht, 'cm'] },
	'/api/cm/[id]/gespraech': { GET: [getGespraech, 'cm'], POST: [postGespraech, 'cm'] },
	'/api/cm/[id]/gespraech/gelesen': { POST: [postGelesen, 'cm'] },
	'/api/cm/anfragen/[id]/ablehnen': { POST: [postCmAnfrageAblehnen, 'cm'] },
	'/api/cm/anfragen/[id]/annehmen': { POST: [postCmAnfrageAnnehmen, 'cm'] },
	'/api/cm/anfragen/[id]/zurueckziehen': { POST: [postCmAnfrageZurueck, 'cm'] },
	'/api/cm/angaben': { POST: [postCmAngaben, 'cm'] },
	'/api/cm/anmeldungen/[id]/abmelden': { POST: [postCmAbmeldung, 'cm'] },
	'/api/cm/anmeldungen/[id]/suchtext': { POST: [postCmSuchtext, 'cm'] },
	'/api/cm/kategorien/[id]/anfragen': { POST: [postCmAnfrage, 'cm'] },
	'/api/cm/kategorien/[id]/anmeldung': { POST: [postCmAnmeldung, 'cm'] },
	'/api/cm/kategorien/[id]/partner': { GET: [getCmPartner, 'cm'] },
	'/api/cm/kategorien/[id]/wildcard': { POST: [postCmWildcard, 'cm'] },
	'/api/fantasy': { GET: [getFantasy, 'fantasy'] },
	'/api/fantasy/aufstellung': { POST: [postFantasyAufstellung, 'fantasy'] },
	'/api/fantasy/aufstellung/[teilnahme]/[runde]': { GET: [getFantasyAufstellung, 'fantasy'] },
	'/api/fantasy/einstieg': { GET: [getFantasyEinstieg, 'fantasy'] },
	'/api/fantasy/rangliste': { GET: [getFantasyRangliste, 'fantasy'] },
	'/api/fantasy/spieler': { GET: [getFantasySpieler, 'fantasy'] },
	'/api/fantasy/teilnahme': { POST: [postFantasyTeilnahme, 'fantasy'] },
	'/api/interclub': { GET: [getInterclub, 'interclub'] },
	'/api/interclub/folgen': { GET: [getInterclubFolgen, 'interclub'] },
	'/api/interclub/teams/[id]': { GET: [getInterclubTeam, 'interclub'] },
	'/api/interclub/teams/[id]/folgen': { POST: [postInterclubFolgen, 'interclub'] },
	'/api/interclub/teams/[id]/begegnungen/[begegnung]': {
		GET: [getInterclubBegegnung, 'interclub']
	},
	'/api/kalender/[kennung]': { GET: [getKalender, 'anlass'] },
	'/api/kontakt': EIGEN,
	'/api/login/brief': { POST: [postBriefLogin, 'login'] },
	'/api/login/mail-code': { POST: [postMailCode, 'login'] },
	'/api/login/mail': { POST: [postMail, 'login'] },
	'/api/logout': { POST: [postLogout, 'login'] },
	'/api/passkey': { GET: [getPasskeys, 'passkey'] },
	'/api/passkey/anmelden': { POST: [postAnmelden, 'passkey'] },
	'/api/passkey/anmelden/optionen': { POST: [postAnmeldenOptionen, 'passkey'] },
	'/api/passkey/einrichten': { POST: [postEinrichten, 'passkey'] },
	'/api/passkey/einrichten/optionen': { POST: [postEinrichtenOptionen, 'passkey'] },
	'/api/passkey/entfernen': { POST: [postEntfernen, 'passkey'] },
	'/api/passkey/hinweis': { POST: [postHinweis, 'passkey'] },
	'/api/profil': { GET: [getProfil, 'profil'], POST: [postProfil, 'profil'] },
	'/api/profil/bestaetigen': { POST: [postBestaetigen, 'profil'] },
	'/api/profil/email': { POST: [postEmail, 'profil'] },
	'/api/profil/email/bestaetigen': { POST: [postEmailBestaetigen, 'profil'] },
	'/api/profil/klassierung': { POST: [postKlassierungProfil, 'profil'] },
	'/api/profil/rufname': { POST: [postRufname, 'profil'] },
	'/api/sitzung': { GET: [getSitzung, 'sitzung'] },
	'/api/status': EIGEN
};

/** Schnittstellen ausserhalb der Listen: Login und Sitzung, ohne Sitzung erreichbar (eigene Tests). */
const OHNE_LISTE = new Set<unknown>([
	postBriefLogin,
	postMailCode,
	postMail,
	postLogout,
	getSitzung
]);
// Eine neue Liste der Verwaltung gehört in `VERWALTUNGS_LISTEN` (`tests/hilfen/verwaltungs-listen.ts`;
// von dort nehmen sie auch Grundprüfung und Rechte-Matrix), eine der Mitglieder in
// `MITGLIEDER_LISTEN` (`tests/hilfen/mitglieder-listen.ts`; von dort nimmt sie die Grundprüfung,
// dort laufen 401 und 415 über jeden Eintrag).
const VERWALTUNG = new Set<unknown>(
	Object.values(VERWALTUNGS_LISTEN).flatMap((l) => Object.values(l))
);
const MITGLIEDER = new Set<unknown>(
	Object.values(MITGLIEDER_LISTEN).flatMap((l) => Object.values(l))
);

const routenModule = import.meta.glob<Record<string, unknown>>('/src/routes/**/+server.ts');
const schnittstellenModule = import.meta.glob('/src/lib/server/**/*schnittstellen.ts');
const name = (f: unknown) => (f as { name?: string }).name || '(ohne Namen)';
const adresse = (pfad: string) => pfad.slice('/src/routes'.length, -'/+server.ts'.length) || '/';

// Jede Funktion der Schnittstellen-Module zeichnet nur auf, wer sie womit aufgerufen hat, und
// antwortet mit einer eigenen Antwort. `echt` führt vom Aufzeichner zur echten Funktion (auch durch
// Weiterleitungen wie `export { … } from`), damit der Vergleich mit den Importen oben gelingt.
const aufrufe: { funktion: unknown; args: unknown[]; antwort: Response }[] = [];
const echt = new WeakMap<object, unknown>();

beforeAll(() => {
	vi.stubEnv('MYTCO_CODE_SCHLUESSEL', 'nur-lokal-nicht-fuer-produktion-0123456789abcdef');
	vi.stubEnv('MYTCO_SMTP_URL', 'smtp://127.0.0.1:1');
	vi.stubEnv('MYTCO_MAIL_ABSENDER', 'MyTCO <mytco@example.org>');
	vi.stubEnv('MYTCO_KONTAKT', 'kontakt@example.org');
	vi.stubEnv('MAIL_NUR_AN', '');
	vi.stubEnv('MYTCO_VAPID_OEFFENTLICH', '');
	vi.stubEnv('MYTCO_VAPID_PRIVAT', '');
	// Die Verbindung wird nie benutzt: Die Aufzeichner fragen die Datenbank nicht ab.
	vi.stubEnv('DATABASE_URL', 'postgres://mytco:x@127.0.0.1:1/keine');
	for (const pfad of Object.keys(schnittstellenModule)) {
		vi.doMock(pfad, async (importOriginal) => {
			const original = await importOriginal<Record<string, unknown>>();
			return Object.fromEntries(
				Object.entries(original).map(([name, wert]) => {
					if (typeof wert !== 'function') return [name, wert];
					const funktion = echt.get(wert) ?? wert;
					const aufzeichner = (...args: unknown[]) => {
						const antwort = new Response(null, { status: 299 });
						aufrufe.push({ funktion, args, antwort });
						return antwort;
					};
					echt.set(aufzeichner, funktion);
					return [name, aufzeichner];
				})
			);
		});
	}
});

afterAll(() => {
	vi.unstubAllEnvs();
});

describe('Verdrahtung der Routen', () => {
	test('jede +server.ts unter src/routes steht in ROUTEN, und jeder Eintrag hat eine Datei', () => {
		expect(Object.keys(routenModule).map(adresse).sort()).toEqual(Object.keys(ROUTEN).sort());
	});

	test('jede Methode ruft genau ihre Schnittstellen-Funktion mit den Diensten ihres Einstiegs auf', async () => {
		for (const [pfad, laden] of Object.entries(routenModule)) {
			const route = adresse(pfad);
			const modul = await laden();
			const soll = ROUTEN[route];
			// Eine Route ohne Eintrag meldet der Test oben.
			if (soll === undefined) continue;
			const methoden = 'eigen' in soll ? [...soll.eigen] : Object.keys(soll);
			expect([route, Object.keys(modul).sort()]).toEqual([route, methoden.sort()]);
			if ('eigen' in soll) continue;
			for (const [methode, [funktion, einstieg]] of Object.entries(soll)) {
				aufrufe.length = 0;
				const e = ereignis({ method: methode, params: { id: '1', kennung: 'k' } });
				const r = await (modul[methode] as (e: unknown) => Promise<Response>)(e);
				const wer = `${methode} ${route}`;
				expect([wer, aufrufe.length]).toEqual([wer, 1]);
				const [aufruf] = aufrufe;
				// Der Name macht die Meldung lesbar; entscheidend ist dieselbe Funktion.
				expect([wer, name(aufruf.funktion)]).toEqual([wer, name(funktion)]);
				expect([wer, aufruf.funktion === funktion]).toEqual([wer, true]);
				// Dienste und Anfrage, in der Reihenfolge der Funktion.
				expect([wer, aufruf.args.length, aufruf.args.includes(e)]).toEqual([wer, 2, true]);
				const von = Object.entries(EINSTIEGE)
					.filter(([, hole]) => aufruf.args.includes(hole()))
					.map(([schluessel]) => schluessel);
				expect([wer, von]).toEqual([wer, [einstieg]]);
				expect([wer, r === aufruf.antwort]).toEqual([wer, true]);
			}
		}
	});

	// Eine Uhr für die ganze App (#118): Jedes Dienste-Objekt reicht dieselbe Uhr, die auch der Hook
	// nimmt. Login und Passkey sind gebaute Dienste ohne sichtbare Uhr; sie bekommen sie beim Bau.
	test('jeder Einstieg mit Dienste-Objekt reicht die eine Uhr aus dienste.ts', () => {
		const uhr = holeUhr();
		expect(uhr()).toBeInstanceOf(Date);
		for (const [schluessel, hole] of Object.entries(EINSTIEGE)) {
			if (schluessel === 'login' || schluessel === 'passkey') continue;
			const d = hole() as { jetzt?: unknown };
			expect([schluessel, d.jetzt === uhr]).toEqual([schluessel, true]);
		}
	});

	// Die Zeitgeber im Hook holen ihre Dienste nicht über eine Route: Fantasy-Melder und, nur mit
	// `IC_ABRUF=an`, der Interclub-Abruf (Dienste und Melder).
	test('Fantasy-Melder und Interclub-Abruf reichen dieselbe Uhr', () => {
		const uhr = holeUhr();
		expect(holeFantasyMelder().jetzt === uhr).toBe(true);
		vi.stubEnv('IC_ABRUF', 'an');
		try {
			const abruf = holeInterclubAbruf();
			expect(abruf).not.toBeNull();
			expect(abruf?.dienste.jetzt === uhr).toBe(true);
			expect(abruf?.melder.jetzt === uhr).toBe(true);
		} finally {
			vi.stubEnv('IC_ABRUF', '');
		}
	});

	test('Routen der Verwaltung rufen nur Einträge der Verwaltungs-Listen, die übrigen nur Listen der Mitglieder oder Login', () => {
		for (const [route, soll] of Object.entries(ROUTEN)) {
			if ('eigen' in soll) continue;
			const erlaubt = route.startsWith('/api/admin/')
				? VERWALTUNG
				: new Set([...MITGLIEDER, ...OHNE_LISTE]);
			for (const [methode, [funktion]] of Object.entries(soll)) {
				expect([`${methode} ${route}`, erlaubt.has(funktion)]).toEqual([
					`${methode} ${route}`,
					true
				]);
			}
		}
	});

	// Grundprüfung und Rechte-Matrix erkennen «schreibend» am Namen in der Liste (`post…` bzw.
	// «nicht `get…`»). Das hält nur, wenn der Name zur Methode der Route passt; hier ist es geprüft,
	// für jeden Namen, unter dem die Funktion in einer Liste steht. Ohne Liste (Login, Sitzung) gilt
	// der Name der Funktion; die gebauten Schnittstellen der Mitteilungen haben keinen eigenen.
	test('zu GET gehört ein Name mit get, zu POST einer mit post', () => {
		const listenNamen = new Map<unknown, string[]>();
		for (const liste of [
			...Object.values(VERWALTUNGS_LISTEN),
			...Object.values(MITGLIEDER_LISTEN)
		]) {
			for (const [eintrag, funktion] of Object.entries(liste)) {
				listenNamen.set(funktion, [...(listenNamen.get(funktion) ?? []), eintrag]);
			}
		}
		const praefix: Record<string, string> = { GET: 'get', POST: 'post' };
		for (const [route, soll] of Object.entries(ROUTEN)) {
			if ('eigen' in soll) continue;
			for (const [methode, [funktion]] of Object.entries(soll)) {
				if (!Object.hasOwn(praefix, methode)) continue;
				const namen = listenNamen.get(funktion) ?? [name(funktion)];
				const falsch = namen.filter((n) => !n.startsWith(praefix[methode]));
				expect([`${methode} ${route}`, falsch]).toEqual([`${methode} ${route}`, []]);
			}
		}
	});
});
