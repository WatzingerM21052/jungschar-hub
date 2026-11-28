<script lang="ts">
	import { schultern } from './formen.ts';

	/*
	 * Abholen (wer darf abholen): Das Kind läuft zum Erwachsenen, die beiden
	 * reichen sich die Hand und gehen gemeinsam ein Stück.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="paar">
		<g class="gross">
			<circle cx="31" cy="9" r="3.2" />
			<path d={schultern(31, 1.05)} />
		</g>
		<g class="kind">
			<circle cx="49" cy="14" r="2.3" />
			<path d={schultern(49, 0.68)} />
		</g>
		<path class="hand" d="M36.4 19.5q2.5 2 4.6 0" pathLength="1" />
	</g>
</svg>

<style>
	circle {
		fill: currentColor;
	}
	.kind {
		animation: laufen var(--rm-d) linear both;
	}
	/* Kleine Schritte zum Erwachsenen. */
	@keyframes laufen {
		0%,
		8% {
			opacity: 0;
			transform: none;
		}
		16% {
			opacity: 1;
			transform: translate(-1.5px, -0.8px);
		}
		24% {
			transform: translate(-3px, 0);
		}
		32% {
			transform: translate(-4.5px, -0.8px);
		}
		40%,
		100% {
			opacity: 1;
			transform: translate(-6px, 0);
		}
	}
	.hand {
		stroke-width: 1.8;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: hand var(--rm-d) ease-out both;
	}
	@keyframes hand {
		0%,
		42% {
			stroke-dashoffset: 1;
		}
		56%,
		100% {
			stroke-dashoffset: 0;
		}
	}
	/* Gemeinsam ein Stück weiter. */
	.paar {
		animation: gehen var(--rm-d) ease-in-out both;
	}
	@keyframes gehen {
		0%,
		60% {
			transform: none;
		}
		100% {
			transform: translateX(5px);
		}
	}
</style>
