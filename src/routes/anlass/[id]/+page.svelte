<script lang="ts">
	import Zurueck from '../../../lib/ui/Zurueck.svelte';
	import {
		sendeAntwort,
		type AnlassAnsicht,
		type AntwortArt,
		type AntwortFeld
	} from '../../../lib/anlass/api.ts';
	import { ANTWORT_MELDUNG, MAX_BEMERKUNG } from '../../../lib/anlass/antwort.ts';
	import { formatiereBeginn } from '../../../lib/anlass/zeit.ts';
	import { leiteUmNachAktion } from '../../../lib/login/waechter.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// «Ansicht als …» ist nur ansehen (UI-Leitbild, Baustein Nur lesen): Stand ohne Formular und Tasten.
	const nurAnsehen = $derived(data.ansicht !== null);

	// Nach dem Senden zeigt die Seite die neue Antwort, ohne neu zu laden.
	let anlass = $derived<AnlassAnsicht | null>(data.anlass);
	let bearbeiten = $state(false);
	let wahl = $state<AntwortArt | null>(null);
	let bemerkung = $state('');
	// FR-57: Essen ja/nein, nur bei «Ich komme» und einem Anlass mit Essen.
	let essen = $state<boolean | null>(null);
	let laeuft = $state(false);
	let fehler = $state<{ feld: AntwortFeld | 'formular'; text: string } | null>(null);

	// FR-57: Zusage ohne Angabe zum Essen (Essen nachträglich dazugekommen): Die Seite fragt nur
	// noch nach dem Essen; «Antwort ändern» zeigt wieder das ganze Formular.
	const nurEssen = $derived(
		!bearbeiten &&
			anlass !== null &&
			anlass.mitEssen &&
			anlass.antwort === 'kommt' &&
			anlass.essen === null
	);
	const antwortWahl = $derived<AntwortArt | null>(nurEssen ? 'kommt' : wahl);
	const mitEssen = $derived(anlass !== null && anlass.mitEssen && antwortWahl === 'kommt');
	const zeigeFormular = $derived(
		!nurAnsehen &&
			anlass !== null &&
			anlass.offen &&
			(anlass.antwort === null || bearbeiten || nurEssen)
	);
	// Ungespeichert (UI-Leitbild): Die Wahl oder die Bemerkung, die mitgeschickt würde, weicht
	// von der gespeicherten Antwort ab.
	const geaendert = $derived(
		zeigeFormular &&
			(antwortWahl !== (anlass?.antwort ?? null) ||
				(antwortWahl === 'kommt-nicht' && bemerkung !== (anlass?.bemerkung ?? '')) ||
				(mitEssen && essen !== (anlass?.essen ?? null)))
	);

	function uebernimmGespeichertes() {
		if (!anlass) return;
		wahl = anlass.antwort;
		bemerkung = anlass.bemerkung ?? '';
		// FR-57: Ist das Essen noch offen, bleibt eine schon getroffene Wahl stehen.
		essen = anlass.essen ?? essen;
	}

	function aendern() {
		uebernimmGespeichertes();
		fehler = null;
		bearbeiten = true;
	}

	// FR-32: Die bisherige Antwort gilt auch nach der Änderung; erneut senden hebt «zu prüfen» auf.
	async function bestaetige() {
		if (!anlass?.antwort) return;
		uebernimmGespeichertes();
		await senden();
	}

	async function senden() {
		if (!anlass || laeuft) return;
		const antwort = antwortWahl;
		if (antwort === null) {
			fehler = { feld: 'antwort', text: ANTWORT_MELDUNG.antwort };
			return;
		}
		if (mitEssen && essen === null) {
			fehler = { feld: 'essen', text: ANTWORT_MELDUNG.essen };
			return;
		}
		laeuft = true;
		fehler = null;
		const r = await sendeAntwort(anlass.id, {
			antwort,
			bemerkung: antwort === 'kommt-nicht' ? bemerkung : null,
			essen: mitEssen ? essen : null
		});
		laeuft = false;
		switch (r.art) {
			case 'ok':
				anlass = r.daten;
				bearbeiten = false;
				return;
			case 'abgemeldet':
				await leiteUmNachAktion(r);
				return;
			case 'nicht-gefunden':
				anlass = null;
				return;
			case 'geschlossen':
				// Inzwischen abgelaufen: Die Seite zeigt den Stand ohne Formular und ohne Prüf-Hinweis.
				anlass = { ...anlass, offen: false, zuPruefen: false };
				bearbeiten = false;
				fehler = { feld: 'formular', text: 'Die Anmeldung ist geschlossen.' };
				return;
			case 'eingabe':
				// FR-57: Kam das Essen erst nach dem Laden dazu, blendet die Seite die Frage ein.
				if (r.feld === 'essen') anlass = { ...anlass, mitEssen: true };
				fehler = { feld: r.feld, text: ANTWORT_MELDUNG[r.feld] };
				return;
			default:
				fehler = {
					feld: 'formular',
					text: 'Die Antwort liess sich gerade nicht senden. Bitte versuche es später nochmals.'
				};
		}
	}
</script>

<svelte:head>
	<title>{anlass ? `${anlass.titel} – MyTCO` : 'Anlass – MyTCO'}</title>
</svelte:head>

