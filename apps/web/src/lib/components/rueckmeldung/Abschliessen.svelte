<script lang="ts">
	/*
	 * Abschließen (Abfrage beenden): Der Deckel der Kiste klappt zu, die Kiste
	 * setzt sich, ein rundes Siegel mit Haken drückt sich auf.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="kiste">
		<rect class="koerper" x="24" y="12" width="24" height="11.5" rx="1.8" />
		<path class="deckel" d="M23 12h26v-3.2a1 1 0 0 0-1-1H24a1 1 0 0 0-1 1Z" />
	</g>
	<g class="siegel">
		<circle cx="36" cy="17.6" r="4" />
		<path d="M34.2 17.7l1.3 1.3 2.4-2.6" />
	</g>
</svg>

<style>
	.koerper,
	.deckel {
		fill: var(--rm-grund);
	}
	.deckel {
		transform-origin: left bottom;
		animation: zuklappen var(--rm-d) both;
	}
	@keyframes zuklappen {
		0%,
		12% {
			transform: rotate(-70deg);
			animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.5);
		}
		38% {
			transform: none;
			animation-timing-function: ease-out;
		}
		44% {
			transform: rotate(-6deg);
		}
		52%,
		100% {
			transform: none;
		}
	}
	.kiste {
		transform-origin: center bottom;
		animation: setzen var(--rm-d) ease-out both;
	}
	@keyframes setzen {
		0%,
		36% {
			transform: none;
		}
		42% {
			transform: scale(1.04, 0.95);
		}
		52%,
		100% {
			transform: none;
		}
	}
	.siegel {
		transform-origin: center;
		animation: siegel var(--rm-d) cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	.siegel circle {
		fill: currentColor;
		stroke: none;
	}
	.siegel path {
		stroke: var(--rm-grund);
		stroke-width: 1.7;
	}
	@keyframes siegel {
		0%,
		54% {
			opacity: 0;
			transform: scale(1.8) rotate(-30deg);
		}
		70%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
</style>
