<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import Tageshimmel from '#lib/components/Tageshimmel.svelte';
	import MiniFuehrerschein from '#lib/components/minis/MiniFuehrerschein.svelte';
	import MiniVerlauf from '#lib/components/minis/MiniVerlauf.svelte';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { verlaufJetzt } from '#lib/demo/minisVerlauf.svelte.ts';

	/*
	 * Verlauf eines Minis als ganze Seite (Paket 2, 30.11.): ein Baustein für
	 * `/minis/verlauf/[kind]` (Familie: nur das eigene Kind) und
	 * `/leitung/minis/verlauf/[kind]` (Recht am Minis-Plan, jeder Mini). Die
	 * Route gibt nur an, ob gezeigt werden darf und wohin „Zurück“ führt.
	 * Ohne Recht ein neutraler Hinweis ohne Namen.
	 */
	let {
		kindId,
		darf,
		zurueck
	}: {
		kindId: string;
		darf: boolean;
		zurueck: { href: string; text: string; bezeichnung: string };
	} = $props();

	const v = $derived(darf ? verlaufJetzt(kindId) : null);
</script>

<svelte:head>
	<title>{v ? `Verlauf von ${v.name}` : 'Verlauf'} · Jungschar-Hub</title>
</svelte:head>

<RueckLink href={zurueck.href} text={zurueck.text} bezeichnung={zurueck.bezeichnung} />
{#if v}
	<!-- P9f2c Teil B: der Verlauf vor dem Tageshimmel. -->
	<Tageshimmel />
	<MiniFuehrerschein {kindId} name={v.name} />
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
