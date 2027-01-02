<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { darfLagerSehen } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { inElternansicht } from '#lib/echt/elternansicht.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { auspacken, einpacken, istMitgenommen, mitnehmen } from '#lib/mitnehmen.svelte.ts';

	/* Aktion fürs Funkloch am Gerät behalten (Entscheidung 0051). Die Seite frischt es bei jedem Besuch auf. */
	let { aktion }: { aktion: AktionDetail } = $props();
	const dabei = $derived(istMitgenommen(aktion.id));
	const packen = () =>
		mitnehmen(
			einpacken(aktion, darfLagerSehen() ? demo.lagerplaene[aktion.id] : undefined, new Date())
		);
	onMount(() => {
		if (untrack(() => dabei)) packen();
	});
	function klick() {
		if (dabei) {
			auspacken(aktion.id);
			return melden('Nicht mehr offline dabei.');
		}
		melden(packen() ? 'Jetzt auch ohne Internet da.' : 'Am Gerät ist kein Platz mehr frei.');
	}
</script>

{#if !inElternansicht()}
	<Knopf aria-pressed={dabei} onclick={klick}
		><Icon name={dabei ? 'check' : 'download'} groesse={18} />{dabei
			? 'Offline dabei'
			: 'Offline mitnehmen'}</Knopf
	>
{/if}
