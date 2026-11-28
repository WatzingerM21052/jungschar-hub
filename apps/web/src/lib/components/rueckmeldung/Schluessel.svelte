<script lang="ts">
	import { schultern } from './formen.ts';

	/*
	 * Schlüssel (Zuweisen, Rolle weitergeben): Ein Schlüssel wandert im Bogen zur
	 * Person, dreht sich beim Ankommen, die Person leuchtet auf.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="person">
		<circle cx="55" cy="9.5" r="3.2" />
		<path d={schultern(55)} />
	</g>
	<g class="weg">
		<g class="schluessel">
			<circle cx="18" cy="14" r="3.2" />
			<path d="M21.2 14h9M27.4 14v2.8M30.2 14v2.2" />
		</g>
	</g>
</svg>

<style>
	.person {
		opacity: 0.55;
		animation: person var(--rm-d) ease-out both;
	}
	.person circle {
		fill: currentColor;
	}
	@keyframes person {
		0%,
		58% {
			opacity: 0.55;
		}
		72%,
		100% {
			opacity: 1;
		}
	}
	.schluessel circle {
		fill: currentColor;
		fill-opacity: 0.3;
	}
	.weg {
		animation: weg var(--rm-d) cubic-bezier(0.45, 0, 0.3, 1) both;
	}
	@keyframes weg {
		0% {
			opacity: 0;
			transform: none;
		}
		12% {
			opacity: 1;
			transform: none;
		}
		38% {
			transform: translate(9px, -6px);
		}
		64%,
		100% {
			opacity: 1;
			transform: translate(19px, 3px);
		}
	}
	.schluessel {
		transform-origin: center;
		animation: drehen var(--rm-d) ease-in-out both;
	}
	@keyframes drehen {
		0%,
		52% {
			transform: none;
		}
		66%,
		100% {
			transform: rotate(-35deg) scale(0.85);
		}
	}
</style>
