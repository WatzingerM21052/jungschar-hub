<script lang="ts">
	/* Plan (vorschlagen, übernehmen): Im Raster füllen sich die Felder Zeile für Zeile. */
	const FELDER = [0, 1, 2].flatMap((z) =>
		[0, 1, 2, 3].map((s) => ({ x: 22.5 + s * 7, y: 6 + z * 5.6, v: z * 150 + s * 45 }))
	);
</script>

<svg class="szene" viewBox="0 0 72 28">
	<rect x="20" y="3.5" width="32" height="21" rx="2.5" />
	{#each FELDER as f, i (i)}
		<rect class="feld" x={f.x} y={f.y} width="5" height="3.8" rx="1" style:--v="{f.v}ms" />
	{/each}
</svg>

<style>
	.feld {
		fill: currentColor;
		stroke: none;
		transform-origin: center;
		animation: fuellen var(--rm-d) cubic-bezier(0.3, 1.5, 0.5, 1) var(--v) both;
	}
	@keyframes fuellen {
		0%,
		6% {
			opacity: 0.18;
			transform: scale(0.6);
		}
		26%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
</style>
