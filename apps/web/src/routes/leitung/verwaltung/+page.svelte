<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import AnfragenBearbeiten from '#lib/components/verwaltung/AnfragenBearbeiten.svelte';
	import GruppenVerwalten from '#lib/components/verwaltung/GruppenVerwalten.svelte';
	import LeitungVerwalten from '#lib/components/verwaltung/LeitungVerwalten.svelte';
	import Papierkorb from '#lib/components/verwaltung/Papierkorb.svelte';
	import {
		ich,
		offeneAufloesungen,
		offeneLoeschanfragen,
		ungeseheneMassenHinweise
	} from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { offeneUebergabe } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Bereich „Verwaltung“ (Paket 5a, Spez. §7): Gruppen, Leitung, Anfragen und
	 * Papierkorb für die ganze Jungschar. Nur für Verantwortliche und Admin;
	 * alle anderen sehen „Kein Zugriff“. „#leitung“ usw. wählt den Teil vor.
	 * Das Protokoll (Paket 6) ist kein fünfter Teil, sondern ein Link im Kopf.
	 */
	type Teil = 'gruppen' | 'leitung' | 'anfragen' | 'papierkorb';
	const teile: Teil[] = ['gruppen', 'leitung', 'anfragen', 'papierkorb'];
	const ausHash = page.url.hash.slice(1) as Teil;
	let teil = $state<Teil>(teile.includes(ausHash) ? ausHash : 'gruppen');

	const darf = $derived(demo.rolle === 'leitung' && istVerwaltung(ich()));
	const heute = demoStichtag(tagSchluessel(new Date()));
	// Wie im Teil „Anfragen“: auch die noch nicht gesehenen Massen-Löschungs-Hinweise.
	const anfragen = $derived(
		offeneLoeschanfragen().length +
			offeneAufloesungen().length +
			(darf ? ungeseheneMassenHinweise(heute).length : 0) +
			// Paket 7: ein offener Antrag auf Admin-Übergabe
			(offeneUebergabe() ? 1 : 0)
	);
</script>

<svelte:head><title>Verwaltung · Leitungsraum · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Verwaltung" untertitel="Gruppen, Leitung und Anfragen für die ganze Jungschar.">
	{#snippet aktionen()}
		{#if darf}
			<a class="kopf-link" href={resolve('/leitung/verwaltung/protokoll')}>Protokoll ansehen</a>
		{/if}
	{/snippet}
</SeitenKopf>

{#if !darf}
	<Leer
		bild="wegweiser"
		titel="Kein Zugriff"
		text="Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin."
	/>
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
		<AnfragenBearbeiten />
	{:else}
		<Papierkorb />
	{/if}
{/if}

<style>
	.kopf-link {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
	}
	.kopf-link:hover {
		background: var(--akzent-hell);
	}
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
</style>
