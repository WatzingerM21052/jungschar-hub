<script lang="ts">
	import Auswahlfeld, { type Vorschlag } from '../Auswahlfeld.svelte';
	import Bestaetigung from '../Bestaetigung.svelte';
	import Feld from '../Feld.svelte';

	// Nur für `auswahlfeld.svelte.spec.ts`: zeigt den gebundenen Wert an, optional im Dialog.
	let {
		vorschlaege,
		imDialog = false,
		start = ''
	}: { vorschlaege: readonly Vorschlag[]; imDialog?: boolean; start?: string } = $props();
	// svelte-ignore state_referenced_locally
	let wert = $state(start);
	let offen = $state(true);
</script>

{#snippet feld()}
	<Feld id="probe-ort" label="Ort" pflicht hilfe="Ort wählen oder eintippen">
		{#snippet children(a)}
			<Auswahlfeld {...a} bind:wert {vorschlaege} maxlength={20} />
		{/snippet}
	</Feld>
	<output data-testid="wert">{wert}</output>
{/snippet}

{#if imDialog}
	<Bestaetigung bind:offen titel="Probe" groesse="mittel" onbestaetigen={() => {}}>
		{@render feld()}
	</Bestaetigung>
	<output data-testid="offen">{offen ? 'offen' : 'zu'}</output>
{:else}
	{@render feld()}
{/if}
