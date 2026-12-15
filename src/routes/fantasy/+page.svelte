<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Platzzeile from '../../lib/fantasy/Platzzeile.svelte';
	import Punktestand from '../../lib/fantasy/Punktestand.svelte';
	import SpielerBlatt from '../../lib/fantasy/SpielerBlatt.svelte';
	import { speichereAufstellung } from '../../lib/fantasy/api.ts';
	import {
		aendernBisText,
		plaetzeFuerAnzeige,
		punkteText,
		spieleFehlenText,
		type PlatzEntwurf
	} from '../../lib/fantasy/anzeige.ts';
	import {
		fehlt,
		geaendert,
		hinweisText,
		MELDUNG,
		startPlaetze,
		zumSpeichern
	} from '../../lib/fantasy/aufstellung.ts';
	import { MAX_TEAMS } from '../../lib/fantasy/grenzen.ts';
	import { leiteUmNachAktion } from '../../lib/login/waechter.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// «Ansicht als …»: die Aufstellung nur lesen, nichts ist bedienbar.
	const nurAnsehen = $derived(data.ansicht !== null);

	// Nach dem Speichern zeigt die Seite die Antwort des Servers, ohne neu zu laden.
	let fantasy = $derived(data.fantasy);
	const teams = $derived(fantasy.teams);
	const teamIds = $derived(teams.map((t) => t.teamId));
	const geladen = $derived(startPlaetze(fantasy.aufstellung, teamIds));
	// Die Aufstellung auf der Seite; «Übernehmen» im Blatt ändert sie, Laden setzt sie zurück.
	let plaetze = $derived<PlatzEntwurf[]>(geladen);
	const istGeaendert = $derived(geaendert(plaetze, geladen));
	const gespeichert = $derived(fantasy.aufstellung?.herkunft === 'eigene' && !istGeaendert);
	const zeilen = $derived(plaetzeFuerAnzeige(plaetze, teams, fantasy.aufstellung));
	const offen = $derived(fehlt(plaetze, teamIds));
	const zuWaehlen = $derived(Math.min(MAX_TEAMS, teams.length));
	const hinweis = $derived(
		fantasy.runde
			? hinweisText({
					runde: fantasy.runde.nummer,
					teams: teams.length,
					fehlt: offen,
					captain: plaetze.some((p) => p.captain),
					gespeichert,
					vorrunde: fantasy.aufstellung?.herkunft === 'vorrunde' ? fantasy.aufstellung.runde : null
				})
			: ''
	);

	// Die Meldung beim Speichern bleibt über das Neuladen nach `frist-abgelaufen` stehen.
	let meldung = $state<string | null>(null);
	let laeuft = $state(false);
	let blatt = $state<ReturnType<typeof SpielerBlatt>>();

	// Die eigene Vorrunde: Punkte und Rang aus der Rangliste dieser Runde (nur wer dort eine
	// Aufstellung hatte, steht darin).
	const vorrunde = $derived.by(() => {
		const n = (fantasy.runde?.nummer ?? 0) - 1;
		const runde = data.rangliste?.runden.find((r) => r.nummer === n);
		const eigene = runde?.rangliste.find((z) => z.eigene);
		if (!runde || !eigene) return null;
		return {
			nummer: n,
			eigene,
			von: runde.rangliste.length,
			vorlaeufig: runde.fertig ? null : spieleFehlenText(runde.fehlend)
		};
	});

	// Zuschauen: die letzte Runde mit erreichtem Stichtag.
	const letzte = $derived(data.rangliste?.runden.at(-1) ?? null);
	const auszeichnung = $derived(
		data.einstieg?.auszeichnung && data.einstieg.auszeichnung.runde === letzte?.nummer
			? data.einstieg.auszeichnung
			: null
	);

	// Saison vorbei: Gesamt und je Runde die eigene Aufstellung. Die Zahl der Mitspielenden kommt aus
	// dem Einstieg, weil das Gesamt nach dem Jahr der Saison nur noch die Spitze zeigt.
	const fehlendGesamt = $derived(
		(data.rangliste?.runden ?? []).reduce((s, r) => s + (r.fertig ? 0 : r.fehlend), 0)
	);
	const eigeneRunden = $derived(
		(data.rangliste?.runden ?? [])
			.filter((r) => !data.rangliste?.voll || r.rangliste.some((z) => z.eigene))
			.map((r) => r.nummer)
	);

	// Titel in der Kopfleiste (UI-Leitbild, Rahmen «Fantasy»): was die Seite zeigt, nicht der Reiter.
	const kopftitel = $derived(
		!fantasy.runde
			? `Saison ${fantasy.saison} · vorbei`
			: !fantasy.dabei
				? `Runde ${fantasy.runde.nummer} · du spielst nicht mit`
				: `Runde ${fantasy.runde.nummer} · bis ${aendernBisText(fantasy.runde.stichtag)}`
	);

	function oeffne(teamId: number, von: HTMLElement) {
		meldung = null;
		blatt?.oeffne(teamId, von);
	}

	async function speichern() {
		if (laeuft) return;
		const wahl = zumSpeichern(plaetze, teamIds);
		if (wahl.art === 'fehlt') {
			meldung = MELDUNG.fehlt(wahl.anzahl);
			return;
		}
		if (wahl.art === 'kein-captain') {
			meldung = MELDUNG.keinCaptain;
			return;
		}
		laeuft = true;
		meldung = null;
		const runde = fantasy.runde?.nummer ?? 0;
		const r = await speichereAufstellung(wahl.plaetze);
		laeuft = false;
		switch (r.art) {
			case 'ok':
				fantasy = { ...fantasy, aufstellung: r.daten };
				return;
			case 'abgemeldet':
				await leiteUmNachAktion(r);
				return;
			case 'frist-abgelaufen':
				meldung = MELDUNG.fristAbgelaufen(runde);
				await invalidateAll();
				return;
			case 'nicht-dabei':
				await invalidateAll();
				return;
			case 'passt-nicht':
				meldung = MELDUNG.passtNicht;
				return;
			default:
				meldung = MELDUNG.stoerung;
		}
	}
