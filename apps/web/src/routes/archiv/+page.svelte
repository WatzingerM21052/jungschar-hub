<script lang="ts">
	import { resolve } from '$app/paths';
	import { afterNavigate, replaceState } from '$app/navigation';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import AktionArchiv from '#lib/components/archiv/AktionArchiv.svelte';
	import FundArchiv from '#lib/components/archiv/FundArchiv.svelte';
	import GalerieArchiv from '#lib/components/archiv/GalerieArchiv.svelte';
	import InfoArchiv from '#lib/components/archiv/InfoArchiv.svelte';
	import TerminArchiv from '#lib/components/archiv/TerminArchiv.svelte';
	import { ARCHIV_BEREICHE, archivBereichAus, type ArchivBereich } from '#lib/archiv.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Seite „Archiv“ (Designplan 29.11., Variante A): Alles Vergangene an einem
	 * ruhigen Ort statt einer Leiste unten auf jeder Seite. Auf den Seiten führt
	 * ein Uhr-Symbol im Seitenkopf hierher, mit `?bereich=` vorgewählt. Infos
	 * gibt es nur für Familien und Leitung.
	 */
	const bereiche = $derived(
		ARCHIV_BEREICHE.filter(
			(b) => b.id !== 'infos' || demo.rolle === 'eltern' || demo.rolle === 'leitung'
		)
	);
	let bereich = $state<ArchivBereich>('termine');

	// `?bereich=` vom Uhr-Symbol wählt den Reiter, danach verschwindet der
	// Parameter wieder aus der Adresse (wie auf /minis und /leitung/minis).
	afterNavigate(({ to }) => {
		const wahl = to?.url.searchParams.get('bereich');
		if (!wahl) return;
		bereich = archivBereichAus(wahl);
		try {
			replaceState(resolve('/archiv'), {});
		} catch {
			// Router noch nicht bereit: Die Adresse bleibt, sonst ändert sich nichts.
		}
	});
</script>

<svelte:head><title>Archiv · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Archiv"
	untertitel="Vergangenes und Erledigtes zum Nachschauen, mit Suche."
	schmal
/>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich des Archivs"
		optionen={bereiche.map((b) => ({ id: b.id, label: b.label }))}
		bind:wert={bereich}
	/>
</div>

{#key bereich}
	{#if bereich === 'termine'}
		<TerminArchiv />
	{:else if bereich === 'aktionen'}
		<AktionArchiv />
	{:else if bereich === 'infos'}
		<InfoArchiv />
	{:else if bereich === 'galerie'}
		<GalerieArchiv />
	{:else}
		<FundArchiv />
	{/if}
{/key}

<style>
	.werkzeug {
		overflow-x: auto;
		scrollbar-width: none;
	}
</style>
