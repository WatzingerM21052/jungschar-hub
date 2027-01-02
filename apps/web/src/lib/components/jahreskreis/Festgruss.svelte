<script lang="ts">
	import HinweisLeiste from '#lib/components/HinweisLeiste.svelte';
	import { gruss, grussGesehen } from '#lib/jahreskreis.svelte.ts';

	/* Festtagsgruß (0053): je Fest einmal, ein Tipp und er ist weg. */
	const g = $derived(gruss());
</script>

{#if g}
	<HinweisLeiste
		name="Festtagsgruß"
		text={g.text}
		knopf="Danke"
		zuText="Ausblenden"
		onlos={() => grussGesehen(g.id)}
		onzu={() => grussGesehen(g.id)}
	/>
{/if}
