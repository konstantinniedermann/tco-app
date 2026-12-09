<script lang="ts">
	import { resolve } from '$app/paths';
	import { standText } from '../lib/anlass/stand.ts';
	import { formatiereBeginn } from '../lib/anlass/zeit.ts';
	import { nachrichtenOffenText } from '../lib/cm/anzeige.ts';
	import CmKachel from '../lib/cm/CmKachel.svelte';
	import { countdownKopf, einstiegStart } from '../lib/fantasy/anzeige.ts';
	import FantasyHinweis from '../lib/fantasy/FantasyHinweis.svelte';
	import FantasyKachel from '../lib/fantasy/FantasyKachel.svelte';
	import { fantasyAbgelehnt } from '../lib/fantasy/merker.ts';
	import { MELDUNG } from '../lib/login/anmelden.ts';
	import { holeSpeicher } from '../lib/login/mailanfrage.ts';
	import { hinweisErledigt, kannPasskey, richtePasskeyEin } from '../lib/login/passkey.ts';
	import { anredeName } from '../lib/name.ts';
	import PushHinweis from '../lib/push/PushHinweis.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let erledigt = $state(false);
	// In der «Ansicht als …» kein Angebot: Einrichten und «Nein, danke» speichern etwas.
	const sichtbar = $derived(
		data.passkeyHinweis && kannPasskey() && !erledigt && data.ansicht === null
	);
	let pushSichtbar = $state(false);
	let pushGeprueft = $state(false);
	// TCO Fantasy: «Nein, danke» merkt sich das Gerät je Saison; der Hinweis geht sofort weg.
	let fantasyWeg = $state(false);
	const fantasy = $derived(
		einstiegStart(
			data.fantasy,
			fantasyWeg || (data.fantasy !== null && fantasyAbgelehnt(holeSpeicher(), data.fantasy.saison))
		)
	);
	// Ein Angebot nach dem anderen (UI-04): erst Passkey, dann Push, dann TCO Fantasy. Bis feststeht,
	// ob der Push-Hinweis kommt, wartet TCO Fantasy (sonst blitzt der Countdown kurz auf).
	const fantasyHinweis = $derived(
		fantasy?.art === 'countdown' &&
			!sichtbar &&
			pushGeprueft &&
			!pushSichtbar &&
			data.ansicht === null
			? fantasy
			: null
	);
	let laeuft = $state(false);
	let fehler = $state<string | null>(null);

	async function einrichten() {
		if (laeuft) return;
		laeuft = true;
		fehler = null;
		const r = await richtePasskeyEin();
		laeuft = false;
		if (r === 'ok') erledigt = true;
		else if (r === 'vorhanden') {
			// Das Gerät hat schon einen Passkey: Hinweis ist erledigt, wie nach «Nein, danke».
			erledigt = true;
			await hinweisErledigt();
		} else if (r === 'fehler') fehler = MELDUNG.passkeyEinrichten;
	}

	async function neinDanke() {
		erledigt = true;
		await hinweisErledigt();
	}
</script>

<svelte:head>
	<title>MyTCO</title>
</svelte:head>

<h1>Hoi {anredeName({ rufname: data.rufname, vorname: data.vorname })}</h1>

{#if data.verwaltung}
	<a class="karte kachel" href={resolve('/verwaltung')}>
		<span>
			<strong>Verwaltung</strong>{#if data.nachrichtenOffen > 0}<br /><span class="leise"
					>{nachrichtenOffenText(data.nachrichtenOffen)}</span
				>{/if}
		</span>
		<span class="kachel-pfeil" aria-hidden="true">›</span>
	</a>
{/if}

{#if sichtbar}
	<div class="hinweis">
		<strong>Nächstes Mal ohne Code?</strong><br />
		Mit einem Passkey meldest du dich mit Face ID, Fingerabdruck, PIN oder Muster an. Das empfehlen wir:
		Es ist schneller und sicherer als ein Code.
		<p>
			<button
				type="button"
				class="taste-haupt"
				onclick={einrichten}
				aria-describedby={fehler ? 'passkey-fehler' : undefined}>Passkey einrichten</button
			>
			<button type="button" class="taste-neben" onclick={neinDanke}>Nein, danke</button>
		</p>
		{#if fehler}
			<p class="fehler" id="passkey-fehler" role="alert">{fehler}</p>
		{/if}
	</div>
{/if}

<!-- Ein Angebot nach dem anderen: Push erst, wenn der Passkey-Hinweis weg ist (UI-04). -->
<PushHinweis
	aktiv={!sichtbar && data.ansicht === null}
	bind:sichtbar={pushSichtbar}
	bind:geprueft={pushGeprueft}
/>

{#if fantasyHinweis && data.fantasy}
	<FantasyHinweis
		kopf={countdownKopf(fantasyHinweis.tage)}
		saison={data.fantasy.saison}
		nachKopf={`Runde 1 am ${fantasyHinweis.spieltag}`}
		onweg={() => (fantasyWeg = true)}
	/>
{/if}

{#if data.turniere.length > 0 || data.anlaesse.length > 0 || fantasy?.art === 'kachel'}
	<h2>Jetzt aktuell</h2>
	{#each data.turniere.filter((t) => t.neueAntwort) as t (t.id)}
		<a
			class="karte kachel hervor"
			href={resolve('/clubmeisterschaft/[id]/kontakt', { id: String(t.id) })}
		>
			<span>
				<strong>Neue Antwort der Turnierleitung</strong><br />
				<span class="leise">{t.name}</span>
			</span>
			<span class="kachel-pfeil" aria-hidden="true">›</span>
		</a>
	{/each}
	{#each data.turniere as t (t.id)}
		<CmKachel turnier={t} />
	{/each}
	{#if fantasy?.art === 'kachel'}
		<FantasyKachel text={fantasy.text} />
	{/if}
	{#each data.anlaesse as a (a.id)}
		<a class="karte kachel hervor" href={resolve('/anlass/[id]', { id: String(a.id) })}>
			<span>
				<strong>{a.titel}</strong><br />
				<span class="leise">{formatiereBeginn(a.beginn)}<br />{standText(a)}</span>
			</span>
			<span class="kachel-pfeil" aria-hidden="true">›</span>
		</a>
	{/each}
{/if}
