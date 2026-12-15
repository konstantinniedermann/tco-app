<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { machMit } from '../../../lib/fantasy/api.ts';
	import { MELDUNG } from '../../../lib/fantasy/aufstellung.ts';
	import { MAX_TEAMS, SPIELER_JE_TEAM } from '../../../lib/fantasy/grenzen.ts';
	import { leiteUmNachAktion } from '../../../lib/login/waechter.ts';
	import Zurueck from '../../../lib/ui/Zurueck.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// «Ansicht als …»: nur lesen, ohne «Mitmachen».
	const nurAnsehen = $derived(data.ansicht !== null);

	let laeuft = $state(false);
	let meldung = $state<string | null>(null);

	async function mitmachen() {
		if (laeuft) return;
		laeuft = true;
		meldung = null;
		const r = await machMit();
		laeuft = false;
		switch (r.art) {
			case 'ok':
				await goto(resolve('/fantasy'));
				return;
			case 'abgemeldet':
				await leiteUmNachAktion(r);
				return;
			case 'frist-abgelaufen':
				meldung = MELDUNG.saisonVorbei;
				return;
			default:
				meldung = MELDUNG.stoerung;
		}
	}
</script>

<svelte:head>
	<title>Mitmachen – TCO Fantasy</title>
</svelte:head>

<Zurueck />
<h1 data-kopftitel="Mitmachen {data.saison}">TCO Fantasy {data.saison}</h1>
<p class="leise">Das Spiel zur Interclub-Saison</p>

<section class="karte" aria-labelledby="so-gehts">
	<h2 id="so-gehts">So geht's</h2>
	<p>
		Stell jede Runde aus echten TCO-Interclub-Spielern deine Aufstellung zusammen. Ihre Resultate
		geben dir Punkte.
	</p>
	<p>
		{MAX_TEAMS} Teams, je {SPIELER_JE_TEAM} Spieler · ein Captain zählt doppelt · ändern bis zum Stichtag
	</p>
	<div class="karte-teil">
		<p><strong>Gut zu wissen:</strong></p>
		<p>Dein Name steht in der Rangliste, die alle Mitglieder sehen.</p>
		<p>Aussteigen geht während der Saison nicht.</p>
		{#if meldung}<p class="fehler" role="alert">{meldung}</p>{/if}
		{#if !nurAnsehen}
			<button type="button" class="taste-haupt taste-breit" onclick={mitmachen} disabled={laeuft}
				>Mitmachen</button
			>
		{/if}
	</div>
</section>
<p><a href={resolve('/fantasy/regeln')}>Alle Regeln lesen</a></p>
