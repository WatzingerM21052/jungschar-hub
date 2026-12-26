<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { lagerplanungAnlegen } from '#lib/demo/aktionPflege.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/* Für Lager, die es schon vor der Lagerplanung gab: Programm und Organisation anlegen. */
	let { aktionId }: { aktionId: string } = $props();
</script>

<Knopf
	variante="haupt"
	onclick={() => {
		if (lagerplanungAnlegen(aktionId)) melden('Lagerplanung angelegt.');
	}}><Icon name="plus" groesse={18} /> Lagerplanung anlegen</Knopf
>
