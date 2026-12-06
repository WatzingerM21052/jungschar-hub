<script lang="ts">
	import NeuigkeitenListe, {
		type NeuigkeitenFilter
	} from '#lib/components/NeuigkeitenListe.svelte';

	/*
	 * Neuigkeiten im Familienbereich (Spez. §3.5): dieselbe Liste wie
	 * `/neuigkeiten`, seit 6.12. auch hier mit „Alle“ vorgewählt (eine Seite
	 * statt zwei Ansichten). Die
	 * Seite bleibt im Familienbereich (Layout): Eine GL zugleich Elternteil
	 * liest hier als Elternteil. Links mit „#<id>“ öffnen eine Info direkt.
	 */
	let filter = $state<NeuigkeitenFilter>('alle');
</script>

<svelte:head><title>Neuigkeiten · Jungschar-Hub</title></svelte:head>

<NeuigkeitenListe bind:filter />
