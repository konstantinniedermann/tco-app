<script lang="ts">
	import { untrack } from 'svelte';
	import Auszeichnung from '../../../lib/fantasy/Auszeichnung.svelte';
	import Rundenwahl from '../../../lib/fantasy/Rundenwahl.svelte';
	import { punkteText } from '../../../lib/fantasy/anzeige.ts';
	import { startWahl, type Wahl } from '../../../lib/fantasy/rundenwahl.ts';
	import { istKlappeOffen, merkeKlappe, merktKlappenMit } from '../../../lib/ui/klappe.ts';
	import {
		auszeichnungenDerRunde,
		rundenMitPunkten,
		teamBloecke
	} from '../../../lib/fantasy/spielerliste.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const runden = $derived(rundenMitPunkten(data.spieler));
	const neueste = $derived(startWahl(runden));
	// Die Wahl beginnt bei der neuesten Runde mit Punkten; ein Tipp auf die Rundenwahl
	// überschreibt sie bis zum nächsten Laden.
	let wahl = $derived<Wahl>(neueste ?? { art: 'gesamt' });
	let gemerkt = $derived(neueste?.art === 'runde' ? neueste.nummer : 0);
	const rundeNr = $derived(wahl.art === 'runde' ? wahl.nummer : gemerkt);

	function waehle(neu: Wahl) {
		wahl = neu;
		if (neu.art === 'runde') gemerkt = neu.nummer;
	}

	// Titel in der Kopfleiste (UI-Leitbild, Rahmen «Fantasy»): folgt der Rundenwahl.
	const kopftitel = $derived(
		runden.length === 0
			? undefined
			: wahl.art === 'gesamt'
				? 'Punkte gesamt'
				: `Punkte Runde ${wahl.nummer}`
	);

	const karten = $derived(
		wahl.art === 'runde' ? auszeichnungenDerRunde(data.spieler, wahl.nummer) : []
	);
	const bloecke = $derived(teamBloecke(data.spieler, wahl));
	// Offen bleiben die Teams, die man offen gelassen hat (je Team, ohne Runde); beim ersten Aufbau
	// ist das erste offen. Nur einmal bestimmt: Ein Wechsel der Runde ändert den Anfang nicht.
	const anfangOffen = untrack(() =>
		merktKlappenMit('fantasy-spieler:') ? null : (bloecke[0]?.teamId ?? null)
	);
	const klappe = (teamId: number) => `fantasy-spieler:${teamId}`;
</script>

<svelte:head>
	<title>Spieler – TCO Fantasy</title>
</svelte:head>

<h1 data-kopftitel={kopftitel}>Spieler</h1>
<p class="leise">Punkte aus den echten Interclub-Resultaten</p>

{#if runden.length === 0}
	<section class="karte">
		<p>Es gibt noch keine Punkte. Sie erscheinen nach den ersten Spielen der Saison.</p>
	</section>
{:else}
	<Rundenwahl {runden} {wahl} runde={rundeNr} onwahl={waehle} bezeichnung="Spieler">
		{#if karten.length > 0}
			<div class="auszeichnungen">
				{#each karten as k (k.titel + k.name)}
					<Auszeichnung karte={k} />
				{/each}
			</div>
		{/if}
		{#each bloecke as b (b.teamId)}
			<details
				class="karte klappe"
				data-stelle={klappe(b.teamId)}
				open={istKlappeOffen(klappe(b.teamId), anfangOffen === b.teamId)}
				ontoggle={(e) => merkeKlappe(klappe(b.teamId), e.currentTarget.open)}
			>
				<summary class="klappe-titel">{b.liga}</summary>
				<!-- Ausdrückliche Rollen: Bei grosser Schrift wird die Tabelle zum Raster, und Safari vergisst
				     dann die Rollen einer Tabelle (wie auf der Rangliste). -->
				<!-- svelte-ignore a11y_no_redundant_roles -->
				<table class="rangliste" role="table">
					<!-- svelte-ignore a11y_no_redundant_roles -->
					<thead role="rowgroup">
						<!-- svelte-ignore a11y_no_redundant_roles -->
						<tr class="leise" role="row">
							<th scope="col" role="columnheader">Kl.</th>
							<th scope="col" role="columnheader">Spieler</th>
							<th scope="col" role="columnheader">Punkte</th>
						</tr>
					</thead>
					<!-- svelte-ignore a11y_no_redundant_roles -->
					<tbody role="rowgroup">
						{#each b.zeilen as z (z.schluessel)}
							<!-- svelte-ignore a11y_no_redundant_roles -->
							<tr role="row">
								<td role="cell">{z.klassierung}</td>
								<td role="cell"
									>{z.name}{#if z.punkte === null}&nbsp;<span class="leise">nicht gespielt</span
										>{/if}</td
								>
								<td role="cell" class:zahl-gross={z.punkte !== null}
									>{z.punkte === null ? '–' : punkteText(z.punkte)}</td
								>
							</tr>
						{/each}
					</tbody>
				</table>
			</details>
		{/each}
	</Rundenwahl>
{/if}
