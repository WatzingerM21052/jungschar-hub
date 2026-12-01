<script lang="ts">
	import { BLATT, EIMER } from './formen.ts';

	/*
	 * Wiederherstellen: Gegenstück zu „Löschen“. Der Deckel geht auf, das
	 * Blatt steigt aus dem Mülleimer, fliegt im Bogen nach links und steht
	 * wieder aufrecht; der Deckel schließt sich.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="blatt">
		<path d={BLATT.umriss} class="papier" />
		<path d={BLATT.ecke} />
	</g>
	<g transform="translate(34 2.5) scale(0.95)">
		<path class="koerper" d={EIMER.koerper} />
		<path d={EIMER.rillen} />
		<g class="deckel">
			{#each EIMER.deckel as d (d)}<path {d} />{/each}
		</g>
	</g>
</svg>

<style>
	.koerper {
		fill: var(--rm-grund);
	}
	.papier {
		fill: currentColor;
		fill-opacity: 0.35;
	}
	.deckel {
		transform-origin: right bottom;
		animation: deckel var(--rm-d) ease-in-out both;
	}
	@keyframes deckel {
		0%,
		6% {
			transform: none;
		}
		20%,
		46% {
			transform: rotate(34deg);
		}
		60% {
			transform: rotate(-4deg);
		}
		68%,
		100% {
			transform: none;
		}
	}
	/* Ursprung des Blatts liegt im Eimer; es steigt hoch und landet links. */
	.blatt {
		stroke-width: 1.4;
		animation: steigen var(--rm-d) cubic-bezier(0.4, 0, 0.3, 1) both;
	}
	@keyframes steigen {
		0%,
		14% {
			opacity: 0;
			transform: translate(42px, 12px) rotate(20deg) scale(0.8);
		}
		24% {
			opacity: 1;
		}
		44% {
			transform: translate(36px, -2px) rotate(8deg) scale(0.95);
		}
		72% {
			transform: translate(18px, 9px) rotate(-6deg);
		}
		82%,
		100% {
			opacity: 1;
			transform: translate(19px, 9.5px) rotate(0deg);
		}
	}
</style>
