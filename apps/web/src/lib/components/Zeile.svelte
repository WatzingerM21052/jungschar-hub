<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Zeile in einer Karte (D1, Spez. §2.4), ab 44 px hoch. Mit `href` ein
	 * Link, mit `onclick` ein Knopf, beide mit Pfeil rechts; ohne beides ein
	 * `<div>` ohne Pfeil. Vorne steht z. B. eine Datumsmarke, Icon-Kachel oder
	 * Namensmarke.
	 *
	 * Mit `hinten` (Status-Chip oder Knöpfe) entfällt der Pfeil, und die Zeile
	 * ist nicht als Ganzes klickbar, damit keine Knöpfe in Links stecken. Ein
	 * `href` oder `onclick` macht dann nur den Titel zum Link bzw. Knopf.
	 *
	 * Hover und Fokus ändern nur den Hintergrund, nie mit `transform`.
	 *
	 * D3 (Spez. §3.2): Mit `aufgeklappt` (nur zusammen mit `onclick`) ist die
	 * Zeile ein Aufklapper: `aria-expanded` am Knopf, Pfeil nach unten bzw.
	 * oben statt nach rechts. Den aufgeklappten Inhalt setzt der Aufrufer
	 * direkt hinter die Zeile.
	 */
	let {
		titel,
		text,
		href,
		onclick,
		vorne,
		hinten,
		aufgeklappt
	}: {
		titel: string;
		/** Unterzeile, 13 px, leise. */
		text?: string;
		/** Fertig aufgelöster Pfad (`resolve(...)`). */
		href?: string;
		onclick?: () => void;
		vorne?: Snippet;
		hinten?: Snippet;
		/** Aufklapper (mit `onclick`): offen bzw. zu. Ohne Angabe ein normaler Knopf. */
		aufgeklappt?: boolean;
	} = $props();

	const ganz = $derived(!hinten && (href !== undefined || onclick !== undefined));
	const pfeil = $derived<IconName>(
		aufgeklappt === undefined ? 'chevron-right' : aufgeklappt ? 'chevron-up' : 'chevron-down'
	);
</script>

{#snippet inhalt(titelTeil: Snippet)}
	{#if vorne}<span class="vorne">{@render vorne()}</span>{/if}
	<span class="mitte">
		<span class="titel">{@render titelTeil()}</span>
		{#if text}<span class="text">{text}</span>{/if}
	</span>
	{#if hinten}
		<span class="hinten">{@render hinten()}</span>
	{:else if ganz}
		<span class="pfeil"><Icon name={pfeil} groesse={18} /></span>
	{/if}
{/snippet}

{#snippet nurTitel()}{titel}{/snippet}

{#snippet titelLink()}
	{#if href !== undefined}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt fertig aufgelöst -->
		<a class="titel-ziel" {href}>{titel}</a>
	{:else if onclick}
		<button type="button" class="titel-ziel" aria-expanded={aufgeklappt} {onclick}>{titel}</button>
	{:else}
		{titel}
	{/if}
{/snippet}

{#if ganz && href !== undefined}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt fertig aufgelöst -->
	<a class="zeile klickbar" {href}>{@render inhalt(nurTitel)}</a>
{:else if ganz}
	<button type="button" class="zeile klickbar" aria-expanded={aufgeklappt} {onclick}
		>{@render inhalt(nurTitel)}</button
	>
{:else}
	<div class="zeile">{@render inhalt(titelLink)}</div>
{/if}

<style>
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		padding: var(--abstand-2);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
		box-sizing: border-box;
		width: 100%;
	}
	button.zeile {
		border: 0;
		background: transparent;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.klickbar {
		transition: background-color 0.15s;
	}
	.klickbar:is(:hover, :focus-visible) {
		background: var(--hintergrund);
	}
	.vorne,
	.hinten {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.mitte {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.titel {
		font-weight: 700;
		font-size: 15px;
		line-height: 1.3;
	}
	.text {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.pfeil {
		flex-shrink: 0;
		display: flex;
		color: var(--text-leise);
	}
	.titel-ziel {
		color: var(--text);
		font: inherit;
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 3px;
	}
	.titel-ziel:hover {
		text-decoration-color: currentColor;
	}
	button.titel-ziel {
		border: 0;
		padding: 0;
		background: transparent;
		text-align: left;
		cursor: pointer;
	}
</style>
