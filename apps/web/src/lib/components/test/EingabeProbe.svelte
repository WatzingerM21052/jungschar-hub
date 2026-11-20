<script lang="ts">
	import Ablagefeld from '../Ablagefeld.svelte';
	import Stepper from '../Stepper.svelte';

	// Nur für `stepper-ablagefeld.svelte.spec.ts`: zeigt die gebundenen Werte an.
	let {
		art,
		wert: start = 2,
		vorhanden,
		fehler,
		onentfernen
	}: {
		art: 'stepper' | 'ablage';
		wert?: number;
		vorhanden?: string;
		fehler?: string;
		onentfernen?: () => void;
	} = $props();
	// svelte-ignore state_referenced_locally
	let wert = $state(start);
	let datei = $state<File | null>(null);
</script>

{#if art === 'stepper'}
	<Stepper bind:wert min={1} max={10} bezeichnung="Wie viele Minis?" />
	<output data-testid="wert">{wert}</output>
{:else}
	<Ablagefeld
		bezeichnung="Parte oder Anhang"
		hinweis="PDF oder Bild, höchstens 10 MB"
		accept="application/pdf,image/*"
		bind:datei
		{vorhanden}
		{fehler}
		{onentfernen}
	/>
	<output data-testid="datei">{datei ? datei.name : 'leer'}</output>
{/if}
