<script lang="ts">
	import { schultern } from './formen.ts';

	/* Anwesenheit (Wer war da): Die Personen werden nacheinander abgehakt, wie beim Durchzählen. */
	const REIHE = [18, 30, 42, 54] as const;
</script>

<svg class="szene" viewBox="0 0 72 28">
	{#each REIHE as x, i (x)}
		<g class="person" style:--v="{i * 110}ms">
			<circle cx={x} cy="11" r="2.7" />
			<path d={schultern(x, 0.8)} />
			<path class="haken" d="M{x + 3.2} 5.6l1.3 1.3 2.4-2.6" pathLength="1" />
		</g>
	{/each}
</svg>

<style>
	.person {
		opacity: 0.55;
		transform-origin: center bottom;
		animation: zaehlen var(--rm-d) ease-out var(--v) both;
	}
	.person circle {
		fill: currentColor;
		fill-opacity: 0;
		animation: kopf var(--rm-d) ease-out var(--v) both;
	}
	@keyframes zaehlen {
		0%,
		14% {
			opacity: 0.55;
			transform: none;
		}
		24% {
			opacity: 1;
			transform: scale(1.14);
		}
		36%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	@keyframes kopf {
		0%,
		16% {
			fill-opacity: 0;
		}
		26%,
		100% {
			fill-opacity: 1;
		}
	}
	.haken {
		stroke-width: 1.7;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: zeichnen var(--rm-d) ease-out var(--v) both;
	}
	@keyframes zeichnen {
		0%,
		18% {
			stroke-dashoffset: 1;
		}
		36%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
