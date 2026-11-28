<script lang="ts">
	import { funke } from './formen.ts';

	/*
	 * Erzeugen (Code, Link): Vier Felder klappen nacheinander auf und zeigen
	 * je ein Zeichen, zum Schluss ein kurzer Funke – etwas Neues ist da.
	 */
	const FELDER = [17, 27, 37, 47] as const;
</script>

<svg class="szene" viewBox="0 0 72 28">
	{#each FELDER as x, i (x)}
		<g class="feld" style:--v="{i * 80}ms">
			<rect {x} y="7" width="8" height="14" rx="2" />
			<path d={i % 2 ? `M${x + 2.5} 11.5h3l-2 5.5` : `M${x + 4} 11v6`} />
		</g>
	{/each}
	<path class="funke" d={funke(59, 7, 0.9)} />
</svg>

<style>
	.feld {
		stroke-width: 1.7;
		transform-origin: center;
		animation: klappen var(--rm-d) cubic-bezier(0.3, 1.4, 0.5, 1) var(--v) both;
	}
	@keyframes klappen {
		0%,
		6% {
			opacity: 0;
			transform: scaleY(0.1);
		}
		30%,
		100% {
			opacity: 1;
			transform: scaleY(1);
		}
	}
	.funke {
		fill: currentColor;
		stroke: none;
		transform-origin: center;
		animation: funkeln var(--rm-d) ease-out both;
	}
	@keyframes funkeln {
		0%,
		55% {
			opacity: 0;
			transform: scale(0) rotate(0deg);
		}
		72% {
			opacity: 1;
			transform: scale(1.1) rotate(45deg);
		}
		100% {
			opacity: 0;
			transform: scale(0.3) rotate(90deg);
		}
	}
</style>
