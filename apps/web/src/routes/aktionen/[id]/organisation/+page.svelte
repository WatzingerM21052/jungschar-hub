<script lang="ts">
	import AktionFehlt from '#lib/components/aktionen/AktionFehlt.svelte';
	import LagerOrganisation from '#lib/components/lager/LagerOrganisation.svelte';
	import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const aktion = $derived(aktionVon(data.id));
</script>

{#if aktion?.art === 'lager'}
	{#key aktion.id}<LagerOrganisation {aktion} />{/key}
{:else}
	<AktionFehlt titel="Keine Lager-Organisation" text="Die Organisation gibt es nur für Lager." />
{/if}
