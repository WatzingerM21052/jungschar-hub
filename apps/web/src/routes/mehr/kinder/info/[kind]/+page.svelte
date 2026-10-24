<script lang="ts">
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import InfoKind from '#lib/components/meinkind/InfoKind.svelte';
	import { meineInfoKinder } from '#lib/demo/infoElternAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { PageProps } from './$types';

	/*
	 * Nur lesende Sicht gekoppelter Eltern auf ein volljähriges Mitglied
	 * (Paket 5d). Gibt es keine Kopplung (mehr), ist das Konto kein
	 * Elternkonto oder gehört die Seite zu jemand anderem, steht nur ein
	 * Hinweis da. Die Kopplung wird bei jeder Änderung neu gelesen, damit ein
	 * Lösen sofort wirkt.
	 */
	let { data }: PageProps = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const istEltern = $derived(
		demo.rolle === 'eltern' && demo.konten.find((k) => k.id === demo.kontoId)?.art === 'eltern'
	);
	const eintrag = $derived(
		istEltern ? meineInfoKinder(heute).find((e) => e.kind.id === data.kindId) : undefined
	);
</script>

<svelte:head>
	<title>{eintrag ? eintrag.kind.vorname : 'Nicht freigegeben'} · Jungschar-Hub</title>
</svelte:head>

{#if eintrag}
	{#key eintrag.kind.id}
		<InfoKind kind={eintrag.kind} kopplung={eintrag.kopplung} stichtag={heute} />
	{/key}
{:else}
	<SeitenKopf ueber={istEltern ? 'Meine Kinder' : undefined} titel="Nicht freigegeben" />
	<Leer titel="Diese Seite ist nicht (mehr) für euch freigegeben." />
{/if}
