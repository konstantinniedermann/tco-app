<!-- Auszeichnung (Leitbild, Rahmen «Fantasy»): «Spielerin der Runde» oder «Spieler der Runde» als
Karte mit Ball, Titel, Name, Klassierung, Team und Punkten. -->
<script lang="ts">
	import { punkteText } from './anzeige.ts';
	import type { AuszeichnungKarte } from './spielerliste.ts';
	import Ball from './Ball.svelte';

	let { karte }: { karte: AuszeichnungKarte } = $props();
</script>

<figure class="karte auszeichnung">
	<Ball />
	<span class="auszeichnung-titel">{karte.titel}</span>
	<strong>{karte.name}</strong>
	<span class="leise">{karte.klassierung}</span><br />
	<span class="leise">{karte.liga}</span>
	<span class="auszeichnung-punkte">{punkteText(karte.punkte)}</span>
</figure>
