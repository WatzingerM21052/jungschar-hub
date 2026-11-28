<script lang="ts">
	/*
	 * Karte (Stammdaten, Notfallkarte, Hinweis): Die Karte mit Foto und Zeilen
	 * schiebt sich herein, die Zeilen schreiben sich, ein Haken-Siegel drauf.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="karte">
		<rect class="flaeche-karte" x="21" y="5" width="30" height="18" rx="2.5" />
		<circle cx="28" cy="11.6" r="2.3" />
		<path d="M24.2 18.2a3.8 3.4 0 0 1 7.6 0" />
		<path class="zeilen" d="M35 10.5h11M35 14h8M35 17.5h10" pathLength="1" />
	</g>
	<g class="siegel">
		<circle cx="50" cy="21" r="4.4" />
		<path d="M48 21.1l1.4 1.4 2.6-2.8" />
	</g>
</svg>

<style>
	.flaeche-karte {
		fill: var(--rm-grund);
	}
	.karte > circle {
		fill: currentColor;
	}
	.karte {
		animation: herein var(--rm-d) cubic-bezier(0.25, 1.1, 0.4, 1) both;
	}
	@keyframes herein {
		0% {
			opacity: 0;
			transform: translateY(6px) rotate(-4deg);
		}
		28%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	.zeilen {
		stroke-width: 1.6;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: schreiben var(--rm-d) ease-out both;
	}
	@keyframes schreiben {
		0%,
		22% {
			stroke-dashoffset: 1;
		}
		58%,
		100% {
			stroke-dashoffset: 0;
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
		56% {
			opacity: 0;
			transform: scale(1.8) rotate(-30deg);
		}
		72%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
</style>
