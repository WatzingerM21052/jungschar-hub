<script lang="ts">
	/*
	 * Herunterladen: Ein Pfeil fällt von oben in die Ablage, die Ablage gibt
	 * kurz nach, der Pfeil setzt sich hinein.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<path class="ablage" d="M25 16.5v3.5a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2v-3.5" />
	<g class="pfeil">
		<path d="M36 4v12M30.5 10.5 36 16l5.5-5.5" />
	</g>
</svg>

<style>
	.pfeil {
		animation: fallen var(--rm-d) both;
	}
	@keyframes fallen {
		0% {
			opacity: 0;
			transform: translateY(-14px);
			animation-timing-function: cubic-bezier(0.55, 0, 0.85, 0.35);
		}
		12% {
			opacity: 1;
		}
		42% {
			transform: translateY(1.5px);
			animation-timing-function: ease-out;
		}
		54% {
			transform: translateY(-2px);
			animation-timing-function: ease-in;
		}
		64%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	.ablage {
		transform-origin: center top;
		animation: nachgeben var(--rm-d) ease-out both;
	}
	@keyframes nachgeben {
		0%,
		40% {
			transform: none;
		}
		46% {
			transform: translateY(1.4px) scaleX(1.06);
		}
		60%,
		100% {
			transform: none;
		}
	}
</style>
