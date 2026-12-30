<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { ansichtBeenden } from '#lib/echt/ansichtWechsel.svelte.ts';
	import { ansicht } from '#lib/echt/elternansicht.ts';
	import AnsichtDialog from './AnsichtDialog.svelte';

	/* Zweite Zeile der Kopfleiste: Man sieht immer, dass das nicht die eigene Ansicht ist. */
	const a = $derived(ansicht.jetzt);
	let wahlOffen = $state(false);
</script>

{#if a}
	<div class="ansicht-streifen" role="region" aria-label="Elternansicht">
		<Icon name="eye" groesse={22} />
		<p>
			<strong>Elternansicht: {a.gruppe.name}</strong>
			<span class="lang">Nur zum Anschauen, nichts wird gespeichert.</span>
		</p>
		{#if a.gruppen.length > 1}
			<button type="button" aria-label="Andere Gruppe" onclick={() => (wahlOffen = true)}
				><span class="lang">Andere&nbsp;</span>Gruppe</button
			>
		{/if}
		<button type="button" class="voll" onclick={ansichtBeenden}>Beenden</button>
	</div>
	<AnsichtDialog bind:offen={wahlOffen} ziel={undefined} />
{/if}

<style>
	.ansicht-streifen {
		flex: 0 0 100%;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		box-sizing: border-box;
		min-width: 0;
		min-height: 52px;
		padding: 4px 16px;
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-mittel);
		line-height: 1.3;
	}
	.ansicht-streifen > :global(svg) {
		flex: none;
	}
	p {
		flex: 1;
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
	}
	button {
		flex: none;
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 14px;
		border: 1.5px solid color-mix(in srgb, currentColor 45%, transparent);
		border-radius: var(--radius-knopf);
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	button:hover {
		border-color: currentColor;
	}
	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	.voll {
		border-color: var(--hinweis-text);
		background: var(--hinweis-text);
		color: var(--hinweis-flaeche);
	}
	@media (max-width: 959px) {
		.ansicht-streifen {
			padding: 4px 8px 4px 12px;
		}
		.lang {
			display: none;
		}
		button {
			padding: 0 12px;
		}
	}
</style>
