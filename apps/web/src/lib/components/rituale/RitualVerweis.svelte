<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { RITUAL_ART_TEXT, startRituale } from '#lib/demo/rituale.ts';

	/*
	 * Ritual oder Impuls einer Phase als Karte (Block D, 15.12.), wie die
	 * Spielkarten im Ablauf, aber mit Kerzen-Ton, damit man es auseinanderhält.
	 * Gibt es das Ritual nicht (mehr), erscheint nichts.
	 */
	let { id }: { id: string } = $props();
	const r = $derived(startRituale.find((x) => x.id === id));
</script>

{#if r}
	<a class="ritual" href={resolve('/rituale/[id]', { id: r.id })}>
		<span class="band"
			><Icon name={r.art === 'impuls' ? 'church' : 'flame'} groesse={14} />
			{RITUAL_ART_TEXT[r.art]} · {r.minuten} Min</span
		>
		<strong>{r.titel}</strong>
		<span class="kurz">{r.kurz}</span>
	</a>
{/if}

<style>
	.ritual {
		display: grid;
		gap: 2px;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		border-left: 4px solid var(--warnung);
		background: color-mix(in srgb, var(--warnung-flaeche) 55%, var(--flaeche));
		color: var(--text);
		text-decoration: none;
	}
	.ritual:hover,
	.ritual:focus-visible {
		border-color: var(--warnung);
	}
	.band {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--warnung-dunkel);
	}
	strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
	}
	.kurz {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
</style>
