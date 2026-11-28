<script lang="ts">
	/*
	 * Gewand (Gewandgröße): Neben dem Ministrantengewand rollt ein Maßband von
	 * oben nach unten ab, die Striche erscheinen, oben und unten ein Anschlag.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<path
		class="gewand"
		d="M32 4.5h8l1.2 2.4 4.8 3.2-1.8 3-2.7-1.6V24H30.5V11.5L27.8 13.1l-1.8-3 4.8-3.2Z"
	/>
	<path d="M34 4.5q2 2.4 4 0" />
	<path class="anschlag" d="M48 4.5h5M48 24h5" />
	<path class="band" d="M50.5 4.5V24" pathLength="1" />
	<path class="striche" d="M50.5 8h2M50.5 11.5h2M50.5 15h2M50.5 18.5h2M50.5 22h2" />
</svg>

<style>
	.gewand {
		fill: currentColor;
		fill-opacity: 0.2;
		transform-origin: center top;
		animation: gewand var(--rm-d) ease-out both;
	}
	@keyframes gewand {
		0% {
			opacity: 0;
			transform: scaleY(0.85);
		}
		22%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	.anschlag {
		animation: anschlag var(--rm-d) ease-out both;
	}
	@keyframes anschlag {
		0%,
		16% {
			opacity: 0;
		}
		28%,
		100% {
			opacity: 1;
		}
	}
	.band {
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: abrollen var(--rm-d) cubic-bezier(0.4, 0, 0.3, 1) both;
	}
	@keyframes abrollen {
		0%,
		22% {
			stroke-dashoffset: 1;
		}
		62%,
		100% {
			stroke-dashoffset: 0;
		}
	}
	.striche {
		stroke-width: 1.3;
		animation: striche var(--rm-d) ease-out both;
	}
	@keyframes striche {
		0%,
		50% {
			opacity: 0;
			transform: translateX(-1.5px);
		}
		72%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
</style>
