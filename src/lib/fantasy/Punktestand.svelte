<!-- Punktestand (Leitbild, Rahmen «Fantasy», Bausteine im Rahmen): die Punkte einer Runde oder der
Saison gross, daneben der Rang und leise die Zahl der Mitspielenden; darunter die Plakette
«vorläufig» mit dem Grund, solange nicht alle Spiele da sind. Steht nur in Karten. -->
<script lang="ts">
	import { punkteText } from './anzeige.ts';

	type Props = {
		punkte: number;
		rang: number | null;
		/** Von wie vielen; `null`: unbekannt, dann ohne «von». */
		von: number | null;
		/** Warum der Stand vorläufig ist; `null`: alle Spiele sind da. */
		vorlaeufig: string | null;
	};

	let { punkte, rang, von, vorlaeufig }: Props = $props();
</script>

<div class="punktestand">
	<span class="punktestand-zahl">{punkteText(punkte)}</span>
	{#if rang !== null}
		<span class="punktestand-rang"
			>Rang {rang}{#if von !== null}&nbsp;<span class="leise">von {von}</span>{/if}</span
		>
	{/if}
</div>
{#if vorlaeufig}
	<p class="leise punktestand-grund">
		<span class="plakette plakette-offen">vorläufig</span>
		{vorlaeufig}
	</p>
{/if}