</script>

<svelte:head>
	<title>Aufstellung – TCO Fantasy</title>
</svelte:head>

<h1 data-kopftitel={kopftitel}>Aufstellung</h1>

{#if !fantasy.runde}
	<!-- Saison vorbei (Spec, «Zustände ohne Entwurf») -->
	<p class="leise">Saison {fantasy.saison} vorbei</p>
	{#if fantasy.dabei && data.rangliste?.eigene}
		<section class="karte" aria-labelledby="gesamt-titel">
			<h2 id="gesamt-titel">Gesamt</h2>
			{#if meldung}<p class="fehler" role="alert">{meldung}</p>{/if}
			<Punktestand
				punkte={data.rangliste.eigene.punkte}
				rang={data.rangliste.eigene.rang}
				von={data.einstieg?.teilnehmende ?? null}
				vorlaeufig={fehlendGesamt > 0 ? spieleFehlenText(fehlendGesamt) : null}
			/>
			{#each eigeneRunden as n (n)}
				<a
					class="kachel karte-teil"
					href={resolve('/fantasy/aufstellung/[teilnahme]/[runde]', {
						teilnahme: String(data.rangliste.eigene.teilnahme),
						runde: String(n)
					})}
					><span>Deine Aufstellung in Runde {n}</span><span class="kachel-pfeil" aria-hidden="true"
						>›</span
					></a
				>
			{/each}
		</section>
	{:else}
		<section class="karte" aria-labelledby="vorbei-titel">
			<h2 id="vorbei-titel">Die Saison {fantasy.saison} ist vorbei.</h2>
			{#if meldung}<p class="fehler" role="alert">{meldung}</p>{/if}
			<a class="kachel karte-teil" href="{resolve('/fantasy/rangliste')}?wahl=gesamt"
				><span>Endrangliste</span><span class="kachel-pfeil" aria-hidden="true">›</span></a
			>
		</section>
	{/if}
{:else if !fantasy.dabei}
	<!-- Zuschauen -->
	<p class="leise">
		Runde {fantasy.runde.nummer} · Stichtag {aendernBisText(fantasy.runde.stichtag)}
	</p>
	<section class="karte" aria-labelledby="zuschauen-titel">
		<h2 id="zuschauen-titel">Du spielst nicht mit</h2>
		<p>
			Du kannst jederzeit einsteigen, solange eine Runde offen ist. Du startest in Runde {fantasy
				.runde.nummer} mit 0 Punkten.
		</p>
		{#if !nurAnsehen}
			<a class="taste-neben" href={resolve('/fantasy/mitmachen')}>Mitmachen</a>
		{/if}
	</section>
	{#if letzte}
		<section class="karte" aria-labelledby="letzte-titel">
			<div class="karte-kopf">
				<h2 id="letzte-titel">Runde {letzte.nummer}</h2>
				<span class="plakette plakette-leise">fest</span>
			</div>
			{#if data.einstieg}
				<p class="leise">{data.einstieg.teilnehmende} Mitglieder spielen mit</p>
			{/if}
			{#if letzte.rangliste[0]}
				<a class="kachel karte-teil" href={resolve('/fantasy/rangliste')}
					><span
						><strong>{letzte.rangliste[0].rang}. {letzte.rangliste[0].name}</strong> · {punkteText(
							letzte.rangliste[0].punkte
						)} Punkte</span
					><span class="kachel-pfeil" aria-hidden="true">›</span></a
				>
			{/if}
			{#if auszeichnung}
				<a class="kachel karte-teil" href={resolve('/fantasy/spieler')}
					><span>{auszeichnung.titel}: <strong>{auszeichnung.name}</strong></span><span
						class="kachel-pfeil"
						aria-hidden="true">›</span
					></a
				>
			{/if}
		</section>
	{/if}
{:else}
	<!-- Aufstellung vor dem Stichtag -->
	<p class="leise">
		Runde {fantasy.runde.nummer} · ändern bis {aendernBisText(fantasy.runde.stichtag)}
	</p>
	<section
		class="karte"
		aria-labelledby="teams-titel"
		data-ungespeichert={istGeaendert && !nurAnsehen ? '' : undefined}
	>
		<div class="karte-kopf">
			<h2 id="teams-titel">
				{teams.length === 1 ? '1 Team spielt' : `${teams.length} Teams spielen`}
			</h2>
			{#if gespeichert}
				<span class="plakette plakette-ok">gespeichert</span>
			{:else if !nurAnsehen}
				<span class="plakette plakette-offen">{zuWaehlen - offen} von {zuWaehlen}</span>
			{/if}
		</div>
		{#if !nurAnsehen}<p class="leise">{hinweis}</p>{/if}
		{#if meldung}<p class="fehler" role="alert">{meldung}</p>{/if}
		{#each zeilen as zeile (zeile.teamId)}
			<Platzzeile
				{zeile}
				onclick={nurAnsehen ? undefined : (e) => oeffne(zeile.teamId, e.currentTarget)}
			/>
		{/each}
	</section>
	{#if !gespeichert && !nurAnsehen}
		<button type="button" class="taste-haupt taste-breit" onclick={speichern} disabled={laeuft}
			>Aufstellung speichern</button
		>
	{/if}
	{#if vorrunde}
		<section class="karte" aria-labelledby="vorrunde-titel">
			<h2 id="vorrunde-titel">Runde {vorrunde.nummer}</h2>
			<Punktestand
				punkte={vorrunde.eigene.punkte}
				rang={vorrunde.eigene.rang}
				von={vorrunde.von}
				vorlaeufig={vorrunde.vorlaeufig}
			/>
			<a
				class="kachel karte-teil"
				href={resolve('/fantasy/aufstellung/[teilnahme]/[runde]', {
					teilnahme: String(vorrunde.eigene.teilnahme),
					runde: String(vorrunde.nummer)
				})}
				><span>Deine Aufstellung in Runde {vorrunde.nummer}</span><span
					class="kachel-pfeil"
					aria-hidden="true">›</span
				></a
			>
		</section>
	{/if}
	{#if !nurAnsehen}
		<SpielerBlatt
			bind:this={blatt}
			{teams}
			{plaetze}
			runde={fantasy.runde.nummer}
			onuebernehmen={(neu) => (plaetze = neu)}
		/>
	{/if}
{/if}
