<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';
	import { ORT_TEXT, type Spiel } from '#lib/demo/spiele.ts';

	/*
	 * Eckdaten eines Spiels als Symbol plus Wort (Paket 4, Designplan 29.11.):
	 * Alter, Ort, Dauer, Gruppengröße. Auf der Karte kompakt, auf der
	 * Detailseite (`gross`) als ruhige Leiste.
	 */
	let { spiel, gross = false }: { spiel: Spiel; gross?: boolean } = $props();
	const ORT_ICON: Record<Spiel['ort'], IconName> = {
		drinnen: 'start',
		draussen: 'tree-pine',
		beides: 'entdecken'
	};
	const daten = $derived<{ icon: IconName; text: string; name: string }[]>(
		[
			{ icon: 'smile', text: `${spiel.alterVon}–${spiel.alterBis} J.`, name: 'Alter' },
			spiel.abends
				? { icon: 'moon', text: `${ORT_TEXT[spiel.ort]}, abends`, name: 'Ort' }
				: { icon: ORT_ICON[spiel.ort], text: ORT_TEXT[spiel.ort], name: 'Ort' },
			{ icon: 'clock', text: `${spiel.dauer} Min`, name: 'Dauer' },
			{ icon: 'users', text: spiel.gruppe, name: 'Gruppe' }
		].filter((d) => d.text) as { icon: IconName; text: string; name: string }[]
	);
</script>

<ul class="eckdaten" class:gross aria-label="Eckdaten">
	{#each daten as d (d.name)}
		<li>
			<Icon name={d.icon} groesse={gross ? 18 : 15} />
			<span class="unsichtbar">{d.name}:</span>
			{d.text}
		</li>
	{/each}
</ul>

<style>
	.eckdaten {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-3);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.eckdaten li {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.eckdaten li :global(svg) {
		color: var(--akzent);
	}
	.gross {
		gap: var(--abstand-2) var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		font-size: var(--text-lesen);
		color: var(--text);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
