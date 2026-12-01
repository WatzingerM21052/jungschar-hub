<script lang="ts">
	/*
	 * Gründen (Gruppe anlegen): Eine Fahne wird von oben in den Hügel gesteckt,
	 * federt nach, dann weht das Tuch.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<path class="huegel" d="M18 24Q36 17.5 54 24" />
	<g class="fahne">
		<path d="M33 21V3.5" />
		<path class="tuch" d="M33 4.2h11.5l-3 3.4 3 3.4H33" />
	</g>
</svg>

<style>
	.huegel {
		animation: huegel var(--rm-d) ease-out both;
	}
	@keyframes huegel {
		0% {
			opacity: 0;
		}
		16%,
		100% {
			opacity: 1;
		}
	}
	.fahne {
		transform-origin: center bottom;
		animation: stecken var(--rm-d) both;
	}
	@keyframes stecken {
		0% {
			opacity: 0;
			transform: translateY(-18px);
			animation-timing-function: cubic-bezier(0.55, 0, 0.9, 0.4);
		}
		10% {
			opacity: 1;
		}
		30% {
			transform: none;
			animation-timing-function: ease-out;
		}
		36% {
			transform: scaleY(0.88);
		}
		46%,
		100% {
			transform: none;
		}
	}
	.tuch {
		fill: currentColor;
		fill-opacity: 0.35;
		transform-origin: left center;
		animation: wehen var(--rm-d) ease-in-out both;
	}
	@keyframes wehen {
		0%,
		40% {
			transform: none;
		}
		52% {
			transform: skewY(-10deg) scaleX(0.9);
		}
		64% {
			transform: skewY(7deg) scaleX(1.04);
		}
		76% {
			transform: skewY(-4deg);
		}
		88%,
		100% {
			transform: none;
		}
	}
</style>
