<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';

	// Testversion: bewusst keine Fotos. Alben zeigen nur Titel und Anzahl.
	const alben = [
		{ id: 'erntedank', titel: 'Erntedank', datum: '4. Oktober 2026', anzahl: 18, farbe: '#a17d49' },
		{
			id: 'start',
			titel: 'Jungschar-Start',
			datum: '26. September 2026',
			anzahl: 32,
			farbe: '#007883'
		},
		{ id: 'lager-2026', titel: 'Lager 2026', datum: 'Juli 2026', anzahl: 124, farbe: '#3b7a3f' }
	];
</script>

<svelte:head><title>Galerie · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Galerie"
	untertitel="Fotos von Aktionen, nur für die Familien, die dabei waren."
/>

<InfoBox titel="So schützen wir die Fotos">
	Ein Kind ist nur auf Fotos zu sehen, wenn die Familie zugestimmt hat. Alben sehen nur Familien,
	deren Kinder dabei waren. Zwei Leiter*innen geben jedes Foto frei, und nach 12 Monaten wird es
	gelöscht.
</InfoBox>

<ul class="alben">
	{#each alben as album (album.id)}
		<li class="album">
			<div class="cover" style="--farbe: {album.farbe}" aria-hidden="true">
				<i></i><i></i><i></i>
			</div>
			<div class="text">
				<h2>{album.titel}</h2>
				<p>{album.datum} · {album.anzahl} Fotos</p>
			</div>
		</li>
	{/each}
</ul>
<p class="hinweis">In der Testversion sind bewusst keine Fotos hinterlegt.</p>

<style>
	.alben {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
		gap: 14px;
	}
	.album {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 12px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.cover {
		aspect-ratio: 16 / 10;
		border-radius: 18px;
		display: grid;
		grid-template-columns: 2fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: 4px;
		overflow: hidden;
	}
	.cover i {
		background: color-mix(in srgb, var(--farbe) 35%, #ffffff);
	}
	.cover i:first-child {
		grid-row: span 2;
		background: color-mix(in srgb, var(--farbe) 60%, #ffffff);
	}
	.text {
		padding: 0 4px 4px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
	}
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.hinweis {
		padding-top: 16px;
	}
</style>
