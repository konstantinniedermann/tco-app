<svelte:head>
	<title>Regeln – TCO Fantasy</title>
</svelte:head>

<h1>Regeln</h1>
<p class="leise">TCO Fantasy in Worten</p>

<details class="karte klappe regel" open>
	<summary class="klappe-titel">Was ist TCO Fantasy</summary>
	<p>
		Du stellst aus den Interclub-Teams des TCO deine eigene Auswahl zusammen. Deine Spieler sammeln
		mit ihren echten Resultaten Punkte, und wer am Ende der Saison am meisten hat, gewinnt.
	</p>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Aufstellen</summary>
	<ul class="regel-liste">
		<li>Je Runde <strong>6 Teams</strong>, die spielen; spielen weniger, alle.</li>
		<li>Je Team <strong>2 Spieler</strong>: Prio 1 und Prio 2.</li>
		<li>
			Ein Team ist <strong>Captain</strong>
			<span class="captain"
				><span aria-hidden="true">C</span><span class="vorlesen">Captain</span></span
			>: zählt doppelt.
		</li>
		<li>
			Ändern bis <strong>24 Uhr am Tag vor dem ersten Spiel</strong> der Runde (Runde ab Samstag: Freitag
			24 Uhr).
		</li>
		<li>
			Nichts eingetragen: Es gilt die Aufstellung der Vorrunde, auch mit Teams, die jetzt spielfrei
			sind.
		</li>
		<li>Für deine erste Runde brauchst du eine eigene.</li>
	</ul>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Wer zählt</summary>
	<table class="regel-tabelle">
		<thead>
			<tr><th scope="col">Wenn …</th><th scope="col">zählt</th></tr>
		</thead>
		<tbody>
			<tr><td>Prio 1 spielt Einzel und Doppel</td><td>Prio 1</td></tr>
			<tr><td>Prio 1 spielt nur Einzel oder nur Doppel</td><td>andere Art: Prio 2</td></tr>
			<tr><td>Prio 1 spielt nicht</td><td>Prio 2</td></tr>
			<tr><td>Keiner der beiden spielt</td><td>0</td></tr>
			<tr><td>Team spielt nicht (spielfrei)</td><td>0</td></tr>
		</tbody>
	</table>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">So gibt es Punkte</summary>
	<p>Je Partie, für deinen Spieler:</p>
	<table class="regel-tabelle">
		<thead>
			<tr><th scope="col">Was</th><th scope="col">Punkte</th></tr>
		</thead>
		<tbody>
			<tr><td>Sieg</td><td>10</td></tr>
			<tr><td>Gewonnener Satz</td><td>3</td></tr>
			<tr><td>Gewonnenes Game</td><td>1</td></tr>
			<tr><td>Match-Tiebreak gewonnen</td><td>3, ohne Games</td></tr>
			<tr><td>Sieg ohne Spiel (w.o.)</td><td>5</td></tr>
		</tbody>
	</table>
	<h2>Aufgabe</h2>
	<table class="regel-tabelle">
		<thead>
			<tr><th scope="col">Wer gibt auf</th><th scope="col">zählt</th></tr>
		</thead>
		<tbody>
			<tr><td>Gegner</td><td>Games + 2 Sätze + Sieg</td></tr>
			<tr><td>Dein Spieler</td><td>Games + gewonnene Sätze</td></tr>
		</tbody>
	</table>
	<h2>Faktoren</h2>
	<table class="regel-tabelle">
		<thead>
			<tr><th scope="col">Was</th><th scope="col">Faktor</th></tr>
		</thead>
		<tbody>
			<tr><td>Gegner 1 Stufe stärker (Einzel)</td><td>× 1.15</td></tr>
			<tr><td>Gegner 1 Stufe schwächer (Einzel)</td><td>× 0.85</td></tr>
			<tr><td>Doppel: je Stufe beider zusammen</td><td>± 0.075</td></tr>
			<tr><td>Grenzen</td><td>0.4 bis 2.0</td></tr>
			<tr><td>Doppel</td><td>halb</td></tr>
			<tr><td>Captain</td><td>doppelt</td></tr>
		</tbody>
	</table>
	<p class="leise">Stufen: R9 = 1 … R1 = 9, N4 = 10 … N1 = 13. Ohne Klassierung: × 1.</p>
	<div class="regel-beispiel">
		<p><strong>Beispiel</strong> R6 gewinnt 6:2 6:3 gegen R7</p>
		<p>12 Games · 2 Sätze · Sieg = 28</p>
		<p>Gegner schwächer × 0.85 = 23.8</p>
	</div>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Rangliste</summary>
	<ul class="regel-liste">
		<li>Alle Runden zählen zusammen.</li>
		<li>Gleich viele Punkte: vorn ist, wer mehr Captain-Punkte hat; sonst gleicher Rang.</li>
		<li>Eine Runde ist <strong>vorläufig</strong>, bis alle Spielberichte da sind.</li>
		<li>Wer mitspielt, bleibt bis Saisonende in der Rangliste.</li>
	</ul>
</details>

<details class="karte klappe regel">
	<summary class="klappe-titel">Wer sieht was</summary>
	<ul class="regel-liste">
		<li>
			Bis 31.12.: alle Mitglieder sehen die ganze Rangliste und die Aufstellungen, jede erst nach
			ihrem Stichtag.
		</li>
		<li>Ab 1.1.: nur noch die Top 10; dein Rang und deine Aufstellungen bleiben für dich.</li>
		<li>Punkte der Interclub-Spieler und Spieler der Runde sehen alle.</li>
	</ul>
</details>
