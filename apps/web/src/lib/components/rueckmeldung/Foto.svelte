<script lang="ts">
	/*
	 * Foto (Fotos erlauben): Die Kamera blitzt, rechts entwickelt sich das Bild
	 * im Rahmen – erst der Rahmen, dann Berg und Sonne. Kamera nach Lucide.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g transform="translate(11 2)">
		<g class="kamera">
			<path
				d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"
			/>
			<circle cx="12" cy="13" r="3" />
		</g>
	</g>
	<circle class="blitz" cx="29" cy="9" r="5" />
	<rect class="rahmen" x="41" y="6" width="18" height="15" rx="2" />
	<g class="bild">
		<path d="M42.5 19.5 48 13.5l3 3.2 2.5-2.5 4 5" />
		<circle cx="54.5" cy="9.8" r="1.6" />
	</g>
</svg>

<style>
	.kamera {
		transform-origin: center;
		animation: ausloesen var(--rm-d) ease-out both;
	}
	@keyframes ausloesen {
		0%,
		16% {
			transform: none;
		}
		22% {
			transform: scale(0.92);
		}
		32%,
		100% {
			transform: none;
		}
	}
	.blitz {
		fill: currentColor;
		stroke: none;
		transform-origin: center;
		animation: blitz var(--rm-d) ease-out both;
	}
	@keyframes blitz {
		0%,
		18% {
			opacity: 0;
			transform: scale(0.2);
		}
		24% {
			opacity: 0.9;
			transform: scale(1);
		}
		44%,
		100% {
			opacity: 0;
			transform: scale(1.6);
		}
	}
	.rahmen {
		animation: rahmen var(--rm-d) ease-out both;
	}
	@keyframes rahmen {
		0%,
		24% {
			opacity: 0;
			transform: translateX(-6px) scale(0.8);
		}
		42%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	.bild {
		stroke-width: 1.6;
		animation: entwickeln var(--rm-d) ease-in both;
	}
	.bild circle {
		fill: currentColor;
	}
	@keyframes entwickeln {
		0%,
		42% {
			opacity: 0;
			filter: blur(1.5px);
		}
		80%,
		100% {
			opacity: 1;
			filter: none;
		}
	}
</style>
