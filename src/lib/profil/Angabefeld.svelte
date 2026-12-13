<script lang="ts">
	// Ein Feld der eigenen Angaben mit Bezeichnung und Meldung, im Profil und auf der Seite «Stimmen
	// deine Angaben?» (FR-02). Das Feld hat die id `angabe-<feld>`.
	import type { FullAutoFill } from 'svelte/elements';
	import Lizenznummer from '../ui/Lizenznummer.svelte';
	import type { EigenesFeld } from './angaben.ts';

	let {
		feld,
		wert = $bindable(),
		fehler,
		hilfe,
		gesperrt = false
	}: {
		feld: EigenesFeld;
		wert: string;
		/** fertiger Satz beim Feld (UI-06) */
		fehler?: string;
		hilfe?: string;
		gesperrt?: boolean;
	} = $props();

	const BEZEICHNUNG: Record<EigenesFeld, string> = {
		telefon: 'Telefon',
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

	const id = $derived(`angabe-${feld}`);
	const beschreibung = $derived(
		[hilfe ? `angabe-hilfe-${feld}` : '', fehler ? `angabe-fehler-${feld}` : '']
			.filter(Boolean)
			.join(' ') || undefined
	);
</script>

<div class="feld">
	<label for={id} id="{id}-bezeichnung">{BEZEICHNUNG[feld]}</label>
	{#if hilfe}<span class="feld-hilfe" id="angabe-hilfe-{feld}">{hilfe}</span>{/if}
	{#if feld === 'lizenznummer'}
		<Lizenznummer
			{id}
			bezeichnungId="{id}-bezeichnung"
			bind:wert
			ungueltig={!!fehler}
			{beschreibung}
			{gesperrt}
		/>
	{:else}
		<input
			{id}
			bind:value={wert}
			type={ART[feld]?.type ?? 'text'}
			inputmode={ART[feld]?.inputmode}
			autocomplete={AUTOCOMPLETE[feld]}
			disabled={gesperrt}
			aria-invalid={fehler ? 'true' : undefined}
			aria-describedby={beschreibung}
		/>
	{/if}
	{#if fehler}
		<p class="fehler" id="angabe-fehler-{feld}">{fehler}</p>
	{/if}
</div>
