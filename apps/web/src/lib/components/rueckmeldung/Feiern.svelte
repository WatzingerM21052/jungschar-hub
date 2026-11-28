<script lang="ts">
	import { funke } from './formen.ts';

	/* Feiern: Stern springt auf, ein Ring breitet sich aus, kurzes Funkeln. */
	const FUNKEN = [
		{ x: 14, y: 7, g: 1, v: 0 },
		{ x: 58, y: 6, g: 0.8, v: 60 },
		{ x: 10, y: 21, g: 0.7, v: 140 },
		{ x: 62, y: 21, g: 1, v: 100 },
		{ x: 24, y: 3, g: 0.6, v: 200 },
		{ x: 49, y: 24, g: 0.6, v: 240 }
	] as const;
</script>

<svg class="szene" viewBox="0 0 72 28">
	<circle class="ring" cx="36" cy="14" r="9" />
	<path
		class="stern"
		d="M36 5.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"
	/>
	{#each FUNKEN as f, i (i)}
		<path class="funke" d={funke(f.x, f.y, f.g)} style:--v="{f.v}ms" />
	{/each}
</svg>

<style>
	.stern {
		fill: currentColor;
		stroke-width: 1.2;
		transform-origin: center;
		animation: stern var(--rm-d) cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	@keyframes stern {
		0% {
			opacity: 0;
			transform: scale(0.2) rotate(-40deg);
		}
		40%,
		100% {
			opacity: 1;
			transform: scale(1) rotate(0deg);
		}
	}
	.ring {
		stroke-width: 1.5;
		transform-origin: center;
		animation: ring var(--rm-d) ease-out both;
	}
	@keyframes ring {
		0%,
		15% {
			opacity: 0;
			transform: scale(0.6);
		}
		25% {
			opacity: 0.9;
		}
		70%,
		100% {
			opacity: 0;
			transform: scale(1.9);
		}
	}
	.funke {
		fill: currentColor;
		stroke: none;
		transform-origin: center;
		animation: funkeln var(--rm-d) ease-out calc(0.2s + var(--v)) both;
	}
	@keyframes funkeln {
		0% {
			opacity: 0;
			transform: scale(0) rotate(0deg);
		}
		30% {
			opacity: 1;
			transform: scale(1) rotate(45deg);
		}
		60%,
		100% {
			opacity: 0;
			transform: scale(0.2) rotate(90deg);
		}
	}
</style>
