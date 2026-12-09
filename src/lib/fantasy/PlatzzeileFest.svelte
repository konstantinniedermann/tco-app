<!-- Platzzeile einer Aufstellung, deren Runde noch nicht fest ist (Leitbild, Rahmen «Fantasy»,
Bausteine im Rahmen): ein Team als Kartenteil, fett das Team und der Captain; darunter die beiden
Prios. -->
<script lang="ts">
	import type { AufstellungDetail } from './api.ts';

	type Props = { platz: AufstellungDetail['plaetze'][number] };

	let { platz }: Props = $props();
</script>

<!-- Leerzeichen an {#if}-Grenzen schneidet Svelte weg, darum &nbsp; als Trenner. -->
<div class="karte-teil platz-zeile">
	<span>
		<strong>{platz.liga}</strong>{#if platz.captain}&nbsp;<span class="captain"
				><span aria-hidden="true">C</span><span class="vorlesen">Captain</span></span
			>{/if}
		<span class="platz-spieler"><span class="prio">1</span>&nbsp;{platz.prio1.name}</span>
		<span class="platz-spieler"><span class="prio">2</span>&nbsp;{platz.prio2.name}</span>
	</span>
</div>
