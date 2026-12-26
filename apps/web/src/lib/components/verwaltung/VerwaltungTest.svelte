<script lang="ts">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import AnfragenBearbeiten, {
		anfragenZahlen
	} from '#lib/components/verwaltung/AnfragenBearbeiten.svelte';
	import GruppeAnlegen from '#lib/components/verwaltung/GruppeAnlegen.svelte';
	import GruppenVerwalten from '#lib/components/verwaltung/GruppenVerwalten.svelte';
	import LeitungVerwalten from '#lib/components/verwaltung/LeitungVerwalten.svelte';
	import Papierkorb from '#lib/components/verwaltung/Papierkorb.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Bereich „Verwaltung“ (Paket 5a, Spez. §7): Gruppen, Leitung, Anfragen und
	 * Papierkorb für die ganze Jungschar. Nur für Verantwortliche und Admin;
	 * alle anderen sehen „Kein Zugriff“. „#leitung“ usw. wählt den Teil vor.
	 * Das Protokoll (Paket 6) ist kein fünfter Teil, sondern steht im
	 * ⋯-Menü. Der Hauptknopf im Kopf gehört zum gewählten Teil.
	 */
	type Teil = 'gruppen' | 'leitung' | 'anfragen' | 'papierkorb';
	const teile: Teil[] = ['gruppen', 'leitung', 'anfragen', 'papierkorb'];
	const ausHash = page.url.hash.slice(1) as Teil;
	let teil = $state<Teil>(teile.includes(ausHash) ? ausHash : 'gruppen');

	const darf = $derived(demo.rolle === 'leitung' && istVerwaltung(ich()));
	let leitung = $state<LeitungVerwalten>();
	const heute = demoStichtag(tagSchluessel(new Date()));
	// Dieselbe Zahl wie „Alle (n)“ im Teil „Anfragen“ (Rework P12c), ohne Hinweise.
	const anfragen = $derived(darf ? anfragenZahlen(heute).alle : 0);
</script>

<svelte:head><title>Verwaltung · Leitungsraum · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Verwaltung" untertitel="Gruppen, Leitung und Anfragen für die ganze Jungschar.">
	{#snippet aktionen()}
		{#if darf}
			{#if teil === 'gruppen'}
				<GruppeAnlegen />
			{:else if teil === 'leitung'}
				<Knopf variante="haupt" onclick={() => leitung?.neuOeffnen()}
					><Icon name="plus" groesse={18} /> Person hinzufügen</Knopf
				>
			{/if}
			<MehrMenue
				bezeichnung="Verwaltung"
				eintraege={[
					{
						text: 'Protokoll ansehen',
						icon: 'history',
						aktion: () => void goto(resolve('/leitung/verwaltung/protokoll'))
					}
				]}
			/>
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
	<div {@attach randVerlauf} class="werkzeug">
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
		<LeitungVerwalten bind:this={leitung} />
	{:else if teil === 'anfragen'}
		<AnfragenBearbeiten />
	{:else}
		<Papierkorb />
	{/if}
{/if}

<style>
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
</style>
