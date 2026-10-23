<script lang="ts">
	import { page } from '$app/state';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import GruppenVerwalten from '#lib/components/verwaltung/GruppenVerwalten.svelte';
	import LeitungVerwalten from '#lib/components/verwaltung/LeitungVerwalten.svelte';
	import { ich, offeneAufloesungen, offeneLoeschanfragen } from '#lib/demo/auswahl.svelte.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Bereich „Verwaltung“ (Paket 5a, Spez. §7): Gruppen, Leitung, Anfragen und
	 * Papierkorb für die ganze Jungschar. Nur für Verantwortliche und Admin;
	 * alle anderen sehen „Kein Zugriff“. „#leitung“ usw. wählt den Teil vor.
	 */
	type Teil = 'gruppen' | 'leitung' | 'anfragen' | 'papierkorb';
	const teile: Teil[] = ['gruppen', 'leitung', 'anfragen', 'papierkorb'];
	const ausHash = page.url.hash.slice(1) as Teil;
	let teil = $state<Teil>(teile.includes(ausHash) ? ausHash : 'gruppen');

	const darf = $derived(istVerwaltung(ich()));
	const anfragen = $derived(offeneLoeschanfragen().length + offeneAufloesungen().length);
</script>

<svelte:head><title>Verwaltung · Leitungsraum · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	ueber="Leitungsraum"
	titel="Verwaltung"
	untertitel="Gruppen, Leitung und Anfragen für die ganze Jungschar."
/>

{#if !darf}
	<Leer titel="Kein Zugriff" text="Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin." />
{:else}
	<div class="werkzeug">
		<Umschalter
			bezeichnung="Teil der Verwaltung"
			optionen={[
				{ id: 'gruppen', label: 'Gruppen' },
				{ id: 'leitung', label: 'Leitung' },
				{ id: 'anfragen', label: `Anfragen (${anfragen})` },
				{ id: 'papierkorb', label: 'Papierkorb' }
			]}
			bind:wert={teil}
		/>
	</div>

	{#if teil === 'gruppen'}
		<GruppenVerwalten />
	{:else if teil === 'leitung'}
		<LeitungVerwalten />
	{:else if teil === 'anfragen'}
		<Leer titel="Anfragen" text="Löschanfragen und Auflösungen bearbeitest du bald hier." />
	{:else}
		<Leer titel="Papierkorb" text="Gelöschtes findest du bald hier." />
	{/if}
{/if}

<style>
	.werkzeug {
		padding-bottom: 18px;
		overflow-x: auto;
		scrollbar-width: none;
	}
</style>
