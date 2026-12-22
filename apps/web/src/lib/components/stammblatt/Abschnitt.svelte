<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Abschnitt des Stammblatts. Am Handy zum Aufklappen (Entwurf A): Der Inhalt
	 * steht nur im Dokument, solange er offen ist, Notfallkarte und Abholung sind
	 * also erst nach dem Aufklappen da. Mit `fest` (am PC, Entwurf F) ist er ein
	 * fester, offener Abschnitt ohne Aufklappen. `onzeigen` läuft jedes Mal, wenn
	 * der Inhalt erscheint (das „einmal pro Besuch“ regelt die Seite).
	 */
	let {
		id,
		icon,
		titel,
		zusammenfassung,
		offen = $bindable(false),
		fest = false,
		onzeigen,
		ton,
		info,
		children
	}: {
		id: string;
		/** Line-Icon des Abschnitts (Rework P1, statt Emoji). */
		icon: IconName;
		titel: string;
		zusammenfassung: string;
		offen?: boolean;
		fest?: boolean;
		onzeigen?: () => void;
		ton?: 'notfall' | 'pass';
		/** ⓘ hinter dem Titel (Design-Runde B2). */
		info?: Snippet;
		children: Snippet;
	} = $props();

	const titelId = $derived(`${id}-titel`);
	const gezeigt = () => untrack(() => onzeigen?.());
</script>

{#if fest}
	<section {id} class="abschnitt fest {ton ?? ''}" aria-labelledby={titelId}>
		<div class="kopf">
			<span class="symbol" aria-hidden="true"><Icon name={icon} groesse={20} /></span>
			<h2 class="titel" id={titelId}>{titel}</h2>
			{#if info}{@render info()}{/if}
		</div>
		<div class="inhalt" {@attach gezeigt}>{@render children()}</div>
	</section>
{:else if info}
	<!-- Ein Knopf darf nicht im `summary` stecken (H-BAR-02): Das ⓘ liegt darüber, der Kopf lässt Platz. -->
	<div class="mit-info">
		<span class="info-platz">{@render info()}</span>
		{@render klappe()}
	</div>
{:else}
	{@render klappe()}
{/if}

{#snippet klappe()}
	<details {id} class="abschnitt {ton ?? ''}" bind:open={offen}>
		<summary class="kopf">
			<span class="symbol" aria-hidden="true"><Icon name={icon} groesse={20} /></span>
			<span class="titel">{titel}</span>
			<span class="zusammenfassung" class:kurz={zusammenfassung.length < 4}>{zusammenfassung}</span>
			{#if info}<span class="luecke" aria-hidden="true"></span>{/if}
			<span class="pfeil" aria-hidden="true">
				<svg viewBox="0 0 16 16" width="16" height="16" class:offen
					><path
						d="M3.5 6 8 10.5 12.5 6"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					/></svg
				>
			</span>
		</summary>
		{#if offen}
			<div class="inhalt" {@attach gezeigt}>{@render children()}</div>
		{/if}
	</details>
{/snippet}

<style>
	.abschnitt {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		scroll-margin-top: 16px;
	}
	.kopf {
		list-style: none;
		display: flex;
		align-items: center;
		gap: var(--luft, var(--abstand-3));
		min-height: 60px;
		padding: var(--abstand-2) var(--abstand-3) var(--abstand-2) var(--abstand-2);
		border-radius: var(--radius-gross);
	}
	summary {
		cursor: pointer;
	}
	.fest .kopf {
		min-height: 56px;
		padding-top: var(--abstand-2);
		padding-bottom: var(--abstand-1);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:hover .pfeil {
		background: var(--akzent-hell);
		color: var(--text);
	}
	.symbol {
		width: 40px;
		height: 40px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	.notfall .symbol {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.pass .symbol {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.titel {
		margin: 0;
		font-size: inherit;
		font-weight: 700;
	}
	.zusammenfassung {
		flex: 1;
		/* Platz für ein übliches Wort, sonst wird lieber der Titel zweizeilig. */
		min-width: 4.5rem;
		text-align: right;
		font-size: var(--text-mittel);
		color: var(--text-leise);
		line-height: 1.3;
		text-wrap: balance;
		hyphens: auto;
		hyphenate-limit-chars: 10;
		overflow-wrap: anywhere;
	}
	.zusammenfassung.kurz {
		min-width: 1.5rem;
	}
	/* ⓘ rechts neben dem Pfeil, nicht in der Mitte der Zeile (Design-Runde B2). */
	.mit-info {
		position: relative;
	}
	.luecke {
		width: 28px;
		flex-shrink: 0;
	}
	.info-platz {
		position: absolute;
		z-index: 1;
		top: 0;
		/* Innenrand + Pfeil + Abstand */
		right: calc(var(--abstand-3) + 28px + var(--luft, var(--abstand-3)));
		display: grid;
		place-items: center;
		width: 28px;
		height: 60px;
	}
	/* Derselbe Pfeil dreht sich weich (User 28.11.), statt die Form zu tauschen. */
	.pfeil svg {
		transition: rotate 0.2s ease;
	}
	.pfeil svg.offen {
		rotate: 180deg;
	}
	.pfeil {
		width: 28px;
		height: 28px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--text-leise);
	}
	@media (max-width: 345px) {
		.abschnitt,
		.mit-info {
			--luft: 6px;
		}
		.symbol {
			width: 32px;
			height: 32px;
		}
	}
	.inhalt {
		padding: 2px var(--abstand-3) var(--abstand-4);
	}
	.notfall[open] {
		box-shadow: inset 0 0 0 2px var(--warnung-rand);
	}
</style>
