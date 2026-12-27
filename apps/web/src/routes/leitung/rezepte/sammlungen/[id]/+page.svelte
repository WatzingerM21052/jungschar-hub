<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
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
	import type { Rezept } from '#lib/demo/rezepte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { rezepteSuchen } from '#lib/rezepte/suche.ts';
	import type { PageProps } from './$types';

	/*
	 * Eine Sammlung (E2c): ihre Rezepte als Karten, Rezepte über einen Dialog
	 * mit Suche hinzufügen oder herausnehmen, umbenennen, löschen (Rezepte
	 * bleiben). Archivierte Rezepte bleiben drin und sind markiert. Große
	 * Sammlungen (Kochbuch) haben eine Suche und Seiten.
	 */
	let { data }: PageProps = $props();
	const sammlung = $derived(demo.rezeptSammlungen.find((s) => s.id === data.id) ?? null);
	const rezepte = $derived(
		sammlung
			? sammlung.rezepte.map((id) => demo.rezepte.find((r) => r.id === id)).filter((r) => !!r)
			: []
	);
	// ---------- Suche und Seiten ----------
	const PRO_SEITE = 60;
	/** Bis hierher passt alles auf einen Blick, dann stört ein Suchfeld nur. */
	const SUCHE_AB = 12;
	let suche = $state('');
	let seite = $state(0);
	const gefunden = $derived(rezepteSuchen(rezepte, suche));
	const treffer = $derived(gefunden.treffer);
	const ab = $derived(seite * PRO_SEITE);
	const mitName = $derived(treffer.slice(ab, Math.min(ab + PRO_SEITE, gefunden.imNamen)));
	const mitZutat = $derived(treffer.slice(Math.max(ab, gefunden.imNamen), ab + PRO_SEITE));
	$effect(() => {
		void [suche, data.id];
		seite = 0;
	});
	// Nach dem Herausnehmen kann die letzte Seite wegfallen.
	$effect(() => {
		if (seite > 0 && seite * PRO_SEITE >= treffer.length) seite -= 1;
	});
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
		{#if rezepte.length > SUCHE_AB}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">In dieser Sammlung suchen</span>
				<input type="search" placeholder="Rezept oder Zutat suchen …" bind:value={suche} />
			</label>
		{/if}
		{#if treffer.length === 0}
			<Leer
				bild="wegweiser"
				titel="Nichts gefunden"
				text="In dieser Sammlung passt kein Rezept zu „{suche.trim()}“."
			/>
		{/if}
		{#snippet karten(liste: Rezept[])}
			<ul class="rezepte">
				{#each liste as r (r.id)}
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
		{/snippet}
		{#if mitName.length}{@render karten(mitName)}{/if}
		{#if mitZutat.length}
			<h2 class="zwischen">Mit „{suche.trim()}“ in den Zutaten</h2>
			{@render karten(mitZutat)}
		{/if}
		{#if treffer.length > PRO_SEITE}
			<Blaettern
				{seite}
				proSeite={PRO_SEITE}
				gesamt={treffer.length}
				was="Rezepte"
				onseite={(s) => (seite = s)}
			/>
		{/if}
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
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		max-width: 420px;
		min-height: 46px;
		margin-bottom: var(--abstand-3);
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--akzent) 20%, transparent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 44px;
		border: 0;
		background: transparent;
		font: inherit;
		color: var(--text);
	}
	.suche input:focus {
		outline: none;
	}
	.zwischen {
		margin: var(--abstand-5) 0 var(--abstand-3);
		font-size: 1.05rem;
	}
	.rezepte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
		gap: var(--abstand-3);
	}
</style>
