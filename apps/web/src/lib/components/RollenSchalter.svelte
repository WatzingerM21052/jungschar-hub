<script lang="ts">
	import Umschalter from './Umschalter.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Nur in der Testversion: zwischen der Ansicht für Familien und für die Leitung
	 * wechseln. Im Echtbetrieb ergibt sich die Rolle aus dem Login.
	 */
	let { dunkel = false }: { dunkel?: boolean } = $props();
</script>

<div class="rollen" class:dunkel>
	<span class="titel" aria-hidden="true">Ansicht (Testversion)</span>
	<Umschalter
		bezeichnung="Ansicht in der Testversion"
		optionen={[
			{ id: 'familie', label: 'Familie' },
			{ id: 'leitung', label: 'Leitung' }
		]}
		bind:wert={demo.rolle}
	/>
</div>

<style>
	.rollen {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
	}
	.titel {
		font-size: 12px;
		font-weight: 700;
		color: var(--text-leise);
	}
	/* Auf der dunklen Seitenleiste */
	.dunkel .titel {
		color: #8fc3c7;
	}
</style>
