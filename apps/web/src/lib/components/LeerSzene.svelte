<script lang="ts">
	import type { LeerBild } from '#lib/bilder.ts';

	/*
	 * Kleine Bewegung über dem Bild eines Leerzustands (User 28.11.: „leere
	 * Zustände mit kleinen ruhigen Szenen“). Die freigegebenen Vignetten
	 * bleiben unverändert; diese Ebene liegt im selben 160er-Raster darüber:
	 *
	 * - Lagerfeuer: ein paar Funken steigen über der Flamme auf.
	 * - Lichtung: ein Schmetterling flattert herein und setzt sich ins Gras.
	 * - Wegweiser: ein Vogel fliegt heran und landet auf dem Pfosten.
	 * - Leerer Kalender: ein Blatt segelt vorbei und bleibt am Boden liegen.
	 * - Erledigter Kalender: kurzes Glitzern an den Ecken.
	 *
	 * Läuft einmal beim Erscheinen (gut zwei Sekunden), keine Endlosschleife
	 * (WCAG 2.2.2). Ohne Bewegung (`prefers-reduced-motion`) bleibt nur das
	 * Bild. Rein dekorativ.
	 */
	let { bild }: { bild: LeerBild } = $props();

	const FUNKEN = [
		{ x: 76, v: 0, dx: -6 },
		{ x: 84, v: 260, dx: 7 },
		{ x: 80, v: 520, dx: -2 },
		{ x: 73, v: 780, dx: 9 }
	] as const;
	const GLITZER = [
		{ x: 124, y: 36, v: 0, g: 1 },
		{ x: 34, y: 58, v: 220, g: 0.75 },
		{ x: 118, y: 96, v: 420, g: 0.6 }
	] as const;
	const stern = (x: number, y: number, g: number) => {
		const a = 7 * g;
		const b = 1.8 * g;
		return `M${x} ${y - a}Q${x + b} ${y - b} ${x + a} ${y}Q${x + b} ${y + b} ${x} ${y + a}Q${x - b} ${y + b} ${x - a} ${y}Q${x - b} ${y - b} ${x} ${y - a}Z`;
	};
</script>

<svg class="leer-szene" viewBox="0 0 160 160" aria-hidden="true">
	{#if bild === 'lagerfeuer'}
		{#each FUNKEN as f, i (i)}
			<circle class="funke" cx={f.x} cy="84" r="2.2" style:--v="{f.v}ms" style:--dx="{f.dx}px" />
		{/each}
	{:else if bild === 'lichtung'}
		<g class="falter-weg">
			<g class="falter">
				<path class="fluegel" d="M0 0C-6-8-11-3-7 2-11 7-5 9 0 2Z" />
				<path class="fluegel rechts" d="M0 0C6-8 11-3 7 2 11 7 5 9 0 2Z" />
				<path class="koerper" d="M0-3v7" />
			</g>
		</g>
	{:else if bild === 'wegweiser'}
		<g class="vogel-weg">
			<path class="vogel" d="M-7-2q3.5-4 7 0 3.5-4 7 0" />
		</g>
	{:else if bild === 'kalender-leer'}
		<g class="blatt-weg">
			<path class="blatt" d="M0 0c4-6 12-6 14-2-4 6-11 6-14 2Z" />
		</g>
	{:else if bild === 'kalender-erledigt'}
		{#each GLITZER as s, i (i)}
			<path class="glitzer" d={stern(s.x, s.y, s.g)} style:--v="{s.v}ms" />
		{/each}
	{/if}
</svg>

<style>
	.leer-szene {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.leer-szene * {
		transform-box: fill-box;
	}

	/* Lagerfeuer */
	.funke {
		fill: #f08a24;
		opacity: 0;
		animation: funke 1.6s ease-out calc(0.2s + var(--v)) both;
	}
	@keyframes funke {
		0% {
			opacity: 0;
			transform: none;
		}
		15% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translate(var(--dx), -46px) scale(0.4);
		}
	}
	/* Lichtung: Schmetterling auf einem Bogen herein, dann sitzen und atmen. */
	.falter-weg {
		offset-path: path('M168 40C140 20 120 70 104 60S92 100 118 120');
		offset-rotate: 0deg;
		animation: falter-weg 2.2s cubic-bezier(0.4, 0, 0.3, 1) both;
	}
	@keyframes falter-weg {
		from {
			offset-distance: 0%;
		}
		to {
			offset-distance: 100%;
		}
	}
	.falter {
		transform: scale(1.1);
	}
	.fluegel {
		fill: #fdc638;
		stroke: #b8892a;
		stroke-width: 1;
		transform-origin: right center;
		animation: flattern 0.18s ease-in-out 12 alternate both;
	}
	.fluegel.rechts {
		transform-origin: left center;
	}
	@keyframes flattern {
		to {
			transform: scaleX(0.25);
		}
	}
	.koerper {
		stroke: #6e5226;
		stroke-width: 2;
		stroke-linecap: round;
	}

	/* Wegweiser: Vogel fliegt heran und landet auf dem Pfosten. */
	.vogel-weg {
		offset-path: path('M-10 30Q40 0 80 26');
		offset-rotate: 0deg;
		animation: vogel-weg 1.8s cubic-bezier(0.3, 0, 0.2, 1) 0.2s both;
	}
	@keyframes vogel-weg {
		from {
			offset-distance: 0%;
		}
		to {
			offset-distance: 100%;
		}
	}
	.vogel {
		fill: none;
		stroke: #3d4f4d;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
		transform-origin: center;
		animation: schlagen 0.2s ease-in-out 0.2s 8 alternate both;
	}
	@keyframes schlagen {
		to {
			transform: scaleY(-0.6);
		}
	}

	/* Leerer Kalender: ein Blatt segelt pendelnd herab und bleibt liegen. */
	.blatt-weg {
		animation: segeln 2.4s ease-in-out 0.2s both;
	}
	.blatt {
		fill: #9cc48c;
		stroke: #7fae72;
		stroke-width: 1;
	}
	@keyframes segeln {
		0% {
			opacity: 0;
			transform: translate(128px, 20px) rotate(-20deg);
		}
		10% {
			opacity: 1;
		}
		30% {
			transform: translate(116px, 50px) rotate(25deg);
		}
		55% {
			transform: translate(130px, 82px) rotate(-15deg);
		}
		80% {
			transform: translate(120px, 112px) rotate(18deg);
		}
		100% {
			opacity: 1;
			transform: translate(124px, 128px) rotate(4deg);
		}
	}

	/* Erledigter Kalender: kurzes Glitzern. */
	.glitzer {
		fill: #fdc638;
		transform-origin: center;
		animation: glitzern 1.2s ease-out calc(0.3s + var(--v)) both;
	}
	@keyframes glitzern {
		0% {
			opacity: 0;
			transform: scale(0) rotate(0deg);
		}
		40% {
			opacity: 1;
			transform: scale(1.1) rotate(45deg);
		}
		100% {
			opacity: 0;
			transform: scale(0.3) rotate(90deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.leer-szene {
			display: none;
		}
	}
</style>
