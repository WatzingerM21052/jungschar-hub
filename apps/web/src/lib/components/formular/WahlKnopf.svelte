<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/* Eine Zeile der Startwahl: Symbol, Titel, ein Satz dazu. */
	let {
		icon,
		titel,
		text,
		onclick
	}: { icon: IconName; titel: string; text: string; onclick: () => void } = $props();
</script>

<button type="button" {onclick}>
	<span class="icon" aria-hidden="true"><Icon name={icon} groesse={20} /></span>
	<span class="worte"><b>{titel}</b><small>{text}</small></span>
	<Icon name="chevron-right" groesse={18} />
</button>

<style>
	button {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 60px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	button:hover {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: var(--radius-klein);
		background: var(--flaeche-zart);
		color: var(--akzent);
	}
	.worte {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	small {
		display: block;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
