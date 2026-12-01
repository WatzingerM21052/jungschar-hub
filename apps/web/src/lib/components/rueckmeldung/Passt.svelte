<script lang="ts">
	/* Passt: Ein Daumen hoch federt von unten auf, kurze Strahlen. Nach Lucide „thumbs-up“. */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g transform="translate(24 2)">
		<g class="daumen">
			<path d="M7 10v12" />
			<path
				class="hand"
				d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"
			/>
		</g>
	</g>
	<path class="strahlen" d="M24 6l-2.6-2.2M22.5 12h-3.2M45 3.5l1.6-2.6M49 9l3-1.4" />
</svg>

<style>
	.hand {
		fill: currentColor;
		fill-opacity: 0.25;
	}
	.daumen {
		transform-origin: center bottom;
		animation: hoch var(--rm-d) both;
	}
	@keyframes hoch {
		0% {
			opacity: 0;
			transform: translateY(10px) rotate(-25deg) scale(0.7);
			animation-timing-function: cubic-bezier(0.3, 1.5, 0.5, 1);
		}
		40% {
			opacity: 1;
			transform: none;
		}
		52% {
			transform: rotate(-6deg) scale(1.06);
		}
		64%,
		100% {
			transform: none;
		}
	}
	.strahlen {
		stroke-width: 1.6;
		transform-origin: center;
		animation: strahlen var(--rm-d) ease-out both;
	}
	@keyframes strahlen {
		0%,
		38% {
			opacity: 0;
			transform: scale(0.7);
		}
		52% {
			opacity: 1;
		}
		80%,
		100% {
			opacity: 0;
			transform: scale(1.2);
		}
	}
</style>
