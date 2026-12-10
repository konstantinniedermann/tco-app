<script lang="ts">
	import { resolve } from '$app/paths';
	import RangMarke from '../../../lib/fantasy/RangMarke.svelte';
	import Rundenwahl from '../../../lib/fantasy/Rundenwahl.svelte';
	import {
		namensteile,
		punkteText,
		ranglisteHinweis,
		spieltagText
	} from '../../../lib/fantasy/anzeige.ts';
	import { startWahl, type Wahl } from '../../../lib/fantasy/rundenwahl.ts';
	import Name from '../../../lib/ui/Name.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const rangliste = $derived(data.rangliste);
	// Runden mit Punkten: nach dem Jahr der Saison sind die Ranglisten der Runden leer.
	const runden = $derived(
		rangliste.runden
			.filter((r) => r.rangliste.length > 0)
			.map((r) => r.nummer)
			.sort((a, b) => a - b)
	);
	const neueste = $derived(startWahl(runden));
	// Die Wahl beginnt bei der neuesten Runde mit Punkten, mit `?wahl=gesamt` oder ohne Runden beim
	// Gesamt; ein Tipp auf die Rundenwahl überschreibt sie bis zum nächsten Laden.
	let wahl = $derived<Wahl>(data.startGesamt || !neueste ? { art: 'gesamt' } : neueste);
	// Die Runde, die der Umschalter nennt: die gezeigte, unter Gesamt die zuletzt gezeigte.
	let gemerkt = $derived(neueste?.art === 'runde' ? neueste.nummer : 0);
	const rundeNr = $derived(wahl.art === 'runde' ? wahl.nummer : gemerkt);

	function waehle(neu: Wahl) {
		wahl = neu;
		if (neu.art === 'runde') gemerkt = neu.nummer;
	}

	const mitspielende = $derived(data.einstieg?.teilnehmende ?? null);
	const untertitel = $derived(
		mitspielende === null
			? `Saison ${rangliste.saison}`
			: `${mitspielende} Mitglieder spielen mit · Saison ${rangliste.saison}`
	);
	// Titel in der Kopfleiste (UI-Leitbild, Rahmen «Fantasy»): folgt der Rundenwahl.
	const kopftitel = $derived(
		rangliste.runden.length === 0
			? undefined
			: wahl.art === 'gesamt'
				? 'Rangliste gesamt'
				: `Rangliste Runde ${wahl.nummer}`
	);
	const ersteRunde = $derived(data.einstieg?.ersteRunde.stichtag ?? null);

	// Was die Karte zeigt: Titel, fehlende Spiele, Zeilen und wohin der Name führt.
	const karte = $derived.by(() => {
		const w = wahl;
		const neuesteRunde = Math.max(...rangliste.runden.map((r) => r.nummer));
		const nummer = w.art === 'runde' ? w.nummer : null;
		const runde = rangliste.runden.find((r) => r.nummer === nummer);
		const gezeigt = w.art === 'gesamt' ? rangliste.gesamt : (runde?.rangliste ?? []);
		// Nach dem Jahr der Saison steht die eigene Zeile unter der Spitze, auch wenn sie dort fehlt.
		const eigene = rangliste.eigene;
		const anhaengen =
			w.art === 'gesamt' && eigene && !gezeigt.some((z) => z.teilnahme === eigene.teilnahme);
		return {
			titel:
				w.art === 'runde'
					? `Runde ${w.nummer}`
					: `Gesamt nach ${rangliste.runden.length} ${rangliste.runden.length === 1 ? 'Runde' : 'Runden'}`,
			fehlend:
				w.art === 'gesamt'
					? rangliste.runden.reduce((s, r) => s + (r.fertig ? 0 : r.fehlend), 0)
					: (runde?.fehlend ?? 0),
			zeilen: anhaengen && eigene ? [...gezeigt, eigene] : gezeigt,
			// Der Link führt zur Aufstellung dieser Runde, unter Gesamt zu der der neuesten; nach dem
			// Jahr der Saison gibt es keinen.
			linkRunde: rangliste.voll ? (nummer ?? neuesteRunde) : null
		};
	});
</script>

<svelte:head>
	<title>Rangliste – TCO Fantasy</title>
</svelte:head>

<h1 data-kopftitel={kopftitel}>Rangliste</h1>
<p class="leise">{untertitel}</p>

{#if rangliste.runden.length === 0}
	<section class="karte">
		<p>
			{#if ersteRunde}
				Die Rangliste beginnt nach dem Stichtag von Runde 1 ({spieltagText(ersteRunde)}).
			{:else}
				Die Rangliste beginnt nach dem Stichtag von Runde 1.
			{/if}
		</p>
	</section>
{:else if runden.length > 0}
	<Rundenwahl {runden} {wahl} runde={rundeNr} onwahl={waehle}>
		{@render karteRangliste()}
	</Rundenwahl>
{:else}
	{@render karteRangliste()}
{/if}

<!-- Die Karte der gewählten Rangliste; ohne Runden mit Punkten (nach dem Jahr der Saison) ohne
     Rundenwahl. -->
{#snippet karteRangliste()}
	<section class="karte" aria-labelledby="rl-titel">
		<div class="karte-kopf">
			<h2 id="rl-titel">{karte.titel}</h2>
			{#if karte.fehlend > 0}<span class="plakette plakette-offen">vorläufig</span>{/if}
		</div>
		{#if karte.fehlend > 0}<p class="leise">{ranglisteHinweis(karte.fehlend)}</p>{/if}
		<!-- Ausdrückliche Rollen: Bei grosser Schrift wird die Tabelle zum Raster, und Safari vergisst
		     dann die Rollen einer Tabelle (wie auf der Interclub-Seite). -->
		<!-- svelte-ignore a11y_no_redundant_roles -->
		<table class="rangliste rangliste-spiel" role="table">
			<!-- svelte-ignore a11y_no_redundant_roles -->
			<thead role="rowgroup">
				<!-- svelte-ignore a11y_no_redundant_roles -->
				<tr class="leise" role="row">
					<th scope="col" role="columnheader">Rang</th>
					<th scope="col" role="columnheader">Name</th>
					<th scope="col" role="columnheader">Punkte</th>
				</tr>
			</thead>
			<!-- svelte-ignore a11y_no_redundant_roles -->
			<tbody role="rowgroup">
				{#each karte.zeilen as z (z.teilnahme)}
					<!-- svelte-ignore a11y_no_redundant_roles -->
					<tr class:rangliste-eigen={z.eigene} role="row">
						<td role="cell"><RangMarke rang={z.rang} /></td>
						<td role="cell">
							{#if karte.linkRunde !== null}
								<a
									href={resolve('/fantasy/aufstellung/[teilnahme]/[runde]', {
										teilnahme: String(z.teilnahme),
										runde: String(karte.linkRunde)
									})}><Name name={namensteile(z.name, z.rufname)} /></a
								>
							{:else}
								<Name name={namensteile(z.name, z.rufname)} />
							{/if}
						</td>
						<td role="cell" class="zahl-gross">{punkteText(z.punkte)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
{/snippet}
