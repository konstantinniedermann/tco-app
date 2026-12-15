import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/index.ts';
import {
	aenderung,
	anlass,
	anlassAnmeldung,
	anmeldung,
	anmeldungSpieler,
	fantasyAufstellung,
	fantasyTeilnahme,
	icTeam,
	kategorie,
	konto,
	mitglied,
	mitteilung,
	passkey,
	pushAbo,
	sitzung,
	turnier,
	type Thema,
	type Antwort
} from '../db/schema.ts';
import type { Angaben } from './angaben.ts';
import { neuesteEintraege } from '../fantasy/spieler.ts';
import { ladeAufstellungenDerSaison, waehleGueltige } from '../fantasy/aufstellung.ts';
import { ladeWertung } from '../fantasy/wertung.ts';
import { ladeAlleGefolgtenTeams, type GefolgtesTeamSeit } from '../interclub/folgen.ts';
import { ladeMitglied, type MitgliedStatus, type Mitgliedschaft } from './mitglieder.ts';
import type { AnsichtRolle, Rolle } from './rollen.ts';
import { sitzungAbgelaufen } from '../login/sitzung.ts';
import type { Aktion } from './verlauf.ts';

/**
 * DS-07: alles, was MyTCO zu einer Person speichert, nach «Welche Daten» in `docs/datenschutz.md`.
 * Geheimnisse fehlen mit Absicht: Passkeys nur mit Datum, Push-Geräte nur als Anzahl, keine
 * Kennungen, Schlüssel, Adressen beim Push-Dienst oder Code-Hashes.
 */
export type Auskunft = {
	erstelltAm: Date;
	name: string;
	angaben: Angaben;
	rufname: string | null;
	klassierung: string | null;
	/** Markierung «für Fairgate offen seit» (Annahme K-19.2); `null`, wenn nichts offen ist. */
	fairgateOffenSeit: Date | null;
	status: MitgliedStatus;
	mitgliedschaft: Mitgliedschaft;
	rollen: Rolle[];
	/** Themen, zu denen das Mitglied Mitteilungen erhält (FR-41). */
	themen: Thema[];
	/** Interclub-Teams, denen das Mitglied folgt, mit ihrer Liga (neueste Saison, in der es das Team gibt). */
	interclubTeams: GefolgtesTeamSeit[];
	login: {
		/** Wann das Mitglied seine Angaben beim ersten Login bestätigt hat (FR-02). */
		angabenBestaetigtAm: Date | null;
		/**
		 * Gültige Sitzungen, je angemeldetes Gerät; bei Admins, wann die Verwaltung bestätigt wurde,
		 * beim MyTCO-Admin eine laufende «Ansicht als …».
		 */
		geraete: {
			erstelltAm: Date;
			zuletztGenutzt: Date;
			verwaltungBestaetigtAm: Date | null;
			ansicht: AnsichtRolle | null;
		}[];
		passkeys: { geraet: string; eingerichtetAm: Date; zuletztBenutzt: Date | null }[];
		push: { eingerichtetAm: Date }[];
	};
	anlaesse: {
		titel: string;
		beginn: Date;
		antwort: Antwort;
		bemerkung: string | null;
		essen: boolean | null;
		geaendertAm: Date;
	}[];
	/** Anlässe, die das Mitglied angelegt hat. */
	anlaesseErstellt: { titel: string; beginn: Date }[];
	/** Nur bestätigte Anmeldungen, ohne Kommentar: Wildcard-Anträge sieht der Mitglieder-Admin nicht (FR-08). */
	cm: { turnier: string; kategorie: string; angemeldetAm: Date }[];
	/**
	 * TCO Fantasy je Saison (neueste zuerst) mit allen gespeicherten Aufstellungen, auch der offenen
	 * Runde. Teams mit dem Namen der Saison, Spieler mit Namen; keine Personennummern. Punkte, Captain-Punkte und Rang je Runde (`null`,
	 * solange der Stichtag nicht erreicht ist), Total mit Captain-Punkten und Rang je Saison.
	 */
	fantasy: {
		saison: number;
		seit: Date;
		/** `null`, solange noch keine Runde ausgewertet ist (kein Stichtag vorbei). */
		gesamt: { punkte: number; captainPunkte: number; rang: number } | null;
		aufstellungen: {
			runde: number;
			/** Runde, aus der die festgeschriebene Aufstellung übernommen wurde. */
			uebernommenAus: number | null;
			punkte: number | null;
			captainPunkte: number | null;
			rang: number | null;
			gespeichertAm: Date;
			plaetze: { team: string; prio1: string; prio2: string; captain: boolean }[];
		}[];
	}[];
	/** Turniere, für die das Mitglied als Kontaktperson gewählt ist (nur der Name ist sichtbar). */
	kontaktperson: { turnier: string }[];
	/** Mitteilungen, die das Mitglied gesendet hat; ohne Empfänger (FR-45). */
	mitteilungen: { titel: string; gesendetAm: Date }[];
	verlauf: AuskunftVerlauf[];
};

