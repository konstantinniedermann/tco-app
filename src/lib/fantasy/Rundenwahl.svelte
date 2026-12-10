<!-- Rundenwahl (Leitbild, Rahmen «Fantasy», Bausteine im Rahmen): der Umschalter «Runde n · Gesamt»
mit einer Pfeiltaste auf jeder Seite und je Runde mit Punkten einem Punkt darunter. Eine Pfeiltaste,
die nichts tun kann, ist unsichtbar und nicht erreichbar, behält aber ihren Platz. Die Punkte sind
Zierde; die Runde steht im Umschalter (ohne *Gesamt* als Text). Darunter der Inhalt als Wischfläche
(Leitbild, «Wischen»): Ein Wisch blättert wie die Pfeile; bei jedem Wechsel bleibt der zuletzt
geöffnete oder angetippte Bereich (`data-stelle`) an derselben Höhe im Bildschirm, und die Wischfläche
gleitet in Blätterrichtung (src/lib/ui/blaettern.ts). -->
<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { blaettereMitBewegung } from '../ui/blaettern.ts';
	import { messeUmWechsel, neueScrollhoehe } from '../ui/stelle.ts';
	import { wischen } from '../ui/wischen.ts';
	import { blaetterRichtung, vor, zurueck, type Wahl } from './rundenwahl.ts';

	type Props = {
		/** Die Runden mit Punkten, aufsteigend. */
		runden: number[];
		wahl: Wahl;
		/** Die Runde, die der Umschalter nennt (unter *Gesamt* die zuletzt gezeigte). */
		runde: number;
		/**
		 * Wechselt die Anzeige; ein `Promise` hält die Stelle erst, wenn die neue Runde da ist. Wird es
		 * abgewiesen, gilt die Runde, die die Seite zeigt, und die Stelle bleibt.
		 */
		onwahl: (w: Wahl) => void | Promise<void>;
		/**
		 * Holt vor dem Wechsel, was er braucht (Aufstellung: die Runde vom Server), damit die
		 * Wischfläche erst gleitet, wenn die neue Seite da ist: `gleiten` wechselt mit Bewegung,
		 * `sofort` ohne (der Wechsel zeigt selbst, was schiefging), `nichts` wechselt nicht.
		 */
		vorbereiten?: (w: Wahl) => Promise<'gleiten' | 'sofort' | 'nichts'>;
		/** Der zugängliche Name des Umschalters: die Seite, deren Anzeige er wählt. */
		bezeichnung?: string;
		/** Mit dem Umschalter «Runde n · Gesamt»; ohne steht «Runde n» als Text. */
		mitGesamt?: boolean;
		/** Der Inhalt unter der Rundenwahl, auf der Wischfläche. */
		children: Snippet;
	};

	let {
		runden,
		wahl,
		runde,
		onwahl,
		vorbereiten,
		bezeichnung = 'Rangliste',
		mitGesamt = true,
		children
	}: Props = $props();

	const zurueckWahl = $derived(zurueck(wahl, runden));
	const vorWahl = $derived(vor(wahl, runden));
	const gesamt = $derived(wahl.art === 'gesamt');

	let rundenwahl = $state<HTMLElement>();
	let flaeche = $state<HTMLElement>();
	// Der Anker: `data-stelle` des zuletzt geöffneten oder angetippten Bereichs. Ein Bereich, der
	// beim Aufbau oder nach einem Wechsel geöffnet erscheint, meldet sich auch per `toggle`; er zählt
	// nur nach einer Eingabe auf der Wischfläche seit dem letzten Wechsel.
	let anker: string | null = null;
	let eingabe = false;

	function stelleVon(ziel: EventTarget | null): string | null {
		const el = ziel instanceof Element ? ziel.closest('[data-stelle]') : null;
		return el && flaeche?.contains(el) ? el.getAttribute('data-stelle') : null;
	}

	function beruehrt(e: Event) {
		eingabe = true;
		anker = stelleVon(e.target) ?? anker;
	}

	function umgeklappt(e: Event) {
		if (eingabe) anker = stelleVon(e.target) ?? anker;
	}

	const ankerElement = (name: string) =>
		flaeche?.querySelector(`[data-stelle="${CSS.escape(name)}"]`) ?? null;

	async function wechsle(neu: Wahl | null) {
		if (!neu) return;
		const art = vorbereiten ? await vorbereiten(neu) : 'gleiten';
		if (art === 'nichts') return;
		// Die Stelle wird im Wechsel gehalten: Das neue Bild der Bewegung zeigt sie schon.
		const richtung = art === 'gleiten' ? blaetterRichtung(wahl, neu) : null;
		await blaettereMitBewegung(richtung, () => blaettere(neu));
	}

	async function blaettere(neu: Wahl) {
		// Gemessen wird der Anker beim Beginn, auch wenn während des Ladens etwas anderes angetippt
		// wird. Danach zählt ein `toggle` erst nach einer neuen Eingabe: Bereiche, die mit der neuen
		// Runde geöffnet erscheinen, melden sich nach dem Wechsel.
		eingabe = false;
		const stelle = await messeUmWechsel(
			anker,
			(name) => ankerElement(name)?.getBoundingClientRect().top ?? null,
			async () => {
				await onwahl(neu);
				await tick();
			}
		);
		eingabe = false;
		const rollbereich = flaeche?.closest('.rollbereich');
		if (!stelle || !rollbereich || !rundenwahl) return;
		rollbereich.scrollTop = neueScrollhoehe({
			scrollTop: rollbereich.scrollTop,
			vorher: stelle.vorher,
			nachher: stelle.nachher,
			rundenwahlOben: rundenwahl.getBoundingClientRect().top,
			flaecheOben: rollbereich.getBoundingClientRect().top
		});
	}
</script>

<div class="rundenwahl" bind:this={rundenwahl}>
	<button
		type="button"
		class="rundenwahl-pfeil"
		aria-label="Vorherige Runde"
		data-leer={zurueckWahl ? undefined : ''}
		disabled={!zurueckWahl}
		onclick={() => wechsle(zurueckWahl)}>‹</button
	>
	{#if mitGesamt}
		<div class="umschalter" role="group" aria-label={bezeichnung}>
			<button
				type="button"
				aria-pressed={!gesamt}
				onclick={() => wechsle({ art: 'runde', nummer: runde })}>Runde {runde}</button
			>
			<button type="button" aria-pressed={gesamt} onclick={() => wechsle({ art: 'gesamt' })}
				>Gesamt</button
			>
		</div>
	{:else}
		<p class="rundenwahl-runde">Runde {runde}</p>
	{/if}
	<button
		type="button"
		class="rundenwahl-pfeil"
		aria-label="Nächste Runde"
		data-leer={vorWahl ? undefined : ''}
		disabled={!vorWahl}
		onclick={() => wechsle(vorWahl)}>›</button
	>
</div>
<div class="rundenwahl-punkte" class:rundenwahl-gesamt={gesamt} aria-hidden="true">
	{#each runden as n (n)}
		<span class:rundenwahl-aktiv={wahl.art === 'runde' && wahl.nummer === n}></span>
	{/each}
</div>
<div
	class="wischflaeche"
	bind:this={flaeche}
	onpointerdowncapture={beruehrt}
	onkeydowncapture={beruehrt}
	ontogglecapture={umgeklappt}
	{@attach wischen((r) => wechsle(r === 'vor' ? vorWahl : zurueckWahl))}
>
	{@render children()}
</div>
