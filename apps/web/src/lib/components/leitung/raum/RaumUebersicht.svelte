<script lang="ts">
	import Anschlagbrett from '#lib/components/leitung/Anschlagbrett.svelte';
	import AufEinenBlick from './AufEinenBlick.svelte';
	import MeineKinder from './MeineKinder.svelte';
	import Naechste from './Naechste.svelte';
	import RaumSpalten from './RaumSpalten.svelte';
	import WerkzeugLeiste from './WerkzeugLeiste.svelte';
	import ZuerstErledigen from './ZuerstErledigen.svelte';
	import type { EinzelAufgabe } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';

	/* Leitungsraum „Übersicht“ (H9, Standard): Arbeit links, Zahlen und Wege rechts. */
	let {
		heute,
		aufgaben,
		onoeffnen
	}: {
		heute: string;
		aufgaben: EinzelAufgabe[];
		onoeffnen: (t: KalenderTermin) => void;
	} = $props();
</script>

<RaumSpalten>
	{#snippet links()}
		<ZuerstErledigen {aufgaben} />
		<Naechste {heute} {onoeffnen} />
		<MeineKinder {heute} />
	{/snippet}
	{#snippet rechts()}
		<AufEinenBlick {heute} />
		<WerkzeugLeiste />
		<Anschlagbrett {heute} />
	{/snippet}
</RaumSpalten>