/**
 * Eine Zeile des Änderungsverlaufs in der Auskunft. «Wer» nennt keine Dritten: Admins erscheinen
 * als «Mitgliederverwaltung», Automatisches als «MyTCO», eigene Schritte mit dem eigenen Namen.
 */
export type AuskunftVerlauf = {
	zeitpunkt: Date;
	urheber: string;
	aktion: Aktion;
	detail: string | null;
};

function wer(
	z: { urheberArt: string; urheberMitgliedId: number | null },
	id: number,
	name: string
): string {
	if (z.urheberArt === 'automatisch') return 'MyTCO';
	if (z.urheberMitgliedId === null) return 'gelöschtes Konto';
	if (z.urheberArt === 'mitglied' && z.urheberMitgliedId === id) return name;
	return 'Mitgliederverwaltung';
}

async function ladeFantasy(db: Db, id: number, jetzt: Date): Promise<Auskunft['fantasy']> {
	const teilnahmen = await db
		.select({
			id: fantasyTeilnahme.id,
			saison: fantasyTeilnahme.saison,
			seit: fantasyTeilnahme.seit
		})
		.from(fantasyTeilnahme)
		.where(eq(fantasyTeilnahme.mitgliedId, id))
		.orderBy(desc(fantasyTeilnahme.saison));
	if (teilnahmen.length === 0) return [];
	// Je Saison die Zeilen wie die Wertung sie liest; nur das Speicherdatum kommt aus der Tabelle.
	const daten = new Map(
		await Promise.all(
			teilnahmen.map(
				async (t) =>
					[t.id, (await ladeAufstellungenDerSaison(db, t.saison, t.id))[0] ?? null] as const
			)
		)
	);
	const gespeichert = await db
		.select({
			teilnahmeId: fantasyAufstellung.teilnahmeId,
			runde: fantasyAufstellung.runde,
			gespeichertAm: fantasyAufstellung.gespeichertAm
		})
		.from(fantasyAufstellung)
		.where(
			inArray(
				fantasyAufstellung.teilnahmeId,
				teilnahmen.map((t) => t.id)
			)
		);
	const namen = await neuesteEintraege(db, [
		...new Set(
			[...daten.values()].flatMap((d) =>
				(d?.zeilen ?? []).flatMap((z) => z.plaetze.flatMap((p) => [p.prio1, p.prio2]))
			)
		)
	]);
	const name = (stId: number) => namen.get(stId)?.name ?? 'unbekannter Spieler';
	const teams = await db
		.select({
			saison: icTeam.saison,
			teamId: icTeam.teamId,
			teamName: icTeam.teamName,
			liga: icTeam.liga
		})
		.from(icTeam)
		.where(
			inArray(
				icTeam.saison,
				teilnahmen.map((t) => t.saison)
			)
		);
	const teamText = (saison: number, teamId: number) => {
		const t = teams.find((x) => x.saison === saison && x.teamId === teamId);
		return t ? `${t.teamName} (${t.liga})` : `Team ${teamId}`;
	};
	const wertungen = new Map(
		await Promise.all(
			teilnahmen.map(async (t) => [t.saison, await ladeWertung(db, t.saison, jetzt)] as const)
		)
	);
	return teilnahmen.map((t) => {
		const wertung = wertungen.get(t.saison)!;
		const punkteVon = (
			zeilen: { teilnahmeId: number; zehntel: number; captainZehntel: number; rang: number }[]
		) => {
			const z = zeilen.find((x) => x.teilnahmeId === t.id);
			return z
				? { punkte: z.zehntel / 10, captainPunkte: z.captainZehntel / 10, rang: z.rang }
				: null;
		};
		const gesamt = wertung.runden.length > 0 ? punkteVon(wertung.gesamt) : null;
		const d = daten.get(t.id);
		const am = (runde: number) =>
			gespeichert.find((g) => g.teilnahmeId === t.id && g.runde === runde)?.gespeichertAm ?? t.seit;
		const ausgewertet = new Set(wertung.runden.map((r) => r.nummer));
		const aufstellungen: Auskunft['fantasy'][number]['aufstellungen'] = [];
		if (d) {
			// Ausgewertete Runden rechnet die Wertung (auch übernommene ohne festgeschriebene Zeile);
			// danach zählen nur gespeicherte Aufstellungen mit Plätzen, leere Zeilen nie.
			const runden = [
				...new Set([
					...wertung.runden.map((r) => r.nummer),
					...d.zeilen.filter((z) => z.plaetze.length > 0).map((z) => z.runde)
				])
			].sort((x, y) => x - y);
			for (const nummer of runden) {
				const gueltig = ausgewertet.has(nummer)
					? waehleGueltige(
							d.zeilen,
							d.stand,
							wertung.runden.find((r) => r.nummer === nummer)!
						)
					: waehleGueltige(
							d.zeilen.filter((z) => z.runde === nummer),
							d.stand,
							{ nummer, stichtag: jetzt }
						);
				if (!gueltig) continue;
				const eigeneZeile = d.zeilen.find((z) => z.runde === nummer);
				const w = punkteVon(wertung.runden.find((r) => r.nummer === nummer)?.rangliste ?? []);
				aufstellungen.push({
					runde: nummer,
					uebernommenAus: gueltig.herkunft === 'vorrunde' ? gueltig.runde : null,
					punkte: w?.punkte ?? null,
					captainPunkte: w?.captainPunkte ?? null,
					rang: w?.rang ?? null,
					gespeichertAm: am(eigeneZeile ? nummer : gueltig.runde),
					plaetze: gueltig.plaetze.map((p) => ({
						team: teamText(t.saison, p.teamId),
						prio1: name(p.prio1),
						prio2: name(p.prio2),
						captain: p.captain
					}))
				});
			}
		}
		return { saison: t.saison, seit: t.seit, gesamt, aufstellungen };
	});
}

