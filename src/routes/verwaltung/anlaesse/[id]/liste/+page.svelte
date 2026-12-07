<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import Name from '../../../../../lib/ui/Name.svelte';
	import { formatiereBeginn } from '../../../../../lib/anlass/zeit.ts';
	import { datumZeitText } from '../../../../../lib/verwaltung/anzeige.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const d = $derived(data.detail);
	// Der Server liefert die Antworten nach Nachname sortiert; eine Bemerkung gibt es nur bei «kommt nicht».
	const kommen = $derived(d.anmeldungen.filter((z) => z.antwort === 'kommt'));
	const kommenNicht = $derived(d.anmeldungen.filter((z) => z.antwort === 'kommt-nicht'));
	const zahlen = $derived(
		[
			`kommen: ${d.zahlen.kommen}`,
			`kommen nicht: ${d.zahlen.kommenNicht}`,
			`noch keine Antwort: ${d.zahlen.keineAntwort}`,
			...(d.mitEssen ? [`essen mit: ${d.zahlen.essen}`] : [])
		].join(' · ')
	);
	const essenText = (essen: boolean | null) => (essen === null ? 'offen' : essen ? 'ja' : 'nein');
</script>

<svelte:head>
	<title>Anmeldungen: {d.titel} – MyTCO</title>
</svelte:head>

<div class="leiste nicht-drucken">
	<a class="taste-neben" href={resolve('/verwaltung/anlaesse/[id]', { id: String(d.id) })}
		>‹ {d.titel}</a
	>
	<button type="button" class="taste-neben" onclick={() => window.print()}
		>Drucken oder als PDF speichern</button
	>
</div>
<p class="leise nicht-drucken">Die Tasten erscheinen nicht auf dem Ausdruck.</p>

<article class="druckseite">
	<div class="druckseite-kopf">
		<span class="druckseite-wappen"
			><img src={asset('wappen.svg')} alt="" width="32" height="32" /></span
		>
		<strong>MyTCO · TC Olten</strong>
	</div>
	<h1>Anmeldungen: {d.titel}</h1>
	<p>{formatiereBeginn(d.beginn)} · {d.ort}</p>
	<p>Stand {datumZeitText(data.stand)}</p>
	<p>{zahlen}</p>

	{#if d.anmeldungen.length === 0}
		<p>Noch keine Antworten.</p>
	{:else}
		<h2>Kommen ({kommen.length})</h2>
		{#if kommen.length === 0}
			<p>Niemand.</p>
		{:else}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="tabelle" role="region" aria-label="Kommen" tabindex="0">
				<table>
					<thead>
						<tr
							><th>Name</th>{#if d.mitEssen}<th>Essen</th>{/if}</tr
						>
					</thead>
					<tbody>
						{#each kommen as z, i (i)}
							<tr>
								<th scope="row"><Name name={z.name} form="nachname-zuerst" /></th>
								{#if d.mitEssen}<td>{essenText(z.essen)}</td>{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}

		<h2>Kommen nicht ({kommenNicht.length})</h2>
		{#if kommenNicht.length === 0}
			<p>Niemand.</p>
		{:else}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="tabelle" role="region" aria-label="Kommen nicht" tabindex="0">
				<table>
					<thead>
						<tr><th>Name</th><th>Bemerkung</th></tr>
					</thead>
					<tbody>
						{#each kommenNicht as z, i (i)}
							<tr>
								<th scope="row"><Name name={z.name} form="nachname-zuerst" /></th>
								<td>{z.bemerkung ?? ''}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	{/if}
</article>
