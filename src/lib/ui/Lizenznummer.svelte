<script lang="ts">
	// Lizenznummer in vier Kästchen mit festen Punkten (UI-Leitbild, Baustein Lizenznummer).
	// `wert` ändert sich erst, wenn jemand tippt: Eine gespeicherte Nummer in alter Form bleibt so
	// unverändert, bis sie jemand neu eingibt.
	import { untrack } from 'svelte';
	import { LIZENZ_TEILE, setzeTeil, verteile, zerlege, zusammen } from '../lizenznummer.ts';

	let {
		id,
		bezeichnungId,
		wert = $bindable(),
		ungueltig = false,
		beschreibung,
		gesperrt = false
	}: {
		/** id des ersten Kästchens; die `<label for>` der Bezeichnung zeigt darauf */
		id: string;
		/** id der Bezeichnung, die die Gruppe benennt */
		bezeichnungId: string;
		wert: string;
		ungueltig?: boolean;
		/** id der Fehlermeldung */
		beschreibung?: string;
		/** «Später im Profil angeben» (erster Login): leer und nicht bedienbar */
		gesperrt?: boolean;
	} = $props();

	let teile = $state(untrack(() => zerlege(wert)));
	let gemeldet = untrack(() => wert);
	const felder: HTMLInputElement[] = [];

	// Setzt die Seite den Wert neu (z. B. nach dem Laden), folgen die Kästchen.
	$effect(() => {
		if (wert !== gemeldet) {
			teile = zerlege(wert);
			gemeldet = wert;
		}
	});

	function uebernimm(neu: string[], fokus?: number, stelle?: number) {
		teile = neu;
		gemeldet = zusammen(neu);
		wert = gemeldet;
		if (fokus !== undefined) springe(fokus, stelle);
	}

	/** Fokus ins Kästchen `i`, Cursor an `stelle` (sonst ans Ende). */
	function springe(i: number, stelle?: number) {
		const feld = felder[i];
		if (!feld) return;
		feld.focus();
		const s = Math.min(stelle ?? feld.value.length, feld.value.length);
		feld.setSelectionRange(s, s);
	}

	function eingabe(i: number, e: Event & { currentTarget: HTMLInputElement }) {
		const feld = e.currentTarget;
		const roh = feld.value;
		const stelle = feld.selectionStart ?? roh.length;
		const r = setzeTeil(teile, i, roh);
		const abgewiesen = r.teile.every((t, j) => t === teile[j]);
		// Das Feld zeigt sofort nur Ziffern, auch wenn sich der Inhalt nicht ändert.
		feld.value = r.teile[i];
		if (r.fokus !== i) {
			// Am Ende eines vollen Kästchens getippt: im nächsten hinter der übergelaufenen Ziffer.
			const ueber = roh.replace(/\D/g, '').length - LIZENZ_TEILE[i];
			uebernimm(r.teile, r.fokus, ueber > 0 ? ueber : undefined);
			return;
		}
		const s = abgewiesen ? stelle - (roh.length - feld.value.length) : stelle;
		const cursor = Math.max(0, Math.min(s, feld.value.length));
		feld.setSelectionRange(cursor, cursor);
		if (!abgewiesen) uebernimm(r.teile);
	}

	function taste(i: number, e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		const feld = e.currentTarget;
		const amAnfang = feld.selectionStart === 0 && feld.selectionEnd === 0;
		if (e.key === 'Backspace' && i > 0 && (teile[i] === '' || amAnfang)) {
			e.preventDefault();
			const neu = [...teile];
			neu[i - 1] = neu[i - 1].slice(0, -1);
			uebernimm(neu, i - 1);
		} else if ((e.key === '.' || e.key === ' ' || e.key === '-') && i < LIZENZ_TEILE.length - 1) {
			e.preventDefault();
			springe(i + 1);
		} else if (e.key === 'ArrowLeft' && i > 0 && amAnfang) {
			e.preventDefault();
			springe(i - 1);
		} else if (
			e.key === 'ArrowRight' &&
			i < LIZENZ_TEILE.length - 1 &&
			feld.selectionStart === feld.value.length
		) {
			e.preventDefault();
			felder[i + 1]?.focus();
			felder[i + 1]?.setSelectionRange(0, 0);
		}
	}

	function einfuegen(i: number, e: ClipboardEvent) {
		const text = e.clipboardData?.getData('text') ?? '';
		e.preventDefault();
		const r = verteile(teile, i, text);
		uebernimm(r.teile, r.fokus);
	}
</script>

<div class="lizenznummer" role="group" aria-labelledby={bezeichnungId}>
	{#each LIZENZ_TEILE as laenge, i (i)}
		<span class="lizenz-stueck">
			{#if i > 0}<span class="lizenz-punkt" aria-hidden="true">.</span>{/if}
			<input
				id={i === 0 ? id : `${id}-${i + 1}`}
				class="lizenz-teil lizenz-teil-{laenge}"
				bind:this={felder[i]}
				value={teile[i]}
				oninput={(e) => eingabe(i, e)}
				onkeydown={(e) => taste(i, e)}
				onpaste={(e) => einfuegen(i, e)}
				disabled={gesperrt}
				inputmode="numeric"
				autocomplete="off"
				aria-label="Teil {i + 1} von 4"
				aria-invalid={ungueltig ? 'true' : undefined}
				aria-describedby={beschreibung}
			/>
		</span>
	{/each}
</div>
