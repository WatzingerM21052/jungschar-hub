<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';

	/*
	 * Platzhalter (Rework P4, E8): Der echte Text folgt mit dem Echtbetrieb
	 * (#39) und wird vorher juristisch geprüft. Nichts erfinden, keine
	 * Betreiberangaben.
	 */
</script>

<svelte:head><title>Datenschutz · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Datenschutz" schmal />

<InfoBox>Folgt mit dem Echtbetrieb. Die Texte werden vorher juristisch geprüft.</InfoBox>

<p class="zweck">
	Hier steht im Echtbetrieb, welche Daten der Jungschar-Hub verarbeitet, wozu er sie braucht und
	welche Rechte du hast.
</p>

<style>
	.zweck {
		margin: var(--abstand-4) 0 0;
		max-width: 640px;
		line-height: 1.55;
		color: var(--text-leise);
	}
</style>
