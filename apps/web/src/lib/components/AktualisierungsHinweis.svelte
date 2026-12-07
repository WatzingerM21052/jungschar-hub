<script lang="ts">
	import { aktualisieren, pwa } from '#lib/pwa/zustand.svelte.ts';
	import Icon from './Icon.svelte';

	/*
	 * „Neue Version verfügbar“ (Rework P9e2, Spez. §2): erscheint, sobald eine
	 * neue Version geladen ist und wartet. Erst der Klick auf „Aktualisieren“
	 * schaltet um und lädt neu; „Später“ blendet die Leiste bis zum nächsten
	 * Start aus. Handy: über der unteren Navigation, PC: unten rechts.
	 */
	let spaeter = $state(false);
</script>

<!--
	Der Statusbereich entsteht erst mit dem Hinweis: Ein zweiter, dauerhaft leerer
	`role="status"` neben den Meldungen wäre auf jeder Seite ein Bereich ohne Inhalt.
-->
{#if pwa.neueVersion && !spaeter}
	<div class="rahmen" role="status" aria-live="polite">
		<div class="hinweis" role="group" aria-label="Neue Version">
			<p>Neue Version verfügbar.</p>
			<button type="button" class="los" onclick={aktualisieren}>Aktualisieren</button>
			<button type="button" class="zu" aria-label="Später" onclick={() => (spaeter = true)}>
				<Icon name="x" groesse={20} />
			</button>
		</div>
	</div>
{/if}

<style>
	.rahmen {
		position: fixed;
		left: 50%;
		bottom: calc(80px + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		/* Unter den kurzen Meldungen (30), über dem Inhalt. */
		z-index: 29;
		width: min(440px, calc(100vw - 32px));
		pointer-events: none;
	}
	@media (min-width: 960px) {
		.rahmen {
			left: auto;
			right: 28px;
			bottom: 28px;
			transform: none;
			width: auto;
		}
	}
	.hinweis {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 52px;
		padding: var(--abstand-1) var(--abstand-1) var(--abstand-1) var(--abstand-4);
		background: var(--navigation);
		color: var(--auf-navigation);
		border-radius: var(--radius-mittel);
		font-weight: 500;
		box-shadow: var(--schatten-schwebend);
		pointer-events: auto;
	}
	p {
		margin: 0;
		flex: 1;
	}
	button {
		min-height: 44px;
		border: none;
		font: inherit;
		font-weight: 700;
		color: inherit;
		cursor: pointer;
	}
	.los {
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-pille);
		background: transparent;
		box-shadow: inset 0 0 0 1.5px currentColor;
		white-space: nowrap;
	}
	.zu {
		display: inline-grid;
		place-items: center;
		width: 44px;
		padding: 0;
		border-radius: 50%;
		background: transparent;
	}
	button:is(:hover, :active) {
		background: rgb(255 255 255 / 0.16);
	}
	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
</style>
