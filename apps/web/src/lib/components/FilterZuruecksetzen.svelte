<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * „Filter zurücksetzen“ neben der Trefferzahl (User 14.12.: „designed, kein
	 * Windows-XP-Design“). Ruhige Pille mit ×, Farben aus den Tokens, damit
	 * Hell und Dunkel stimmen. Ohne transform beim Hover (Knöpfe hüpfen nicht).
	 */
	let { onclick, text = 'Filter zurücksetzen' }: { onclick: () => void; text?: string } = $props();

	let knopf = $state<HTMLButtonElement>();
	/* Danach gibt es nichts mehr zurückzusetzen und der Knopf verschwindet: Fokus auf den Inhalt. */
	async function klick() {
		onclick();
		await tick();
		if (!knopf?.isConnected) document.getElementById('inhalt')?.focus({ preventScroll: true });
	}
</script>

<button type="button" class="zuruecksetzen" bind:this={knopf} onclick={klick}>
	<Icon name="x" groesse={16} />
	{text}
</button>

<style>
	.zuruecksetzen {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 var(--abstand-3) 0 10px;
		border: 1px solid color-mix(in srgb, var(--akzent) 45%, transparent);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--akzent) 10%, var(--flaeche));
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.zuruecksetzen :global(svg) {
		color: var(--akzent);
	}
	.zuruecksetzen:hover {
		background: color-mix(in srgb, var(--akzent) 20%, var(--flaeche));
		border-color: var(--akzent);
	}
	.zuruecksetzen:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	/* Größere Trefferfläche am Handy, ohne die Zeile aufzublähen. */
	@media (pointer: coarse) {
		.zuruecksetzen {
			min-height: 44px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.zuruecksetzen {
			transition: none;
		}
	}
</style>
