<script lang="ts">
	import { resolve } from '$app/paths';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import MiniVerlauf from '#lib/components/minis/MiniVerlauf.svelte';
	import Tageshimmel from '#lib/components/Tageshimmel.svelte';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { darfVerlaufSehen, verlaufJetzt } from '#lib/demo/minisVerlauf.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Verlauf eines eigenen Minis (Rework P9f2b, Spez. §4.2): nur das eigene
	 * Kind, auch nach dem Abschied. Sonst ein neutraler Hinweis ohne Namen.
	 */
	let { data }: PageProps = $props();
	const v = $derived(darfVerlaufSehen(data.kindId) ? verlaufJetzt(data.kindId) : null);
</script>

<svelte:head>
	<title>{v ? `Verlauf von ${v.name}` : 'Verlauf'} · Jungschar-Hub</title>
</svelte:head>

<RueckLink href={resolve('/minis')} text="Minis" bezeichnung="Zurück zu den Minis" />
{#if v}
	<!-- P9f2c Teil B: der Verlauf vor dem Tageshimmel. -->
	<Tageshimmel />
	<MiniVerlauf
		name={v.name}
		eintraege={v.eintraege}
		summe={v.summe}
		ehemalig={v.ehemalig}
		heute={jetztLokal().slice(0, 10)}
		team={v.team}
		obermini={v.obermini}
	/>
{:else}
	<InfoBox>Diesen Verlauf kannst du nicht sehen.</InfoBox>
{/if}
