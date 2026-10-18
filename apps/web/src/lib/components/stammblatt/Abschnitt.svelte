<script lang="ts">
	import type { Snippet } from 'svelte';

	/*
	 * Aufklappbarer Abschnitt des Stammblatts (Entwurf A). Der Inhalt steht nur
	 * im Dokument, solange der Abschnitt offen ist: Notfallkarte und Abholung
	 * sind erst nach dem (protokollierten) Aufklappen da.
	 */
	let {
		id,
		symbol,
		titel,
		zusammenfassung,
		offen = $bindable(false),
		ontoggle,
		ton,
		children
	}: {
		id: string;
		symbol: string;
		titel: string;
		zusammenfassung: string;
		offen?: boolean;
		ontoggle?: (offen: boolean) => void;
		ton?: 'notfall' | 'pass';
		children: Snippet;
	} = $props();
</script>

<details
	{id}
	class="abschnitt {ton ?? ''}"
	bind:open={offen}
	ontoggle={(e) => ontoggle?.(e.currentTarget.open)}
>
	<summary>
		<span class="symbol" aria-hidden="true">{symbol}</span>
		<span class="titel">{titel}</span>
		<span class="zusammenfassung">{zusammenfassung}</span>
		<span class="pfeil" aria-hidden="true">
			<svg viewBox="0 0 16 16" width="16" height="16"
				><path
					d={offen ? 'M3.5 10 8 5.5l4.5 4.5' : 'M3.5 6 8 10.5 12.5 6'}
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
		<div class="inhalt">{@render children()}</div>
	{/if}
</details>

<style>
	.abschnitt {
		background: var(--flaeche);
		border-radius: 20px;
		scroll-margin-top: 16px;
	}
	summary {
		list-style: none;
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 8px 14px 8px 10px;
		border-radius: 20px;
		cursor: pointer;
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
		border-radius: 13px;
		background: var(--akzent-hell);
		font-size: 19px;
	}
	.notfall .symbol {
		background: #fdecea;
	}
	.pass .symbol {
		background: var(--zweit-flaeche);
	}
	.titel {
		font-weight: 700;
		flex-shrink: 0;
	}
	.zusammenfassung {
		flex: 1;
		min-width: 0;
		text-align: right;
		font-size: 14px;
		color: var(--text-leise);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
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
	.inhalt {
		padding: 2px 14px 16px;
	}
	.notfall[open] {
		box-shadow: inset 0 0 0 2px #f4c7c2;
	}
</style>
