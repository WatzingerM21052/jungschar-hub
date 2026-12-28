<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { albumBild, bildSrc } from '#lib/bilder.ts';
	import FotoRaster from '#lib/components/galerie/FotoRaster.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { albumFotos, albumTagText, type AlbumFoto } from '#lib/demo/galerie.ts';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import {
		alsOffenesFoto,
		offeneAdresse,
		offeneAlbenHolen,
		offeneFotosHolen
	} from '#lib/testraum/alben.ts';
	import { geraet } from '#lib/testraum/art.ts';

	/*
	 * Alben der Stufe „Öffentlich“ für alle, auch ohne Einloggen (Entscheidung
	 * 0029). Echte Alben gehen vor, auch wenn jemand nebenbei die Testversion
	 * offen hat; erst dann kommen deren erfundene. Welches Album offen ist, steht in der Adresse, damit man es verschicken kann.
	 */
	type Eintrag = { id: string; titel: string; datum: string; anzahl: number; bild: string };
	const gewaehlt = $derived(page.url.searchParams.get('album'));

	let vomServer = $state.raw<Eintrag[]>();
	let fotosVomServer = $state.raw<{ album: string; fotos: AlbumFoto[] }>();
	let fehlt = $state(false);

	async function laden(album: string | null) {
		const [liste, fotos] = await Promise.all([
			offeneAlbenHolen(),
			album ? offeneFotosHolen(album) : null
		]);
		fehlt = !liste;
		if (!liste) return;
		vomServer = liste.alben.map((a) => ({
			id: a.id,
			titel: a.titel,
			datum: albumTagText(a.tag),
			anzahl: a.anzahl,
			bild: offeneAdresse(a.titelfoto, 'klein')
		}));
		if (album) fotosVomServer = { album, fotos: (fotos?.fotos ?? []).map(alsOffenesFoto) };
	}
	$effect(() => void laden(gewaehlt));

	const testAlben = $derived(
		!geraet.echt && sitzung.angemeldet
			? demo.alben.filter((a) => a.sichtbarkeit === 'oeffentlich')
			: []
	);
	const testAlbum = $derived(testAlben.find((a) => a.id === gewaehlt));
	const zurTest = $derived(
		gewaehlt ? !!testAlbum : testAlben.length > 0 && !vomServer?.length && (fehlt || !!vomServer)
	);
	const alben = $derived<Eintrag[] | undefined>(
		zurTest ? testAlben.map((a) => ({ ...a, bild: bildSrc(albumBild(a), 'gross') })) : vomServer
	);
	const album = $derived(alben?.find((a) => a.id === gewaehlt));
	const fotos = $derived(
		testAlbum
			? albumFotos(testAlbum)
			: fotosVomServer?.album === gewaehlt
				? fotosVomServer?.fotos
				: undefined
	);
</script>

<svelte:head>
	<title>{album ? `${album.titel} · ` : ''}Fotos · Jungschar-Hub</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if gewaehlt}
	<RueckLink href={resolve('/alben')} text="Alle Alben" bezeichnung="Zurück zu allen Alben" />
{/if}

{#if fehlt && !zurTest}
	<SeitenKopf titel="Fotos" />
	<Leer titel="Die Fotos sind gerade nicht erreichbar" text="Prüfe die Verbindung.">
		{#snippet aktion()}<Knopf onclick={() => void laden(gewaehlt)}>Noch einmal versuchen</Knopf
			>{/snippet}
	</Leer>
{:else if !alben || (gewaehlt && !fotos)}
	<SeitenKopf titel="Fotos" />
	<Ladegeruest />
{:else if gewaehlt}
	{#if album && fotos?.length}
		<SeitenKopf
			titel={album.titel}
			untertitel="{album.datum} · {mehrzahl(fotos.length, 'Foto', 'Fotos')}"
		/>
		{#key album.id}<FotoRaster {fotos} titel={album.titel} />{/key}
	{:else}
		<SeitenKopf titel="Album" />
		<Leer
			bild="lichtung"
			titel="Dieses Album ist nicht öffentlich"
			text="Vielleicht siehst du es, wenn du dich einloggst."
		/>
	{/if}
{:else}
	<SeitenKopf titel="Fotos" untertitel="Aus dem Leben der Jungschar." />
	{#if alben.length}
		<ul class="alben">
			{#each alben as a (a.id)}
				<li>
					<img src={a.bild} alt="" width="480" height="360" loading="lazy" />
					<h2><a href="{resolve('/alben')}?album={encodeURIComponent(a.id)}">{a.titel}</a></h2>
					<p>{a.datum} · {mehrzahl(a.anzahl, 'Foto', 'Fotos')}</p>
				</li>
			{/each}
		</ul>
	{:else}
		<Leer
			bild="lichtung"
			titel="Noch keine öffentlichen Alben"
			text="Mit Konto findest du in der Galerie vielleicht schon mehr."
		/>
	{/if}
{/if}

<style>
	.alben {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
		gap: var(--abstand-5);
	}
	li {
		position: relative;
	}
	img {
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		border: 6px solid #fff;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		box-shadow: 0 4px 14px rgb(21 40 42 / 0.16);
		transition: border-color 0.15s;
	}
	li:hover img,
	li:has(a:focus-visible) img {
		border-color: var(--farbe-petrol-100);
	}
	h2 {
		margin: var(--abstand-2) 0 0;
		font-size: var(--text-h3);
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	/* Die ganze Karte ist klickbar. */
	a::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius-mittel);
	}
	a:focus-visible {
		outline: none;
	}
	a:focus-visible::after {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	p {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
