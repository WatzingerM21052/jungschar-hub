<script lang="ts">
	import { funke } from './formen.ts';

	/* Entsperren (Sperre aufheben): Das Schloss ruckelt kurz, dann springt der Bügel auf. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="schloss">
		<path class="buegel" d="M31.5 13V9a4.5 4.5 0 0 1 9 0v4" />
		<rect class="koerper" x="28" y="12.5" width="16" height="11" rx="2.2" />
		<path class="loch" d="M36 16.5v3" />
	</g>
	<path class="funke" d={funke(47, 6, 0.75)} />
</svg>

<style>
	.koerper {
		fill: var(--rm-grund);
	}
	.loch {
		stroke-width: 2.4;
	}
	.schloss {
		transform-origin: center;
		animation: ruckeln var(--rm-d) ease-in-out both;
	}
	@keyframes ruckeln {
		0%,
		12% {
			transform: none;
		}
		18% {
			transform: rotate(-5deg);
		}
		24% {
			transform: rotate(4deg);
		}
		30%,
		100% {
			transform: none;
		}
	}
	.buegel {
		transform-origin: left bottom;
		animation: aufspringen var(--rm-d) both;
	}
	@keyframes aufspringen {
		0%,
		32% {
			transform: none;
			animation-timing-function: cubic-bezier(0.2, 0.9, 0.3, 1.3);
		}
		50%,
		100% {
			transform: translateY(-3px) rotate(-32deg);
		}
	}
	.funke {
		fill: currentColor;
		stroke: none;
		transform-origin: center;
		animation: funkeln var(--rm-d) ease-out both;
	}
	@keyframes funkeln {
		0%,
		44% {
			opacity: 0;
			transform: scale(0);
		}
		60% {
			opacity: 1;
			transform: scale(1.1) rotate(45deg);
		}
		90%,
		100% {
			opacity: 0;
			transform: scale(0.4) rotate(90deg);
		}
	}
</style>
