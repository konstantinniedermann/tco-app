<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { match, resolve } from '$app/paths';
	import { MELDUNG, meldeSichAb, meldung } from '../../lib/login/anmelden.ts';
	import { holeSpeicher } from '../../lib/login/mailanfrage.ts';
	import { leiteUmNachAktion } from '../../lib/login/waechter.ts';
	import { mitWeiter } from '../../lib/login/weiter.ts';
	import Angabefeld from '../../lib/profil/Angabefeld.svelte';
	import {
		MELDUNG_PROFIL,
		ladeAngaben,
		type EigeneAngaben,
		type EigenesFeld
	} from '../../lib/profil/angaben.ts';
	import {
		FELDER,
		TEILE,
		bestaetigeAngaben,
		fehlendeTeile,
		fehlerText,
		teilVon,
		type Teil
	} from '../../lib/profil/bestaetigen.ts';
	import { vergissWechsel } from '../../lib/profil/wechselanfrage.ts';
	import type { PageProps } from './$types';

	// «Stimmen deine Angaben?» (A-LOGIN-03, FR-02): einmal nach dem ersten Login. Fehlendes steht gleich
	// als Feld da, der Rest als Text mit «Ändern»; eine Taste speichert und bestätigt alles.
	let { data }: PageProps = $props();

	const werteAus = (a: EigeneAngaben): Record<EigenesFeld, string> => ({
		strasse: a.strasse,
		plz: a.plz,
		ort: a.ort,
		telefon: a.telefon ?? '',
		lizenznummer: a.lizenznummer ?? ''
	});

	// Stand aus `load`; bei «veraltet» der neu geladene. Beides setzt Felder und Meldungen neu.
	let angaben = $derived<EigeneAngaben>(data.angaben);
	let offen = $derived<Teil[]>(fehlendeTeile(angaben));
	let werte = $derived.by(() => {
		const w = $state(werteAus(angaben));
		return w;
	});
	// Nur solange keine Nummer gespeichert ist. Die Wahl wird nicht gespeichert.
	let spaeter = $state(false);
	const nummerDa = $derived(angaben.lizenznummer !== null);

	let feldFehler = $state<Partial<Record<EigenesFeld, string>>>({});
	let formularFehler = $state<string | null>(null);
	let laeuft = $state(false);
	let formular = $state<HTMLFormElement>();
	// Ungespeichert (UI-Leitbild): ein Feld weicht vom geladenen Stand ab.
	const geaendert = $derived.by(() => {
		const geladen = werteAus(angaben);
		return offen.some((t) => FELDER[t].some((f) => werte[f] !== geladen[f]));
	});

	async function oeffne(t: Teil) {
		offen = [...offen, t];
		await tick();
		formular?.querySelector<HTMLElement>(`#angabe-${FELDER[t][0]}`)?.focus();
	}

	function waehleSpaeter(an: boolean) {
		spaeter = an;
		if (an) werte.lizenznummer = '';
		delete feldFehler.lizenznummer;
	}

	async function bestaetigen(event: SubmitEvent) {
		event.preventDefault();
		if (laeuft) return;
		laeuft = true;
		feldFehler = {};
		formularFehler = null;
		const neu = Object.fromEntries(
			offen.flatMap((t) => FELDER[t]).map((f) => [f, werte[f]])
		) as Partial<Record<EigenesFeld, string>>;
		const r = await bestaetigeAngaben(neu, angaben, spaeter && !nummerDa);
		if (r.art === 'ok') {
			// Alles neu laden: Das Wurzel-Layout erfährt so, dass die Angaben bestätigt sind. Ein Ziel, das
			// es in der App nicht gibt, ist die Startseite. Die erledigte Frage bleibt nicht im Verlauf.
			const ziel = (await match(data.weiter)) ? data.weiter : resolve('/');
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- Pfad der App aus der Adresse
			await goto(ziel, { refreshAll: true, replace: true });
			return;
		}
		if (await leiteUmNachAktion(r)) return;
		if (r.art === 'veraltet') {
			const frisch = await ladeAngaben();
			if (frisch) {
				angaben = frisch;
				spaeter = false;
				formularFehler = MELDUNG_PROFIL.veraltet;
			} else formularFehler = MELDUNG.stoerung;
		} else if (r.art === 'eingabe' && Object.keys(r.felder).length > 0) {
			feldFehler = r.felder;
			const falsch = TEILE.flatMap((t) => FELDER[t]).filter((f) => r.felder[f]);
			// Auch Gespeichertes kann falsch sein (Altdaten): Dann geht sein Feld auf.
			const dazu = falsch.map(teilVon).filter((t, i, alle) => alle.indexOf(t) === i);
			offen = [...offen, ...dazu.filter((t) => !offen.includes(t))];
			await tick();
			formular?.querySelector<HTMLElement>(`#angabe-${falsch[0]}`)?.focus();
		} else formularFehler = MELDUNG.stoerung;
		laeuft = false;
	}

	let abmeldenLaeuft = false;
	let abmeldenFehler = $state<string | null>(null);
	async function abmelden() {
		if (abmeldenLaeuft) return;
		abmeldenLaeuft = true;
		abmeldenFehler = null;
		const r = await meldeSichAb();
		abmeldenLaeuft = false;
		if (r.art === 'ok') {
			vergissWechsel(holeSpeicher());
			await leiteUmNachAktion({ art: 'abgemeldet' });
		} else abmeldenFehler = meldung(r, MELDUNG.stoerung);
	}
