<script lang="ts">
	import { resolve } from '$app/paths';
	import ArchivAbschnitt from '#lib/components/ArchivAbschnitt.svelte';
	import { fundArchiv, fundStand, type FundArchivZeile } from '#lib/demo/archiv.svelte.ts';
	import { fundLeitung } from '#lib/fundbuero.svelte.ts';
	import { formatTagJahr } from '#lib/format.ts';

	/*
	 * Archiv des Fundbüros (Entscheidungen 28.11. und 0025): Ausgetragenes ohne
	 * Bild, für die Leitung auch, was seit über einem Jahr noch da liegt. Andere
	 * sehen nur, was sie als „Das gehört uns!“ gemeldet hatten.
	 */
	const zeilen = $derived(fundArchiv());
	const suchtext = (z: FundArchivZeile) =>
		[z.stueck.was, z.stueck.beschreibung, z.stueck.wo, fundStand(z)].join(' ');
</script>

<ArchivAbschnitt
	titel="Fundbüro im Archiv"
	beschreibung={fundLeitung()
		? 'Abgeholt, weitergegeben oder seit über einem Jahr noch da.'
		: 'Was ihr als „Das gehört uns!“ gemeldet und abgeholt habt.'}
	eintraege={zeilen}
	{suchtext}
>
	{#snippet zeile(z)}
		<div class="zeile">
			<span class="was">
				{#if z.art === 'noch-da'}
					<a href="{resolve('/fundbuero')}#{z.stueck.id}"><b>{z.stueck.was}</b></a>
				{:else}
					<b>{z.stueck.was}</b>
				{/if}
				<span class="leise"
					>{z.stueck.beschreibung ? `${z.stueck.beschreibung} · ` : ''}gefunden am {formatTagJahr(
						z.stueck.gefunden
					)}{z.stueck.wo ? `, ${z.stueck.wo}` : ''}</span
				>
			</span>
			<span class="leise rechts"
				>{z.art === 'noch-da' ? '' : `${formatTagJahr(z.am)}: `}{fundStand(z)}</span
			>
		</div>
	{/snippet}
</ArchivAbschnitt>

<style>
	.zeile {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--abstand-1) var(--abstand-3);
		align-items: start;
	}
	.was {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.rechts {
		text-align: right;
	}
	@media (max-width: 479.98px) {
		.zeile {
			grid-template-columns: minmax(0, 1fr);
		}
		.rechts {
			text-align: left;
		}
	}
</style>
