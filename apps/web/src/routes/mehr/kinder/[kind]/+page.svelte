<script lang="ts">
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import FamilienStammblatt from '#lib/components/meinkind/FamilienStammblatt.svelte';
	import { meineKinder } from '#lib/demo/familie.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { PageProps } from './$types';

	/*
	 * Stammblatt eines eigenen Kindes für die Familie (Paket 4). Kinder, die
	 * nicht zum angemeldeten Konto gehören, zeigen nur einen Hinweis.
	 */
	let { data }: PageProps = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const kind = $derived(meineKinder().find((k) => k.id === data.kindId));
	const istEltern = $derived(demo.rolle === 'eltern');
</script>

<svelte:head>
	<title>{kind ? kind.vorname : 'Kind'} · Jungschar-Hub</title>
</svelte:head>

{#if kind}
	{#key kind.id}
		<FamilienStammblatt
			{kind}
			stichtag={heute}
			titel={istEltern ? undefined : 'Meine Daten'}
			zurueck={istEltern}
		/>
	{/key}
{:else}
	<SeitenKopf ueber={istEltern ? 'Meine Kinder' : undefined} titel="Kind nicht sichtbar" />
	<Leer
		titel="Dieses Kind gehört nicht zu deinem Konto."
		text="Hier stehen nur die eigenen Kinder. Gehört ein Kind zu euch, kann die Gruppenleitung euch einen Einladungs-Link schicken."
	/>
{/if}
