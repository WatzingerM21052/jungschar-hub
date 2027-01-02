<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Mitgenommen from './Mitgenommen.svelte';
	import { aktionenLaden } from '#lib/echt/aktionen.svelte.ts';

	/* Aktionen und Anmeldungen sind gerade nicht erreichbar: ehrlich sagen statt „0 dabei“. */
	let laedt = $state(false);
	async function nochEinmal() {
		laedt = true;
		await aktionenLaden();
		laedt = false;
	}
</script>

<InfoBox art="fehlt" titel="Anmeldungen gerade nicht erreichbar">
	Prüfe deine Internetverbindung.
	<Knopf disabled={laedt} onclick={() => void nochEinmal()}
		>{laedt ? 'Lädt …' : 'Noch einmal versuchen'}</Knopf
	>
</InfoBox>
<Mitgenommen />
