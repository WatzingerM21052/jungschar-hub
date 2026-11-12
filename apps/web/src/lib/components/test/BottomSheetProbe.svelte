<script lang="ts">
	import BottomSheet from '../BottomSheet.svelte';

	// Nur für `bottom-sheet.svelte.spec.ts`: ein Sheet mit Auslöser und Zähler.
	let { geschlossen = () => {} }: { geschlossen?: () => void } = $props();
	let offen = $state(false);
</script>

<button type="button" onclick={() => (offen = true)}>Öffnen</button>
<BottomSheet
	{offen}
	ariaLabel="Probe"
	klasse="probe-sheet"
	onschliessen={() => {
		offen = false;
		geschlossen();
	}}
>
	{#snippet kopf()}<strong>Kopf im Ziehbereich</strong>{/snippet}
	<p>Inhalt des Sheets</p>
</BottomSheet>
