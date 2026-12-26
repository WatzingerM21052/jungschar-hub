<script lang="ts">
	import AktionFehlt from '#lib/components/aktionen/AktionFehlt.svelte';
	import LagerProgramm from '#lib/components/lager/LagerProgramm.svelte';
	import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const aktion = $derived(aktionVon(data.id));
</script>

{#if aktion?.art === 'lager'}
	{#key aktion.id}<LagerProgramm {aktion} />{/key}
{:else}
	<AktionFehlt titel="Kein Lagerprogramm" text="Ein Programm gibt es nur für Lager." />
{/if}
