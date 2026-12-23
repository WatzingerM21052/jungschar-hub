<script lang="ts">
	import Icon from './Icon.svelte';

	/** Knopf „Filter“, der am Handy die Auswahl auf- und zuklappt, mit Zahl der aktiven Filter. */
	let {
		offen = $bindable(false),
		aktiv = 0,
		steuert
	}: {
		offen?: boolean;
		aktiv?: number;
		/** ID des Bereichs, der auf- und zuklappt. */ steuert: string;
	} = $props();
</script>

<button
	type="button"
	class={['filter-knopf', { offen }]}
	aria-expanded={offen}
	aria-controls={steuert}
	onclick={() => (offen = !offen)}
>
	<Icon name="sliders-horizontal" groesse={18} />
	Filter{#if aktiv}<span class="zaehler" aria-hidden="true">{aktiv}</span><span class="unsichtbar"
			>{aktiv} aktiv</span
		>{/if}
</button>

<style>
	.filter-knopf {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.filter-knopf.offen {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.filter-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.zaehler {
		display: inline-grid;
		place-items: center;
		min-width: 22px;
		height: 22px;
		padding: 0 var(--abstand-1);
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: var(--text-etikett);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: reduce) {
		.filter-knopf {
			transition: none;
		}
	}
</style>
