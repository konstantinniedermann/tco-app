<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { MELDUNG, meldeSichAb, meldung } from '../../lib/login/anmelden.ts';
	import { speichereKlassierung } from '../../lib/cm/api.ts';
	import { holeSpeicher } from '../../lib/login/mailanfrage.ts';
	import { leiteUmNachAktion } from '../../lib/login/waechter.ts';
	import {
		entfernePasskey,
		kannPasskey,
		ladePasskeys,
		richtePasskeyEin,
		type PasskeyAnzeige
	} from '../../lib/login/passkey.ts';
	import {
		MELDUNG_PROFIL,
		fremdMeldung,
		ladeAngaben,
		mitAenderung,
		speichereAngaben,
		speichereRufname,
		type EigeneAngaben,
		type EigenesFeld
	} from '../../lib/profil/angaben.ts';
	import { geburtsdatumText } from '../../lib/geburtsdatum.ts';
	import { pruefeRufname } from '../../lib/name.ts';
	import { vergissWechsel } from '../../lib/profil/wechselanfrage.ts';
	import { einstiegProfil } from '../../lib/fantasy/anzeige.ts';
	import FantasyKachel from '../../lib/fantasy/FantasyKachel.svelte';
	import Benachrichtigungen from '../../lib/push/Benachrichtigungen.svelte';
	import {
		KLASSIERUNGEN,
		klassierungName,
		type Klassierung
	} from '../../lib/turnier/klassierung.ts';
	import { feldMeldung } from '../../lib/verwaltung/anzeige.ts';
	import Lizenznummer from '../../lib/ui/Lizenznummer.svelte';
	import Name from '../../lib/ui/Name.svelte';
	import { istKlappeOffen, merkeKlappe } from '../../lib/ui/klappe.ts';
	import type { FullAutoFill } from 'svelte/elements';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const fantasy = $derived(einstiegProfil(data.fantasy));
	// «Ansicht als …» ist nur ansehen (UI-Leitbild, Baustein Nur lesen): keine Taste, die speichert.
	const nurAnsehen = $derived(data.ansicht !== null);

	// Meine Angaben (A-KONTO-01, A-KONTO-02, Variante A): jede Angabe als Text mit «Ändern»; «Ändern» öffnet
	// die Felder dieser einen Angabe an Ort und Stelle, nie zwei zugleich (UI-04).
	// Annahme K-19.1: Telefon und Lizenznummer, Annahme K-19.2: Adresse ändert das Mitglied selbst.
	type Angabe = 'telefon' | 'adresse' | 'lizenznummer';
	// FR-37: Die Klassierung hat eine eigene Schnittstelle und eine Auswahl statt eines Textfelds.
	// Der Rufname hat ebenfalls eine eigene Schnittstelle (Issue #67).
	type Offen = Angabe | 'klassierung' | 'rufname';
	const FELDER: Record<Angabe, EigenesFeld[]> = {
		telefon: ['telefon'],
		adresse: ['strasse', 'plz', 'ort'],
		lizenznummer: ['lizenznummer']
	};
	const SPEICHERN: Record<Angabe, string> = {
		telefon: 'Telefon speichern',
		adresse: 'Adresse speichern',
		lizenznummer: 'Lizenznummer speichern'
	};
	const BEZEICHNUNG: Record<EigenesFeld, string> = {
		telefon: 'Telefon (freiwillig)',
		strasse: 'Strasse und Nr.',
		plz: 'PLZ',
		ort: 'Ort',
		lizenznummer: 'Lizenznummer (freiwillig)'
	};
	const ART: Partial<Record<EigenesFeld, { type?: string; inputmode?: 'numeric' | 'tel' }>> = {
		telefon: { type: 'tel', inputmode: 'tel' },
		plz: { inputmode: 'numeric' }
	};
	const AUTOCOMPLETE: Record<EigenesFeld, FullAutoFill> = {
		telefon: 'tel',
		strasse: 'street-address',
		plz: 'postal-code',
		ort: 'address-level2',
		lizenznummer: 'off'
	};

	// Stand aus `load`; nach Speichern oder «veraltet» mit dem neu geladenen überschrieben. Lädt
	// `load` neu (neues `data`), gilt wieder dessen Stand.
	let angaben = $derived<EigeneAngaben | null>(data.angaben);
	let klassierung = $derived<Klassierung | null>(data.klassierung);
	let rufname = $derived<string | null>(data.rufname);
	let offen = $state<Offen | null>(null);
	let klassierungWahl = $state<Klassierung | ''>('');
	let rufnameWert = $state('');
	let werte = $state<Record<EigenesFeld, string>>({
		telefon: '',
		strasse: '',
		plz: '',
		ort: '',
		lizenznummer: ''
	});
	let feldFehler = $state<Partial<Record<EigenesFeld, string>>>({});
	let klassierungFehler = $state<string | null>(null);
	let rufnameFehler = $state<string | null>(null);
	// Betrifft die ganze Angabe (Störung, Altdaten): unter dem Formular.
	let formularFehler = $state<string | null>(null);
	// «veraltet»: steht nach dem Neuladen unter der Angabe, deren «Ändern» den Fokus bekommt.
	let veraltetBei = $state<Angabe | null>(null);
	let speichert = $state(false);
	let formular = $state<HTMLFormElement>();
	// Ungespeichert (UI-Leitbild): ein Feld der offenen Angabe weicht vom geladenen Stand ab.
	const geaendert = $derived(
		offen === 'klassierung'
			? klassierungWahl !== (klassierung ?? '')
			: offen === 'rufname'
				? rufnameWert.trim() !== (rufname ?? '')
				: offen !== null &&
					angaben !== null &&
					FELDER[offen].some((f) => werte[f] !== (angaben?.[f] ?? ''))
	);
	const aendernKnoepfe: Partial<Record<Offen, HTMLButtonElement>> = {};

	// Hinweis nach dem E-Mail-Wechsel, bis «Schliessen».
	let emailHinweis = $state(true);
	let angabenTitel: HTMLElement | undefined;

	// Hinter dem Namen (Baustein Name) stehen Geburtsdatum (sonst Jahrgang) und Mitgliedernummer als Text.
	const personRest = $derived.by(() => {
		if (!angaben) return '';
		const teile: string[] = [];
		if (angaben.geburtsdatum !== null)
			teile.push(`Geboren ${geburtsdatumText(angaben.geburtsdatum)}`);
		else if (angaben.jahrgang !== null) teile.push(`Jahrgang ${angaben.jahrgang}`);
		if (angaben.mitgliedernummer) teile.push(`Mitgliedernummer ${angaben.mitgliedernummer}`);
		return teile.map((t) => ` · ${t}`).join('');
	});

	async function oeffne(a: Angabe) {
		if (!angaben) return;
		offen = a;
		feldFehler = {};
		formularFehler = null;
		veraltetBei = null;
		werte = {
			telefon: angaben.telefon ?? '',
			strasse: angaben.strasse,
			plz: angaben.plz,
			ort: angaben.ort,
			lizenznummer: angaben.lizenznummer ?? ''
		};
		await tick();
		formular?.querySelector('input')?.focus();
	}

	async function oeffneKlassierung() {
		offen = 'klassierung';
		klassierungWahl = klassierung ?? '';
		klassierungFehler = null;
		feldFehler = {};
		formularFehler = null;
		veraltetBei = null;
		await tick();
		formular?.querySelector('select')?.focus();
	}

	async function oeffneRufname() {
		offen = 'rufname';
		rufnameWert = rufname ?? '';
		rufnameFehler = null;
		feldFehler = {};
		formularFehler = null;
		veraltetBei = null;
		await tick();
		formular?.querySelector('input')?.focus();
	}

	async function schliesse() {
		const a = offen;
		offen = null;
		feldFehler = {};
		klassierungFehler = null;
		rufnameFehler = null;
		formularFehler = null;
		await tick();
		if (a) aendernKnoepfe[a]?.focus();
	}

	async function klassierungSpeichern(event: SubmitEvent) {
		event.preventDefault();
		if (speichert) return;
		speichert = true;
		klassierungFehler = null;
		formularFehler = null;
		const wahl = klassierungWahl;
		const r = await speichereKlassierung(wahl);
		if (r.art === 'ok' && wahl !== '') {
			klassierung = wahl;
			await schliesse();
		} else if (r.art === 'eingabe') {
			klassierungFehler = r.felder.klassierung ?? 'Bitte deine Klassierung wählen.';
			await tick();
			formular?.querySelector('select')?.focus();
		} else formularFehler = MELDUNG.stoerung;
		speichert = false;
	}

	async function rufnameSpeichern(event: SubmitEvent) {
		event.preventDefault();
		if (speichert) return;
		rufnameFehler = null;
		formularFehler = null;
		// Zuerst im Browser prüfen (Grapheme statt `maxlength`); die Meldung kommt aus derselben Prüfung.
		const pruefung = pruefeRufname(rufnameWert);
		if (!pruefung.ok) {
			rufnameFehler = pruefung.fehler;
			await tick();
			formular?.querySelector('input')?.focus();
			return;
		}
		speichert = true;
		const r = await speichereRufname(rufnameWert);
		if (r.art === 'ok') {
			rufname = r.rufname;
			await schliesse();
		} else if (r.art === 'eingabe') {
			rufnameFehler = r.fehler;
			await tick();
			formular?.querySelector('input')?.focus();
		} else formularFehler = MELDUNG.stoerung;
		speichert = false;
	}

	async function speichern(event: SubmitEvent) {
		event.preventDefault();
		const a = offen;
		if (!a || a === 'klassierung' || a === 'rufname' || !angaben || speichert) return;
		speichert = true;
		feldFehler = {};
		formularFehler = null;
		const neu = Object.fromEntries(FELDER[a].map((f) => [f, werte[f]]));
		const r = await speichereAngaben(neu, angaben);
		if (r.art === 'ok') {
			angaben = (await ladeAngaben()) ?? mitAenderung(angaben, neu);
			await schliesse();
		} else if (r.art === 'veraltet') {
			const frisch = await ladeAngaben();
			if (frisch) {
				angaben = frisch;
				await schliesse();
				veraltetBei = a;
			} else formularFehler = MELDUNG.stoerung;
		} else if (r.art === 'eingabe' && !r.fremd && Object.keys(r.felder).length > 0) {
			feldFehler = r.felder;
			await tick();
			const erstes = FELDER[a].find((f) => r.felder[f]);
			if (erstes) formular?.querySelector<HTMLElement>(`#angabe-${erstes}`)?.focus();
		} else if (r.art === 'eingabe') {
			formularFehler = fremdMeldung(data.kontakt);
		} else formularFehler = MELDUNG.stoerung;
		speichert = false;
	}

	async function hinweisSchliessen() {
		emailHinweis = false;
		// Ohne «?email=geaendert» in der Adresse, damit Neuladen den Hinweis nicht wieder zeigt.
		await goto(resolve('/profil'), { replace: true, shallow: true });
		angabenTitel?.focus();
	}

	// Nach Einrichten oder Entfernen steht hier die neu geladene Liste; bis dahin die aus `load`.
	let neueListe = $state<PasskeyAnzeige[] | null>(null);
	let neuLadenFehlt = $state(false);
	// `null` aus `load` heisst: die Liste liess sich nicht laden (Störung), nicht «keine Passkeys».
	const passkeys = $derived(neueListe ?? data.passkeys);
	const listeGestoert = $derived(neuLadenFehlt || passkeys === null);
	const passkeyMoeglich = kannPasskey();

	let fragtNach = $state<string | null>(null);
	// Fokus-Ziele: Der Fokus darf beim Umschalten der Nachfrage nicht verloren gehen.
	let titel: HTMLElement | undefined;
	let abbrechenKnopf = $state<HTMLButtonElement>();
	let einrichtenKnopf = $state<HTMLButtonElement>();
	const entfernenKnoepfe: Record<string, HTMLButtonElement | undefined> = {};
	let passkeyFehler = $state<string | null>(null);
	let passkeyLaeuft = $state(false);

	let abmeldenLaeuft = $state(false);
	let abmeldenFehler = $state<string | null>(null);

	function datum(d: Date): string {
		return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
	}

	function zuletzt(d: Date | null): string {
		if (!d) return 'noch nie';
		const heute = new Date();
		const tage = Math.round(
			(new Date(heute.getFullYear(), heute.getMonth(), heute.getDate()).getTime() -
				new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
				86_400_000
		);
		if (tage <= 0) return 'heute';
		if (tage === 1) return 'gestern';
		if (tage < 30) return `vor ${tage} Tagen`;
		return datum(d);
	}

	async function neuLaden() {
		const liste = await ladePasskeys();
		if (liste) {
			neueListe = liste;
			neuLadenFehlt = false;
		} else neuLadenFehlt = true;
	}

	async function nachfragen(kennung: string) {
		fragtNach = kennung;
		await tick();
		abbrechenKnopf?.focus();
	}

	async function abbrechen(kennung: string) {
		fragtNach = null;
		await tick();
		entfernenKnoepfe[kennung]?.focus();
	}

	async function einrichten() {
		if (passkeyLaeuft) return;
		passkeyLaeuft = true;
		passkeyFehler = null;
		const r = await richtePasskeyEin();
		if (r === 'ok') await neuLaden();
		else if (r === 'fehler') passkeyFehler = MELDUNG.passkeyEinrichten;
		passkeyLaeuft = false;
	}

	async function entfernen(kennung: string) {
		if (passkeyLaeuft) return;
		passkeyLaeuft = true;
		passkeyFehler = null;
		const r = await entfernePasskey(kennung);
		if (r === 'ok') {
			fragtNach = null;
			await neuLaden();
			await tick();
			(einrichtenKnopf ?? titel)?.focus();
		} else passkeyFehler = MELDUNG.stoerung;
		passkeyLaeuft = false;
	}

	// Ohne Antwort des Servers bleibt die Sitzung gültig: dann Meldung statt Login-Seite.
	async function abmelden() {
		if (abmeldenLaeuft) return;
		abmeldenLaeuft = true;
		abmeldenFehler = null;
		const r = await meldeSichAb();
		abmeldenLaeuft = false;
		if (r.art === 'ok') {
			// A-KONTO-01: Die gemerkte neue Adresse eines laufenden E-Mail-Wechsels bleibt nicht liegen.
			vergissWechsel(holeSpeicher());
			await leiteUmNachAktion({ art: 'abgemeldet' });
		} else abmeldenFehler = meldung(r, MELDUNG.stoerung);
	}
</script>

<svelte:head>
	<title>Profil – MyTCO</title>
</svelte:head>

<h1>Profil</h1>

{#if data.emailGeaendert && emailHinweis && angaben}
	<div class="hinweis" role="status">
		<p><strong>E-Mail geändert.</strong> Ab sofort meldest du dich mit {angaben.email} an.</p>
		<button type="button" class="taste-neben" onclick={hinweisSchliessen}>Schliessen</button>
	</div>
{/if}

<!-- Anfangs zu; offen bleibt, was man offen gelassen hat (UI-Leitbild, Bewegung und Bedienung) -->
<details
	class="karte klappe"
	open={istKlappeOffen('profil-angaben')}
	ontoggle={(e) => merkeKlappe('profil-angaben', e.currentTarget.open)}
>
	<summary class="klappe-titel" bind:this={angabenTitel}>Meine Angaben</summary>
	<div>
		{#if !angaben}
			<p class="fehler" role="alert">{MELDUNG.stoerung}</p>
		{:else}
			<div class="kachel">
				<span>
					<strong>E-Mail</strong><br />{angaben.email}<br />
					<span class="leise">zugleich dein Login</span>
				</span>
				<!-- Annahme K-19.1: Die E-Mail ändert das Mitglied selbst, mit zwei Codes. -->
				{#if !nurAnsehen}
					<a class="taste-neben" href={resolve('/profil/email')}>Ändern</a>
				{/if}
			</div>
			{#if offen === 'rufname'}
				<form
					bind:this={formular}
					onsubmit={rufnameSpeichern}
					novalidate
					data-ungespeichert={geaendert ? '' : undefined}
				>
					<div class="feld">
						<label for="angabe-rufname">Rufname (freiwillig)</label>
						<input
							id="angabe-rufname"
							bind:value={rufnameWert}
							type="text"
							autocomplete="off"
							aria-invalid={rufnameFehler ? 'true' : undefined}
							aria-describedby={rufnameFehler
								? 'angabe-hilfe-rufname angabe-fehler-rufname'
								: 'angabe-hilfe-rufname'}
						/>
						{#if rufnameFehler}
							<p class="fehler" id="angabe-fehler-rufname">{rufnameFehler}</p>
						{/if}
					</div>
					<p class="leise" id="angabe-hilfe-rufname">
						Freiwillig. Unter diesem Namen sehen dich die anderen im Club.
					</p>
					<div class="leiste">
						<button type="submit" class="taste-haupt">Rufname speichern</button>
						<button type="button" class="taste-neben" onclick={schliesse}>Abbrechen</button>
					</div>
					{#if formularFehler}
						<p class="fehler" role="alert">{formularFehler}</p>
					{/if}
				</form>
			{:else}
				{@render anzeige('rufname', 'Rufname', rufname, true, 'nicht angegeben', oeffneRufname)}
			{/if}
			{@render angabe('telefon', 'Telefon', angaben.telefon, false)}
			{@render angabe(
				'adresse',
				'Adresse',
				`${angaben.strasse}, ${angaben.plz} ${angaben.ort}`,
				false
			)}
			{@render angabe('lizenznummer', 'Lizenznummer', angaben.lizenznummer, true)}
			{#if offen === 'klassierung'}
				<form
					bind:this={formular}
					onsubmit={klassierungSpeichern}
					novalidate
					data-ungespeichert={geaendert ? '' : undefined}
				>
					<div class="feld">
						<label for="angabe-klassierung">Klassierung</label>
						<select
							id="angabe-klassierung"
							bind:value={klassierungWahl}
							aria-invalid={klassierungFehler ? 'true' : undefined}
							aria-describedby={klassierungFehler ? 'angabe-fehler-klassierung' : undefined}
						>
							<option value="">–</option>
							{#each KLASSIERUNGEN as k (k)}
								<option value={k}>{klassierungName(k)}</option>
							{/each}
						</select>
						{#if klassierungFehler}
							<p class="fehler" id="angabe-fehler-klassierung">{klassierungFehler}</p>
						{/if}
					</div>
					<p class="leise">Gilt für neue Anmeldungen zur Clubmeisterschaft.</p>
					<div class="leiste">
						<button type="submit" class="taste-haupt">Klassierung speichern</button>
						<button type="button" class="taste-neben" onclick={schliesse}>Abbrechen</button>
					</div>
					{#if formularFehler}
						<p class="fehler" role="alert">{formularFehler}</p>
					{/if}
				</form>
			{:else}
				{@render anzeige(
					'klassierung',
					'Klassierung',
					klassierung ? klassierungName(klassierung) : null,
					false,
					'nicht angegeben',
					oeffneKlassierung
				)}
			{/if}
			<p>
				<Name name={{ rufname, vorname: angaben.vorname, nachname: angaben.nachname }} /><span
					class="leise">{personRest}</span
				>
			</p>
			<p class="leise">
				Name, Geburtsdatum, Jahrgang und Nummer ändert die Mitgliederverwaltung. Stimmt etwas nicht?
				{#if data.kontakt}Schreib an {data.kontakt}.{:else}Den Kontakt findest du in deinem Brief.{/if}
			</p>
		{/if}
	</div>
</details>

{#snippet angabe(a: Angabe, titelText: string, wert: string | null, freiwillig: boolean)}
	{#if offen === a}
		<form
			bind:this={formular}
			onsubmit={speichern}
			novalidate
			data-ungespeichert={geaendert ? '' : undefined}
		>
			{#if FELDER[a].length > 1}<strong>{titelText}</strong>{/if}
			{#each FELDER[a] as f (f)}
				<div class="feld">
					<label for="angabe-{f}" id="angabe-{f}-bezeichnung">{BEZEICHNUNG[f]}</label>
					{#if f === 'lizenznummer'}
						<Lizenznummer
							id="angabe-{f}"
							bezeichnungId="angabe-{f}-bezeichnung"
							bind:wert={werte[f]}
							ungueltig={!!feldFehler[f]}
							beschreibung={feldFehler[f] ? `angabe-fehler-${f}` : undefined}
						/>
					{:else}
						<input
							id="angabe-{f}"
							bind:value={werte[f]}
							type={ART[f]?.type ?? 'text'}
							inputmode={ART[f]?.inputmode}
							autocomplete={AUTOCOMPLETE[f]}
							aria-invalid={feldFehler[f] ? 'true' : undefined}
							aria-describedby={feldFehler[f] ? `angabe-fehler-${f}` : undefined}
						/>
					{/if}
					{#if feldFehler[f]}
						<p class="fehler" id="angabe-fehler-{f}">{feldMeldung(feldFehler[f])}</p>
					{/if}
				</div>
			{/each}
			{#if a === 'adresse'}
				<p class="leise">Der Verein trägt die neue Adresse auch in seiner Mitgliederliste nach.</p>
			{/if}
			<div class="leiste">
				<button type="submit" class="taste-haupt">{SPEICHERN[a]}</button>
				<button type="button" class="taste-neben" onclick={schliesse}>Abbrechen</button>
			</div>
			{#if formularFehler}
				<p class="fehler" role="alert">{formularFehler}</p>
			{/if}
		</form>
	{:else}
		{@render anzeige(a, titelText, wert, freiwillig, 'nicht angegeben', () => oeffne(a))}
	{/if}
{/snippet}

{#snippet anzeige(
	a: Offen,
	titelText: string,
	wert: string | null,
	freiwillig: boolean,
	leer: string,
	aendern: () => void
)}
	<div class="kachel">
		<span>
			<strong>{titelText}</strong>
			{#if freiwillig}<span class="leise">(freiwillig)</span>{/if}<br />
			{#if wert}{wert}{:else}<span class="leise">{leer}</span>{/if}
		</span>
		{#if !nurAnsehen}
			<button
				type="button"
				class="taste-neben"
				bind:this={aendernKnoepfe[a]}
				onclick={aendern}
				aria-describedby={veraltetBei === a ? 'angaben-veraltet' : undefined}>Ändern</button
			>
		{/if}
	</div>
	{#if veraltetBei === a}
		<p class="fehler" id="angaben-veraltet" role="alert">{MELDUNG_PROFIL.veraltet}</p>
	{/if}
{/snippet}

<details
	class="karte klappe"
	open={istKlappeOffen('profil-passkey')}
	ontoggle={(e) => merkeKlappe('profil-passkey', e.currentTarget.open)}
>
	<summary class="klappe-titel" bind:this={titel}>Anmelden mit Passkey</summary>
	<div>
		{#if listeGestoert}
			<p class="fehler" role="alert">{MELDUNG.stoerung}</p>
		{:else if passkeys}
			{#each passkeys as p (p.kennung)}
				<div class="kachel">
					<span>
						<strong>{p.geraet}</strong><br />
						<span class="leise"
							>eingerichtet am {datum(p.eingerichtetAm)} · zuletzt {zuletzt(p.zuletztBenutzt)}</span
						>
					</span>
					{#if nurAnsehen}
						<!-- Nur ansehen: kein Entfernen -->
					{:else if fragtNach === p.kennung}
						<span role="group" aria-labelledby="nachfrage-{p.kennung}">
							<span id="nachfrage-{p.kennung}">Wirklich entfernen?</span>
							<button type="button" class="taste-neben" onclick={() => entfernen(p.kennung)}
								>Entfernen</button
							>
							<button
								type="button"
								class="taste-neben"
								bind:this={abbrechenKnopf}
								onclick={() => abbrechen(p.kennung)}>Abbrechen</button
							>
						</span>
					{:else}
						<button
							type="button"
							class="taste-neben"
							bind:this={entfernenKnoepfe[p.kennung]}
							onclick={() => nachfragen(p.kennung)}>Entfernen</button
						>
					{/if}
				</div>
			{:else}
				<p>
					Mit einem Passkey meldest du dich ohne Code an: mit Face ID, Fingerabdruck, PIN oder
					Muster.
				</p>
			{/each}
		{/if}
		{#if passkeyMoeglich && !nurAnsehen}
			<button
				type="button"
				class="taste-neben taste-breit"
				bind:this={einrichtenKnopf}
				onclick={einrichten}
				aria-describedby={passkeyFehler ? 'passkey-fehler' : undefined}
				>Passkey auf diesem Gerät einrichten</button
			>
		{/if}
		{#if passkeyFehler}
			<p class="fehler" id="passkey-fehler" role="alert">{passkeyFehler}</p>
		{/if}
		<p class="leise">
			Gilt für alle Geräte mit demselben Apple- bzw. Google-Konto. Der Code per E-Mail funktioniert
			immer.
		</p>
	</div>
</details>

<Benachrichtigungen {nurAnsehen} interclub={data.interclub} fantasy={data.fantasyAn} />

{#if fantasy}
	<FantasyKachel titel="TCO Fantasy {fantasy.saison}" text={fantasy.text} ziel="gesamt" />
{/if}

<div class="karte">
	<button
		type="button"
		class="taste-neben"
		onclick={abmelden}
		aria-describedby={abmeldenFehler ? 'abmelden-fehler' : undefined}>Abmelden</button
	>
	{#if abmeldenFehler}
		<p class="fehler" id="abmelden-fehler" role="alert">{abmeldenFehler}</p>
	{/if}
</div>
