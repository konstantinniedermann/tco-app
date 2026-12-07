<script lang="ts">
	import { goto } from '$app/navigation';
	import Seitenkopf from '../../../../lib/verwaltung/Seitenkopf.svelte';
	import { resolve } from '$app/paths';
	import Name from '../../../../lib/ui/Name.svelte';
	import { formatiereBeginn, formatiereZeitpunkt } from '../../../../lib/anlass/zeit.ts';
	import Anlassformular, {
		type AnlassWerte
	} from '../../../../lib/verwaltung/Anlassformular.svelte';
	import { type AnlassFeld } from '../../../../lib/verwaltung/api.ts';
	import {
		aendereAnlass,
		ladeAnlassAdmin,
		loescheAnlass,
		type AnlassDetail
	} from '../../../../lib/verwaltung/anlass-api.ts';
	import { fehlerText } from '../../../../lib/verwaltung/anzeige.ts';
	import { ladeMitteilungen } from '../../../../lib/verwaltung/mitteilung-api.ts';
	import Mitteilungsformular from '../../../../lib/verwaltung/Mitteilungsformular.svelte';
	import Mitteilungsverlauf from '../../../../lib/verwaltung/Mitteilungsverlauf.svelte';
	import { MELDUNG } from '../../../../lib/login/anmelden.ts';
	import { leiteUm } from '../../../../lib/verwaltung/umleiten.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const nurLesen = $derived(!data.darfSchreiben.mitglieder);

	// Nach dem Speichern lädt die Seite den neuen Stand, ohne neu zu navigieren.
	let detail = $derived<AnlassDetail>(data.detail);
	let schluessel = $state(0);
	let fehler = $state<Partial<Record<AnlassFeld, string>>>({});
	let allgemein = $state<string | null>(null);
	let rueckmeldung = $state<string | null>(null);
	let laeuft = $state(false);
	let rueckfrage = $state<HTMLDialogElement>();
	// Mitteilungen (FR-42): nach dem Senden lädt die Seite den Verlauf neu.
	let mitteilungen = $derived(data.mitteilungen);

	async function verlaufNeuLaden() {
		const m = await ladeMitteilungen({ art: 'anlass', anlassId: detail.id });
		if (m.art === 'ok') mitteilungen = m.daten;
	}

	const start = $derived<AnlassWerte>({
		titel: detail.titel,
		beginn: detail.beginnLokal,
		ort: detail.ort,
		anmeldeschluss: detail.schlussLokal,
		einladung: detail.einladung,
		mitEssen: detail.mitEssen
	});

	async function speichern(werte: AnlassWerte) {
		if (laeuft) return;
		laeuft = true;
		fehler = {};
		allgemein = null;
		rueckmeldung = null;
		const a = await aendereAnlass(detail.id, werte);
		if (await leiteUm(a)) return;
		if (a.art === 'ok') {
			// Die Vorlagen der Mitteilungen nennen Titel, Beginn und Anmeldeschluss: beides neu laden.
			const [neu, m] = await Promise.all([
				ladeAnlassAdmin(detail.id),
				ladeMitteilungen({ art: 'anlass', anlassId: detail.id })
			]);
			if (neu.art === 'ok') {
				detail = neu.daten;
				schluessel++;
			}
			if (m.art === 'ok') mitteilungen = m.daten;
			rueckmeldung = 'Gespeichert';
		} else if (a.art === 'eingabe') {
			fehler = a.felder;
		} else if (a.art === 'nicht-gefunden') {
			allgemein = 'Diesen Anlass gibt es nicht mehr.';
		} else {
			allgemein = fehlerText(a);
		}
		laeuft = false;
	}

	async function loeschen() {
		if (laeuft) return;
		laeuft = true;
		const a = await loescheAnlass(detail.id);
		rueckfrage?.close();
		laeuft = false;
		if (await leiteUm(a)) return;
		if (a.art === 'ok' || a.art === 'nicht-gefunden') {
			await goto(resolve('/verwaltung/anlaesse'), { refreshAll: true });
		} else {
			allgemein = fehlerText(a);
		}
	}
</script>

<svelte:head>
	<title>{detail.titel} – MyTCO</title>
</svelte:head>

