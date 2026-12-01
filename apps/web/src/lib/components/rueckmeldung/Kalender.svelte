<script lang="ts">
	/*
	 * Kalender: Ein Termin (kleines Kärtchen) fällt von oben ins Kalenderblatt,
	 * federt beim Landen, wird zum Haken im Blatt. Blatt nach Lucide „calendar“.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g transform="translate(24 1.5)">
		<rect class="blatt" x="3" y="4" width="18" height="19" rx="2.5" />
		<path d="M8 2v4M16 2v4M3 10h18" />
	</g>
	<rect class="termin" x="31.5" y="14.5" width="9" height="5" rx="1.4" />
	<path class="haken" d="M31.6 17.6l3 3 5.8-6" pathLength="1" />
</svg>

<style>
	.blatt {
		fill: var(--rm-grund);
	}
	.termin {
		fill: currentColor;
		stroke: none;
		transform-origin: center bottom;
		animation: fallen var(--rm-d) both;
	}
	@keyframes fallen {
		0% {
			opacity: 0;
			transform: translateY(-16px);
			animation-timing-function: cubic-bezier(0.5, 0, 0.8, 0.4);
		}
		14% {
			opacity: 1;
		}
		38% {
			transform: translateY(0);
			animation-timing-function: ease-out;
		}
		44% {
			transform: scale(1.15, 0.75);
		}
		52% {
			opacity: 1;
			transform: none;
		}
		62%,
		100% {
			opacity: 0;
			transform: scale(0.6);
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
		58% {
			stroke-dashoffset: 1;
		}
		84%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
