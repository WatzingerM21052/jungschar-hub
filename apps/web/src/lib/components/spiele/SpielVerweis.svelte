<script lang="ts">
	import { resolve } from '$app/paths';
	import SpielEckdaten from '#lib/components/spiele/SpielEckdaten.svelte';
	import type { Spiel } from '#lib/demo/spiele.ts';

	/*
	 * Kleine Spielkarte als Link (Ausbau 13.12.): „Passt auch“ auf der
	 * Spielseite und die verlinkten Spiele einer Gruppenstunde.
	 */
	let { spiel }: { spiel: Spiel } = $props();
</script>

<a class="verweis" href={resolve('/spiele/[id]', { id: spiel.id })}>
	<strong>{spiel.titel}</strong>
	<span class="kurz">{spiel.kurz}</span>
	<SpielEckdaten {spiel} />
</a>

<style>
	.verweis {
		display: grid;
		gap: var(--abstand-1);
		height: 100%;
		box-sizing: border-box;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
	}
	.verweis:hover,
	.verweis:focus-visible {
		border-color: var(--akzent);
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
