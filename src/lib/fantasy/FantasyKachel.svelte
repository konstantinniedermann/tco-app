<script lang="ts">
	// Kachel *TCO Fantasy* mit Ball auf Startseite («Jetzt aktuell») und Interclub-Seite: führt zur
	// Aufstellung (`gesamt`: zur Endrangliste, im Profil). `text` ist die leise Zeile darunter.
	import { resolve } from '$app/paths';
	import Ball from './Ball.svelte';

	let {
		text,
		titel = 'TCO Fantasy',
		ziel = 'aufstellung'
	}: { text: string; titel?: string; ziel?: 'aufstellung' | 'gesamt' } = $props();
</script>

{#snippet inhalt()}
	<span class="kachel-mit-ball">
		<Ball />
		<span>
			<strong>{titel}</strong><br />
			<span class="leise">{text}</span>
		</span>
	</span>
	<span class="kachel-pfeil" aria-hidden="true">›</span>
{/snippet}

{#if ziel === 'gesamt'}
	<a class="karte kachel" href="{resolve('/fantasy/rangliste')}?wahl=gesamt">{@render inhalt()}</a>
{:else}
	<a class="karte kachel" href={resolve('/fantasy')}>{@render inhalt()}</a>
{/if}
