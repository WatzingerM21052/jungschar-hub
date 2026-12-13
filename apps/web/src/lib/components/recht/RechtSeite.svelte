<script lang="ts">
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { RECHT, type RechtSeite } from '#lib/recht.ts';
	import RechtAktenblatt from './RechtAktenblatt.svelte';
	import RechtDokument from './RechtDokument.svelte';
	import RechtKurz from './RechtKurz.svelte';
	import RechtReiter from './RechtReiter.svelte';
	import RechtSchaukasten from './RechtSchaukasten.svelte';
	import RechtSchlicht from './RechtSchlicht.svelte';

	/*
	 * Gerüst der drei Rechtsseiten (Design-Runde 13.12.): Kopf, Umschalter und
	 * die gewählte Form (Design „recht“, gilt für alle drei). Der Schaukasten
	 * bringt seinen eigenen Umschalter mit (die drei Aushänge).
	 */
	let { seite }: { seite: RechtSeite } = $props();
	const e = $derived(RECHT[seite]);
	const form = $derived(design('recht'));
	const FORMEN = {
		dokument: RechtDokument,
		aktenblatt: RechtAktenblatt,
		schaukasten: RechtSchaukasten,
		kurz: RechtKurz,
		schlicht: RechtSchlicht
	} as const;
	const Form = $derived(FORMEN[form as keyof typeof FORMEN] ?? RechtDokument);
</script>

<svelte:head><title>{e.titel} · Jungschar-Hub</title></svelte:head>

<div class="recht" data-seite={seite}>
	<SeitenKopf titel={e.titel} untertitel={e.zweck} />
	{#if form !== 'schaukasten'}<RechtReiter aktuell={seite} />{/if}
	<Form {seite} />
</div>

<style>
	/* Farbe je Seite, in jeder Form gleich: Impressum Petrol, Datenschutz Grün, Regeln Ocker. */
	.recht {
		--ton-impressum: var(--akzent);
		--ton-datenschutz: #3b7a3f;
		--ton-nutzungsbedingungen: #8a6a2f;
		max-width: 1080px;
	}
	.recht[data-seite='impressum'] {
		--ton: var(--ton-impressum);
	}
	.recht[data-seite='datenschutz'] {
		--ton: var(--ton-datenschutz);
	}
	.recht[data-seite='nutzungsbedingungen'] {
		--ton: var(--ton-nutzungsbedingungen);
	}
	:global(:root[data-modus='dunkel']) .recht {
		--ton-datenschutz: #92c995;
		--ton-nutzungsbedingungen: #dcbb7c;
	}
</style>