{#if !anlass}
	<Zurueck />
	<div class="karte">
		<h1>Anlass nicht gefunden</h1>
		<p>Diesen Anlass gibt es nicht mehr.</p>
	</div>
{:else}
	<Zurueck />
	<h1>{anlass.titel}</h1>

	<section class="karte" aria-labelledby="einladung">
		<h2 id="einladung">Einladung</h2>
		<p><strong>{formatiereBeginn(anlass.beginn)}</strong><br />{anlass.ort}</p>
		{#if anlass.einladung}
			<p class="mehrzeilig">{anlass.einladung}</p>
		{/if}
		<a class="taste-neben" href={anlass.kalender} rel="external">In den Kalender</a>
	</section>

	{#if anlass.zuPruefen && !bearbeiten}
		<div class="hinweis" role="status">
			<strong>Datum oder Ort geändert, bitte prüfe deine Antwort</strong>
			<!-- Fragt die Seite nur nach dem Essen, bestätigt «Antwort senden» auch den neuen Termin. -->
			{#if anlass.offen && !nurAnsehen && !nurEssen}
				<p>
					<button type="button" class="taste-neben" onclick={bestaetige} disabled={laeuft}
						>Antwort stimmt so</button
					>
					<button type="button" class="taste-neben" onclick={aendern}>Antwort ändern</button>
				</p>
			{/if}
		</div>
	{/if}

	{#if zeigeFormular}
		<section class="karte" aria-labelledby="kommst" data-ungespeichert={geaendert ? '' : undefined}>
			{#if nurEssen}
				<h2 id="kommst">Du kommst</h2>
				<p>Neu gibt es ein Essen danach. Bitte sag noch, ob du dabei bist.</p>
			{:else}
				<h2 id="kommst">Kommst du?</h2>
				<fieldset
					class="auswahl-gruppe"
					aria-describedby={fehler?.feld === 'antwort' ? 'fehler-antwort' : undefined}
				>
					<legend class="leise">Deine Antwort</legend>
					<label class="auswahl">
						<input type="radio" name="antwort" value="kommt" bind:group={wahl} />Ich komme
					</label>
					<label class="auswahl">
						<input type="radio" name="antwort" value="kommt-nicht" bind:group={wahl} />Ich komme
						nicht
					</label>
				</fieldset>
				{#if fehler?.feld === 'antwort'}
					<p class="fehler" id="fehler-antwort" role="alert">{fehler.text}</p>
				{/if}
			{/if}
			{#if mitEssen}
				<fieldset
					class="auswahl-gruppe"
					aria-describedby={fehler?.feld === 'essen' ? 'fehler-essen' : undefined}
				>
					<legend>Essen danach?</legend>
					<label class="auswahl">
						<input type="radio" name="essen" value={true} bind:group={essen} />Ja
					</label>
					<label class="auswahl">
						<input type="radio" name="essen" value={false} bind:group={essen} />Nein
					</label>
				</fieldset>
				{#if fehler?.feld === 'essen'}
					<p class="fehler" id="fehler-essen" role="alert">{fehler.text}</p>
				{/if}
			{/if}
			{#if antwortWahl === 'kommt-nicht'}
				<div class="feld">
					<label for="bemerkung">Bemerkung (freiwillig)</label>
					<span class="feld-hilfe" id="bemerkung-hilfe"
						>Ein Grund ist nicht nötig, bitte keine Angaben zur Gesundheit. Die Bemerkung sehen nur
						du, die Mitgliederverwaltung und wer MyTCO technisch betreut.</span
					>
					<textarea
						id="bemerkung"
						rows="3"
						maxlength={MAX_BEMERKUNG}
						bind:value={bemerkung}
						aria-describedby={fehler?.feld === 'bemerkung'
							? 'bemerkung-hilfe fehler-bemerkung'
							: 'bemerkung-hilfe'}></textarea>
					{#if fehler?.feld === 'bemerkung'}
						<p class="fehler" id="fehler-bemerkung" role="alert">{fehler.text}</p>
					{/if}
				</div>
			{/if}
			<button type="button" class="taste-haupt taste-breit" onclick={senden} disabled={laeuft}
				>Antwort senden</button
			>
			{#if nurEssen}
				<button type="button" class="taste-neben" onclick={aendern}>Antwort ändern</button>
			{/if}
		</section>
	{:else if anlass.antwort}
		<section class="karte" aria-labelledby="antwort">
			<h2 id="antwort">Deine Antwort</h2>
			<p>
				{#if anlass.antwort === 'kommt'}
					<span class="plakette plakette-ok">Du kommst</span>
					{#if anlass.mitEssen && anlass.essen !== null}
						{anlass.essen ? 'mit Essen' : 'ohne Essen'}
					{/if}
				{:else}
					<span class="plakette plakette-offen">Du kommst nicht</span>
				{/if}
			</p>
			{#if anlass.bemerkung}
				<p class="mehrzeilig">{anlass.bemerkung}</p>
			{/if}
			{#if anlass.offen && !anlass.zuPruefen && !nurAnsehen}
				<button type="button" class="taste-neben" onclick={aendern}>Antwort ändern</button>
			{:else if !anlass.offen}
				<p class="leise">Die Anmeldung ist geschlossen.</p>
			{/if}
		</section>
	{:else if anlass.offen}
		<section class="karte" aria-labelledby="kommst">
			<h2 id="kommst">Kommst du?</h2>
			<p class="leise">Noch keine Antwort.</p>
		</section>
	{:else}
		<section class="karte" aria-labelledby="geschlossen">
			<h2 id="geschlossen">Anmeldung geschlossen</h2>
			<p class="leise">Für diesen Anlass kannst du dich nicht mehr an- oder abmelden.</p>
		</section>
	{/if}

	<!-- Auch ohne sichtbares Formular, z. B. nach «Antwort stimmt so». -->
	{#if fehler?.feld === 'formular'}
		<p class="fehler" role="alert">{fehler.text}</p>
	{/if}
{/if}
