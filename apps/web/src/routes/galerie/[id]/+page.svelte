<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import AlbumMenue from '#lib/components/galerie/AlbumMenue.svelte';
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import GalerieFehlt from '#lib/components/galerie/GalerieFehlt.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import FotoRaster from '#lib/components/galerie/FotoRaster.svelte';
	import AlbumFotosLeitung from '#lib/components/galerie/AlbumFotosLeitung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { SICHT_ICON } from '#lib/components/galerie/sichtbarkeit.ts';
	import { albumFotos, sichtbarkeitKurz } from '#lib/demo/galerie.ts';
	import { alsAlbumFoto, fotosHolen, type ServerFoto } from '#lib/testraum/fotos.ts';
	import { galerieErreichbar, galerieLaden, serverGalerie } from '#lib/echt/galerie.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { alben, galerieLeitung } from '#lib/galerie.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import type { PageProps } from './$types';

	/*
	 * Albumansicht (Entwurfsrunde 30.11.), das Raster steht in `FotoRaster`.
	 * Sichtbar nur, wenn das Konto das Album auch in der Galerie sieht.
	 */
	let { data }: PageProps = $props();
	const liste = $derived(alben());
	const album = $derived(liste?.find((a) => a.id === data.id));
	/* Im echten Konto (Entscheidung 0029) kommen die Fotos eigens vom Server. */
	let vomServer = $state.raw<{ album: string; fotos: ServerFoto[] }>();
	let fotosFehlen = $state(false);
	async function fotosLaden() {
		const id = data.id;
		const e = await fotosHolen(id);
		if (id !== data.id) return;
		fotosFehlen = !e;
		if (e) vomServer = { album: id, fotos: e.fotos };
	}
	const laden = () => Promise.all([galerieLaden(), fotosLaden()]);
	onMount(() => {
		if (geraet.echt) void laden();
	});
	const amServer = $derived(vomServer?.album === data.id ? vomServer.fotos : undefined);
	const fotos = $derived(
		geraet.echt ? (amServer ?? []).map((f) => alsAlbumFoto(f)) : album ? albumFotos(album) : []
	);
	let leitungsTeil = $state<AlbumFotosLeitung>();
	const anzahl = $derived(amServer?.length ?? album?.anzahl ?? 0);
	/** „ · 12 Fotos · 1 Video“ */
	const umfang = $derived.by(() => {
		const videos = amServer?.filter((f) => f.sekunden).length ?? 0;
		return [
			anzahl - videos && mehrzahl(anzahl - videos, 'Foto', 'Fotos'),
			videos && mehrzahl(videos, 'Video', 'Videos')
		]
			.filter(Boolean)
			.map((t) => ` · ${t}`)
			.join('');
	});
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
	<SeitenKopf titel={album.titel} untertitel="{album.datum}{umfang}">
		{#snippet aktionen()}
			{#if galerieLeitung()}
				{#if geraet.echt && serverGalerie()?.fotos}
					<Knopf variante="haupt" onclick={() => leitungsTeil?.hinzufuegen()}
						><Icon name="plus" groesse={18} /> Fotos hinzufügen</Knopf
					>
				{/if}
				<AlbumMenue {album} ongeloescht={() => goto(resolve('/galerie'))} />
			{/if}
		{/snippet}
	</SeitenKopf>
	<p class="sicht">
		<Icon name={SICHT_ICON[album.sichtbarkeit]} groesse={16} />
		{#if album.sichtbarkeit === 'oeffentlich'}
			<span
				>Öffentlich, auch ohne Einloggen
				{#if galerieLeitung()}·
					<a href="{resolve('/alben')}?album={encodeURIComponent(album.id)}">So sehen es Besucher</a
					>{/if}</span
			>
		{:else}
			Sichtbar für {sichtbarkeitKurz(album.sichtbarkeit)}
		{/if}
	</p>

	{#if geraet.echt && galerieLeitung() && amServer}
		<AlbumFotosLeitung
			bind:this={leitungsTeil}
			album={album.id}
			fotos={amServer}
			an={!!serverGalerie()?.fotos}
			{laden}
		/>
	{/if}

	{#if geraet.echt && !amServer}
		{#if fotosFehlen}
			<Leer titel="Die Fotos sind gerade nicht erreichbar" text="Prüfe die Verbindung.">
				{#snippet aktion()}<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf
					>{/snippet}
			</Leer>
		{:else}<Ladegeruest />{/if}
	{:else if fotos.length === 0}
		<Leer
			bild="lichtung"
			titel="Noch keine Fotos"
			text="Das Album ist angelegt, die Fotos kommen noch."
		/>
	{:else}
		<FotoRaster
			{fotos}
			titel={album.titel}
			{marke}
			werkzeuge={geraet.echt && galerieLeitung() ? werkzeuge : undefined}
		/>
		{#if !geraet.echt}<p class="hinweis">Noch sind es Platzhalter statt echter Fotos.</p>{/if}
	{/if}

	{#snippet werkzeuge(i: number)}
		{@const s = amServer?.[i]}
		{#if s}
			{#if s.frei}
				<button
					type="button"
					class="werkzeug"
					aria-label="Freigabe zurücknehmen"
					title="Freigabe zurücknehmen"
					onclick={() => void leitungsTeil?.freigabe(s.id, false)}
					><Icon name="eye-off" groesse={20} /></button
				>
			{:else if s.darfFreigeben}
				<button
					type="button"
					class="werkzeug"
					aria-label="Foto freigeben"
					title="Foto freigeben"
					onclick={() => void leitungsTeil?.freigabe(s.id, true)}
					><Icon name="check" groesse={20} /></button
				>
			{/if}
			<button
				type="button"
				class="werkzeug"
				aria-label="Foto bearbeiten"
				title="Foto bearbeiten"
				onclick={() => leitungsTeil?.bearbeiten(s.id)}><Icon name="pencil" groesse={20} /></button
			>
			<button
				type="button"
				class="werkzeug"
				aria-label="Foto löschen"
				title="Foto löschen"
				onclick={() => void leitungsTeil?.loeschen(s.id)}><Icon name="trash" groesse={20} /></button
			>
		{/if}
	{/snippet}
	{#snippet marke(i: number)}
		{@const s = amServer?.[i]}
		{#if s?.frei === false}
			<span class="marke"><Icon name="clock" groesse={14} /> wartet</span>
		{:else if s?.frei && !s.sichtbar && serverGalerie()?.fotos}
			<span class="marke"><Icon name="eye-off" groesse={14} /> verborgen</span>
		{/if}
	{/snippet}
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
	.marke {
		position: absolute;
		left: 6px;
		bottom: 6px;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 8px;
		border-radius: var(--radius-pille);
		background: rgb(13 23 24 / 0.82);
		color: #fff;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	/* Im dunklen Bildbetrachter, wie dessen eigene runde Knöpfe. */
	.werkzeug {
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.1);
		color: #fff;
		cursor: pointer;
	}
	.werkzeug:hover {
		background: rgb(255 255 255 / 0.2);
	}
	.werkzeug:focus-visible {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: 2px;
	}
	.hinweis {
		margin: 0;
		padding-top: var(--abstand-4);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
