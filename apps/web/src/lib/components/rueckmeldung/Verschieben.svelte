<script lang="ts">
	/*
	 * Verschieben: Ein Block (Dienst, Kind) hebt aus seinem Feld ab, wandert
	 * im flachen Bogen ins andere Feld und setzt sich mit kurzem Federn; das
	 * alte Feld bleibt gestrichelt leer zurück.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<rect class="feld" x="15" y="7" width="16" height="14" rx="2.5" />
	<rect class="feld ziel" x="41" y="7" width="16" height="14" rx="2.5" />
	<rect class="block" x="18" y="10" width="10" height="8" rx="1.6" />
</svg>

<style>
	.feld {
		stroke-width: 1.4;
		stroke-dasharray: 2.5 2;
		opacity: 0.7;
	}
	.ziel {
		animation: ziel var(--rm-d) ease-out both;
	}
	@keyframes ziel {
		0%,
		50% {
			opacity: 0.7;
		}
		66%,
		100% {
			opacity: 1;
		}
	}
	.block {
		fill: currentColor;
		stroke: none;
		transform-origin: center bottom;
		animation: wandern var(--rm-d) cubic-bezier(0.45, 0, 0.3, 1) both;
	}
	@keyframes wandern {
		0%,
		10% {
			transform: none;
		}
		22% {
			transform: translate(0, -3px) rotate(-4deg);
		}
		46% {
			transform: translate(13px, -6px) rotate(3deg);
		}
		62% {
			transform: translate(26px, 0);
		}
		70% {
			transform: translate(26px, 0) scale(1.12, 0.85);
		}
		80%,
		100% {
			transform: translate(26px, 0);
		}
	}
</style>
