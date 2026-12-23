<script lang="ts">
	import type { Snippet } from 'svelte';

	/* Zwei Spalten ab etwa 880 px Inhaltsbreite, sonst alles untereinander;
	 * `unten` steht breit links unter der Arbeit, schmal erst ganz am Schluss. */
	let { links, rechts, unten }: { links: Snippet; rechts: Snippet; unten?: Snippet } = $props();
</script>

<div class="huelle">
	<div class="raum">
		<div class="spalte">{@render links()}</div>
		<div class="spalte rechts">{@render rechts()}</div>
		{#if unten}<div class="spalte">{@render unten()}</div>{/if}
	</div>
</div>

<style>
	.huelle {
		container-type: inline-size;
	}
	.raum,
	.spalte {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-5);
		align-content: start;
	}
	@container (min-width: 880px) {
		.raum {
			grid-template-columns: minmax(0, 1fr) 360px;
			grid-template-rows: auto 1fr;
			gap: var(--abstand-5) var(--abstand-karten);
		}
		.rechts {
			grid-area: 1 / 2 / span 2;
		}
	}
</style>
