<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import IdeenKarte from '#lib/components/IdeenKarte.svelte';
	import {
		ART_ICON,
		ART_TEXT,
		ORT_TEXT,
		anlassText,
		type Gruppenstunde
	} from '#lib/demo/gruppenstunden.ts';
	import { mehrzahl } from '#lib/format.ts';

	let { gruppenstunde: g, menue }: { gruppenstunde: Gruppenstunde; menue?: Snippet } = $props();
</script>

<IdeenKarte
	idee={g}
	art="gruppenstunde"
	href={resolve('/gruppenstunden/[id]', { id: g.id })}
	icon={ART_ICON[g.art]}
	band="{ART_TEXT[g.art]} · {anlassText(g.anlass)}"
	eckdaten={[
		{ icon: 'smile', text: `${g.alterVon}–${g.alterBis} J.` },
		{ icon: 'clock', text: `${g.dauer} Min` },
		{ icon: 'map-pin', text: ORT_TEXT[g.ort] },
		{ icon: 'list-checks', text: mehrzahl(g.phasen.length, 'Phase', 'Phasen') }
	]}
	{menue}
/>
