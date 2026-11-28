<script lang="ts">
	import { schultern } from './formen.ts';

	/*
	 * Verbinden (Geschwister): Zwei Personen, zwischen ihnen gleiten zwei
	 * Kettenglieder aufeinander zu und greifen ineinander.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="person">
		<circle cx="20" cy="10" r="3" />
		<path d={schultern(20)} />
		<circle cx="52" cy="10" r="3" />
		<path d={schultern(52)} />
	</g>
	<rect class="glied links" x="27.5" y="11.5" width="10" height="6" rx="3" />
	<rect class="glied rechts" x="34.5" y="11.5" width="10" height="6" rx="3" />
</svg>

<style>
	circle {
		fill: currentColor;
	}
	.person {
		animation: person var(--rm-d) ease-out both;
	}
	@keyframes person {
		0%,
		50% {
			opacity: 0.6;
		}
		64%,
		100% {
			opacity: 1;
		}
	}
	.glied {
		stroke-width: 2.2;
		animation-duration: var(--rm-d);
		animation-fill-mode: both;
		animation-timing-function: cubic-bezier(0.3, 1.3, 0.5, 1);
	}
	.links {
		animation-name: links;
	}
	.rechts {
		animation-name: rechts;
	}
	@keyframes links {
		0% {
			opacity: 0;
			transform: translateX(-7px);
		}
		14% {
			opacity: 1;
			transform: translateX(-7px);
		}
		48%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	@keyframes rechts {
		0% {
			opacity: 0;
			transform: translateX(7px);
		}
		14% {
			opacity: 1;
			transform: translateX(7px);
		}
		48%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
</style>
