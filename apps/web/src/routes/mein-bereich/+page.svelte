<script lang="ts">
	import { meineKategorie } from '#lib/demo/menue.svelte.ts';
	import { untrack } from 'svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import UebersichtKarten from '#lib/components/UebersichtKarten.svelte';
	import { bereichBetreten } from '#lib/demo/bereich.svelte.ts';
	import { familie } from '#lib/demo/familie.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { familienInfos, istGelesen } from '#lib/post/meine.svelte.ts';

	/*
	 * Kategorieübersicht „Mein Bereich“ (Rework P3, Spez. §5). Sie gehört zum
	 * Familienbereich (`bereichVon`): Eine GL, die zugleich Elternteil ist,
	 * sieht hier ihre eigenen Kinder. Wie die Familien-Layouts vor dem ersten
	 * Rendern, damit die Zahlen gleich unter der richtigen Rolle stehen.
	 */
	untrack(() => bereichBetreten('familie'));

	const kategorie = $derived(meineKategorie('bereich'));

	const kinder = $derived(familie.kinder);
	// Dieselben Regeln wie die Seiten selbst: ungelesene Infos wie „Bitte erledigen“,
	// Abzeichen wie im Abenteuer-Pass (nur solche aus dem Katalog).
	const ungelesen = $derived(
		familienInfos(kinder.flatMap((k) => k.gruppen)).filter((i) => !istGelesen('info', i.id)).length
	);
	const abzeichen = $derived(
		kinder.reduce((summe, k) => summe + (demo.abzeichen[k.id]?.length ?? 0), 0)
	);
	/* Bilder wie auf „Entdecken“ (24.12.): Kinder, Post der Leitung, Lager-Erlebnisse. */
	const bilder = {
		kinder: 'bilder/alben/start.svg',
		infos: 'bilder/briefe/erinnerung.svg',
		pass: 'bilder/alben/lager-2026.svg'
	} as const;
	const vorschau = $derived({
		kinder: mehrzahl(kinder.length, 'Kind', 'Kinder'),
		infos: ungelesen > 0 ? mehrzahl(ungelesen, 'neue Info', 'neue Infos') : 'Alles gelesen',
		pass: `${mehrzahl(abzeichen, 'Abzeichen', 'Abzeichen')} insgesamt`
	});
</script>

<svelte:head><title>Mein Bereich · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Mein Bereich" />

{#if kategorie}
	<UebersichtKarten eintraege={kategorie.eintraege} {vorschau} {bilder} />
{:else}
	<Leer
		titel="Hier gibt es für dein Konto nichts."
		text="Mein Bereich gibt es für Eltern, Jugendliche und Mitglieder."
	/>
{/if}