<Seitenkopf
	pfad={{
		stufen: [{ text: 'Anlässe', href: resolve('/verwaltung/anlaesse') }],
		aktuell: detail.titel
	}}
>
	<h1>{detail.titel}</h1>
</Seitenkopf>
<p class="leise">{formatiereBeginn(detail.beginn)} · {detail.ort}</p>

<div class="kennzahlen">
	<div class="kennzahl">
		<strong>{detail.zahlen.kommen}</strong><span class="leise">kommen</span>
	</div>
	<div class="kennzahl">
		<strong>{detail.zahlen.kommenNicht}</strong><span class="leise">kommen nicht</span>
	</div>
	<div class="kennzahl">
		<strong>{detail.zahlen.keineAntwort}</strong><span class="leise">noch keine Antwort</span>
	</div>
	{#if detail.mitEssen}
		<div class="kennzahl">
			<strong>{detail.zahlen.essen}</strong><span class="leise">essen mit</span>
		</div>
	{/if}
</div>

<h2>Antworten</h2>
{#if detail.anmeldungen.length === 0}
	<p>Noch keine Antworten.</p>
{:else}
	<div class="leiste">
		<a
			class="taste-neben"
			href={resolve('/verwaltung/anlaesse/[id]/liste', { id: String(detail.id) })}>Liste drucken</a
		>
	</div>
	<!-- Ohne Links in der Tabelle: der Bereich selbst ist per Tastatur scrollbar (WCAG 2.1.1). -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="tabelle" role="region" aria-label="Antworten" tabindex="0">
		<table>
			<thead>
				<tr
					><th>Name</th><th>Antwort</th>{#if detail.mitEssen}<th>Essen</th>{/if}<th>Bemerkung</th
					><th>Geändert</th></tr
				>
			</thead>
			<tbody>
				{#each detail.anmeldungen as z, i (i)}
					<tr>
						<td><Name name={z.name} form="nachname-zuerst" /></td>
						<td>
							{#if z.antwort === 'kommt'}
								<span class="plakette plakette-ok">kommt</span>
							{:else}
								<span class="plakette plakette-offen">kommt nicht</span>
							{/if}
						</td>
						{#if detail.mitEssen}
							<td>
								{#if z.antwort === 'kommt'}{z.essen === null
										? 'offen'
										: z.essen
											? 'ja'
											: 'nein'}{/if}
							</td>
						{/if}
						<td>
							{#if z.bemerkung}<span class="zelle-kurz" title={z.bemerkung}>{z.bemerkung}</span
								>{/if}
						</td>
						<td>{formatiereZeitpunkt(z.geaendertAm)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<h2>Angaben</h2>
<div class="karte">
	{#key schluessel}
		<Anlassformular
			{start}
			{fehler}
			knopf="Angaben speichern"
			nurBeiAenderung
			{rueckmeldung}
			{nurLesen}
			onspeichern={speichern}
		/>
	{/key}
	{#if allgemein}
		<p class="fehler" role="alert">{allgemein}</p>
	{/if}
</div>

<h2>Mitteilungen</h2>
{#if mitteilungen === null}
	<p class="fehler" role="alert">{MELDUNG.stoerung}</p>
{:else}
	{#if !nurLesen}
		<Mitteilungsformular
			bezug={{ art: 'anlass', anlassId: detail.id }}
			vorlagen={mitteilungen.vorlagen}
			onverlauf={verlaufNeuLaden}
		/>
	{/if}
	<Mitteilungsverlauf eintraege={mitteilungen.verlauf} />
{/if}

{#if !nurLesen}
	<button type="button" class="taste-neben" onclick={() => rueckfrage?.showModal()}
		>Anlass löschen</button
	>
{/if}

<dialog class="karte" bind:this={rueckfrage} aria-labelledby="loeschen-titel">
	<h2 id="loeschen-titel">Anlass löschen?</h2>
	<p>Alle Antworten zu diesem Anlass werden mit gelöscht.</p>
	<div class="leiste">
		<button type="button" class="taste-neben" onclick={() => rueckfrage?.close()}>Abbrechen</button>
		<button type="button" class="taste-haupt" onclick={loeschen}>Löschen</button>
	</div>
</dialog>
