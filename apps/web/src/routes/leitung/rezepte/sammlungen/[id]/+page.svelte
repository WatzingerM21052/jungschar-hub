<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import RezeptKarte from '#lib/components/rezepte/RezeptKarte.svelte';
	import RezepteWaehlen from '#lib/components/rezepte/RezepteWaehlen.svelte';
	import SammlungDialog from '#lib/components/rezepte/SammlungDialog.svelte';
	import {
		darfRezepteAendern,
		rezeptVerwendet,
		sammlungLoeschen,
		sammlungRezepteSetzen,
		sammlungUmschalten
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Eine Sammlung (E2c): ihre Rezepte als Karten, Rezepte über einen Dialog
	 * mit Suche hinzufügen oder herausnehmen, umbenennen, löschen (Rezepte
	 * bleiben). Archivierte Rezepte bleiben drin und sind markiert.
	 */
	let { data }: PageProps = $props();
	const sammlung = $derived(demo.rezeptSammlungen.find((s) => s.id === data.id) ?? null);
	const rezepte = $derived(
		sammlung
			? sammlung.rezepte
					.map((id) => demo.rezepte.find((r) => r.id === id))
					.filter((r) => !!r)
			: []
	);
	const darf = $derived(darfRezepteAendern());
	let waehlenOffen = $state(false);
	let umbenennenOffen = $state(false);
	let loeschenOffen = $state(false);

	function uebernehmen(ids: string[]) {
		if (!sammlung) return;
		const u = sammlungRezepteSetzen(sammlung.id, ids);
		if (u) melden('Sammlung aktualisiert.', { rueckgaengig: u });
	}
	async function loeschenJa() {
		if (!sammlung) return;
		const name = sammlung.name;
		const u = sammlungLoeschen(sammlung.id);
		if (!u) return;
		await goto(resolve('/leitung/rezepte/sammlungen'));
		melden(`Sammlung „${name}“ gelöscht. Die Rezepte bleiben.`, { rueckgaengig: u });
	}
</script>

<svelte:head><title>{sammlung?.name ?? 'Sammlung'} · Rezepte · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve('/leitung/rezepte/sammlungen')}
	text="Sammlungen"
	bezeichnung="Zurück zu den Sammlungen"
/>

{#if !sammlung}
	<Leer
		bild="wegweiser"
		titel="Diese Sammlung gibt es nicht (mehr)"
		text="Vielleicht wurde sie gelöscht. Die Rezepte selbst sind noch da."
	/>
{:else}
	<SeitenKopf
		titel={sammlung.name}
		untertitel={sammlung.beschreibung ??
			`${rezepte.length} ${rezepte.length === 1 ? 'Rezept' : 'Rezepte'}`}
	>
		{#snippet aktionen()}
			{#if darf}
				<Knopf variante="haupt" onclick={() => (waehlenOffen = true)}
					><Icon name="plus" groesse={18} /> Rezepte wählen</Knopf
				>
				<MehrMenue
					bezeichnung={sammlung.name}
					eintraege={[
						{ text: 'Umbenennen', icon: 'pencil', aktion: () => (umbenennenOffen = true) },
						{
							text: 'Sammlung löschen',
							icon: 'trash',
							gefahr: true,
							aktion: () => (loeschenOffen = true)
						}
					]}
				/>
			{/if}
		{/snippet}
	</SeitenKopf>

	{#if rezepte.length === 0}
		<Leer
			bild="wegweiser"
			titel="Noch leer"
			text={darf
				? 'Mit „Rezepte wählen“ legst du Rezepte in diese Sammlung.'
				: 'In dieser Sammlung liegt noch nichts.'}
		/>
	{:else}
		<ul class="rezepte">
			{#each rezepte as r (r.id)}
				<li>
					<RezeptKarte
						rezept={r}
						geplant={rezeptVerwendet(r.id)}
						aktionen={darf
							? [
									{
										text: 'Aus der Sammlung nehmen',
										icon: 'x',
										aktion: () => {
											const u = sammlungUmschalten(sammlung.id, r.id, false);
											if (u) melden(`„${r.name}“ herausgenommen.`, { rueckgaengig: u });
										}
									}
								]
							: []}
					/>
				</li>
			{/each}
		</ul>
	{/if}

	{#if darf}
		<RezepteWaehlen
			bind:offen={waehlenOffen}
			titel="Rezepte für „{sammlung.name}“"
			gewaehlt={sammlung.rezepte}
			onuebernehmen={uebernehmen}
		/>
		<SammlungDialog bind:offen={umbenennenOffen} {sammlung} />
		<Bestaetigung
			bind:offen={loeschenOffen}
			titel="Sammlung löschen?"
			gefaehrlich
			bestaetigenText="Löschen"
			onbestaetigen={loeschenJa}
		>
			<p>„{sammlung.name}“ verschwindet. Die Rezepte darin bleiben in der Rezeptsammlung.</p>
		</Bestaetigung>
	{/if}
{/if}

<style>
	.rezepte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
		gap: var(--abstand-3);
	}
</style>
