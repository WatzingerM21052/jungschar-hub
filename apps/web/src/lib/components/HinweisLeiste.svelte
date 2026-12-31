<script lang="ts">
	import Icon from './Icon.svelte';

	/* Schwebende Leiste mit einem Knopf und „Später“. Handy: über der unteren Navigation, PC: unten rechts. */
	let {
		name,
		text,
		knopf,
		onlos,
		onzu,
		zuText = 'Später'
	}: {
		/** Name der Gruppe für Screenreader. */
		name: string;
		text: string;
		knopf: string;
		onlos: () => void;
		onzu: () => void;
		zuText?: string;
	} = $props();
</script>

<div class="rahmen" role="status" aria-live="polite">
	<div class="hinweis" role="group" aria-label={name}>
		<p>{text}</p>
		<button type="button" class="los" onclick={onlos}>{knopf}</button>
		<button type="button" class="zu" aria-label={zuText} onclick={onzu}>
			<Icon name="x" groesse={20} />
		</button>
	</div>
</div>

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
