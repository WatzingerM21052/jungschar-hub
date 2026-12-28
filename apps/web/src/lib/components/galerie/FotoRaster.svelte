<script lang="ts">
	import { flushSync, type Snippet } from 'svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import type { AlbumFoto } from '#lib/demo/galerie.ts';
	import { ruhig } from '#lib/rueckmeldung.ts';
	import Bildbetrachter from './Bildbetrachter.svelte';
	import { fotoUrl } from './fotoUrl.ts';

	/*
	 * Fotos eines Albums: ruhiges Raster aus gleich großen Kacheln, jedes
	 * Format mittig zugeschnitten. Ein Klick öffnet den Bildbetrachter; das
	 * Foto wächst dabei aus seiner Kachel (View Transition), ohne
	 * Bewegungswunsch öffnet er sofort.
	 */
	let {
		fotos,
		titel,
		marke,
		werkzeuge
	}: {
		fotos: AlbumFoto[];
		titel: string;
		/** Zeichen auf der Kachel, z. B. „wartet“. */
		marke?: Snippet<[number]>;
		/** Knöpfe im Bildbetrachter. */
		werkzeuge?: Snippet<[number]>;
	} = $props();

	const JE_SEITE = 60;
	let seite = $state(0);
	const ab = $derived(
		Math.min(seite, Math.max(0, Math.ceil(fotos.length / JE_SEITE) - 1)) * JE_SEITE
	);
	let index = $state(0);
	let offen = $state(false);

	function oeffnen(i: number, e: MouseEvent) {
		const bild = (e.currentTarget as HTMLElement).querySelector('img');
		if (!document.startViewTransition || ruhig() || !bild) {
			index = i;
			offen = true;
			return;
		}
		// Das Vorschaubild und das große Foto teilen sich kurz einen Namen.
		bild.style.viewTransitionName = 'foto';
		document.startViewTransition(() => {
			bild.style.viewTransitionName = '';
			index = i;
			offen = true;
			flushSync();
		});
	}
</script>

<ul class="fotos">
	{#each fotos.slice(ab, ab + JE_SEITE) as f, k (f.klein ?? k)}
		{@const i = ab + k}
		<li>
			<button
				type="button"
				class="kachel"
				aria-label="Foto {i + 1} von {fotos.length} öffnen{f.text ? `: ${f.text}` : ''}"
				onclick={(e) => oeffnen(i, e)}
			>
				<img
					src={fotoUrl(f.klein ?? f.src)}
					alt=""
					loading="lazy"
					width={f.breite}
					height={f.hoehe}
				/>
				{@render marke?.(i)}
			</button>
		</li>
	{/each}
</ul>
{#if fotos.length > JE_SEITE}
	<Blaettern
		seite={ab / JE_SEITE}
		proSeite={JE_SEITE}
		gesamt={fotos.length}
		was="Fotos"
		onseite={(n) => (seite = n)}
	/>
{/if}

<Bildbetrachter {fotos} {titel} {werkzeuge} bind:index bind:offen />

<style>
	.fotos {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(30%, 150px), 1fr));
		gap: 6px;
	}
	.kachel {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 1;
		padding: 0;
		border: 0;
		border-radius: var(--radius-mittel);
		overflow: hidden;
		background: var(--akzent-hell);
		cursor: zoom-in;
	}
	.kachel img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: filter 0.15s;
	}
	.kachel:hover img {
		filter: brightness(1.06);
	}
	.kachel:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
