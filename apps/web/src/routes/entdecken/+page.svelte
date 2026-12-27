<script lang="ts">
	import { meineKategorie } from '#lib/demo/menue.svelte.ts';
	import { bereichBilder } from '#lib/bilder.ts';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import UebersichtKarten from '#lib/components/UebersichtKarten.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { funde } from '#lib/fundbuero.svelte.ts';
	import { albumAlsNeuigkeitErlaubt } from '#lib/neuigkeiten.ts';

	/*
	 * Kategorieübersicht „Entdecken“ (Rework P3, Spez. §5) nach dem Muster von
	 * `/aktivitaeten`. Die Karten kommen aus `pcKategorien` wie in der
	 * Seitenleiste, die Zahlen aus den vorhandenen Testdaten.
	 */
	const kategorie = $derived(meineKategorie('entdecken'));

	const fundstuecke = $derived(funde());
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
		...(fundstuecke && {
			fundbuero: mehrzahl(fundstuecke.length, 'Fundstück', 'Fundstücke')
		})
	});
</script>

<svelte:head><title>Entdecken · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Entdecken" untertitel="Fotos, die Ideenkiste, Fundsachen und Vergangenes." />

{#if kategorie}
	<UebersichtKarten eintraege={kategorie.eintraege} {vorschau} bilder={bereichBilder} />
{/if}
