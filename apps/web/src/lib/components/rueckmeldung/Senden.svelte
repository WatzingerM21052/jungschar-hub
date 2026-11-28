<script lang="ts">
	import { icons } from '#lib/icons.ts';
	import { schultern } from './formen.ts';

	/*
	 * Senden: Der Papierflieger fliegt im Bogen zu einer Person, die einen
	 * Haken bekommt. Verteilen (`viele`): zu einer Gruppe, die Personen
	 * leuchten nacheinander auf.
	 */
	let { viele = false }: { viele?: boolean } = $props();
	const FLIEGER = icons.send as readonly string[];
</script>

<svg class="szene" viewBox="0 0 72 28">
	{#if viele}
		{#each [44, 54, 64] as x, i (x)}
			<g class="person" style:--v="{i * 90}ms">
				<circle cx={x} cy="10" r="2.6" />
				<path d={schultern(x, 0.82)} />
			</g>
		{/each}
	{:else}
		<g class="person">
			<circle cx="56" cy="9.5" r="3.2" />
			<path d={schultern(56)} />
		</g>
		<g class="abzeichen">
			<circle cx="63.5" cy="6" r="4.6" />
			<path d="M61.4 6.1l1.5 1.5 2.8-3" pathLength="1" />
		</g>
	{/if}
</svg>
<span class="flieger" class:viele>
	<svg viewBox="0 0 24 24">
		{#each FLIEGER as d (d)}<path {d} />{/each}
	</svg>
</span>

<style>
	.flieger {
		position: absolute;
		left: 0;
		top: 0;
		width: 15px;
		height: 15px;
		offset-path: path('M6 21 Q24 1 44 12');
		offset-anchor: center;
		offset-rotate: auto 45deg;
		animation: fliegen var(--rm-d) cubic-bezier(0.4, 0, 0.3, 1) both;
	}
	.flieger.viele {
		offset-path: path('M4 22 Q20 1 37 10');
	}
	.flieger svg {
		display: block;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@keyframes fliegen {
		0% {
			offset-distance: 0%;
			opacity: 0;
		}
		10% {
			opacity: 1;
		}
		55% {
			opacity: 1;
			scale: 1;
		}
		62%,
		100% {
			offset-distance: 100%;
			opacity: 0;
			scale: 0.6;
		}
	}
	.person {
		opacity: 0.5;
		transform-origin: center bottom;
		animation: ankommen var(--rm-d) ease-out var(--v, 0ms) both;
	}
	.person circle {
		fill: currentColor;
		fill-opacity: 0;
		animation: kopf var(--rm-d) ease-out var(--v, 0ms) both;
	}
	@keyframes ankommen {
		0%,
		55% {
			opacity: 0.5;
			transform: scale(1);
		}
		66% {
			opacity: 1;
			transform: scale(1.16);
		}
		78%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}
	@keyframes kopf {
		0%,
		58% {
			fill-opacity: 0;
		}
		70%,
		100% {
			fill-opacity: 1;
		}
	}
	.abzeichen {
		transform-origin: center;
		animation: aufspringen var(--rm-d) cubic-bezier(0.3, 1.5, 0.5, 1) both;
	}
	.abzeichen circle {
		fill: currentColor;
		stroke: none;
	}
	.abzeichen path {
		stroke: var(--rm-grund);
		stroke-width: 1.9;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: zeichnen-spaet var(--rm-d) ease-out both;
	}
	@keyframes aufspringen {
		0%,
		64% {
			opacity: 0;
			transform: scale(0.3);
		}
		78%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}
	@keyframes zeichnen-spaet {
		0%,
		74% {
			stroke-dashoffset: 1;
		}
		92%,
		100% {
			stroke-dashoffset: 0;
		}
	}
</style>