/** `null` für Unbekannte und Gelöschte: Von ihnen speichert MyTCO nur noch den Namen. */
export async function ladeAuskunft(db: Db, id: number, jetzt: Date): Promise<Auskunft | null> {
	const m = await ladeMitglied(db, id, jetzt);
	if (!m || m.status === 'geloescht') return null;
	const [
		[zusatz],
		sitzungen,
		passkeys,
		push,
		anlaesse,
		anlaesseErstellt,
		cm,
		kontaktperson,
		mitteilungen,
		verlauf,
		interclubTeams,
		fantasy
	] = await Promise.all([
		db
			.select({
				rufname: mitglied.rufname,
				klassierung: mitglied.klassierung,
				fairgateOffenSeit: mitglied.fairgateOffenSeit,
				themaAnlaesse: konto.themaAnlaesse,
				themaCm: konto.themaCm,
				themaVerein: konto.themaVerein,
				themaFantasy: konto.themaFantasy,
				angabenBestaetigtAm: konto.angabenBestaetigtAm
			})
			.from(mitglied)
			.innerJoin(konto, eq(konto.mitgliedId, mitglied.id))
			.where(eq(mitglied.id, id)),
		db
			.select({
				erstelltAm: sitzung.erstelltAm,
				zuletztGenutzt: sitzung.zuletztGenutzt,
				verwaltungBestaetigtAm: sitzung.adminBestaetigtAm,
				ansicht: sitzung.ansichtRolle
			})
			.from(sitzung)
			.innerJoin(
				konto,
				and(eq(konto.id, sitzung.kontoId), eq(konto.sitzungsversion, sitzung.sitzungsversion))
			)
			.where(eq(sitzung.kontoId, m.kontoId))
			.orderBy(asc(sitzung.erstelltAm)),
		db
			.select({
				geraet: passkey.geraet,
				eingerichtetAm: passkey.eingerichtetAm,
				zuletztBenutzt: passkey.zuletztBenutzt
			})
			.from(passkey)
			.where(eq(passkey.kontoId, m.kontoId))
			.orderBy(asc(passkey.eingerichtetAm)),
		db
			.select({ eingerichtetAm: pushAbo.eingerichtetAm })
			.from(pushAbo)
			.where(eq(pushAbo.kontoId, m.kontoId))
			.orderBy(asc(pushAbo.eingerichtetAm)),
		db
			.select({
				titel: anlass.titel,
				beginn: anlass.beginn,
				antwort: anlassAnmeldung.antwort,
				bemerkung: anlassAnmeldung.bemerkung,
				essen: anlassAnmeldung.essen,
				geaendertAm: anlassAnmeldung.geaendertAm
			})
			.from(anlassAnmeldung)
			.innerJoin(anlass, eq(anlass.id, anlassAnmeldung.anlassId))
			.where(eq(anlassAnmeldung.mitgliedId, id))
			.orderBy(desc(anlass.beginn), asc(anlass.id)),
		db
			.select({ titel: anlass.titel, beginn: anlass.beginn })
			.from(anlass)
			.where(eq(anlass.erstelltVon, id))
			.orderBy(desc(anlass.beginn), asc(anlass.id)),
		db
			.select({
				turnier: turnier.name,
				kategorie: kategorie.name,
				angemeldetAm: anmeldung.angemeldetAm
			})
			.from(anmeldungSpieler)
			.innerJoin(anmeldung, eq(anmeldung.id, anmeldungSpieler.anmeldungId))
			.innerJoin(kategorie, eq(kategorie.id, anmeldung.kategorieId))
			.innerJoin(turnier, eq(turnier.id, kategorie.turnierId))
			.where(and(eq(anmeldungSpieler.mitgliedId, id), eq(anmeldung.status, 'bestaetigt')))
			.orderBy(desc(turnier.jahr), asc(kategorie.name), asc(anmeldung.id)),
		db
			.select({ turnier: turnier.name })
			.from(turnier)
			.where(eq(turnier.kontaktMitgliedId, id))
			.orderBy(desc(turnier.jahr)),
		// Nur Titel und Zeit; Text, Auswahl und Zahlen sind keine Daten dieser Person.
		db
			.select({ titel: mitteilung.titel, gesendetAm: mitteilung.gesendetAm })
			.from(mitteilung)
			.where(eq(mitteilung.absenderId, id))
			.orderBy(desc(mitteilung.gesendetAm), asc(mitteilung.id)),
		// Alles, was gespeichert ist (der Zeitgeber löscht nach 12 Monaten), ohne Grenze.
		db
			.select({
				zeitpunkt: aenderung.zeitpunkt,
				urheberArt: aenderung.urheberArt,
				urheberMitgliedId: aenderung.urheberMitgliedId,
				aktion: aenderung.aktion,
				detail: aenderung.detail
			})
			.from(aenderung)
			.where(eq(aenderung.mitgliedId, id))
			.orderBy(desc(aenderung.zeitpunkt), desc(aenderung.id)),
		ladeAlleGefolgtenTeams(db, m.kontoId),
		ladeFantasy(db, id, jetzt)
	]);
	const name = `${m.angaben.nachname}, ${m.angaben.vorname}`;
	const themen: Thema[] = [];
	if (zusatz.themaAnlaesse) themen.push('anlaesse');
	if (zusatz.themaCm) themen.push('cm');
	if (zusatz.themaVerein) themen.push('verein');
	if (zusatz.themaFantasy) themen.push('fantasy');
	return {
		erstelltAm: jetzt,
		name,
		angaben: m.angaben,
		rufname: zusatz.rufname,
		klassierung: zusatz.klassierung,
		fairgateOffenSeit: zusatz.fairgateOffenSeit,
		status: m.status,
		// Nur die gespeicherten Daten; Vorschau und Zustand davor dienen der Mitgliedsseite.
		mitgliedschaft: {
			austrittAm: m.mitgliedschaft.austrittAm,
			vorgemerktAm: m.mitgliedschaft.vorgemerktAm,
			loeschtAm: m.mitgliedschaft.loeschtAm
		},
		rollen: m.rollen,
		themen,
		interclubTeams,
		login: {
			angabenBestaetigtAm: zusatz.angabenBestaetigtAm,
			geraete: sitzungen
				.filter((z) => !sitzungAbgelaufen(z.zuletztGenutzt, jetzt))
				.map((z) => ({ ...z, ansicht: z.ansicht as AnsichtRolle | null })),
			passkeys,
			push
		},
		anlaesse,
		anlaesseErstellt,
		cm,
		fantasy,
		kontaktperson,
		mitteilungen,
		verlauf: verlauf.map((z) => ({
			zeitpunkt: z.zeitpunkt,
			urheber: wer(z, id, name),
			aktion: z.aktion as Aktion,
			detail: z.detail
		}))
	};
}
