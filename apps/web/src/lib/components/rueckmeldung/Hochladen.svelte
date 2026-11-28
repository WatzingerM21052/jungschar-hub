<script lang="ts">
	import { BLATT } from './formen.ts';

	/* Hochladen: Gegenstück zu „Herunterladen“. Ein Blatt steigt aus der Ablage, der Pfeil zeigt nach oben. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<path class="ablage" d="M23 16.5v3.5a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2v-3.5" />
	<g transform="translate(30.3 10)">
		<g class="blatt">
			<path class="papier" d={BLATT.umriss} />
			<path d={BLATT.ecke} />
		</g>
	</g>
	<path class="pfeil" d="M51 16V5M47.5 8.5 51 5l3.5 3.5" />
</svg>

<style>
	.papier {
		fill: currentColor;
		fill-opacity: 0.3;
	}
	.blatt {
		stroke-width: 1.4;
		animation: steigen var(--rm-d) both;
	}
	@keyframes steigen {
		0%,
		10% {
			opacity: 0;
			transform: translateY(8px);
			animation-timing-function: cubic-bezier(0.3, 0, 0.2, 1);
		}
		20% {
			opacity: 1;
		}
		62% {
			opacity: 1;
			transform: translateY(-9px) scale(0.85);
		}
		78%,
		100% {
			opacity: 0;
			transform: translateY(-14px) scale(0.7);
		}
	}
	.pfeil {
		animation: pfeil var(--rm-d) ease-out both;
	}
	@keyframes pfeil {
		0%,
		20% {
			opacity: 0;
			transform: translateY(5px);
		}
		40% {
			opacity: 1;
			transform: translateY(-2px);
		}
		52%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	.ablage {
		transform-origin: center top;
		animation: federn var(--rm-d) ease-out both;
	}
	@keyframes federn {
		0%,
		12% {
			transform: none;
		}
		20% {
			transform: translateY(1.2px) scaleX(1.05);
		}
		32%,
		100% {
			transform: none;
		}
	}
</style>
