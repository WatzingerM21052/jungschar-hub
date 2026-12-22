<script lang="ts">
	import { bereichBilder } from '#lib/bilder.ts';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import UebersichtKarten from '#lib/components/UebersichtKarten.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { albumAlsNeuigkeitErlaubt } from '#lib/neuigkeiten.ts';
	import { pcKategorien } from '#lib/navigation.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';

	/*
	 * Kategorieübersicht „Entdecken“ (Rework P3, Spez. §5) nach dem Muster von
	 * `/aktivitaeten`. Die Karten kommen aus `pcKategorien` wie in der
	 * Seitenleiste, die Zahlen aus den vorhandenen Testdaten.
	 */
	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const kategorie = $derived(
		pcKategorien(
			rolle,
			rolle === 'leitung' && !!sicht.elternKonto,
			rolle === 'leitung' && sicht.leitung ? leitungsWerkzeuge(ich()) : []
		).find((b) => b.art === 'kategorie' && b.id === 'entdecken')
	);

	const vorschau = $derived({
		// Wie `/galerie`: nur Alben, die das Konto sieht (Review F2, endgültig mit Backend #38).
		galerie: mehrzahl(
			demo.alben.filter((a) => albumAlsNeuigkeitErlaubt(a, demo.rolle)).length,
			'Album',
			'Alben'
		),
		ideen: [
			mehrzahl(demo.spiele.length, 'Spiel', 'Spiele'),
			mehrzahl(demo.gruppenstunden.length, 'Stunde', 'Stunden'),
			mehrzahl(demo.spielgeschichten.length, 'Geschichte', 'Geschichten')
		].join(' · '),
		fundbuero: mehrzahl(demo.fundstuecke.length, 'Fundstück', 'Fundstücke')
	});
</script>

<svelte:head><title>Entdecken · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Entdecken" untertitel="Fotos, die Ideenkiste, Fundsachen und Vergangenes." />

{#if kategorie?.art === 'kategorie'}
	<UebersichtKarten eintraege={kategorie.eintraege} {vorschau} bilder={bereichBilder} />
{/if}
