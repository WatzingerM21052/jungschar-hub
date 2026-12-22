<script lang="ts">
	import Icon from './Icon.svelte';

	/*
	 * Pille „Gemerkt“ mit Zahl (aus der Spielesammlung gelöst, Block C 14.12.):
	 * zeigt nur Gemerktes. Gleich auf Spiele, Gruppenstunden und
	 * Spielgeschichten. Gedrückt = gefüllt in der Navigationsfarbe.
	 */
	let { an = $bindable(false), zahl }: { an?: boolean; zahl: number } = $props();
</script>

<button
	type="button"
	class={['gemerkt-filter', { an }]}
	aria-pressed={an}
	onclick={() => (an = !an)}
>
	<Icon name="bookmark" groesse={18} />
	Gemerkt{#if zahl > 0}<span class="zahl">{zahl}</span>{/if}
</button>

<style>
	.gemerkt-filter {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		margin-left: auto;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.gemerkt-filter:hover {
		background: var(--flaeche-zart);
	}
	.gemerkt-filter.an {
		background: var(--navigation);
		border-color: var(--navigation);
		color: #fff;
	}
	.gemerkt-filter.an :global(svg) {
		fill: currentColor;
	}
	.gemerkt-filter:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	.zahl {
		min-width: 20px;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: var(--farbe-gelb);
		color: #3b2a00;
		font-size: var(--text-etikett);
		text-align: center;
	}
</style>
