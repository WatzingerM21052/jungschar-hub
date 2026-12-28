<script lang="ts">
	import { server } from '#lib/testraum/abgleich.svelte.ts';
	import Erklaerung from './Erklaerung.svelte';

	/*
	 * Testhinweis (Design-Runde B2, F-07): ein einziges Badge „Testdaten ⓘ“ im
	 * Kopf (Handy-Kopfleiste, Seitenleiste am PC). Der Dialog sagt, was in der
	 * Testversion anders ist; die verstreuten Testsätze auf den Seiten fallen weg.
	 */
	let { dunkel = false }: { dunkel?: boolean } = $props();
</script>

<Erklaerung
	begriff={server.status === 'gespeichert' || server.status === 'speichert'
		? 'testdatenServer'
		: 'testdaten'}
>
	{#snippet ausloeser(oeffnen)}
		<button
			type="button"
			class="badge"
			aria-haspopup="dialog"
			class:dunkel
			aria-label="Was heißt „Testdaten“?"
			onclick={oeffnen}><span>Test<span class="lang">daten</span></span></button
		>
	{/snippet}
</Erklaerung>

<style>
	/* `.lang` fällt in der schmalen Kopfleiste weg (`Kopfleiste`). Sichtbar ein kleines Badge, die Trefferfläche ist 44 px hoch. */
	.badge {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 3px;
		flex-shrink: 0;
		border: none;
		font: inherit;
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--auf-hinweis);
		background: var(--hinweis);
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
		cursor: pointer;
		white-space: nowrap;
	}
	/* Dunkel (Runde 7.12.): Das Gelb bleibt, die Schrift darauf bleibt dunkel. */
	:global(:root[data-modus='dunkel']) .badge {
		color: #1f1a0a;
	}
	.badge::after {
		content: 'ⓘ';
		font-weight: 400;
	}
	.badge::before {
		content: '';
		position: absolute;
		inset: -12px -4px;
	}
	.badge:is(:hover, :active) {
		box-shadow: inset 0 0 0 1.5px var(--farbe-tinte);
	}
	.badge:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	.dunkel:focus-visible {
		outline-color: var(--hinweis);
	}
</style>
