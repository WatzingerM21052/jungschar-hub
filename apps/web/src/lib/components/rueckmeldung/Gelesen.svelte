<script lang="ts">
	/*
	 * Gelesen (Verstanden, Zur Kenntnis genommen): Eine Lesemarke gleitet Zeile
	 * für Zeile über den Zettel, dann drückt sich ein rundes Siegel mit Haken auf.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<rect class="zettel" x="25" y="3.5" width="20" height="21" rx="2.5" />
	<path d="M29 9h12M29 13h12M29 17h8" />
	<rect class="marke" x="27.5" y="7.2" width="15" height="3.6" rx="1.8" />
	<g class="siegel">
		<circle cx="45" cy="20" r="5" />
		<path d="M42.7 20.1l1.6 1.6 3-3.2" />
	</g>
</svg>

<style>
	.zettel {
		fill: var(--rm-grund);
	}
	.marke {
		fill: currentColor;
		fill-opacity: 0.32;
		stroke: none;
		animation: lesen var(--rm-d) both;
	}
	@keyframes lesen {
		0%,
		8% {
			opacity: 0;
			transform: none;
		}
		14%,
		26% {
			opacity: 1;
			transform: none;
		}
		34%,
		44% {
			transform: translateY(4px);
		}
		52%,
		58% {
			opacity: 1;
			transform: translateY(8px) scaleX(0.6);
		}
		68%,
		100% {
			opacity: 0;
			transform: translateY(8px) scaleX(0.6);
		}
	}
	.marke {
		transform-origin: left center;
	}
	.siegel {
		transform-origin: center;
		animation: siegel var(--rm-d) cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	.siegel circle {
		fill: currentColor;
		stroke: none;
	}
	.siegel path {
		stroke: var(--rm-grund);
		stroke-width: 1.8;
	}
	@keyframes siegel {
		0%,
		58% {
			opacity: 0;
			transform: scale(1.8) rotate(-30deg);
		}
		74%,
		100% {
			opacity: 1;
			transform: scale(1) rotate(0deg);
		}
	}
</style>
