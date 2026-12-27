<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RezeptBild from './RezeptBild.svelte';
	import type { IconName } from '#lib/icons.ts';
	import type { Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * Karte eines Rezepts (E2c): Bild, Name, Zeit und Ernährung; die ganze
	 * Karte führt zur Rezeptseite. Das ⋯ liegt über dem Bild und ist ein
	 * eigener Knopf (kein Knopf im Link).
	 */
	let {
		rezept,
		geplant = 0,
		aktionen = []
	}: {
		rezept: Rezept;
		geplant?: number;
		aktionen?: { text: string; aktion: () => void; gefahr?: boolean; icon?: IconName }[];
	} = $props();
	const veg = $derived(rezept.vegan ? 'vegan' : rezept.vegetarisch ? 'vegetarisch' : '');
</script>

<article class={['karte', { archiv: rezept.archiviert }]}>
	<a class="link" href={resolve('/leitung/rezepte/[id]', { id: rezept.id })}>
		<span class="bild">
			<RezeptBild {rezept} />
		</span>
		<span class="text">
			<span class="name">{rezept.name}</span>
			<span class="meta">
				{#if rezept.dauer}<span class="zeit"
						><Icon name="clock" groesse={14} /> {rezept.dauer} Min.</span
					>{/if}
				{#if rezept.mahlzeiten.length}<span class="mahl"
						>{rezept.mahlzeiten.slice(0, 2).join(' · ')}</span
					>{/if}
			</span>
			<span class="fuss">
				<span class="marken">
					{#if veg}<span class="chip gut">{veg}</span>{/if}
					{#if rezept.archiviert}<span class="chip warn">im Archiv</span>{/if}
				</span>
				<span class="plan">{geplant ? `${geplant}-mal geplant` : 'noch nicht geplant'}</span>
			</span>
		</span>
	</a>
	{#if aktionen.length}
		<span class="mehr"><MehrMenue bezeichnung={rezept.name} eintraege={aktionen} /></span>
	{/if}
</article>

<style>
	.karte {
		position: relative;
		height: 100%;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		transition:
			border-color 0.2s ease,
			box-shadow 0.25s ease;
	}
	.karte:hover,
	.karte:focus-within {
		border-color: color-mix(in srgb, var(--akzent) 55%, var(--farbe-linie));
		box-shadow: 0 14px 32px -16px rgba(11, 40, 42, 0.32);
	}
	/* Das Bild zoomt sanft im Rahmen, die Karte selbst bleibt stehen. */
	.bild :global(img) {
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.karte:hover .bild :global(img) {
		transform: scale(1.04);
	}
	@media (prefers-reduced-motion: reduce) {
		.bild :global(img) {
			transition: none;
		}
		.karte:hover .bild :global(img) {
			transform: none;
		}
	}
	.karte.archiv .bild {
		opacity: 0.6;
	}
	.link {
		display: flex;
		flex-direction: column;
		height: 100%;
		color: var(--text);
		text-decoration: none;
	}
	.link:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: -3px;
		border-radius: var(--radius-mittel);
	}
	/* Runde Ecken am Bild statt `overflow` an der Karte: sonst bleibt das ⋯-Menü darin gefangen. */
	.bild {
		position: relative;
		display: block;
		overflow: hidden;
		border-radius: calc(var(--radius-mittel) - 1px) calc(var(--radius-mittel) - 1px) 0 0;
	}
	/* Fester Aufbau: Name (höchstens zwei Zeilen), Zeit und Mahlzeit,
	   unten bündig Marke links und „geplant“ rechts. */
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6px;
		padding: 12px 14px;
	}
	.name {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
		min-height: calc(2 * 1.25em);
		font-size: 15.5px;
		font-weight: 700;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
		white-space: nowrap;
	}
	.mahl {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.fuss {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-top: auto;
		padding-top: 10px;
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
		min-height: 33px;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.zeit {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 3px;
	}
	.plan {
		margin-left: auto;
		color: var(--text-leise);
		font-size: var(--text-klein);
		white-space: nowrap;
	}
	.chip {
		padding: 0 8px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 7%, transparent);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.chip.gut {
		background: color-mix(in srgb, var(--erfolg) 16%, transparent);
	}
	.chip.warn {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.mehr {
		position: absolute;
		top: 6px;
		right: 6px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--flaeche) 90%, transparent);
	}
	/* Handy: Bild links, Text rechts, damit mehrere Rezepte auf den Schirm passen. */
	@media (max-width: 479px) {
		.link {
			flex-direction: row;
		}
		.bild {
			flex: 0 0 116px;
			border-radius: calc(var(--radius-mittel) - 1px) 0 0 calc(var(--radius-mittel) - 1px);
		}
		.bild :global(img) {
			width: 100%;
			height: 100%;
			aspect-ratio: auto;
			object-fit: cover;
		}
		.text {
			min-width: 0;
		}
		.name {
			min-height: 0;
			padding-right: 34px;
		}
		.fuss {
			flex-wrap: wrap;
		}
	}
</style>
