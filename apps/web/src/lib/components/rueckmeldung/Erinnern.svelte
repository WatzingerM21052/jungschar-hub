<script lang="ts">
	/*
	 * Erinnern: Die Glocke schwingt gedämpft aus, der Klöppel schwingt
	 * versetzt mit, und links und rechts breiten sich Schallbögen aus.
	 * Glocke nach Lucide „bell“ (24er-Raster), auf die Bühne gesetzt.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g transform="translate(24 2)">
		<g class="glocke">
			<path
				class="mantel"
				d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"
			/>
			<path class="kloeppel" d="M10.268 21a2 2 0 0 0 3.464 0" />
		</g>
	</g>
	<g class="schall links">
		<path class="eins" d="M20.5 9.5q-2.6 4 0 8" />
		<path class="zwei" d="M16.5 7q-4.4 6.5 0 13" />
	</g>
	<g class="schall rechts">
		<path class="eins" d="M51.5 9.5q2.6 4 0 8" />
		<path class="zwei" d="M55.5 7q4.4 6.5 0 13" />
	</g>
</svg>

<style>
	.mantel {
		fill: currentColor;
		fill-opacity: 0.25;
	}
	.glocke {
		transform-origin: center top;
		animation: schwingen var(--rm-d) ease-in-out both;
	}
	@keyframes schwingen {
		0% {
			transform: rotate(0deg);
		}
		10% {
			transform: rotate(18deg);
		}
		22% {
			transform: rotate(-15deg);
		}
		34% {
			transform: rotate(11deg);
		}
		46% {
			transform: rotate(-7deg);
		}
		58% {
			transform: rotate(4deg);
		}
		70% {
			transform: rotate(-2deg);
		}
		80%,
		100% {
			transform: rotate(0deg);
		}
	}
	.kloeppel {
		transform-origin: center top;
		animation: kloeppel var(--rm-d) ease-in-out both;
	}
	@keyframes kloeppel {
		0%,
		4% {
			transform: none;
		}
		14% {
			transform: translateX(-2px);
		}
		26% {
			transform: translateX(1.6px);
		}
		38% {
			transform: translateX(-1.2px);
		}
		50% {
			transform: translateX(0.8px);
		}
		62%,
		100% {
			transform: none;
		}
	}
	.schall path {
		opacity: 0;
		stroke-width: 1.6;
		animation: schall var(--rm-d) ease-out both;
	}
	.schall .zwei {
		animation-delay: 90ms;
	}
	.links path {
		transform-origin: right center;
	}
	.rechts path {
		transform-origin: left center;
	}
	@keyframes schall {
		0%,
		8% {
			opacity: 0;
			transform: scale(0.7);
		}
		22% {
			opacity: 1;
		}
		34% {
			opacity: 0.3;
		}
		44% {
			opacity: 1;
			transform: scale(1);
		}
		70%,
		100% {
			opacity: 0;
			transform: scale(1.15);
		}
	}
</style>
