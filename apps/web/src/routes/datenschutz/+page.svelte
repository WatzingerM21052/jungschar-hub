<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';

	/*
	 * Platzhalter (Rework P4, E8): Der echte Text folgt mit dem Echtbetrieb
	 * (#39) und wird vorher juristisch geprüft. Nichts erfinden, keine
	 * Betreiberangaben.
	 *
	 * „Wer was sieht“ (User 6.12.): Hinweise wie „die Leitung sieht, dass …“
	 * stehen gesammelt hier statt unter den Knöpfen der jeweiligen Seite.
	 */
</script>

<svelte:head><title>Datenschutz · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Datenschutz" schmal />

<InfoBox>Folgt mit dem Echtbetrieb. Die Texte werden vorher juristisch geprüft.</InfoBox>

<p class="zweck">
	Hier steht im Echtbetrieb, welche Daten der Jungschar-Hub verarbeitet, wozu er sie braucht und
	welche Rechte du hast.
</p>

<section class="wer-sieht" aria-labelledby="wer-sieht">
	<h2 id="wer-sieht">Wer was sieht</h2>
	<dl>
		<dt>„Gelesen“ bei Infos der Leitung</dt>
		<dd>
			Tippt ihr bei einer Info der Leitung auf „Gelesen“, sieht die Leitung, dass eure Familie sie
			gelesen hat. Sie sieht auch, welche Familien der Gruppe noch nicht auf „Gelesen“ getippt
			haben. Das Öffnen allein zählt nicht. Neue Aktionen und Alben haben keinen Gelesen-Stand für
			die Leitung.
		</dd>
	</dl>
</section>

<style>
	.zweck {
		margin: var(--abstand-4) 0 0;
		max-width: 640px;
		line-height: 1.55;
		color: var(--text-leise);
	}
	.wer-sieht {
		margin-top: var(--abstand-5);
		max-width: 640px;
	}
	.wer-sieht h2 {
		margin: 0 0 var(--abstand-3);
		font-size: 20px;
	}
	dl {
		margin: 0;
	}
	dt {
		font-weight: 700;
	}
	dd {
		margin: var(--abstand-1) 0 var(--abstand-4);
		line-height: 1.55;
	}
</style>
