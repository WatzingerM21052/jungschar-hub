<script lang="ts">
	import type { Snippet } from 'svelte';
	import FilterKnopf from './FilterKnopf.svelte';

	/*
	 * Filter, die am Handy zugeklappt starten (User 23.12.): Sichtbar sind nur
	 * die Suche (`kopf`) und der Knopf „Filter“, die Auswahl klappt darunter
	 * auf. Ab 720 px steht alles offen da und die Hüllen lösen sich auf
	 * (display: contents), die Anordnung bestimmt dann die Seite selbst.
	 * Nur CSS, damit beim Laden nichts springt.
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
</script>

<div class="filter-lade">
	<div class="kopf">
		{@render kopf()}
		<span class="knopf"><FilterKnopf bind:offen {aktiv} steuert="{uid}-lade" /></span>
	</div>
	<div class={['lade', { offen, karte }]} id="{uid}-lade">
		{@render children()}
	</div>
</div>

<style>
	.filter-lade,
	.kopf,
	.lade {
		display: contents;
	}
	.knopf {
		display: none;
	}
	@media (max-width: 719px) {
		.filter-lade {
			display: flex;
			flex-direction: column;
			gap: var(--abstand-2);
			width: 100%;
			min-width: 0;
		}
		.kopf {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: var(--abstand-2);
		}
		.kopf > :global(label) {
			flex: 1 1 150px;
			min-width: 0;
		}
		.kopf > :global(label input) {
			text-overflow: ellipsis;
		}
		.knopf {
			display: inline-flex;
			margin-left: auto;
		}
		.lade {
			display: none;
		}
		.lade.offen {
			display: flex;
			flex-direction: column;
			gap: var(--abstand-2);
		}
		.lade.karte {
			padding: var(--abstand-3) var(--abstand-4);
			border: 1px solid var(--farbe-linie);
			border-radius: var(--radius-gross);
			background: var(--flaeche);
		}
		/* In der Karte je Zeile ein Filter: Name links, Auswahl rechts. */
		.lade.karte :global(:is(.wahl, .zahl)) {
			width: 100%;
		}
		.lade.karte :global(:is(.wahl, .zahl) > span:first-child),
		.lade.karte :global(.wahl label) {
			margin-right: auto;
		}
		.lade.karte :global(.wahl > .auswahl) {
			width: 100%;
		}
		.lade.karte :global(.mehr) {
			margin-left: auto;
		}
	}
</style>
