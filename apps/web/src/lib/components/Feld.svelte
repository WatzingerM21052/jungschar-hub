<script lang="ts">
	import type { Snippet } from 'svelte';

	/*
	 * Formularfeld mit Beschriftung, Hilfetext und Fehlermeldung. Das Eingabeelement
	 * kommt als Snippet und bekommt die passenden ARIA-Attribute mit, damit
	 * Screenreader Hilfe und Fehler vorlesen.
	 */
	let {
		id,
		label,
		hilfe,
		fehler,
		pflicht = false,
		children
	}: {
		id: string;
		label: string;
		hilfe?: string;
		fehler?: string;
		pflicht?: boolean;
		children: Snippet<[{ id: string; 'aria-describedby'?: string; 'aria-invalid'?: 'true' }]>;
	} = $props();

	const beschrieben = $derived(
		[hilfe ? `${id}-hilfe` : '', fehler ? `${id}-fehler` : ''].filter(Boolean).join(' ') ||
			undefined
	);
</script>

<div class="feld" class:fehlerhaft={!!fehler}>
	<label for={id}
		>{label}{#if !pflicht}<span class="optional">&nbsp;(freiwillig)</span>{/if}</label
	>
	{@render children({
		id,
		'aria-describedby': beschrieben,
		'aria-invalid': fehler ? 'true' : undefined
	})}
	{#if hilfe}<span class="hilfe" id="{id}-hilfe">{hilfe}</span>{/if}
	{#if fehler}<span class="fehler" id="{id}-fehler">{fehler}</span>{/if}
</div>

<style>
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	label {
		font-weight: 700;
		font-size: 14px;
	}
	.optional {
		font-weight: 400;
		color: var(--text-leise);
	}
	.feld :global(input),
	.feld :global(select),
	.feld :global(textarea) {
		font: inherit;
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		/* Fehlerfarbe kommt weich statt hart (User 28.11.). */
		transition: border-color 0.2s ease;
	}
	.feld :global(textarea) {
		min-height: 140px;
		resize: vertical;
		line-height: 1.5;
	}
	.feld :global(:is(input, select, textarea):focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.fehlerhaft :global(:is(input, select, textarea)) {
		border-color: var(--warnung);
	}
	.hilfe {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fehler {
		font-size: 14px;
		font-weight: 700;
		color: var(--warnung);
	}
	@media (prefers-reduced-motion: no-preference) {
		.fehler {
			animation: fehler-ein 0.2s ease-out;
		}
	}
	@keyframes fehler-ein {
		from {
			opacity: 0;
			translate: 0 -3px;
		}
	}
</style>
