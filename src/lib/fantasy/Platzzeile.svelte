<!-- Platzzeile vor dem Stichtag (Leitbild, Rahmen «Fantasy», Bausteine im Rahmen): ein Team der
Aufstellung als Kachel mit «›», die das Blatt von unten öffnet. Fett das Team, daneben der
Captain; darunter je Prio eine Zeile mit Nummer, Name und leise der Klassierung; ohne Wahl leise
«nicht gewählt». Eine Taste, kein Link: Sie öffnet nur das Blatt, die Seite bleibt. Ohne `onclick`
(«Ansicht als …») ist die Zeile nur ein Kartenteil ohne «›». -->
<script lang="ts">
	import type { Platzzeile } from './anzeige.ts';

	type Props = {
		zeile: Platzzeile;
		onclick?: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => void;
	};

	let { zeile, onclick }: Props = $props();
	const prios = $derived([
		{ nummer: 1, spieler: zeile.prio1 },
		{ nummer: 2, spieler: zeile.prio2 }
	]);
</script>

<!-- Leerzeichen an {#if}-Grenzen schneidet Svelte weg, darum &nbsp; als Trenner. -->
{#snippet inhalt()}
	<span>
		<strong>{zeile.liga}</strong>{#if zeile.captain}&nbsp;<span class="captain"
				><span aria-hidden="true">C</span><span class="vorlesen">Captain</span></span
			>{/if}
		{#if zeile.prio1 === null && zeile.prio2 === null}
			<span class="platz-leer">nicht gewählt</span>
		{:else}
			{#each prios as p (p.nummer)}
				<span class="platz-spieler"
					><span class="prio">{p.nummer}</span>&nbsp;{#if p.spieler}{p.spieler
							.name}{#if p.spieler.klassierung}&nbsp;<span class="leise"
								>{p.spieler.klassierung}</span
							>{/if}{:else}<span class="leise">nicht gewählt</span>{/if}</span
				>
			{/each}
		{/if}
	</span>
{/snippet}

{#if onclick}
	<button type="button" class="kachel karte-teil platz-zeile" {onclick}>
		{@render inhalt()}
		<span class="kachel-pfeil" aria-hidden="true">›</span>
	</button>
{:else}
	<div class="karte-teil platz-zeile">
		{@render inhalt()}
	</div>
{/if}
