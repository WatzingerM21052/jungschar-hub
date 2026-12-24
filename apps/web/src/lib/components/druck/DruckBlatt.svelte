<!--
	Gemeinsamer Rahmen der Druckblätter (H8, 23.12.): Kopf mit Logo und Pfarre,
	rechts Art und Datum, unten die Seitenzahl. Den Inhalt gestaltet jedes Blatt
	selbst. Das Blatt entsteht erst beim Drucken (`druck.an`), am Bildschirm
	gibt es nichts doppelt; dann kommt nur dieses Element aufs Papier.

	Schwarz-Weiß ist der Standard, `bunt` färbt Linien, Zahlen und Flächen.
	Ein gemeinsamer Schriftsatz (h1 bis h3, `.liste`, `.zweispaltig` …) steht
	hier, damit alle Blätter zusammenpassen.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { druck } from '#lib/drucken.svelte.ts';
	import { PFARRE } from '#lib/ort.ts';

	let {
		art,
		bunt = false,
		anleitung = false,
		dicht = false,
		seite = 'blatt',
		children
	}: {
		art: string;
		bunt?: boolean;
		/** Satz für Spiel, Ritual und Rezept: Bild, großer Titel, Eckdaten, zwei Spalten. */
		anleitung?: boolean;
		/** Lange Anleitungen: kleineres Bild, engere Zeilen. */
		dicht?: boolean;
		/** `blatt` mit Kopf und Seitenzahl; `bogen` (hoch) und `quer` randlos und ohne Kopf. */
		seite?: 'blatt' | 'bogen' | 'quer';
		children: Snippet;
	} = $props();

	/* Beim Drucken ist es zum Nachladen zu spät: Schriften schon vorher holen. */
	$effect(() => {
		for (const s of ['400', '500', '700']) void document.fonts.load(`${s} 12px 'DM Sans'`);
		void document.fonts.load("400 12px 'DM Serif Display'");
	});

	const heute = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
</script>

<!-- Schon vorher geladen, sonst fehlt das Logo beim ersten Druck. -->
<svelte:head><link rel="preload" as="image" href={zeichen} /></svelte:head>

