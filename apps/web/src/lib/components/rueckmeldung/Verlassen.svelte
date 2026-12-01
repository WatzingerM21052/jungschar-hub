<script lang="ts">
	import { schultern } from './formen.ts';

	/*
	 * Verlassen: Gegenstück zu „Aufnehmen“. Die rechte Person geht mit kleinen
	 * Schritten aus der Gruppe und verblasst, die anderen rücken nach.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="bleiben">
		<circle cx="24" cy="10" r="2.8" />
		<path d={schultern(24, 0.86)} />
		<circle cx="36" cy="10" r="2.8" />
		<path d={schultern(36, 0.86)} />
	</g>
	<g class="geht">
		<circle cx="48" cy="10" r="2.8" />
		<path d={schultern(48, 0.86)} />
	</g>
</svg>

<style>
	circle {
		fill: currentColor;
	}
	.geht {
		animation: gehen var(--rm-d) linear both;
	}
	/* Kleine Schritte: leichtes Auf und Ab beim Weggehen. */
	@keyframes gehen {
		0%,
		12% {
			opacity: 1;
			transform: none;
		}
		24% {
			transform: translate(3px, -1px);
		}
		36% {
			transform: translate(6px, 0);
		}
		48% {
			transform: translate(9px, -1px);
		}
		60% {
			opacity: 0.8;
			transform: translate(12px, 0);
		}
		72% {
			transform: translate(15px, -1px);
		}
		84%,
		100% {
			opacity: 0;
			transform: translate(18px, 0);
		}
	}
	.bleiben {
		animation: nachruecken var(--rm-d) cubic-bezier(0.3, 0, 0.3, 1) both;
	}
	@keyframes nachruecken {
		0%,
		62% {
			transform: none;
		}
		100% {
			transform: translateX(6px);
		}
	}
</style>
