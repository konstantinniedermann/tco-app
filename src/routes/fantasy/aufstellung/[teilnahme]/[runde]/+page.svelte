<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import PlatzzeileFest from '../../../../../lib/fantasy/PlatzzeileFest.svelte';
	import Punktestand from '../../../../../lib/fantasy/Punktestand.svelte';
	import ResultatTabelle from '../../../../../lib/fantasy/ResultatTabelle.svelte';
	import Rundenwahl from '../../../../../lib/fantasy/Rundenwahl.svelte';
	import {
		holeFantasyAufstellung,
		type AufstellungDetail
	} from '../../../../../lib/fantasy/api.ts';
	import {
		aendernBisText,
		punkteText,
		spieleFehlenText
	} from '../../../../../lib/fantasy/anzeige.ts';
	import type { Wahl } from '../../../../../lib/fantasy/rundenwahl.ts';
	import { leiteUmNachAktion } from '../../../../../lib/login/waechter.ts';
	import Zurueck from '../../../../../lib/ui/Zurueck.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Die gezeigte Runde: zu Beginn die der Adresse (bei neuem `data` wieder von dort); die Rundenwahl
	// wechselt sie ohne Seitenwechsel.
	let angezeigt = $derived({ runde: data.runde, aufstellung: data.aufstellung });
	const runde = $derived(angezeigt.runde);
	const aufstellung = $derived(angezeigt.aufstellung);

	const rangliste = $derived(data.rangliste);
	const eigene = $derived(rangliste.eigene?.teilnahme === data.teilnahme);
	const rundeDaten = $derived(rangliste.runden.find((r) => r.nummer === runde));
	// Wer die Person ist und wo sie in der Runde steht, kommt aus der Rangliste; nach dem Jahr der
	// Saison fehlen die Runden dort, die eigene Zeile bleibt.
	const eintrag = $derived(
		rundeDaten?.rangliste.find((z) => z.teilnahme === data.teilnahme) ??
			(eigene
				? rangliste.eigene
				: (rangliste.gesamt.find((z) => z.teilnahme === data.teilnahme) ?? null))
	);
	const rang = $derived(
		rundeDaten?.rangliste.find((z) => z.teilnahme === data.teilnahme)?.rang ?? null
	);
	const fest = $derived(aufstellung?.punkte !== null && aufstellung?.punkte !== undefined);
	// Die Rundenwahl nur nach dem Stichtag, über die Runden mit Aufstellung dieser Teilnahme.
	const mitRundenwahl = $derived(fest && (aufstellung?.runden.includes(runde) ?? false));
	// Bei übernommener Aufstellung nennt der Server die Runde, aus der sie stammt.
	const uebernommenAus = $derived(aufstellung?.herkunft === 'vorrunde' ? aufstellung.runde : null);
	const vorlaeufig = $derived(
		rundeDaten && !rundeDaten.fertig ? spieleFehlenText(rundeDaten.fehlend) : null
	);
	// Die leise Zeile unter dem Titel: für die eigene Aufstellung seit wann sie fest ist, sonst Rang und
	// Punkte der Person.
	const untertitel = $derived.by(() => {
		const teile = [`Runde ${runde}`];
		if (eigene) {
			teile.push(
				!fest
					? 'noch nicht fest'
					: uebernommenAus !== null
						? `Aufstellung aus Runde ${uebernommenAus} übernommen`
						: rundeDaten
							? `fest seit ${aendernBisText(rundeDaten.stichtag)}`
							: 'fest'
			);
		} else {
			if (rang !== null) teile.push(`Rang ${rang}`);
			if (aufstellung?.punkte != null) teile.push(`${punkteText(aufstellung.punkte)} Punkte`);
		}
		return teile.join(' · ');
	});

	// Titel in der Kopfleiste (UI-Leitbild, Rahmen «Fantasy»): folgt der gezeigten Runde.
	const kopftitel = $derived(
		!aufstellung
			? `Runde ${runde}`
			: eigene
				? `${fest ? 'Resultate' : 'Aufstellung'} Runde ${runde}`
				: `${eintrag?.name ?? 'Aufstellung'} · Runde ${runde}`
	);

	// Wechselt die gezeigte Runde: lädt ihre Aufstellung und ersetzt die Adresse, ohne Eintrag im
	// Verlauf und ohne Seitenwechsel (der würde die Seite nach oben rollen). Die Runde steht auch im
	// Zustand des Verlaufs: Vor und Zurück im Browser zeigen die Seite der ersten Adresse, mit diesem
	// Zustand; die Seite lädt dann die Runde nach. Eine ältere Antwort, die nach einer neueren
	// eintrifft, zählt nicht; ohne Aufstellung bleibt die Runde.
	let anfrage = 0;
	// Neues `data` oder eine andere Seite: Eine Antwort, die noch unterwegs ist, zählt nicht mehr
	// (sie ersetzte sonst die Adresse der Seite, die jetzt steht).
	$effect(() => {
		void data;
		return () => {
			anfrage++;
		};
	});
	$effect(() => {
		const gemerkt = page.state.aufstellungRunde;
		untrack(() => {
			if (gemerkt !== undefined && gemerkt !== runde) void zeige(gemerkt, false);
		});
	});

	// Die Antwort, die `vorbereiten` für die Rundenwahl schon geholt hat: Die Wischfläche gleitet
	// erst, wenn die neue Runde da ist, und `zeige` fragt nicht noch einmal.
	let vorrat: {
		nummer: number;
		antwort: Awaited<ReturnType<typeof holeFantasyAufstellung>>;
	} | null = null;

	async function vorbereiten(wahl: Wahl): Promise<'gleiten' | 'sofort' | 'nichts'> {
		if (wahl.art !== 'runde') return 'nichts';
		const diese = anfrage;
		const antwort = await holeFantasyAufstellung(data.teilnahme, wahl.nummer);
		if (diese !== anfrage) return 'nichts';
		vorrat = { nummer: wahl.nummer, antwort };
		return antwort.art === 'ok' ? 'gleiten' : 'sofort';
	}

	async function zeige(nummer: number, mitAdresse: boolean) {
		const teilnahme = data.teilnahme;
		const diese = ++anfrage;
		const geholt = vorrat?.nummer === nummer ? vorrat.antwort : null;
		vorrat = null;
		const r = geholt ?? (await holeFantasyAufstellung(teilnahme, nummer));
		if (diese !== anfrage) return;
		if (await leiteUmNachAktion(r)) return;
		if (r.art !== 'ok') return;
		angezeigt = { runde: nummer, aufstellung: r.daten };
		if (!mitAdresse) return;
		await replaceState(
			resolve('/fantasy/aufstellung/[teilnahme]/[runde]', {
				teilnahme: String(teilnahme),
				runde: String(nummer)
			}),
			{ aufstellungRunde: nummer }
		);
	}

	const waehle = (wahl: Wahl) => (wahl.art === 'runde' ? zeige(wahl.nummer, true) : undefined);
