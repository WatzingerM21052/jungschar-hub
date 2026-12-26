<script lang="ts">
	import AktionFehlt from '#lib/components/aktionen/AktionFehlt.svelte';
	import AnmeldungenFehlen from '#lib/components/aktionen/AnmeldungenFehlen.svelte';
	import { serverAktionen } from '#lib/echt/aktionen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import AktionSeite from '#lib/components/aktionen/AktionSeite.svelte';
	import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const aktion = $derived(aktionVon(data.id));
</script>

{#if aktion}
	{#key aktion.id}<AktionSeite {aktion} />{/key}
{:else if geraet.echt && !serverAktionen()}
	<AnmeldungenFehlen />
{:else}
	<AktionFehlt
		titel="Diese Aktion gibt es nicht"
		text="Vielleicht wurde sie gelöscht. Alle Aktionen findest du in der Übersicht."
	/>
{/if}
