<script lang="ts">
	import { MAX_TEAMS } from '../../../lib/fantasy/grenzen.ts';
	import { abschnittOben } from '../../../lib/fantasy/regeln.ts';

	// Titel in der Kopfleiste (UI-Leitbild, Rahmen «Fantasy»): der Abschnitt, der oben an der
	// Kopfleiste steht. Nachgeführt beim Scrollen und wenn sich die Höhe der Seite ändert (weiches
	// Auf- und Zuklappen verschiebt die Abschnitte, ohne dass gescrollt wird).
	let abschnitt = $state('Was ist TCO Fantasy');

	function folgtAbschnitt(ueberschrift: HTMLElement) {
		const rollbereich = ueberschrift.closest('.rollbereich');
		if (!rollbereich) return;
		let bild = 0;
		const pruefe = () => {
			if (bild) return;
			bild = requestAnimationFrame(() => {
				bild = 0;
				const bloecke = [...rollbereich.querySelectorAll<HTMLDetailsElement>('details.regel')];
				const i = abschnittOben(
					bloecke.map((b) => b.getBoundingClientRect().top),
					rollbereich.getBoundingClientRect().top
				);
				const titel = i === null ? null : bloecke[i].querySelector('summary')?.textContent;
				if (titel) abschnitt = titel.trim();
			});
		};
		const groesse = new ResizeObserver(pruefe);
		if (ueberschrift.parentElement) groesse.observe(ueberschrift.parentElement);
		rollbereich.addEventListener('scroll', pruefe, { passive: true });
		pruefe();
		return () => {
			groesse.disconnect();
			rollbereich.removeEventListener('scroll', pruefe);
			cancelAnimationFrame(bild);
		};
	}
</script>

<svelte:head>
	<title>Regeln – TCO Fantasy</title>
</svelte:head>

<h1 data-kopftitel={abschnitt} {@attach folgtAbschnitt}>Regeln</h1>
<p class="leise">So funktioniert TCO Fantasy</p>

