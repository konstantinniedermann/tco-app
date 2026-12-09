<script lang="ts">
	// Hinweis auf TCO Fantasy auf der Startseite (Countdown) und der Interclub-Seite («Neu»):
	// «Ansehen» führt zu Mitmachen, «Nein, danke» merkt sich das Gerät für diese Saison und blendet
	// den Hinweis sofort aus (Leitbild, «Einstieg in der offiziellen App»).
	import { resolve } from '$app/paths';
	import { holeSpeicher } from '../login/mailanfrage.ts';
	import { lehneFantasyAb } from './merker.ts';

	let {
		kopf,
		saison,
		nachKopf = '',
		onweg
	}: {
		/** Fetter Satzanfang, z. B. «Neu: TCO Fantasy.» */
		kopf: string;
		saison: number;
		/** Was nach dem Standardsatz noch folgt (Countdown: «Runde 1 am Sa 14.03.»). */
		nachKopf?: string;
		onweg: () => void;
	} = $props();

	function neinDanke() {
		lehneFantasyAb(holeSpeicher(), saison);
		onweg();
	}
</script>

<div class="hinweis">
	<strong>{kopf}</strong>
	Stell aus TCO-Spielern deine Aufstellung zusammen und sammle Punkte.{nachKopf
		? ` ${nachKopf}`
		: ''}
	<p>
		<a class="taste-neben" href={resolve('/fantasy/mitmachen')}>Ansehen</a>
		<button type="button" class="taste-neben" onclick={neinDanke}>Nein, danke</button>
	</p>
</div>
