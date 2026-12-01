<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	/*
	 * Einheitliche Knöpfe (Spez. §5): haupt = gefüllt (höchstens einer pro Bereich),
	 * neben = Rahmen, leise = unterstrichener Text, gefahr = Entfernen/Zurückziehen.
	 * Design-Runde B1 §5: 44 px hoch, Hover und Aktiv nur als Farbänderung, nie
	 * mit `transform` (keine hüpfenden Knöpfe). Ohne Hover-Farbe, solange der
	 * Knopf `aria-disabled` ist (z. B. während der Rückmeldung im ErfolgKnopf).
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
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		transition:
			background-color 0.15s,
			border-color 0.15s,
			color 0.15s;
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
		padding: 0 var(--abstand-1);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.gefahr {
		border: 1.5px solid var(--warnung);
		background: var(--flaeche);
		color: var(--warnung);
	}
	.haupt:is(:hover, :active):not(:disabled, [aria-disabled='true']) {
		background: var(--akzent-dunkel);
	}
	.neben:is(:hover, :active):not(:disabled, [aria-disabled='true']) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.leise:is(:hover, :active):not(:disabled, [aria-disabled='true']) {
		background: var(--akzent-hell);
	}
	.gefahr:is(:hover, :active):not(:disabled, [aria-disabled='true']) {
		background: var(--warnung-flaeche);
	}
</style>
