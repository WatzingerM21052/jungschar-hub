<script lang="ts">
	import { schultern } from './formen.ts';

	/* Aufnehmen: Eine neue Person rückt von links in die Gruppe, alle leuchten auf. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="gruppe">
		<g class="dabei">
			<circle cx="44" cy="10" r="2.8" />
			<path d={schultern(44, 0.86)} />
			<circle cx="56" cy="10" r="2.8" />
			<path d={schultern(56, 0.86)} />
		</g>
		<g class="neu">
			<circle cx="32" cy="10" r="2.8" />
			<path d={schultern(32, 0.86)} />
		</g>
	</g>
	<path class="plus" d="M19 7v6M16 10h6" />
</svg>

<style>
	circle {
		fill: currentColor;
	}
	.dabei {
		opacity: 0.6;
		animation: dazu var(--rm-d) ease-out both;
	}
	.neu {
		animation: rueckt-ein var(--rm-d) cubic-bezier(0.25, 0.8, 0.3, 1) both;
	}
	.plus {
		animation: plus var(--rm-d) ease-out both;
	}
	.gruppe {
		transform-origin: center bottom;
		animation: zusammen var(--rm-d) ease-out both;
	}
	@keyframes rueckt-ein {
		0% {
			opacity: 0;
			transform: translateX(-22px);
		}
		20% {
			opacity: 1;
		}
		55%,
		100% {
			opacity: 1;
			transform: translateX(0);
		}
	}
	@keyframes plus {
		0% {
			opacity: 0;
			transform: translateX(-8px);
		}
		20% {
			opacity: 1;
		}
		45%,
		100% {
			opacity: 0;
			transform: translateX(6px);
		}
	}
	@keyframes dazu {
		0%,
		55% {
			opacity: 0.6;
		}
		70%,
		100% {
			opacity: 1;
		}
	}
	@keyframes zusammen {
		0%,
		55% {
			transform: scale(1);
		}
		68% {
			transform: scale(1.08);
		}
		80%,
		100% {
			transform: scale(1);
		}
	}
</style>
