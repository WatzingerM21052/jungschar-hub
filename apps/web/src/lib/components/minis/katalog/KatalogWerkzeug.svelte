<script lang="ts">
	import Knopf from '#lib/components/Knopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import type { KatalogAnsicht as Ansicht } from './text.ts';

	/*
	 * Werkzeugleiste des Katalogs (Rework P9c, Spez. §5): „Gehe zu“ mit einem
	 * Datumsfeld, „Heute“ und der Umschalter Ausführlich/Kompakt. Was „Gehe
	 * zu“ nicht findet, steht in einer `status`-Meldung darunter.
	 */
	let {
		ansicht,
		onansicht,
		ongehezu,
		onheute,
		meldung = ''
	}: {
		ansicht: Ansicht;
		onansicht: (a: Ansicht) => void;
		ongehezu: (tag: string) => void;
		onheute: () => void;
		meldung?: string;
	} = $props();

	const uid = $props.id();
	let tag = $state('');
</script>

<div class="werkzeug">
	<label class="gehe-zu" for="gehe-zu-{uid}">
		<span>Gehe zu</span>
		<input id="gehe-zu-{uid}" type="date" bind:value={tag} onchange={() => tag && ongehezu(tag)} />
	</label>
	<Knopf onclick={onheute}>Heute</Knopf>
	<Umschalter
		bezeichnung="Ansicht"
		optionen={[
			{ id: 'ausfuehrlich', label: 'Ausführlich' },
			{ id: 'kompakt', label: 'Kompakt' }
		]}
		bind:wert={() => ansicht, (a: Ansicht) => onansicht(a)}
	/>
</div>
<p class="meldung" role="status">{meldung}</p>

<style>
	.werkzeug {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--abstand-2) var(--abstand-3);
		max-width: 960px;
	}
	.gehe-zu {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-weight: 700;
	}
	input {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.meldung {
		margin: var(--abstand-2) 0 0;
		min-height: 1.45em;
		color: var(--text);
		font-weight: 600;
	}
	.meldung:empty {
		min-height: 0;
		margin: 0;
	}
</style>
