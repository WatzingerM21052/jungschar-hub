<script lang="ts">
	import { resolve } from '$app/paths';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import MiniVerlauf from '#lib/components/minis/MiniVerlauf.svelte';
	import Tageshimmel from '#lib/components/Tageshimmel.svelte';
	import { darfPlanFuehren, jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { verlaufJetzt } from '#lib/demo/minisVerlauf.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Verlauf eines Minis für die Minis-Verantwortlichen (Rework P9f2b, Spez.
	 * §4.2): jeder Mini, auch Ehemalige. Zusätzlich zum Layout prüft die Seite
	 * das Recht am Minis-Plan. „Zurück“ führt auf den Reiter „Minis“.
	 */
	let { data }: PageProps = $props();
	const v = $derived(darfPlanFuehren() ? verlaufJetzt(data.kindId) : null);
	const zurueck = '/leitung/minis?bereich=minis';
</script>

<svelte:head>
	<title>{v ? `Verlauf von ${v.name}` : 'Verlauf'} · Jungschar-Hub</title>
</svelte:head>

<RueckLink
	href={resolve(zurueck as '/')}
	text="Minis verwalten"
	bezeichnung="Zurück zu Minis verwalten"
/>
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
