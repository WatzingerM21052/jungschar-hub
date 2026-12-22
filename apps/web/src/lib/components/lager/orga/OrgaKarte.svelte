<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Abschnitt der Lager-Organisation (Block E2): weiße Karte wie „Material
	 * fürs ganze Lager“ im Programm, Titel mit Symbol, rechts optional ein
	 * Knopf (`aktion`), darunter eine Zeile `info` in leiser Schrift.
	 */
	let {
		titel,
		icon,
		info,
		aktion,
		children
	}: {
		titel: string;
		icon?: IconName;
		info?: string;
		aktion?: Snippet;
		children: Snippet;
	} = $props();
	const uid = $props.id();
</script>

<section class="karte" aria-labelledby="{uid}-titel">
	<header>
		<h2 id="{uid}-titel">
			{#if icon}<span class="symbol" aria-hidden="true"><Icon name={icon} groesse={18} /></span
				>{/if}
			{titel}
		</h2>
		{#if aktion}<div class="aktion">{@render aktion()}</div>{/if}
	</header>
	{#if info}<p class="info">{info}</p>{/if}
	{@render children()}
</section>

<style>
	.karte {
		min-width: 0;
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross, 16px);
		background: var(--flaeche);
		box-shadow: 0 10px 28px -22px rgba(11, 40, 42, 0.45);
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-2);
	}
	h2 {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.symbol {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--akzent) 14%, var(--flaeche));
		color: var(--akzent);
	}
	.aktion {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.info {
		margin: 0 0 var(--abstand-3);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	@media (max-width: 599px) {
		.karte {
			padding: var(--abstand-3);
		}
	}
	/* Gemeinsame Bausteine der Reiter (global unter .karte, damit alle gleich aussehen). */
	.karte :global(.knopf-klein) {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 1px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			color 0.18s ease,
			box-shadow 0.18s ease;
	}
	.karte :global(.knopf-klein:hover) {
		background: color-mix(in srgb, var(--akzent) 10%, var(--flaeche));
	}
	.karte :global(.knopf-klein.voll) {
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.karte :global(.icon-knopf) {
		display: grid;
		place-items: center;
		flex: none;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: 10px;
		background: none;
		color: var(--text-leise);
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			color 0.18s ease;
	}
	.karte :global(.icon-knopf:hover) {
		background: color-mix(in srgb, var(--text) 6%, transparent);
		color: var(--text);
	}
	.karte :global(.liste) {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.karte :global(.liste > li + li) {
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
	}
	.karte :global(.chip) {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 0 8px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 6%, transparent);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		line-height: 22px;
		white-space: nowrap;
	}
	.karte :global(.chip.akzent) {
		background: color-mix(in srgb, var(--akzent) 14%, var(--flaeche));
		color: var(--text);
	}
	.karte :global(.chip.warn) {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.karte :global(.chip.gut) {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.karte :global(.gruppenkopf) {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: var(--abstand-3) 0 2px;
		padding: 4px 10px;
		border-left: 3px solid var(--akzent);
		border-radius: 0 var(--radius-klein, 8px) var(--radius-klein, 8px) 0;
		background: color-mix(in srgb, var(--akzent) 8%, var(--flaeche));
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	.karte :global(.gruppenkopf.warn) {
		border-left-color: var(--warnung-dunkel);
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.karte :global(.zahl) {
		min-width: 20px;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 8%, transparent);
		font-size: var(--text-etikett);
		font-weight: 700;
		text-align: center;
		text-transform: none;
	}
	.karte :global(.leise) {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.karte :global(.sr) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.karte :global(.hinweise) {
		list-style: none;
		margin: 0 0 var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--warnung-rand);
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
		display: grid;
		gap: 6px;
		font-size: var(--text-mittel);
	}
	.karte :global(.hinweise li) {
		display: flex;
		gap: 8px;
		align-items: flex-start;
	}
	.karte :global(.hinweise svg) {
		flex: none;
		margin-top: 2px;
		color: var(--warnung-dunkel);
	}
	.karte :global(.neu-zeile) {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: var(--abstand-3);
	}
	.karte :global(.neu-zeile input[type='text']) {
		flex: 1 1 200px;
		min-width: 0;
		min-height: 44px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		transition:
			border-color 0.18s ease,
			box-shadow 0.18s ease;
	}
	.karte :global(.neu-zeile input[type='text']:focus) {
		outline: none;
		border-color: var(--akzent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--akzent) 20%, transparent);
	}
	@media (prefers-reduced-motion: reduce) {
		.karte :global(*) {
			transition: none !important;
		}
	}
</style>
