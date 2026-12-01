<script lang="ts">
	import NeuigkeitenListe, {
		type NeuigkeitenFilter
	} from '#lib/components/NeuigkeitenListe.svelte';

	/*
	 * Infos der Leitung (Spez. §3.5), seit Paket 3 (30.11.) dieselbe Liste wie
	 * „Neuigkeiten“, hier mit dem Filter „Infos der Leitung“ vorgewählt. Die
	 * Seite bleibt im Familienbereich (Layout): Eine GL zugleich Elternteil
	 * liest hier als Elternteil. Links mit „#<id>“ öffnen eine Info direkt.
	 */
	let filter = $state<NeuigkeitenFilter>('infos');
</script>

<svelte:head><title>Neuigkeiten · Jungschar-Hub</title></svelte:head>

<NeuigkeitenListe bind:filter />