</script>

<svelte:head>
	<title>Aufstellung Runde {runde} – TCO Fantasy</title>
</svelte:head>

{#if eigene}
	<Zurueck href={resolve('/fantasy')} text="Aufstellung" />
{:else}
	<Zurueck href={resolve('/fantasy/rangliste')} text="Rangliste" />
{/if}

{#if !aufstellung}
	<h1 data-kopftitel={kopftitel}>Aufstellung</h1>
	<p>Für diese Runde gibt es keine Aufstellung.</p>
{:else}
	<h1 data-kopftitel={kopftitel}>{eigene ? 'Aufstellung' : (eintrag?.name ?? 'Aufstellung')}</h1>
	<p class="leise">{untertitel}</p>
	{#if mitRundenwahl}
		<Rundenwahl
			runden={aufstellung.runden}
			wahl={{ art: 'runde', nummer: runde }}
			{runde}
			onwahl={waehle}
			{vorbereiten}
			mitGesamt={false}
		>
			{@render karten(aufstellung)}
		</Rundenwahl>
	{:else}
		{@render karten(aufstellung)}
	{/if}
{/if}

<!-- Punktestand (nur die eigene) und Plätze der gezeigten Runde; nach dem Stichtag auf der
     Wischfläche der Rundenwahl. -->
{#snippet karten(a: AufstellungDetail)}
	{#if eigene && a.punkte !== null}
		<section class="karte" aria-label="Punktestand">
			<Punktestand
				punkte={a.punkte}
				{rang}
				von={rundeDaten && rundeDaten.rangliste.length > 0 ? rundeDaten.rangliste.length : null}
				{vorlaeufig}
			/>
		</section>
	{/if}
	<section class="karte" aria-labelledby="plaetze-titel">
		<div class="karte-kopf">
			<h2 id="plaetze-titel">{eigene ? 'Deine Plätze' : `Aufstellung Runde ${runde}`}</h2>
			<span class="plakette plakette-leise">{fest || !eigene ? 'fest' : 'offen'}</span>
		</div>
		{#if fest}
			<ResultatTabelle plaetze={a.plaetze} {runde} {uebernommenAus} />
		{:else}
			{#each a.plaetze as platz (platz.teamId)}
				<PlatzzeileFest {platz} />
			{/each}
		{/if}
	</section>
{/snippet}
