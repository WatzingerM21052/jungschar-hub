<script lang="ts">
	import { page } from '$app/state';
	import UrkundeSeite from '#lib/components/minis/UrkundeSeite.svelte';
	import { istAnlass, istStil } from '#lib/minis/urkunde.ts';
	import type { PageProps } from './$types';

	/*
	 * Urkunde eines Minis (Entscheidung 28.11., Issue #146): Aufnahme,
	 * Jubiläum oder Abschied, feierlich oder fröhlich. `?anlass=` und `?stil=`
	 * wählen vor (Links aus dem ⋯-Menü); sonst der passendste Anlass.
	 */
	let { data }: PageProps = $props();
	const anlass = $derived(page.url.searchParams.get('anlass'));
	const stil = $derived(page.url.searchParams.get('stil'));
</script>

{#key data.kindId}
	<UrkundeSeite
		kindId={data.kindId}
		anlass={istAnlass(anlass) ? anlass : undefined}
		stil={istStil(stil) ? stil : undefined}
	/>
{/key}
