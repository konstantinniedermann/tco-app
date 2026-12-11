<script lang="ts">
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { fantasyReiterVon, type FantasyReiter } from '../ui/navigation.ts';

	// Reiter des Bereichs (UI-Leitbild, Rahmen «Fantasy»): immer alle vier, Verhalten wie die
	// Reiter der App. Der angetippte ist sofort aktiv; nochmals antippen auf der obersten Seite
	// des Reiters scrollt nach oben, auf einer Unterseite führt der Link eine Stufe höher.
	// Die Aufstellungsseite gehört zum Reiter ihres Zurück-Links: die eigene zu *Aufstellung*, die
	// fremde zu *Rangliste*. Wessen sie ist, weiss erst ihre geladene Seite (`eigene`); beim Wechsel
	// dorthin bleibt der gerade aktive Reiter.
	const AUFSTELLUNG = '/fantasy/aufstellung/[teilnahme]/[runde]';
	const hier = $derived(fantasyReiterVon(page.route.id, page.data.eigene === true));
	const aktiv = $derived.by(() => {
		const ziel = navigating.to?.route.id ?? null;
		if (ziel === AUFSTELLUNG) return hier ?? fantasyReiterVon(ziel);
		return fantasyReiterVon(ziel) ?? hier;
	});
	const index = $derived(
		(['/fantasy', '/fantasy/rangliste', '/fantasy/spieler', '/fantasy/regeln'] as const).findIndex(
			(pfad) => pfad === aktiv
		)
	);
	const aufOberster = $derived(page.route.id === aktiv);

	function antippen(ereignis: MouseEvent, pfad: FantasyReiter) {
		if (pfad !== aktiv || !aufOberster || navigating.to) return;
		ereignis.preventDefault();
		const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// Es scrollt nur der Rollbereich des Layouts (UI-Leitbild, Baustein Rollbereich).
		document
			.querySelector('.rollbereich')
			?.scrollTo({ top: 0, behavior: ruhig ? 'auto' : 'smooth' });
	}
</script>

<nav
	class="reiter"
	aria-label="TCO Fantasy"
	data-anzahl="4"
	data-aktiv={index}
	data-sveltekit-preload-code="eager"
>
	<span class="reiter-balken" aria-hidden="true"></span>
	<a
		href={resolve('/fantasy')}
		aria-current={aktiv === '/fantasy' ? 'page' : undefined}
		onclick={(e) => antippen(e, '/fantasy')}
	>
		<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">
			<rect x="5" y="4" width="14" height="17" rx="2" />
			<path d="M9 3h6v3H9z" />
			<path d="M8.5 11h7" />
			<path d="M8.5 15h7" />
		</svg>Auf&shy;stel&shy;lung
	</a>
	<a
		href={resolve('/fantasy/rangliste')}
		aria-current={aktiv === '/fantasy/rangliste' ? 'page' : undefined}
		onclick={(e) => antippen(e, '/fantasy/rangliste')}
	>
		<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">
			<path d="M8 4h8v5a4 4 0 0 1-8 0z" />
			<path d="M8 6H5a3 3 0 0 0 3 4" />
			<path d="M16 6h3a3 3 0 0 1-3 4" />
			<path d="M12 13v4" />
			<path d="M8 20h8" />
		</svg>Rang&shy;liste
	</a>
	<a
		href={resolve('/fantasy/spieler')}
		aria-current={aktiv === '/fantasy/spieler' ? 'page' : undefined}
		onclick={(e) => antippen(e, '/fantasy/spieler')}
	>
		<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">
			<circle cx="9" cy="8" r="3.5" />
			<path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
			<path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8" />
			<path d="M18 13.8a6.5 6.5 0 0 1 3.5 6.2" />
		</svg>Spie&shy;ler
	</a>
	<a
		href={resolve('/fantasy/regeln')}
		aria-current={aktiv === '/fantasy/regeln' ? 'page' : undefined}
		onclick={(e) => antippen(e, '/fantasy/regeln')}
	>
		<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">
			<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
			<path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19" />
			<path d="M9 7.5h6" />
		</svg>Re&shy;geln
	</a>
</nav>
