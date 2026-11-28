<script lang="ts">
	import { BLATT } from './formen.ts';

	/*
	 * Bewahren (Doch behalten): Das Blatt kippt schon Richtung Rand, da gleitet
	 * ein Schild davor, das Blatt richtet sich auf, im Schild erscheint der Haken.
	 * Schild nach Lucide „shield“.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g transform="translate(37 7) scale(1.45)">
		<g class="blatt">
			<path class="papier" d={BLATT.umriss} />
			<path d={BLATT.ecke} />
		</g>
	</g>
	<g transform="translate(20 2)">
		<g class="schild">
			<path
				class="flaeche-schild"
				d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
			/>
			<path class="haken" d="M9 12l2 2 4-4" pathLength="1" />
		</g>
	</g>
</svg>

<style>
	.papier {
		fill: currentColor;
		fill-opacity: 0.3;
	}
	.blatt {
		stroke-width: 1.1;
		transform-origin: left bottom;
		animation: kippen var(--rm-d) ease-in-out both;
	}
	@keyframes kippen {
		0%,
		8% {
			transform: none;
		}
		30% {
			transform: rotate(18deg) translateY(1px);
		}
		50% {
			transform: rotate(-4deg);
		}
		62%,
		100% {
			transform: none;
		}
	}
	.flaeche-schild {
		fill: var(--rm-grund);
	}
	.schild {
		transform-origin: center;
		animation: davor var(--rm-d) cubic-bezier(0.25, 1.2, 0.4, 1) both;
	}
	@keyframes davor {
		0%,
		14% {
			opacity: 0;
			transform: translateX(-12px) scale(0.85);
		}
		40%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	.haken {
		stroke-width: 2.2;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: zeichnen var(--rm-d) ease-out both;
	}
	@keyframes zeichnen {
		0%,
		52% {
			stroke-dashoffset: 1;
		}
		78%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
