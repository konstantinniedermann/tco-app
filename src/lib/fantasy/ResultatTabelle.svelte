<!-- Resultat-Tabelle (Leitbild, Rahmen «Fantasy»): die Plätze einer Aufstellung nach dem Stichtag
mit Einzel, Doppel und Total, je Team aufklappbar. Die Reihenfolge (nach Punkten) kommt vom Server.
-->
<script lang="ts">
	import type { AufstellungDetail } from './api.ts';
	import ResultatTeam from './ResultatTeam.svelte';

	type Props = {
		plaetze: AufstellungDetail['plaetze'];
		runde: number;
		uebernommenAus: number | null;
	};

	let { plaetze, runde, uebernommenAus }: Props = $props();
</script>

<p class="leise resultat-tipp">Tippe auf ein Team: wer gezählt hat und woher die Punkte kommen.</p>
<div class="resultat-kopf" aria-hidden="true">
	<span>Team</span><span>Einzel</span><span>Doppel</span><span>Total</span><span></span>
</div>
{#each plaetze as platz (platz.teamId)}
	<ResultatTeam {platz} {runde} {uebernommenAus} />
{/each}
