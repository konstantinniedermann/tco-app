<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { schliesstNurTastatur } from '../ui/tastatur.ts';
	import Ball from './Ball.svelte';

	// Kopfleiste im Rahmen «Fantasy» (UI-Leitbild): links der Weg zurück zur Startseite der App,
	// dahinter immer «TCO Fantasy» mit Ball; darunter der Titel der Seite, sobald ihr <h1> oben aus
	// dem Bild ist (`titel` und `sichtbar` aus src/lib/ui/kopftitel.ts im Wurzel-Layout). Bei grosser
	// Schrift stehen nur noch «‹», Wappen und Ball vor «Fantasy» (Regeln in `fantasy.css`).
	let { titel, sichtbar }: { titel: string; sichtbar: boolean } = $props();
</script>

<header class="kopf">
	<span class="kopf-marke">
		<a
			class="kopf-zurueck"
			href={resolve('/')}
			aria-label="Zurück zu MyTCO"
			onclick={schliesstNurTastatur}
			><span aria-hidden="true">‹</span><img
				class="kopf-wappen"
				src={asset('wappen.svg')}
				alt=""
			/><span class="kopf-zurueck-text">MyTCO</span></a
		>
		<span class="kopf-trenner" aria-hidden="true"></span>
		<span class="kopf-spiel"
			><Ball /><span class="kopf-spiel-name"><span class="kopf-spiel-tco">TCO</span> Fantasy</span
			><span class="kopf-spiel-titel" aria-hidden="true" data-sichtbar={sichtbar ? '' : undefined}
				>{titel}</span
			></span
		>
	</span>
</header>
