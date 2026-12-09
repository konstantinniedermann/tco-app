<!-- Ein Team der Resultat-Tabelle (Leitbild, Rahmen «Fantasy», Resultat-Tabelle): ein
Aufklappbereich mit Team, Einzel, Doppel und Total in der Titelzeile; aufgeklappt je Art wer
gezählt hat und die Rechnung, beim Captain die Verdopplung, ohne gespielte Art der Grund (oder dass
der Spielbericht fehlt). Die Zahlen kommen vom Server; hier wird nur formatiert. -->
<script lang="ts">
	import { istKlappeOffen, merkeKlappe } from '../ui/klappe.ts';
	import type { AufstellungDetail } from './api.ts';
	import {
		captainZeile,
		faktorZeile,
		gruendeDerArt,
		nullGruende,
		partieZeile,
		punkteText,
		rechnungZeile,
		saetzeText
	} from './anzeige.ts';

	type Props = {
		platz: AufstellungDetail['plaetze'][number];
		runde: number;
		uebernommenAus: number | null;
	};

	let { platz, runde, uebernommenAus }: Props = $props();

	const schluessel = $derived(`fantasy-resultat:${platz.teamId}`);
	// Offen ist, was gemerkt ist, neu gelesen mit jedem `platz` (andere Runde): Svelte setzt `open`
	// bei jedem Neuzeichnen der Titelzeile wieder und nähme sonst den Stand vom Aufbau.
	const offen = $derived.by(() => {
		void platz;
		return istKlappeOffen(schluessel);
	});
	const ohneSpiel = $derived(platz.einzel === null && platz.doppel === null);
	const ARTEN = [
		{ art: 'einzel', wort: 'Einzel' },
		{ art: 'doppel', wort: 'Doppel' }
	] as const;
</script>

{#snippet zahl(wert: number | null, wort: string)}
	<span class={['resultat-zahl', { 'resultat-leer': wert === null }]}
		><span class="vorlesen">{wort}</span> {wert === null ? '–' : punkteText(wert)}</span
	>
{/snippet}

<!-- Leerzeichen an {#if}-Grenzen schneidet Svelte weg, darum &nbsp; als Trenner. -->
<details
	class="klappe resultat karte-teil"
	data-stelle={schluessel}
	open={offen}
	ontoggle={(e) => merkeKlappe(schluessel, e.currentTarget.open)}
>
	<summary class="klappe-titel resultat-zeile">
		<span class="resultat-team"
			>{platz.liga}{#if platz.captain}&nbsp;<span class="captain"
					><span aria-hidden="true">C</span><span class="vorlesen">Captain</span></span
				>{/if}{#if platz.spielFehlt}<br /><span class="plakette plakette-offen">Spiel fehlt</span
				>{/if}</span
		>
		{@render zahl(platz.einzelSpalte, 'Einzel')}
		{@render zahl(platz.doppelSpalte, 'Doppel')}
		<span class="resultat-zahl resultat-total"
			><span class="vorlesen">Total</span> {punkteText(platz.punkte ?? 0)}</span
		>
	</summary>
	<div class="resultat-detail">
		{#if ohneSpiel}
			{@const gruende = nullGruende(platz, runde, uebernommenAus)}
			{#if platz.spielFehlt}
				<div class="resultat-block">
					<p class="leise resultat-grund">Der Spielbericht fehlt noch.</p>
				</div>
			{:else if gruende.length > 0}
				<div class="resultat-block">
					{#each gruende as grund, j (j)}
						<p class="leise resultat-grund">{grund}</p>
					{/each}
				</div>
			{/if}
		{:else}
			{@const captain = captainZeile(platz)}
			{#each ARTEN as { art, wort } (art)}
				{@const punkte = art === 'einzel' ? platz.einzelPunkte : platz.doppelPunkte}
				{@const prio = platz[art]}
				{@const name = prio === null ? '' : prio === 1 ? platz.prio1.name : platz.prio2.name}
				{@const gruende = gruendeDerArt(platz, art, name)}
				<div class="resultat-block">
					<p class="resultat-wer">
						<span class="resultat-art">{wort}</span><span
							class={['resultat-zahl', { 'resultat-leer': punkte === null }]}
							>{punkteText(punkte ?? 0)}</span
						>
					</p>
					{#each platz.rechnung[art] as partie, i (i)}
						<p class="resultat-grund">
							{name}&nbsp;<span class="leise">{partie.klassierung}</span>&nbsp;·&nbsp;<span
								class="prio">Prio&nbsp;{prio}</span
							>
						</p>
						{#if i === 0}
							{#each gruende as grund, j (j)}<p class="leise resultat-grund">{grund}</p>{/each}
						{/if}
						{#if partie.partner}
							<p class="leise resultat-grund">
								mit {partie.partner.name}
								{partie.partner.klassierung}
							</p>
						{/if}
						<p class="leise">
							{partieZeile(art, partie)}&nbsp;·&nbsp;<span
								class="partie-saetze"
								data-ergebnis={partie.sieg ? 'sieg' : 'niederlage'}>{saetzeText(partie)}</span
							>
						</p>
						<p class="resultat-rechnung leise">{rechnungZeile(partie)}</p>
						<p class="resultat-rechnung leise">{faktorZeile(partie)}</p>
					{:else}
						{#each gruende as grund, j (j)}<p class="leise resultat-grund">{grund}</p>{/each}
					{/each}
				</div>
			{/each}
			{#if captain}<p class="resultat-captain">{captain}</p>{/if}
		{/if}
	</div>
</details>