</script>

<svelte:head>
	<title>Stimmen deine Angaben? – MyTCO</title>
</svelte:head>

<h1>Hoi {data.name}, stimmen deine Angaben?</h1>
<p>Prüf sie einmal und ergänze, was fehlt.</p>

<form
	class="karte"
	bind:this={formular}
	onsubmit={bestaetigen}
	novalidate
	data-ungespeichert={geaendert ? '' : undefined}
>
	<div class="kachel">
		<span>
			<strong>E-Mail</strong><br />{angaben.email}<br />
			<span class="leise">zugleich dein Login</span>
		</span>
		<a
			class="taste-neben"
			href={resolve(mitWeiter('/profil/email', data.weiter))}
			aria-label="E-Mail ändern">Ändern</a
		>
	</div>
	{@render teil('adresse', 'Adresse')}
	{@render teil('telefon', 'Telefon')}
	{@render teil('lizenznummer', 'Lizenznummer')}
	<div class="karte-teil">
		{#if formularFehler}
			<p class="fehler" role="alert">{formularFehler}</p>
		{/if}
		<button type="submit" class="taste-haupt taste-breit">Stimmt, weiter</button>
	</div>
</form>

<p class="leise">
	<button type="button" class="taste-text" onclick={abmelden}>Abmelden</button>
	·
	<a href={resolve(mitWeiter('/hilfe', data.weiter))}>Hilfe</a>
	·
	<a href={resolve(mitWeiter('/datenschutz', data.weiter))}>Datenschutz</a>
</p>
{#if abmeldenFehler}
	<p class="fehler" role="alert">{abmeldenFehler}</p>
{/if}

{#snippet teil(t: Teil, titel: string)}
	{#if offen.includes(t)}
		<div class="karte-teil">
			{#each FELDER[t] as f (f)}
				<Angabefeld
					feld={f}
					bind:wert={werte[f]}
					fehler={feldFehler[f] && fehlerText(f, feldFehler[f], nummerDa)}
					hilfe={f === 'lizenznummer' ? 'Swiss Tennis, 9 Ziffern' : undefined}
					gesperrt={f === 'lizenznummer' && spaeter}
				/>
			{/each}
			{#if t === 'lizenznummer' && !nummerDa}
				<label class="auswahl">
					<input type="checkbox" bind:checked={() => spaeter, waehleSpaeter} />
					<span>Später im Profil angeben</span>
				</label>
			{/if}
		</div>
	{:else}
		<div class="karte-teil kachel">
			<span>
				<strong>{titel}</strong><br />
				{#if t === 'adresse'}
					{angaben.strasse}<br />{angaben.plz} {angaben.ort}
				{:else}
					{angaben[t]}
				{/if}
			</span>
			<button
				type="button"
				class="taste-neben"
				aria-label="{titel} ändern"
				onclick={() => oeffne(t)}>Ändern</button
			>
		</div>
	{/if}
{/snippet}
