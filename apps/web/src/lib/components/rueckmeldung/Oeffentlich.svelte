<script lang="ts">
	/*
	 * Öffentlich (Galerie für alle): Das Bild im Rahmen hebt sich ein wenig,
	 * Strahlen breiten sich ringsum aus – jetzt sieht es die ganze Welt.
	 */
	// Strahlen ringsum, aber nicht über die Ecken des Rahmens (dort wirkt es durchgestrichen).
	const STRAHLEN = [0, 35, 145, 180, 215, 270, 325]
		.map((grad) => {
			const w = (grad * Math.PI) / 180;
			const p = (rx: number, ry: number) =>
				`${(36 + Math.cos(w) * rx).toFixed(1)} ${(14 + Math.sin(w) * ry).toFixed(1)}`;
			return `M${p(14, 10.5)}L${p(18, 13)}`;
		})
		.join('');
</script>

<svg class="szene" viewBox="0 0 72 28">
	<path class="strahlen" d={STRAHLEN} />
	<g class="bild">
		<rect class="rahmen" x="27" y="6" width="18" height="15" rx="2" />
		<path d="M28.5 19.5 34 13.5l3 3.2 2.5-2.5 4 5" />
		<circle cx="40.5" cy="9.8" r="1.6" />
	</g>
</svg>

<style>
	.rahmen {
		fill: var(--rm-grund);
	}
	circle {
		fill: currentColor;
	}
	.bild {
		stroke-width: 1.8;
		transform-origin: center;
		animation: heben var(--rm-d) cubic-bezier(0.3, 1.4, 0.5, 1) both;
	}
	@keyframes heben {
		0% {
			opacity: 0;
			transform: scale(0.7);
		}
		30% {
			opacity: 1;
			transform: none;
		}
		46% {
			transform: translateY(-1px) scale(1.08);
		}
		62%,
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
		30% {
			opacity: 0;
			transform: scale(0.7);
		}
		48% {
			opacity: 1;
		}
		70% {
			opacity: 0.5;
		}
		84%,
		100% {
			opacity: 0.9;
			transform: scale(1.05);
		}
	}
</style>
