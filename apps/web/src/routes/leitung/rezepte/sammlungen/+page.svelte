<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import KuecheReiter from '#lib/components/KuecheReiter.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import RezeptBild from '#lib/components/rezepte/RezeptBild.svelte';
	import RezepteNav from '#lib/components/rezepte/RezepteNav.svelte';
	import SammlungDialog from '#lib/components/rezepte/SammlungDialog.svelte';
	import { darfRezepteAendern } from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Sammlungen (E2c): eigene Zusammenstellungen von Rezepten, etwa
	 * „Lagerküche-Klassiker“ oder „Fleischlos“. Ein Rezept kann in mehreren
	 * Sammlungen liegen. Karten mit einem Mosaik aus bis zu vier Rezeptbildern.
	 */
	const darf = $derived(darfRezepteAendern());
	let neuOffen = $state(false);
	const rezeptVon = (id: string) => demo.rezepte.find((r) => r.id === id);
</script>

<svelte:head><title>Sammlungen · Rezepte · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel={wortschatz.anmeldungenKueche.name}
	untertitel="Rezepte für alle Lager und Feste: einmal anlegen, überall planen."
>
	{#snippet aktionen()}
		{#if darf}
			<Knopf variante="haupt" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={18} /> Neue Sammlung</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>
<KuecheReiter aktuell="rezepte" />
<RezepteNav aktuell="sammlungen" />

{#if demo.rezeptSammlungen.length === 0}
	<Leer
		bild="wegweiser"
		titel="Noch keine Sammlung"
		text="Leg Sammlungen an, etwa „Schnell am Abend“, und lege Rezepte hinein."
	/>
{:else}
	<ul class="sammlungen">
		{#each demo.rezeptSammlungen as s (s.id)}
			{@const bilder = s.rezepte
				.map(rezeptVon)
				.filter((r) => !!r)
				.slice(0, 4)}
			<li>
				<a class="karte" href={resolve('/leitung/rezepte/sammlungen/[id]', { id: s.id })}>
					<span class={['mosaik', `n${bilder.length}`]}>
						{#each bilder as r (r.id)}<span class="kachel"
								><RezeptBild rezept={r} form="mini" /></span
							>{/each}
						{#if bilder.length === 0}<span class="leer-mosaik"
								><Icon name="bookmark" groesse={32} /></span
							>{/if}
					</span>
					<span class="text">
						<span class="name">{s.name}</span>
						{#if s.beschreibung}<span class="leise">{s.beschreibung}</span>{/if}
						<span class="zahl"
							>{s.rezepte.length} {s.rezepte.length === 1 ? 'Rezept' : 'Rezepte'}</span
						>
					</span>
				</a>
			</li>
		{/each}
	</ul>
{/if}

{#if darf}
	<SammlungDialog
		bind:offen={neuOffen}
		ongespeichert={(id) => goto(resolve('/leitung/rezepte/sammlungen/[id]', { id }))}
	/>
{/if}

<style>
	.sammlungen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
		gap: var(--abstand-3);
	}
	.karte {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
	}
	.karte {
		transition:
			border-color 0.2s ease,
			box-shadow 0.25s ease;
	}
	.karte:hover,
	.karte:focus-visible {
		border-color: color-mix(in srgb, var(--akzent) 55%, var(--farbe-linie));
		box-shadow: 0 14px 32px -16px rgba(11, 40, 42, 0.32);
	}
	.mosaik :global(img) {
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.karte:hover .mosaik :global(img) {
		transform: scale(1.04);
	}
	@media (prefers-reduced-motion: reduce) {
		.karte,
		.mosaik :global(img) {
			transition: none;
		}
	}
	.mosaik {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: 2px;
		aspect-ratio: 16 / 10;
		background: var(--akzent-hell);
	}
	.kachel {
		overflow: hidden;
	}
	.kachel :global(img) {
		height: 100%;
	}
	.n1 .kachel {
		grid-column: 1 / 3;
		grid-row: 1 / 3;
	}
	.n2 .kachel,
	.n3 .kachel:first-child {
		grid-row: 1 / 3;
	}
	.leer-mosaik {
		grid-column: 1 / 3;
		grid-row: 1 / 3;
		display: grid;
		place-items: center;
		color: var(--akzent);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px 14px;
	}
	.name {
		font-size: var(--text-h3);
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.zahl {
		color: var(--akzent);
		font-size: var(--text-klein);
		font-weight: 700;
	}
</style>
