<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { termineLaden } from '#lib/echt/termine.svelte.ts';

	/* Der Kalender ist gerade nicht erreichbar: ehrlich sagen statt „Keine Termine“. */
	let laedt = $state(false);
	async function nochEinmal() {
		laedt = true;
		await termineLaden();
		laedt = false;
	}
</script>

<InfoBox art="fehlt" titel="Kalender gerade nicht erreichbar">
	Prüfe deine Internetverbindung.
	<Knopf disabled={laedt} onclick={() => void nochEinmal()}
		>{laedt ? 'Lädt …' : 'Noch einmal versuchen'}</Knopf
	>
</InfoBox>
