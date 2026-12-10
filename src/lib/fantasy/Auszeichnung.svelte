<!-- Auszeichnung (Leitbild, Rahmen «Fantasy»): «Spielerin der Runde» oder «Spieler der Runde» als
Karte in einer Zeile: Ball, daneben Titel, Name und «Klassierung · Team», rechts die Punkte. -->
<script lang="ts">
	import { punkteText } from './anzeige.ts';
	import type { AuszeichnungKarte } from './spielerliste.ts';
	import Ball from './Ball.svelte';

	let { karte }: { karte: AuszeichnungKarte } = $props();
</script>

<figure class="karte auszeichnung">
	<Ball />
	<span class="auszeichnung-text">
		<span class="auszeichnung-titel">{karte.titel}</span>
		<strong class="auszeichnung-name">{karte.name}</strong>
		<span class="auszeichnung-team"
			>{[karte.klassierung, karte.liga].filter((t) => t !== '').join(' · ')}</span
		>
	</span>
	<span class="auszeichnung-punkte">{punkteText(karte.punkte)}</span>
</figure>