{#if druck.an}
	<article class={['druckblatt', seite, { bunt, anleitung, dicht }]}>
		{#if seite === 'blatt'}
			<header>
				<img src={zeichen} alt="" />
				<p class="wer"><strong>Katholische Jungschar</strong>{PFARRE}</p>
				<p class="was"><strong>{art}</strong>{heute.format(new Date())}</p>
			</header>
		{/if}
		{@render children()}
	</article>
{/if}

<style>
	.druckblatt {
		display: none;
	}
	@media print {
		@page blatt {
			size: A4 portrait;
			margin: 12mm 13mm 15mm;
			@bottom-right {
				content: 'Seite ' counter(page) ' von ' counter(pages);
				font:
					9pt 'DM Sans',
					sans-serif;
				color: #4c5c5d;
			}
		}
		@page bogen {
			size: A4 portrait;
			margin: 0;
		}
		@page quer {
			size: A4 landscape;
			margin: 0;
		}
		:global(body:has(.druckblatt) *:not(:has(.druckblatt)):not(.druckblatt):not(.druckblatt *)) {
			display: none !important;
		}
		:global(body:has(.druckblatt) *:has(.druckblatt)) {
			display: block !important;
			position: static !important;
			margin: 0 !important;
			padding: 0 !important;
			min-height: 0 !important;
			max-width: none !important;
			background: none !important;
			box-shadow: none !important;
		}
		.druckblatt {
			/* Feste Schrift in jedem Theme, damit jede Vorlage gleich viel Platz braucht. */
			--schrift-text: 'DM Sans', sans-serif;
			--schrift-anzeige: 'DM Serif Display', serif;
			--tinte: #15282a;
			--ton: #15282a;
			--ton-flaeche: #fff;
			--ton-rand: #15282a;
			--haarlinie: #9aa5a6;
			page: blatt;
			display: flex;
			flex-direction: column;
			box-sizing: border-box;
			/* Fast eine ganze Seite, damit Notizen den Rest füllen können. */
			min-height: 266mm;
			color: var(--tinte);
			font-family: var(--schrift-text);
			font-size: 11.5pt;
			line-height: 1.45;
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
		}
		.druckblatt.bogen,
		.druckblatt.quer {
			display: block;
			min-height: 0;
		}
		.druckblatt.bogen {
			page: bogen;
		}
		.druckblatt.quer {
			page: quer;
		}
		.druckblatt.bunt {
			--ton: #007883;
			--ton-flaeche: #d3ecee;
			--ton-rand: #d3ecee;
		}
		header {
			display: flex;
			align-items: center;
			gap: 2.6mm;
			padding-bottom: 3mm;
			border-bottom: 0.4mm solid var(--ton);
			font-size: 9pt;
			line-height: 1.3;
		}
		header img {
			width: 7.7mm;
			height: 8mm;
		}
		.druckblatt:not(.bunt) :global(img) {
			filter: grayscale(1) contrast(1.4);
		}
		header p {
			margin: 0;
		}
		header strong {
			display: block;
		}
		.wer {
			flex: 1;
		}
		.wer strong {
			font-family: var(--schrift-anzeige);
			font-weight: 400;
			font-size: 12pt;
		}
		.was {
			text-align: right;
		}
		.was strong {
			font-size: 10.5pt;
			color: var(--ton);
		}

		/* Gemeinsamer Satz für alle Blätter. */
		.druckblatt :global(:is(h1, h2, h3, p, ul, ol, dl, dd)) {
			margin: 0;
			padding: 0;
		}
		.druckblatt :global(:is(h1, h2, h3)) {
			font-family: var(--schrift-anzeige);
			font-weight: 400;
			line-height: 1.15;
			text-wrap: balance;
			break-after: avoid;
		}
		.druckblatt :global(h1) {
			font-size: 32pt;
			line-height: 1.08;
		}
		.druckblatt :global(h2) {
			font-size: 17pt;
			color: var(--ton);
		}
		.druckblatt :global(h3) {
			font-size: 14.5pt;
		}
		.druckblatt :global(:is(ul, ol)) {
			list-style: none;
		}
		.druckblatt :global(li) {
			break-inside: avoid;
		}
		.druckblatt :global(.fakten) {
			display: flex;
			flex-wrap: wrap;
			gap: 1.5mm 7mm;
			font-weight: 700;
			font-size: 11pt;
		}
		.druckblatt :global(.fakten li) {
			display: flex;
			align-items: center;
			gap: 1.8mm;
			white-space: nowrap;
		}
		/* Zum Abhaken mit dem Stift. */
		.druckblatt :global(.haken li) {
			display: grid;
			grid-template-columns: 4mm minmax(0, 1fr);
			gap: 2.5mm;
			margin-top: 2.2mm;
			font-size: 11pt;
			line-height: 1.4;
		}
		.druckblatt :global(.haken li::before),
		.druckblatt :global(.kasten) {
			content: '';
			box-sizing: border-box;
			width: 4mm;
			height: 4mm;
			margin-top: 0.7mm;
			border: 0.4mm solid var(--tinte);
			border-radius: 0.8mm;
		}
		.druckblatt :global(.punkte li) {
			margin-top: 1.6mm;
			font-size: 11pt;
			line-height: 1.4;
		}
		.druckblatt :global(small) {
			display: block;
			font-size: 9pt;
			color: #4c5c5d;
		}
		.druckblatt :global(.achtung) {
			margin-top: 4mm;
			padding: 2.2mm 4mm 2.6mm;
			border: 0.5mm solid var(--tinte);
			border-radius: 2.5mm;
			break-inside: avoid;
		}
		.druckblatt :global(.achtung .punkte) {
			columns: 2;
			column-gap: 7mm;
		}
		.druckblatt :global(.achtung .punkte:has(> li:only-child)) {
			columns: 1;
		}
		.druckblatt :global(.achtung li) {
			margin: 0;
			padding-top: 1mm;
			font-size: 10.5pt;
			line-height: 1.32;
		}
		.druckblatt.bunt :global(.achtung) {
			border-color: #e0a800;
			background: #fff1c9;
		}
		.druckblatt :global(.achtung h2) {
			font-size: 14pt;
			color: var(--tinte);
		}
		/* Anleitungen: Spiel, Ritual und Rezept. */
		.druckblatt.anleitung :global(.bild) {
			height: 33mm;
			margin-top: 4mm;
			border-radius: 3.5mm;
			overflow: hidden;
		}
		.druckblatt.anleitung :global(h1) {
			margin-top: 8mm;
		}
		.druckblatt.anleitung :global(h1.mit-bild) {
			margin-top: 5mm;
		}
		.druckblatt.anleitung :global(.kurz) {
			margin-top: 2mm;
			font-size: 13pt;
		}
		.druckblatt.anleitung :global(.fakten) {
			justify-content: space-between;
			margin-top: 5mm;
			padding: 3mm 0;
			border-block: 0.4mm solid var(--ton);
		}
		.druckblatt.anleitung :global(h1.mit-bild ~ .fakten) {
			padding: 3mm 4mm;
			border: 0;
			border-radius: 3mm;
			background: var(--ton-flaeche);
		}
		.druckblatt.anleitung :global(.spalten) {
			display: grid;
			grid-template-columns: 52mm minmax(0, 1fr);
			gap: 9mm;
			margin-top: 6mm;
		}
		.druckblatt.anleitung :global(.weiter) {
			margin-top: 6mm;
		}
		.druckblatt.anleitung :global(.ohne) {
			margin-top: 2mm;
			font-size: 11pt;
		}
		.druckblatt.anleitung :global(.schritte) {
			margin-top: 2.5mm;
		}
		.druckblatt.anleitung :global(.schritte li) {
			display: grid;
			grid-template-columns: 12mm minmax(0, 1fr);
			align-items: baseline;
			padding: 2.8mm 0;
			border-top: 0.25mm solid var(--haarlinie);
			font-size: 13pt;
		}
		.druckblatt.anleitung :global(.schritte b) {
			font-family: var(--schrift-anzeige);
			font-weight: 400;
			font-size: 23pt;
			line-height: 1;
			color: var(--ton);
		}
		.druckblatt.dicht :global(.bild) {
			height: 25mm;
		}
		.druckblatt.dicht :global(:is(h1, h1.mit-bild)) {
			margin-top: 4mm;
			font-size: 25pt;
		}
		.druckblatt.dicht :global(.kurz) {
			margin-top: 1mm;
			font-size: 11.5pt;
		}
		.druckblatt.dicht :global(.fakten),
		.druckblatt.dicht :global(h1.mit-bild ~ .fakten) {
			margin-top: 3mm;
			padding-block: 2mm;
		}
		.druckblatt.dicht :global(.spalten) {
			margin-top: 4mm;
		}
		.druckblatt.dicht :global(.schritte li) {
			padding: 1.5mm 0;
			font-size: 11pt;
			line-height: 1.35;
		}
		.druckblatt.dicht :global(.schritte b) {
			font-size: 17pt;
		}
		.druckblatt.anleitung :global(.quelle) {
			margin-top: 5mm;
			font-size: 9pt;
		}
		/* Linien zum Mitschreiben füllen den Rest der Seite; bei zu wenig Platz fallen sie weg. */
		.druckblatt :global(.notizen) {
			flex: 1 1 0;
			min-height: 0;
			max-height: 90mm;
			overflow: hidden;
			break-inside: avoid;
			container-type: size;
		}
		.druckblatt :global(.notizen h2) {
			padding-top: 6mm;
		}
		.druckblatt :global(.notizen i) {
			display: block;
			box-sizing: border-box;
			height: 8.5mm;
			border-bottom: 0.25mm solid var(--haarlinie);
		}
		@container (max-height: 32mm) {
			.druckblatt :global(.notizen > *) {
				display: none;
			}
		}
	}
</style>
