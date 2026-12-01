<script lang="ts">
	/* Abhaken (Erledigt): Das Kästchen bekommt den Haken, dann ist die Zeile durchgestrichen. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<rect class="kaestchen" x="18" y="8.5" width="11" height="11" rx="2.5" />
	<path class="haken" d="M20.6 14.2l2.4 2.4 4.6-5" pathLength="1" />
	<path class="text" d="M34 11.5h20M34 16.5h13" />
	<path class="strich" d="M32.5 14h23" pathLength="1" />
</svg>

<style>
	.kaestchen {
		fill: currentColor;
		animation: kaestchen var(--rm-d) ease-out both;
	}
	@keyframes kaestchen {
		0%,
		12% {
			fill-opacity: 0;
		}
		30%,
		100% {
			fill-opacity: 0.22;
		}
	}
	.haken {
		stroke-width: 2.4;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: zeichnen var(--rm-d) ease-out both;
	}
	@keyframes zeichnen {
		0%,
		12% {
			stroke-dashoffset: 1;
		}
		40%,
		100% {
			stroke-dashoffset: 0;
		}
	}
	.text {
		stroke-width: 1.8;
		animation: blass var(--rm-d) ease-out both;
	}
	@keyframes blass {
		0%,
		50% {
			opacity: 1;
		}
		76%,
		100% {
			opacity: 0.45;
		}
	}
	.strich {
		stroke-width: 1.8;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: streichen var(--rm-d) cubic-bezier(0.5, 0, 0.3, 1) both;
	}
	@keyframes streichen {
		0%,
		44% {
			stroke-dashoffset: 1;
		}
		74%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
