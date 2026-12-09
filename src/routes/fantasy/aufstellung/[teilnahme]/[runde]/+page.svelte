<script lang="ts">
	import { resolve } from '$app/paths';
	import PlatzzeileFest from '../../../../../lib/fantasy/PlatzzeileFest.svelte';
	import Punktestand from '../../../../../lib/fantasy/Punktestand.svelte';
	import ResultatTabelle from '../../../../../lib/fantasy/ResultatTabelle.svelte';
	import {
		aendernBisText,
		punkteText,
		spieleFehlenText
	} from '../../../../../lib/fantasy/anzeige.ts';
	import Zurueck from '../../../../../lib/ui/Zurueck.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const rangliste = $derived(data.rangliste);
	const aufstellung = $derived(data.aufstellung);
	const eigene = $derived(rangliste.eigene?.teilnahme === data.teilnahme);
	const rundeDaten = $derived(rangliste.runden.find((r) => r.nummer === data.runde));
	// Wer die Person ist und wo sie in der Runde steht, kommt aus der Rangliste; nach dem Jahr der
	// Saison fehlen die Runden dort, die eigene Zeile bleibt.
	const eintrag = $derived(
		rundeDaten?.rangliste.find((z) => z.teilnahme === data.teilnahme) ??
			(eigene
				? rangliste.eigene
				: (rangliste.gesamt.find((z) => z.teilnahme === data.teilnahme) ?? null))
	);
	const rang = $derived(
		rundeDaten?.rangliste.find((z) => z.teilnahme === data.teilnahme)?.rang ?? null
	);
	const fest = $derived(aufstellung?.punkte !== null && aufstellung?.punkte !== undefined);
	// Bei übernommener Aufstellung nennt der Server die Runde, aus der sie stammt.
	const uebernommenAus = $derived(aufstellung?.herkunft === 'vorrunde' ? aufstellung.runde : null);
	const vorlaeufig = $derived(
		rundeDaten && !rundeDaten.fertig ? spieleFehlenText(rundeDaten.fehlend) : null
	);
	// Die leise Zeile unter dem Titel: für die eigene Aufstellung seit wann sie fest ist, sonst Rang und
	// Punkte der Person.
	const untertitel = $derived.by(() => {
		const teile = [`Runde ${data.runde}`];
		if (eigene) {
			teile.push(
				!fest
					? 'noch nicht fest'
					: uebernommenAus !== null
						? `Aufstellung aus Runde ${uebernommenAus} übernommen`
						: rundeDaten
							? `fest seit ${aendernBisText(rundeDaten.stichtag)}`
							: 'fest'
			);
		} else {
			if (rang !== null) teile.push(`Rang ${rang}`);
			if (aufstellung?.punkte != null) teile.push(`${punkteText(aufstellung.punkte)} Punkte`);
		}
		return teile.join(' · ');
	});
</script>

<svelte:head>
	<title>Aufstellung Runde {data.runde} – TCO Fantasy</title>
</svelte:head>

{#if eigene}
	<Zurueck href={resolve('/fantasy')} text="Aufstellung" />
{:else}
	<Zurueck href={resolve('/fantasy/rangliste')} text="Rangliste" />
{/if}

{#if !aufstellung}
	<h1>Aufstellung</h1>
	<p>Für diese Runde gibt es keine Aufstellung.</p>
{:else if eigene}
	<h1>Aufstellung</h1>
	<p class="leise">{untertitel}</p>
	{#if aufstellung.punkte !== null}
		<section class="karte" aria-label="Punktestand">
			<Punktestand
				punkte={aufstellung.punkte}
				{rang}
				von={rundeDaten && rundeDaten.rangliste.length > 0 ? rundeDaten.rangliste.length : null}
				{vorlaeufig}
			/>
		</section>
	{/if}
	<section class="karte" aria-labelledby="plaetze-titel">
		<div class="karte-kopf">
			<h2 id="plaetze-titel">Deine Plätze</h2>
			<span class="plakette plakette-leise">{fest ? 'fest' : 'offen'}</span>
		</div>
		{#if fest}
			<ResultatTabelle plaetze={aufstellung.plaetze} runde={data.runde} {uebernommenAus} />
		{:else}
			{#each aufstellung.plaetze as platz (platz.teamId)}
				<PlatzzeileFest {platz} />
			{/each}
		{/if}
	</section>
{:else}
	<h1>{eintrag?.name ?? 'Aufstellung'}</h1>
	<p class="leise">{untertitel}</p>
	<section class="karte" aria-labelledby="plaetze-titel">
		<div class="karte-kopf">
			<h2 id="plaetze-titel">Aufstellung Runde {data.runde}</h2>
			<span class="plakette plakette-leise">fest</span>
		</div>
		{#if fest}
			<ResultatTabelle plaetze={aufstellung.plaetze} runde={data.runde} {uebernommenAus} />
		{:else}
			{#each aufstellung.plaetze as platz (platz.teamId)}
				<PlatzzeileFest {platz} />
			{/each}
		{/if}
	</section>
{/if}
