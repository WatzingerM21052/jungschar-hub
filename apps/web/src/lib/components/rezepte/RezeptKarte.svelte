<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RezeptBild from './RezeptBild.svelte';
	import type { IconName } from '#lib/icons.ts';
	import { BILD_NAMEN, rezeptBild, type Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * Karte eines Rezepts (E2c): Bild, Art, Name, Zeit und Ernährung; die ganze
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
			<span class="art">{BILD_NAMEN[rezeptBild(rezept)]}</span>
		</span>
		<span class="text">
			<span class="name">{rezept.name}</span>
			<span class="meta">
				{#if rezept.dauer}<span class="zeit"
						><Icon name="clock" groesse={14} /> {rezept.dauer} Min.</span
					>{/if}
				{#if rezept.mahlzeiten.length}<span>{rezept.mahlzeiten.slice(0, 2).join(', ')}</span>{/if}
				{#if veg}<span class="chip gut">{veg}</span>{/if}
				{#if rezept.archiviert}<span class="chip warn">im Archiv</span>{/if}
			</span>
			{#if geplant}<span class="geplant">{geplant}-mal geplant</span>{/if}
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
		overflow: hidden;
		transition: border-color 0.15s;
	}
	.karte:hover,
	.karte:focus-within {
		border-color: var(--akzent);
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
		outline: 3px solid var(--fokus, var(--akzent));
		outline-offset: -3px;
		border-radius: var(--radius-mittel);
	}
	.bild {
		position: relative;
		display: block;
	}
	.art {
		position: absolute;
		left: 8px;
		bottom: 8px;
		padding: 1px 8px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--flaeche) 88%, transparent);
		color: var(--text);
		font-size: 11.5px;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 10px 12px 12px;
	}
	.name {
		font-weight: 700;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
		color: var(--text-leise);
		font-size: 13px;
	}
	.zeit {
		display: inline-flex;
		align-items: center;
		gap: 3px;
	}
	.geplant {
		color: var(--text-leise);
		font-size: 12.5px;
	}
	.chip {
		padding: 0 8px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 7%, transparent);
		color: var(--text);
		font-size: 12px;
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
</style>
