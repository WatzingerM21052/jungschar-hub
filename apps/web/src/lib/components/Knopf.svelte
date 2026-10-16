<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	/*
	 * Einheitliche Knöpfe (Spez. §5): haupt = gefüllt (höchstens einer pro Bereich),
	 * neben = Rahmen, leise = unterstrichener Text, gefahr = Entfernen/Zurückziehen.
	 */
	type Variante = 'haupt' | 'neben' | 'leise' | 'gefahr';
	let {
		variante = 'neben',
		type = 'button',
		class: klasse,
		children,
		...rest
	}: HTMLButtonAttributes & { variante?: Variante; children: Snippet } = $props();
</script>

<button {type} class={['knopf', variante, klasse]} {...rest}>{@render children()}</button>

<style>
	.knopf {
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
	}
	.knopf:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.haupt {
		border: none;
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.neben {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.leise {
		border: none;
		background: transparent;
		color: var(--akzent);
		padding: 0 6px;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.gefahr {
		border: 1.5px solid var(--farbe-warnung);
		background: var(--flaeche);
		color: var(--farbe-warnung);
	}
</style>
