<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import AlbumMenue from '#lib/components/galerie/AlbumMenue.svelte';
	import { fotoUrl } from '#lib/components/galerie/fotoUrl.ts';
	import { flushSync } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Bildbetrachter from '#lib/components/galerie/Bildbetrachter.svelte';
	import { SICHT_ICON } from '#lib/components/galerie/sichtbarkeit.ts';
	import { albumFotos, sichtbarkeitKurz } from '#lib/demo/galerie.ts';
	import { albenVerwaltbar, demo } from '#lib/demo/zustand.svelte.ts';
	import { albumAlsNeuigkeitErlaubt } from '#lib/neuigkeiten.ts';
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
	const album = $derived(
		demo.alben.find((a) => a.id === data.id && albumAlsNeuigkeitErlaubt(a, demo.rolle))
	);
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

{#if !album}
	<SeitenKopf titel="Album" />
	<Leer
		bild="lichtung"
		titel="Dieses Album ist nicht für dich freigegeben"
		text="Die Leitung legt bei jedem Album fest, wer es sehen darf."
	/>
{:else}
	<SeitenKopf titel={album.titel} untertitel="{album.datum} · {album.anzahl} Fotos">
		{#snippet aktionen()}
			{#if albenVerwaltbar()}
				<AlbumMenue {album} ongeloescht={() => goto(resolve('/galerie'))} />
			{/if}
		{/snippet}
	</SeitenKopf>
	<p class="sicht">
		<Icon name={SICHT_ICON[album.sichtbarkeit]} groesse={16} />
		Sichtbar für {sichtbarkeitKurz(album.sichtbarkeit)}
	</p>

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
	<p class="hinweis">Testversion: Platzhalter statt echter Fotos.</p>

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
