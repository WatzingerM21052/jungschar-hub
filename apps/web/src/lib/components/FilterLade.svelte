<script lang="ts">
	import type { Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { filterZu } from '#lib/darstellung/filterwahl.svelte.ts';
	import FilterKnopf from './FilterKnopf.svelte';

	/*
	 * Filter, die am Handy zugeklappt starten (User 23.12.): Sichtbar sind nur
	 * die Suche (`kopf`) und der Knopf „Filter“, die Auswahl klappt darunter
	 * auf. Ab 720 px steht alles offen da und die Hüllen lösen sich auf
	 * (display: contents), die Anordnung bestimmt dann die Seite selbst. In
	 * den Einstellungen lässt sich das Aufklappen auch am PC einschalten.
	 */
	let {
		aktiv = 0,
		kopf,
		karte = true,
		children
	}: {
		/** So viele Filter weichen vom Standard ab (Zahl am Knopf). */
		aktiv?: number;
		kopf: Snippet;
		/** Aus: ohne eigene Fläche, wenn die Seite schon eine Karte darum hat. */
		karte?: boolean;
		children: Snippet;
	} = $props();

	const uid = $props.id();
	let offen = $state(false);
	const schmal = new MediaQuery('max-width: 719px');
	const klapp = $derived(schmal.current || filterZu());
</script>

<div class={['filter-lade', { klapp }]}>
	<div class="kopf">
		{@render kopf()}
		<span class="knopf"><FilterKnopf bind:offen {aktiv} steuert="{uid}-lade" /></span>
	</div>
	<div class={['lade', { offen, karte }]} id="{uid}-lade">
		{@render children()}
	</div>
</div>

<style>
	/* Offen (PC): Die Hüllen lösen sich auf, die Seite ordnet an. */
	.filter-lade:not(.klapp),
	.filter-lade:not(.klapp) > .kopf,
	.filter-lade:not(.klapp) > .lade {
		display: contents;
	}
	.filter-lade:not(.klapp) .knopf {
		display: none;
	}
	.klapp {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		width: 100%;
		min-width: 0;
	}
	.klapp > .kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.klapp > .kopf > :global(label) {
		flex: 1 1 150px;
		min-width: 0;
	}
	.klapp > .kopf > :global(label input) {
		text-overflow: ellipsis;
	}
	.knopf {
		display: inline-flex;
	}
	.klapp > .lade {
		display: none;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-4);
	}
	.klapp > .lade.offen {
		display: flex;
	}
	.klapp > .lade.karte {
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	@media (max-width: 719px) {
		.knopf {
			margin-left: auto;
		}
		.klapp > .lade {
			flex-flow: column nowrap;
			align-items: stretch;
		}
		/* In der Karte je Zeile ein Filter: Name links, Auswahl rechts. */
		.klapp > .lade.karte :global(:is(.wahl, .zahl)) {
			width: 100%;
		}
		.klapp > .lade.karte :global(:is(.wahl, .zahl) > span:first-child),
		.klapp > .lade.karte :global(.wahl label) {
			margin-right: auto;
		}
		.klapp > .lade.karte :global(.wahl > .auswahl) {
			width: 100%;
		}
		.klapp > .lade.karte :global(.mehr) {
			margin-left: auto;
		}
	}
</style>
