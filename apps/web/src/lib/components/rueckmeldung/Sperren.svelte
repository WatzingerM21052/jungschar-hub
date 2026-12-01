<script lang="ts">
	/* Sperren (Rechte einschränken): Der offene Bügel schnappt zu, das Schloss zuckt, kurzes „Klick“. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="schloss">
		<path class="buegel" d="M31.5 13V9a4.5 4.5 0 0 1 9 0v4" />
		<rect class="koerper" x="28" y="12.5" width="16" height="11" rx="2.2" />
		<path class="loch" d="M36 16.5v3" />
	</g>
	<path class="klick" d="M47 9.5l2.4-1.6M47.8 13h2.8M24.6 9.5l-2.4-1.6M23.8 13H21" />
</svg>

<style>
	.koerper {
		fill: var(--rm-grund);
	}
	.loch {
		stroke-width: 2.4;
	}
	.buegel {
		transform-origin: left bottom;
		animation: zuschnappen var(--rm-d) both;
	}
	@keyframes zuschnappen {
		0%,
		16% {
			transform: translateY(-3px) rotate(-32deg);
			animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.4);
		}
		40%,
		100% {
			transform: none;
		}
	}
	.schloss {
		transform-origin: center bottom;
		animation: zucken var(--rm-d) ease-out both;
	}
	@keyframes zucken {
		0%,
		38% {
			transform: none;
		}
		44% {
			transform: scale(1.05, 0.94);
		}
		54%,
		100% {
			transform: none;
		}
	}
	.klick {
		stroke-width: 1.5;
		transform-origin: center;
		animation: klick var(--rm-d) ease-out both;
	}
	@keyframes klick {
		0%,
		38% {
			opacity: 0;
			transform: scale(0.8);
		}
		48% {
			opacity: 1;
		}
		72%,
		100% {
			opacity: 0;
			transform: scale(1.15);
		}
	}
</style>
