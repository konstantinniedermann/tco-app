<!-- Rundenwahl (Leitbild, Rahmen «Fantasy», Bausteine im Rahmen): der Umschalter «Runde n · Gesamt»
mit einer Pfeiltaste auf jeder Seite und je Runde mit Punkten einem Punkt darunter. Eine Pfeiltaste,
die nichts tun kann, ist unsichtbar und nicht erreichbar, behält aber ihren Platz. Die Punkte sind
Zierde; die Runde steht im Umschalter. -->
<script lang="ts">
	import { vor, zurueck, type Wahl } from './rundenwahl.ts';

	type Props = {
		/** Die Runden mit Punkten, aufsteigend. */
		runden: number[];
		wahl: Wahl;
		/** Die Runde, die der Umschalter nennt (unter *Gesamt* die zuletzt gezeigte). */
		runde: number;
		onwahl: (w: Wahl) => void;
		/** Der zugängliche Name des Umschalters: die Seite, deren Anzeige er wählt. */
		bezeichnung?: string;
	};

	let { runden, wahl, runde, onwahl, bezeichnung = 'Rangliste' }: Props = $props();

	const zurueckWahl = $derived(zurueck(wahl, runden));
	const vorWahl = $derived(vor(wahl, runden));
	const gesamt = $derived(wahl.art === 'gesamt');
</script>

<div class="rundenwahl">
	<button
		type="button"
		class="rundenwahl-pfeil"
		aria-label="Vorherige Runde"
		data-leer={zurueckWahl ? undefined : ''}
		disabled={!zurueckWahl}
		onclick={() => zurueckWahl && onwahl(zurueckWahl)}>‹</button
	>
	<div class="umschalter" role="group" aria-label={bezeichnung}>
		<button
			type="button"
			aria-pressed={!gesamt}
			onclick={() => onwahl({ art: 'runde', nummer: runde })}>Runde {runde}</button
		>
		<button type="button" aria-pressed={gesamt} onclick={() => onwahl({ art: 'gesamt' })}
			>Gesamt</button
		>
	</div>
	<button
		type="button"
		class="rundenwahl-pfeil"
		aria-label="Nächste Runde"
		data-leer={vorWahl ? undefined : ''}
		disabled={!vorWahl}
		onclick={() => vorWahl && onwahl(vorWahl)}>›</button
	>
</div>
<div class="rundenwahl-punkte" class:rundenwahl-gesamt={gesamt} aria-hidden="true">
	{#each runden as n (n)}
		<span class:rundenwahl-aktiv={wahl.art === 'runde' && wahl.nummer === n}></span>
	{/each}
</div>
