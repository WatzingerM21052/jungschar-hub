<script lang="ts">
	/*
	 * Fundstück (Das gehört uns): Die Mütze hüpft im Bogen in den offenen
	 * Rucksack, der Rucksack federt. Rucksack nach Lucide „backpack“.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="muetze">
		<path class="stoff" d="M17 15a5 5 0 0 1 10 0Z" />
		<path d="M16 15h12" />
		<circle cx="22" cy="9.2" r="1.4" />
	</g>
	<g transform="translate(33 2.5)">
		<g class="rucksack">
			<path
				class="koerper"
				d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"
			/>
			<path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
			<path d="M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6M8 10h8" />
		</g>
	</g>
</svg>

<style>
	.stoff {
		fill: currentColor;
		fill-opacity: 0.3;
	}
	.muetze circle {
		fill: currentColor;
	}
	.koerper {
		fill: var(--rm-grund);
	}
	/* Zwei Hüpfer, der zweite landet oben im Rucksack. */
	.muetze {
		animation: huepfen var(--rm-d) both;
	}
	@keyframes huepfen {
		0% {
			opacity: 0;
			transform: none;
		}
		8% {
			opacity: 1;
			transform: none;
			animation-timing-function: ease-out;
		}
		24% {
			transform: translate(5px, -6px) rotate(-10deg);
			animation-timing-function: ease-in;
		}
		36% {
			transform: translate(9px, 0) rotate(0deg);
			animation-timing-function: ease-out;
		}
		54% {
			transform: translate(16px, -9px) rotate(20deg) scale(0.9);
			animation-timing-function: ease-in;
		}
		68% {
			opacity: 1;
			transform: translate(21px, -1px) rotate(30deg) scale(0.75);
		}
		74%,
		100% {
			opacity: 0;
			transform: translate(21px, 2px) rotate(30deg) scale(0.6);
		}
	}
	.rucksack {
		transform-origin: center bottom;
		animation: federn var(--rm-d) ease-out both;
	}
	@keyframes federn {
		0%,
		66% {
			transform: none;
		}
		74% {
			transform: scale(1.06, 0.92);
		}
		84% {
			transform: scale(0.98, 1.03);
		}
		92%,
		100% {
			transform: none;
		}
	}
</style>
