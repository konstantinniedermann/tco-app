<!--
	Spieler wählen (Leitbild, Rahmen «Fantasy», Seiten des Bereichs) im Blatt von unten: Titel das
	Team, leise wie die Prios wirken, je Spieler Name, Klassierung, ab Runde 2 der Schnitt und die
	Prio-Tasten, darunter «Captain», «Abbrechen · Übernehmen» und der Textlink «Team aus der
	Aufstellung nehmen». Das Blatt arbeitet auf einem Entwurf der ganzen Aufstellung; erst
	«Übernehmen» gibt ihn der Seite (`onuebernehmen`), gespeichert wird dort. Abbrechen, Esc und ein
	Tipp auf den Schleier schliessen ohne Änderung; der Fokus geht zur Platzzeile zurück.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import type { WaehlbaresTeam } from './api.ts';
	import { punkteText, type PlatzEntwurf } from './anzeige.ts';
	import { MELDUNG, nimmTeamRaus, setzeCaptain, waehleSpieler, zuViele } from './aufstellung.ts';
	import { MAX_TEAMS } from './grenzen.ts';

	type Props = {
		teams: WaehlbaresTeam[];
		/** Die Aufstellung auf der Seite. */
		plaetze: PlatzEntwurf[];
		/** Nummer der offenen Runde; in Runde 1 gibt es keinen Schnitt. */
		runde: number;
		onuebernehmen: (plaetze: PlatzEntwurf[]) => void;
	};

	let { teams, plaetze, runde, onuebernehmen }: Props = $props();

	let dialog = $state<HTMLDialogElement>();
	let teamId = $state<number | null>(null);
	let entwurf = $state.raw<PlatzEntwurf[]>([]);
	let fehler = $state<string | null>(null);
	let ausloeser: HTMLElement | null = null;

	const team = $derived(teams.find((t) => t.teamId === teamId) ?? null);
	const platz = $derived(entwurf.find((p) => p.teamId === teamId) ?? null);
	const teamIds = $derived(teams.map((t) => t.teamId));
	const imAufstellung = $derived(plaetze.some((p) => p.teamId === teamId));
	// Hat ein anderes Team den Captain, sagt die Auswahlfläche, wem er weggenommen würde.
	const captainBei = $derived(
		platz?.captain
			? null
			: (teams.find((t) => entwurf.some((p) => p.captain && p.teamId === t.teamId))?.liga ?? null)
	);

	/** Öffnet das Blatt für ein Team; `von` bekommt den Fokus beim Schliessen zurück. */
	export async function oeffne(id: number, von: HTMLElement) {
		teamId = id;
		entwurf = plaetze;
		fehler = null;
		ausloeser = von;
		// Erst das neue Team zeichnen, dann öffnen: Der Fokus geht so an die erste Taste dieses Teams,
		// und das Blatt beginnt oben, auch wenn es beim letzten Mal heruntergescrollt war.
		await tick();
		if (!dialog) return;
		dialog.showModal();
		dialog.scrollTop = 0;
	}

	function waehle(prio: 1 | 2, schluessel: number) {
		if (teamId === null) return;
		entwurf = waehleSpieler(entwurf, teamId, prio, schluessel);
		fehler = null;
	}

	function captain(event: Event & { currentTarget: HTMLInputElement }) {
		if (teamId === null) return;
		entwurf = setzeCaptain(entwurf, teamId, event.currentTarget.checked);
	}

	function uebernehmen() {
		if (zuViele(entwurf, teamIds)) {
			fehler = MELDUNG.zuViele(Math.min(MAX_TEAMS, teamIds.length));
			return;
		}
		onuebernehmen(entwurf);
		dialog?.close();
	}

	function nimmRaus() {
		if (teamId === null) return;
		onuebernehmen(nimmTeamRaus(plaetze, teamId));
		dialog?.close();
	}

	// Ein Klick auf den Schleier trifft den Dialog selbst, aber ausserhalb seines Rechtecks (ein
	// Klick in den Innenabstand trifft ihn auch, liegt aber innen).
	function schleier(event: MouseEvent) {
		if (!dialog || event.target !== dialog) return;
		const r = dialog.getBoundingClientRect();
		const innen =
			event.clientX >= r.left &&
			event.clientX <= r.right &&
			event.clientY >= r.top &&
			event.clientY <= r.bottom;
		if (!innen) dialog.close();
	}

	function geschlossen() {
		ausloeser?.focus();
		ausloeser = null;
	}
</script>

<!-- Esc schliesst den Dialog von selbst; der Klick auf den Schleier ist nur eine Abkürzung. -->
<dialog
	class="blatt"
	bind:this={dialog}
	aria-labelledby="blatt-titel"
	onclick={schleier}
	onclose={geschlossen}
>
	<div class="blatt-griff" aria-hidden="true"></div>
	{#if team}
		<h2 id="blatt-titel">{team.liga}</h2>
		<p class="leise">
			{runde > 1
				? 'Prio 1 spielt, Prio 2 springt ein. Daneben: Punkte bisher im Schnitt.'
				: 'Prio 1 spielt, Prio 2 springt ein.'}
		</p>
		{#each team.spieler as s (s.schluessel)}
			<div class="karte-teil prio-zeile">
				<span
					>{s.name}&nbsp;<span class="leise">{s.klassierung}</span>{#if runde > 1}<br /><span
							class="leise">Ø {s.schnitt === null ? '–' : punkteText(s.schnitt)}</span
						>{/if}</span
				>
				<button
					type="button"
					class="taste-neben prio-taste"
					aria-pressed={platz?.prio1 === s.schluessel}
					aria-label="Prio 1: {s.name}"
					onclick={() => waehle(1, s.schluessel)}>1</button
				>
				<button
					type="button"
					class="taste-neben prio-taste"
					aria-pressed={platz?.prio2 === s.schluessel}
					aria-label="Prio 2: {s.name}"
					onclick={() => waehle(2, s.schluessel)}>2</button
				>
			</div>
		{/each}
		<label class="auswahl">
			<input type="checkbox" checked={platz?.captain ?? false} onchange={captain} />
			Captain
			{#if captainBei}<span class="leise auswahl-hilfe">· statt {captainBei}</span>{/if}
		</label>
		{#if fehler}
			<p class="fehler" role="alert">{fehler}</p>
		{/if}
		<div class="leiste">
			<button type="button" class="taste-neben" onclick={() => dialog?.close()}>Abbrechen</button>
			<button type="button" class="taste-haupt" onclick={uebernehmen}>Übernehmen</button>
		</div>
		{#if imAufstellung}
			<p>
				<button type="button" class="textlink" onclick={nimmRaus}
					>Team aus der Aufstellung nehmen</button
				>
			</p>
		{/if}
	{/if}
</dialog>
