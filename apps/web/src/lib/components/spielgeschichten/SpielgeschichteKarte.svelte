<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import IdeenKarte from '#lib/components/IdeenKarte.svelte';
	import { ORT_TEXT, anlassText } from '#lib/demo/gruppenstunden.ts';
	import { SG_ART_ICON, SG_ART_TEXT, type Spielgeschichte } from '#lib/demo/spielgeschichten.ts';

	let { spielgeschichte: g, menue }: { spielgeschichte: Spielgeschichte; menue?: Snippet } =
		$props();
</script>

<IdeenKarte
	idee={g}
	art="spielgeschichte"
	href={resolve('/spielgeschichten/[id]', { id: g.id })}
	icon={SG_ART_ICON[g.art]}
	band="{SG_ART_TEXT[g.art]} · {anlassText(g.anlass)}"
	eckdaten={[
		{ icon: 'smile', text: `${g.alterVon}–${g.alterBis} J.` },
		{ icon: 'clock', text: `${g.dauer} Min` },
		{ icon: 'user', text: `ab ${g.leitung} Leitende` },
		{ icon: 'map-pin', text: ORT_TEXT[g.ort] },
		...(g.abends ? [{ icon: 'moon' as const, text: 'Nachts' }] : [])
	]}
	{menue}
/>
