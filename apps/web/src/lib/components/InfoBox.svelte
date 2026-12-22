<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { IconName } from '#lib/icons.ts';
	import Icon from './Icon.svelte';

	/*
	 * Hinweis mit Icon (D1, Spez. §3.3, Designbild §5.3) in drei Tönen:
	 * `auskunft` (Petrol 50), `fehlt` (gelb) und `dringend` (rot). Die alten
	 * Namen bleiben, damit kein Aufrufer sich ändert: `info` ist `auskunft`,
	 * `achtung` ist `dringend`. `gut` (grün, z. B. „Gespeichert“) bleibt als
	 * vierter Ton bestehen, er hat unter den dreien keinen Platz.
	 */
	type Art = 'auskunft' | 'fehlt' | 'dringend' | 'gut' | 'info' | 'achtung';
	type Ton = 'auskunft' | 'fehlt' | 'dringend' | 'gut';

	let {
		art = 'auskunft',
		titel,
		children
	}: { art?: Art; titel?: string; children: Snippet } = $props();

	const tonVon: Record<Art, Ton> = {
		auskunft: 'auskunft',
		info: 'auskunft',
		fehlt: 'fehlt',
		dringend: 'dringend',
		achtung: 'dringend',
		gut: 'gut'
	};
	const iconVon: Record<Ton, IconName> = {
		auskunft: 'circle-info',
		fehlt: 'triangle-alert',
		dringend: 'circle-alert',
		gut: 'circle-check'
	};
	const ton = $derived(tonVon[art]);
</script>

<div class="info {ton}" data-ton={ton} role={ton === 'dringend' ? 'note' : undefined}>
	<span class="symbol"><Icon name={iconVon[ton]} groesse={20} /></span>
	<div class="inhalt">
		{#if titel}<strong>{titel}</strong>{/if}
		<div>{@render children()}</div>
	</div>
</div>

<style>
	.info {
		border-radius: var(--radius-mittel);
		padding: var(--abstand-3) var(--abstand-4);
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		font-size: var(--text-lesen);
		line-height: 1.5;
	}
	.symbol {
		display: flex;
		/* Auf die erste Textzeile ausgerichtet (15 px × 1,5). */
		margin-top: 1.5px;
	}
	.inhalt {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.auskunft {
		background: var(--flaeche-zart);
		color: var(--akzent-dunkel);
	}
	.fehlt {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.dringend {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	strong {
		font-size: var(--text-lesen);
	}
</style>
