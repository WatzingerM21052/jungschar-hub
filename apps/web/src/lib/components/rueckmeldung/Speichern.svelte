<script lang="ts">
	import { icons } from '#lib/icons.ts';

	/* Speichern: Die Fläche wischt von links herein, dann zeichnet sich der Haken. */
	const HAKEN = icons.check[0] as string;
</script>

<svg class="szene" viewBox="0 0 72 28">
	<path class="haken" d={HAKEN} pathLength="1" transform="translate(24 2)" />
</svg>

<style>
	.haken {
		stroke-width: 2.6;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: zeichnen var(--rm-d) ease-out both;
	}
	@keyframes zeichnen {
		0%,
		24% {
			stroke-dashoffset: 1;
		}
		64%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
