<script lang="ts">
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import type { Snippet } from 'svelte';
	import type { ArchivBereich } from '#lib/archiv.ts';
	import ArchivLink from '#lib/components/ArchivLink.svelte';

	let {
		titel,
		untertitel,
		unter,
		ueber,
		aktionen,
		bild,
		info,
		archiv,
		schmal = false
	}: {
		titel: string;
		untertitel?: string;
		/** Untertitel mit Auszeichnung (z. B. fett), statt `untertitel`. */
		unter?: Snippet;
		ueber?: string;
		aktionen?: Snippet;
		/** Kleines Bild links neben dem Titel. */
		bild?: Snippet;
		/** ⓘ direkt hinter dem Titel (Design-Runde B2), außerhalb der Überschrift. */
		info?: Snippet;
		/** Leises Uhr-Symbol hinter dem Titel, führt ins Archiv dieses Bereichs (Designplan 29.11.). */
		archiv?: ArchivBereich;
		/**
		 * Seite mit schmalem Inhalt (Texte, kurze Listen): Der Rahmen begrenzt dann
		 * den ganzen Inhalt und stellt ihn mittig, statt links im breiten Rahmen.
		 */
		schmal?: boolean;
	} = $props();
</script>

<header class="seitenkopf" class:mit-bild={!!bild} data-breite={schmal ? 'schmal' : undefined}>
	{@render bild?.()}
	<div class="text">
		{#if ueber}<span class="ueber">{ueber}</span>{/if}
		{#if info || archiv}
			<div class="titelzeile">
				<h1>{titel}</h1>
				{@render info?.()}
				{#if archiv && routeOffen('/archiv')}<ArchivLink bereich={archiv} />{/if}
			</div>
		{:else}
			<h1>{titel}</h1>
		{/if}
		{#if unter}<p>{@render unter()}</p>{:else if untertitel}<p>{untertitel}</p>{/if}
	</div>
	{#if aktionen}<div class="aktionen">{@render aktionen()}</div>{/if}
</header>

<style>
	.seitenkopf {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3) var(--abstand-5);
		justify-content: space-between;
		align-items: flex-end;
		padding-bottom: var(--abstand-5);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	/* Mit Bild davor bleibt der Titel daneben, auch am Handy. */
	.mit-bild > .text {
		flex: 1 1 180px;
		align-self: center;
	}
	.ueber {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(30px, 4.5vw, 42px);
		line-height: 1.05;
	}
	p {
		margin: 0;
		color: var(--text-leise);
		max-width: 60ch;
	}
	.aktionen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	/* Kein Knopf für diese Rolle: keine leere Zeile am Handy. */
	.aktionen:empty {
		display: none;
	}
	/* Das ⋯ liegt direkt auf dem Himmel: eigene Fläche, sonst geht es auf Mond und Wolken unter. */
	.aktionen :global(.ausloeser:not(.mit-text, .eigen)) {
		background: var(--flaeche);
		color: var(--text);
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
	}
	.aktionen :global(.ausloeser:not(.mit-text, .eigen):is(:hover, [aria-expanded='true'])) {
		background: var(--akzent-hell);
	}
</style>