<details class="karte klappe regel" open>
	<summary class="klappe-titel">Was ist TCO Fantasy</summary>
	<p>
		TCO Fantasy ist ein Spiel zur Interclub-Saison des TCO. Du stellst für jede Runde deine eigene
		Aufstellung aus Spielerinnen und Spielern der TCO-Teams zusammen. Für ihre echten Resultate im
		Interclub bekommst du Punkte.
	</p>
	<p>
		Die Punkte aller Runden zählen zusammen. Wer am Ende der Saison am meisten Punkte hat, gewinnt.
	</p>
	<p>
		Mitmachen kann jedes Mitglied mit Login. Du kannst jederzeit einsteigen, solange eine Runde
		offen ist; du beginnst dann in dieser Runde mit 0 Punkten.
	</p>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Aufstellen</summary>
	<p>
		Du stellst für jede Interclub-Runde eine Aufstellung aus {MAX_TEAMS} Interclub-Spielern des TCO zusammen,
		die in dieser Runde für dich spielen. Die {MAX_TEAMS} Spieler müssen aus {MAX_TEAMS} verschiedenen
		Teams kommen. Für jeden Spieler wählst du einen Ersatz aus demselben Team, falls dein gewählter Spieler
		nicht Einzel und Doppel spielt.
	</p>
	<p>
		In der App heisst dein gewählter Spieler <strong>Prio 1</strong> und sein Ersatz
		<strong>Prio 2</strong>. Wann der Ersatz zählt, steht unter «Wofür es Punkte gibt und wie
		viele». Spielen in einer Runde weniger als {MAX_TEAMS} Teams, nimmst du alle Teams auf, die spielen.
	</p>
	<p>
		Ein Team deiner Aufstellung machst du zum <strong>Captain</strong>, erkennbar am
		<span class="captain"
			><span aria-hidden="true">C</span><span class="vorlesen">Captain</span></span
		>. Seine Punkte zählen doppelt.
	</p>
	<p>
		Ändern kannst du deine Aufstellung bis zum <strong>Stichtag</strong>: bis 24 Uhr am Tag vor dem
		ersten Spiel der Runde. Beginnt die Runde am Samstag, ist das Freitag um 24 Uhr. Danach ist die
		Aufstellung fest.
	</p>
	<p>
		Speicherst du für eine Runde keine neue Aufstellung, gilt deine Aufstellung aus der Runde davor.
		Das gilt auch, wenn darin Teams stehen, die in der neuen Runde spielfrei sind; diese Teams
		bringen dann keine Punkte. Für deine erste Runde musst du selbst eine Aufstellung speichern,
		weil es noch keine frühere gibt.
	</p>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Wofür es Punkte gibt und wie viele</summary>
	<p>
		Punkte gibt es für jedes Einzel und jedes Doppel, das deine Spieler in der Runde für ihr Team
		spielen. Gerechnet wird mit den echten Resultaten aus den Spielberichten von Swiss Tennis.
	</p>

	<h2>Welcher Spieler zählt</h2>
	<p>
		Für jedes Team deiner Aufstellung zählt im Einzel und im Doppel jeweils nur ein Spieler. Für das
		Einzel und das Doppel wird das getrennt entschieden:
	</p>
	<table class="regel-tabelle regel-tabelle-worte">
		<thead>
			<tr><th scope="col">Wenn …</th><th scope="col">dann zählt</th></tr>
		</thead>
		<tbody>
			<tr><td>Prio 1 spielt Einzel und Doppel</td><td>Prio 1 im Einzel und im Doppel</td></tr>
			<tr><td>Prio 1 spielt nur das Einzel</td><td>Einzel von Prio 1, Doppel von Prio 2</td></tr>
			<tr><td>Prio 1 spielt nur das Doppel</td><td>Einzel von Prio 2, Doppel von Prio 1</td></tr>
			<tr><td>Prio 1 spielt nicht</td><td>Prio 2 im Einzel und im Doppel</td></tr>
			<tr><td>Keiner der beiden spielt</td><td>nichts, das Team bringt 0 Punkte</td></tr>
			<tr
				><td>Das Team ist in dieser Runde spielfrei</td><td>nichts, das Team bringt 0 Punkte</td
				></tr
			>
		</tbody>
	</table>
	<p>
		Spielt auch Prio 2 die fehlende Partie nicht, gibt es dafür keine Punkte. Spielen Prio 1 und
		Prio 2 zusammen im selben Doppel, zählt dieses Doppel einmal.
	</p>

	<h2>Dafür gibt es Punkte</h2>
	<p>Für jede Partie, die zählt, bekommt dein Spieler diese Grundpunkte:</p>
	<table class="regel-tabelle">
		<thead>
			<tr><th scope="col">Was</th><th scope="col">Punkte</th></tr>
		</thead>
		<tbody>
			<tr><td>Sieg</td><td>10</td></tr>
			<tr><td>Jeder gewonnene Satz</td><td>3</td></tr>
			<tr><td>Jedes gewonnene Game</td><td>1</td></tr>
			<tr><td>Gewonnener Match-Tiebreak</td><td>3, ohne Games</td></tr>
			<tr><td>Sieg ohne Spiel (w.o.)</td><td>5</td></tr>
		</tbody>
	</table>
	<p>
		Verlorene Games kosten nichts, unter 0 fällt niemand. Der Match-Tiebreak ist der kurze
		Entscheidungssatz bis 10, der oft statt eines dritten Satzes gespielt wird; er zählt wie ein
		Satz, aber seine Punkte zählen nicht als Games. «w.o.» heisst, dass der Gegner nicht angetreten
		ist; dann gibt es 5 Punkte, aber keine Sätze und Games.
	</p>
	<p>Gibt jemand mitten in der Partie auf, gilt:</p>
	<table class="regel-tabelle regel-tabelle-worte">
		<thead>
			<tr><th scope="col">Wer gibt auf</th><th scope="col">dein Spieler bekommt</th></tr>
		</thead>
		<tbody>
			<tr><td>Der Gegner</td><td>seine Games, 2 Sätze und den Sieg</td></tr>
			<tr><td>Dein Spieler</td><td>seine Games und die Sätze, die er fertig gewonnen hat</td></tr>
		</tbody>
	</table>
	<p>
		Wird im dritten Satz aufgegeben, zählt er wie ein Match-Tiebreak, also ohne Games; nur in der
		NLA zählen seine Games.
	</p>

	<h2>Faktoren</h2>
	<p>
		Die Grundpunkte werden danach mit Faktoren multipliziert. Der wichtigste hängt von der
		Klassierung ab: Jede Klassierung ist eine Stufe. Die tiefste ist R9, darüber folgen R8 bis R1
		und dann N4 bis N1. Ist der Gegner stärker klassiert als dein Spieler, gibt es mehr Punkte, ist
		er schwächer klassiert, weniger.
	</p>
	<table class="regel-tabelle">
		<thead>
			<tr><th scope="col">Der Gegner ist …</th><th scope="col">Faktor</th></tr>
		</thead>
		<tbody>
			<tr><td>3 Stufen stärker (1.15 × 1.15 × 1.15)</td><td>× 1.52</td></tr>
			<tr><td>2 Stufen stärker (1.15 × 1.15)</td><td>× 1.32</td></tr>
			<tr><td>1 Stufe stärker</td><td>× 1.15</td></tr>
			<tr><td>gleich klassiert</td><td>× 1</td></tr>
			<tr><td>1 Stufe schwächer</td><td>× 0.85</td></tr>
			<tr><td>2 Stufen schwächer (0.85 × 0.85)</td><td>× 0.72</td></tr>
			<tr><td>3 Stufen schwächer (0.85 × 0.85 × 0.85)</td><td>× 0.61</td></tr>
		</tbody>
	</table>
	<p>
		Jede weitere Stufe multipliziert noch einmal mit 1.15 bzw. 0.85, auf zwei Stellen gerundet. Der
		Faktor liegt aber immer zwischen 0.4 und 2.0. Fehlt eine Klassierung, gilt × 1. Im Doppel zählt
		der Durchschnitt der beiden Klassierungen jedes Paars; daraus kann auch eine halbe Stufe werden
		(× 1.07 bzw. × 0.92).
	</p>
	<table class="regel-tabelle">
		<thead>
			<tr><th scope="col">Weitere Faktoren</th><th scope="col">Faktor</th></tr>
		</thead>
		<tbody>
			<tr><td>Ein Doppel zählt halb</td><td>× 0.5</td></tr>
			<tr><td>Dein Captain zählt doppelt</td><td>× 2</td></tr>
		</tbody>
	</table>

	<div class="regel-beispiel">
		<p><strong>Beispiel:</strong> Dein Spieler (R6) gewinnt sein Einzel 6:2 6:3 gegen einen R7.</p>
		<p class="regel-rechnung">12 Games + 2 Sätze + Sieg</p>
		<p class="regel-rechnung">= 12 + 6 + 10 = 28</p>
		<p>Der Gegner ist 1 Stufe schwächer:</p>
		<p class="regel-rechnung">28 × 0.85 = 23.8</p>
		<p>Ist sein Team dein Captain:</p>
		<p class="regel-rechnung">23.8 × 2 = 47.6</p>
		<p>Gegen einen R4 (2 Stufen stärker) wären es:</p>
		<p class="regel-rechnung">28 × 1.32 = 37.0</p>
	</div>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Rangliste</summary>
	<p>
		Die Rangliste gibt es für jede Runde einzeln und für die ganze Saison (Gesamt). Im Gesamt zählen
		die Punkte aller Runden zusammen.
	</p>
	<p>
		Haben zwei gleich viele Punkte, ist vorn, wer mit seinem Captain mehr Punkte geholt hat. Sind
		auch diese gleich, teilen sie sich den Rang.
	</p>
	<p>
		Eine Runde ist <strong>vorläufig</strong>, bis alle Spielberichte der Runde da sind. Bis dahin
		können sich Punkte und Ränge noch ändern.
	</p>
	<p>
		Wer mitspielt, bleibt bis zum Ende der Saison in der Rangliste. Aussteigen geht während der
		Saison nicht.
	</p>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Wer sieht was</summary>
	<p>
		Bis zum 31. Dezember sehen alle Mitglieder die ganze Rangliste und die Aufstellungen der
		anderen. Eine fremde Aufstellung ist erst nach dem Stichtag ihrer Runde zu sehen, damit niemand
		abschauen kann.
	</p>
	<p>
		Ab dem 1. Januar zeigt die Rangliste nur noch die besten 10. Deinen eigenen Rang und deine
		Aufstellungen siehst du weiterhin.
	</p>
	<p>Die Punkte der Interclub-Spieler und die Spielerin und den Spieler der Runde sehen alle.</p>
</details>
