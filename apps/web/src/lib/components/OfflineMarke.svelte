<script lang="ts">
	import { pwa } from '#lib/pwa/zustand.svelte.ts';
	import Erklaerung from './Erklaerung.svelte';
	import Icon from './Icon.svelte';

	/*
	 * Marke „Offline“ in der Kopfleiste (Rework P9e2, Spez. §4): nur solange
	 * keine Verbindung besteht. Icon und Wort, nie Farbe allein. In der schmalen
	 * Kopfleiste bleibt nur das Icon sichtbar, der Name steht im `aria-label`.
	 */
</script>

{#if !pwa.online}
	<Erklaerung begriff="offline">
		{#snippet ausloeser(oeffnen)}
			<button
				type="button"
				class="marke offline-marke"
				aria-haspopup="dialog"
				aria-label="Offline. Was heißt das?"
				onclick={oeffnen}
			>
				<Icon name="wifi-off" groesse={16} />
				<span class="wort">Offline</span>
			</button>
		{/snippet}
	</Erklaerung>
{/if}

<style>
	/* Sichtbar eine kleine Marke wie „Testdaten“, die Trefferfläche ist 44 px hoch. */
	.marke {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		flex-shrink: 0;
		border: none;
		font: inherit;
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.5;
		color: var(--text);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 1.5px var(--farbe-tinte);
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
		cursor: pointer;
		white-space: nowrap;
	}
	.marke::before {
		content: '';
		position: absolute;
		inset: -12px -4px;
	}
	.marke:is(:hover, :active) {
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	.marke:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	/* Schmale Kopfleiste: nur das Icon, damit Wortmarke, Glocke und Profil Platz behalten. */
	@media (max-width: 539px) {
		.wort {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.marke {
			padding: 4px 6px;
		}
	}
</style>
