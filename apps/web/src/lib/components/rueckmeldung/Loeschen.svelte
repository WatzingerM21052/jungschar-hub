<script lang="ts">
	import { BLATT, EIMER } from './formen.ts';

	/* Löschen: Deckel auf, ein Blatt fällt im Bogen hinein, Deckel zu. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="blatt">
		<path d={BLATT.umriss} class="papier" />
		<path d={BLATT.ecke} />
	</g>
	<g transform="translate(26 2.5) scale(0.95)">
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
	.deckel {
		transform-origin: right bottom;
		animation: deckel var(--rm-d) ease-in-out both;
	}
	@keyframes deckel {
		0%,
		12% {
			transform: rotate(0deg);
		}
		28%,
		58% {
			transform: rotate(32deg);
		}
		72% {
			transform: rotate(-4deg);
		}
		80%,
		100% {
			transform: rotate(0deg);
		}
	}
	.blatt {
		stroke-width: 1.4;
		animation: fallen var(--rm-d) cubic-bezier(0.45, 0, 0.55, 1) both;
	}
	.papier {
		fill: currentColor;
		fill-opacity: 0.35;
	}
	@keyframes fallen {
		0% {
			opacity: 0;
			transform: translate(6px, 12px) rotate(-18deg);
		}
		14% {
			opacity: 1;
		}
		42% {
			transform: translate(22px, -1px) rotate(4deg);
		}
		62% {
			opacity: 1;
			transform: translate(34px, 6px) rotate(22deg) scale(0.85);
		}
		70%,
		100% {
			opacity: 0;
			transform: translate(35px, 13px) rotate(24deg) scale(0.8);
		}
	}
</style>
