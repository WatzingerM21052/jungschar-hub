<script lang="ts">
	import { schultern } from './formen.ts';

	/*
	 * Tauschen (Vertretung): Zwei Personen tauschen den Platz – die eine im
	 * Bogen oben, die andere unten. Wer übernimmt (gefüllt), landet rechts und
	 * leuchtet kurz auf.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="faehrt-oben">
		<circle class="voll" cx="28" cy="10" r="2.8" />
		<path d={schultern(28, 0.86)} />
	</g>
	<g class="faehrt-unten">
		<circle cx="44" cy="10" r="2.8" />
		<path d={schultern(44, 0.86)} />
	</g>
</svg>

<style>
	.voll {
		fill: currentColor;
	}
	.faehrt-unten {
		opacity: 0.6;
		animation: unten var(--rm-d) cubic-bezier(0.45, 0, 0.3, 1) both;
	}
	.faehrt-oben {
		animation: oben var(--rm-d) cubic-bezier(0.45, 0, 0.3, 1) both;
	}
	@keyframes oben {
		0%,
		12% {
			transform: none;
		}
		38% {
			transform: translate(8px, -6px) scale(0.92);
		}
		64% {
			transform: translate(16px, 0) scale(1);
		}
		74% {
			transform: translate(16px, 0) scale(1.14);
		}
		86%,
		100% {
			transform: translate(16px, 0) scale(1);
		}
	}
	@keyframes unten {
		0%,
		12% {
			transform: none;
		}
		38% {
			transform: translate(-8px, 5px) scale(0.8);
		}
		64%,
		100% {
			transform: translate(-16px, 0);
		}
	}
</style>
