<script lang="ts">
	/* Kopieren: Vom Blatt löst sich eine Kopie, rutscht zur Seite und bekommt den Haken. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="vorlage">
		<path class="papier" d="M24 6h7l3 3v12H24Z" />
		<path d="M31 6v3h3" />
	</g>
	<g class="kopie">
		<path class="papier voll" d="M24 6h7l3 3v12H24Z" />
		<path d="M31 6v3h3" />
		<path class="haken" d="M26.5 14.5l2 2 3.5-4" />
	</g>
</svg>

<style>
	.papier {
		fill: var(--rm-grund);
	}
	.papier.voll {
		fill: var(--rm-grund);
	}
	.vorlage {
		stroke-width: 1.6;
		opacity: 0.55;
	}
	.kopie {
		stroke-width: 1.8;
		animation: abloesen var(--rm-d) both;
	}
	@keyframes abloesen {
		0%,
		12% {
			transform: none;
			animation-timing-function: cubic-bezier(0.3, 0, 0.2, 1.3);
		}
		24% {
			transform: translate(1px, -2.5px) rotate(-4deg);
		}
		52%,
		100% {
			transform: translate(12px, 1px) rotate(0deg);
		}
	}
	.haken {
		stroke-width: 2;
		stroke-dasharray: 9;
		stroke-dashoffset: 9;
		animation: haken var(--rm-d) ease-out both;
	}
	@keyframes haken {
		0%,
		55% {
			stroke-dashoffset: 9;
		}
		78%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
