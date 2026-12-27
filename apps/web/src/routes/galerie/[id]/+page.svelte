<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import AlbumMenue from '#lib/components/galerie/AlbumMenue.svelte';
	import { fotoUrl } from '#lib/components/galerie/fotoUrl.ts';
	import { flushSync, onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import GalerieFehlt from '#lib/components/galerie/GalerieFehlt.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Bildbetrachter from '#lib/components/galerie/Bildbetrachter.svelte';
	import { SICHT_ICON } from '#lib/components/galerie/sichtbarkeit.ts';
	import { albumFotos, sichtbarkeitKurz } from '#lib/demo/galerie.ts';
	import { galerieErreichbar, galerieLaden } from '#lib/echt/galerie.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { alben, galerieLeitung } from '#lib/galerie.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { ruhig } from '#lib/rueckmeldung.ts';
	import type { PageProps } from './$types';

	/*
	 * Albumansicht (Entwurfsrunde 30.11.): ruhiges Raster aus gleich großen
	 * Kacheln, jedes Format mittig zugeschnitten. Ein Klick öffnet den
	 * Bildbetrachter; das Foto wächst dabei aus seiner Kachel (View
	 * Transition), ohne Bewegungswunsch öffnet er sofort. Sichtbar nur, wenn
	 * das Konto das Album auch in der Galerie sieht.
	 */
	let { data }: PageProps = $props();
	const liste = $derived(alben());
	const album = $derived(liste?.find((a) => a.id === data.id));
	onMount(() => {
		if (geraet.echt) void galerieLaden();
	});
	const fotos = $derived(album ? albumFotos(album) : []);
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

<svelte:head><title>{album?.titel ?? 'Album'} · Galerie · Jungschar-Hub</title></svelte:head>

<RueckLink href={resolve('/galerie')} text="Galerie" bezeichnung="Zurück zur Galerie" />

{#if liste === null}
	<SeitenKopf titel="Album" />
	{#if galerieErreichbar()}<Ladegeruest />{:else}<GalerieFehlt />{/if}
{:else if !album}
	<SeitenKopf titel="Album" />
	<Leer
		bild="lichtung"
		titel="Dieses Album ist nicht für dich freigegeben"
		text="Die Leitung legt bei jedem Album fest, wer es sehen darf."
	/>
{:else}
	<SeitenKopf
		titel={album.titel}
		untertitel="{album.datum}{album.anzahl ? ` · ${mehrzahl(album.anzahl, 'Foto', 'Fotos')}` : ''}"
	>
		{#snippet aktionen()}
			{#if galerieLeitung()}
				<AlbumMenue {album} ongeloescht={() => goto(resolve('/galerie'))} />
			{/if}
		{/snippet}
	</SeitenKopf>
	<p class="sicht">
		<Icon name={SICHT_ICON[album.sichtbarkeit]} groesse={16} />
		Sichtbar für {sichtbarkeitKurz(album.sichtbarkeit)}
	</p>

	{#if fotos.length === 0}
		<Leer
			bild="lichtung"
			titel="Noch keine Fotos"
			text="Das Album ist angelegt, die Fotos kommen noch."
		/>
	{:else}
		<ul class="fotos">
			{#each fotos as f, i (i)}
				<li>
					<button
						type="button"
						class="kachel"
						aria-label="Foto {i + 1} von {fotos.length} öffnen{f.text ? `: ${f.text}` : ''}"
						onclick={(e) => oeffnen(i, e)}
					>
						<img src={fotoUrl(f.src)} alt="" loading="lazy" width={f.breite} height={f.hoehe} />
					</button>
				</li>
			{/each}
		</ul>
		<p class="hinweis">Noch sind es Platzhalter statt echter Fotos.</p>
	{/if}

	<Bildbetrachter {fotos} titel={album.titel} bind:index bind:offen />
{/if}

<style>
	.sicht {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		margin: 0 0 var(--abstand-4);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fotos {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(30%, 150px), 1fr));
		gap: 6px;
	}
	.kachel {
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
	.hinweis {
		margin: 0;
		padding-top: var(--abstand-4);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
