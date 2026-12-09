<!-- Platzzeile nach dem Stichtag (Leitbild, Rahmen «Fantasy», Bausteine im Rahmen): ein Team der
Aufstellung als Kartenteil, fett das Team und der Captain; darunter wer das Einzel und das Doppel
gespielt hat (mit Punkten), die Plakette «Spiel fehlt» und leise, was fehlt; rechts die Punkte des
Platzes. Ohne Punkte (Runde noch nicht fest) stehen nur die beiden Prios. -->
<script lang="ts">
	import { festZeilen, punkteText } from './anzeige.ts';
	import type { AufstellungDetail } from './api.ts';

	type Props = { platz: AufstellungDetail['plaetze'][number]; runde: number };

	let { platz, runde }: Props = $props();
	const fest = $derived(platz.punkte !== null);
	const zeilen = $derived(festZeilen(platz, runde));
</script>

<!-- Leerzeichen an {#if}-Grenzen schneidet Svelte weg, darum &nbsp; als Trenner. -->
<div class="karte-teil platz-zeile">
	<span>
		<strong>{platz.liga}</strong>{#if platz.captain}&nbsp;<span class="captain"
				><span aria-hidden="true">C</span><span class="vorlesen">Captain</span></span
			>{/if}
		{#if fest}
			{#each zeilen.spiele as s (s.art)}
				<span class="platz-spieler"
					>{s.art}: {s.name}&nbsp;<span class="prio">Prio&nbsp;{s.prio}</span
					>&nbsp;·&nbsp;{punkteText(s.punkte)}</span
				>
			{/each}
			{#if platz.spielFehlt}
				<span class="platz-spieler"><span class="plakette plakette-offen">Spiel fehlt</span></span>
			{/if}
			{#each zeilen.hinweise as h (h)}
				<span class="platz-spieler leise">{h}</span>
			{/each}
		{:else}
			<span class="platz-spieler"><span class="prio">1</span>&nbsp;{platz.prio1.name}</span>
			<span class="platz-spieler"><span class="prio">2</span>&nbsp;{platz.prio2.name}</span>
		{/if}
	</span>
	{#if platz.punkte !== null}<span class="platz-punkte">{punkteText(platz.punkte)}</span>{/if}
</div>
