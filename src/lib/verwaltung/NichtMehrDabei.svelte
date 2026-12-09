<script lang="ts">
	import Name from '../ui/Name.svelte';
	import { amtlicherName } from '../name.ts';
	import { datumText } from './anzeige.ts';
	import { mitgliedVermerk } from './turnier-anzeige.ts';
	import type { NichtMehrDabei } from './turnier-api.ts';

	// #110: Wer in der Kategorie angemeldet war und nicht mehr dabei ist. Nachschlagbares: zu,
	// ohne Gedächtnis; lädt die Liste nicht (`null`) oder ist sie leer, fehlt der Baustein.
	let { zeilen }: { zeilen: NichtMehrDabei | null } = $props();
</script>

{#if zeilen && zeilen.length > 0}
	<details class="karte klappe">
		<summary class="klappe-titel"
			>Nicht mehr dabei <span class="leise">{zeilen.length}</span></summary
		>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="tabelle" role="region" aria-label="Nicht mehr dabei" tabindex="0">
			<table>
				<thead>
					<tr><th>Name</th><th>angemeldet am</th><th>zurückgezogen am</th></tr>
				</thead>
				<tbody>
					{#each zeilen as z (z.mitgliedId)}
						{@const vermerk = mitgliedVermerk(z.mitgliedStatus)}
						<tr>
							<td>
								<div class="zelle-dehnbar">
									<span class="zelle-kurz" title={amtlicherName(z.name, 'nachname-zuerst')}
										><Name name={z.name} form="nachname-zuerst" /></span
									>
									{#if vermerk}<span class={vermerk.klasse}>{vermerk.text}</span>{/if}
									{#if z.abgelehnt}<span class="plakette plakette-gesperrt">abgelehnt</span>{/if}
								</div>
							</td>
							<td>{datumText(z.angemeldetAm)}</td>
							<td>{datumText(z.zurueckgezogenAm)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</details>
{/if}
