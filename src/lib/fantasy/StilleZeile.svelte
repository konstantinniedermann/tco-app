<script lang="ts">
	// *Stille Zeile* ganz unten auf der Interclub-Seite für alle, die nicht mitspielen: ein leiser
	// Verweis ohne «Nein, danke». `ziel`: während der Saison *Zuschauen*, danach die Endrangliste.
	import { resolve } from '$app/paths';
	import Ball from './Ball.svelte';

	let { text, ziel }: { text: string; ziel: 'zuschauen' | 'gesamt' } = $props();
</script>

{#snippet inhalt()}
	<Ball />
	<span><strong>TCO Fantasy</strong> · {text}</span>
	<span class="kachel-pfeil" aria-hidden="true">›</span>
{/snippet}

{#if ziel === 'gesamt'}
	<a class="stille-zeile" href="{resolve('/fantasy/rangliste')}?wahl=gesamt">{@render inhalt()}</a>
{:else}
	<a class="stille-zeile" href={resolve('/fantasy')}>{@render inhalt()}</a>
{/if}
