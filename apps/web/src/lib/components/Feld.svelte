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
		gap: 6px;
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
		min-height: 46px;
		padding: 10px 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 14px;
		background: var(--flaeche);
		color: var(--text);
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
		border-color: var(--farbe-warnung);
	}
	.hilfe {
		font-size: 13px;
		color: var(--text-leise);
	}
	.fehler {
		font-size: 14px;
		font-weight: 700;
		color: var(--farbe-warnung);
	}
</style>
