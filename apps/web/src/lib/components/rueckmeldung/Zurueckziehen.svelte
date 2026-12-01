<script lang="ts">
	import { icons } from '#lib/icons.ts';
	import { schultern } from './formen.ts';

	/*
	 * Zurückziehen: Gegenstück zu „Senden“. Der Papierflieger startet bei der
	 * Person, kehrt im Bogen zurück nach links und landet; die Person wird
	 * blass, weil sie es nicht mehr hat.
	 */
	const FLIEGER = icons.send as readonly string[];
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="person">
		<circle cx="56" cy="9.5" r="3.2" />
		<path d={schultern(56)} />
	</g>
	<path class="spur" d="M47 12 Q30 -1 13 15" pathLength="1" />
</svg>
<span class="flieger">
	<svg viewBox="0 0 24 24">
		{#each FLIEGER as d (d)}<path {d} />{/each}
	</svg>
</span>

<style>
	.flieger {
		position: absolute;
		left: 0;
		top: 0;
		width: 15px;
		height: 15px;
		offset-path: path('M47 12 Q30 -1 13 15');
		offset-anchor: center;
		offset-rotate: auto 45deg;
		animation: zurueck var(--rm-d) cubic-bezier(0.45, 0, 0.25, 1) both;
	}
	.flieger svg {
		display: block;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@keyframes zurueck {
		0%,
		12% {
			offset-distance: 0%;
			opacity: 0;
			scale: 0.6;
		}
		22% {
			opacity: 1;
			scale: 1;
		}
		72% {
			offset-distance: 100%;
			opacity: 1;
		}
		86%,
		100% {
			offset-distance: 100%;
			opacity: 0;
		}
	}
	/* Gestrichelte Flugspur, die hinter dem Flieger entsteht und verblasst. */
	.spur {
		stroke-width: 1.2;
		stroke-dasharray: 0.04 0.06;
		opacity: 0;
		animation: spur var(--rm-d) ease-out both;
	}
	@keyframes spur {
		0%,
		30% {
			opacity: 0;
		}
		50% {
			opacity: 0.55;
		}
		100% {
			opacity: 0;
		}
	}
	.person circle {
		fill: currentColor;
	}
	.person {
		animation: blass var(--rm-d) ease-out both;
	}
	@keyframes blass {
		0%,
		20% {
			opacity: 1;
		}
		55%,
		100% {
			opacity: 0.4;
		}
	}
</style>
