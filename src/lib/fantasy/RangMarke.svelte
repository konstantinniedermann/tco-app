<!-- Rang-Marke (Leitbild, Rahmen «Fantasy», Bausteine im Rahmen): Rang 1 bis 3 der Rangliste als
Kreis, ab Rang 4 die Zahl mit Punkt. Gleicher Rang, gleiche Zahl. -->
<script lang="ts">
	let { rang }: { rang: number } = $props();
</script>

{#if rang <= 3}<span class="rang-marke" class:rang-marke-1={rang === 1}>{rang}</span
	>{:else}{rang}.{/if}
