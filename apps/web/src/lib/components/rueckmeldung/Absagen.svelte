<script lang="ts">
	/*
	 * Absagen: Ein Kalenderblatt spannt sich, ein gezackter Riss läuft von
	 * oben nach unten durch, dann fliegen die beiden Hälften mit Schwung
	 * auseinander und fallen, ein paar Papierfetzen stieben weg.
	 * Beide Hälften teilen dieselbe Risskante und passen vorher genau aneinander.
	 */
	const KANTE = [
		[36, 6],
		[34.2, 9.5],
		[37.2, 12.5],
		[34.4, 15.8],
		[37.4, 19],
		[35.6, 23]
	] as const;
	const runter = KANTE.map(([x, y]) => `${x} ${y}`).join(' ');
	const hoch = [...KANTE]
		.reverse()
		.map(([x, y]) => `${x} ${y}`)
		.join(' ');
	const LINKS = `M23 8a2 2 0 0 1 2-2H36L${runter}H25a2 2 0 0 1-2-2Z`;
	const RECHTS = `M36 6h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H35.6L${hoch.split(' ').slice(2).join(' ')}Z`;
	const RISS = `M${runter.replace(/^(\S+ \S+) /, '$1L')}`;
	const FETZEN = [
		{ d: 'M0 0l2.4.4-.8 2.2Z', x: 35, y: 9, dx: -3, dy: -7, r: -140, v: 0 },
		{ d: 'M0 0l2 .9-1.4 1.8Z', x: 36, y: 14, dx: 4, dy: -6, r: 160, v: 30 },
		{ d: 'M0 0l1.8-.2.2 2Z', x: 35.5, y: 19, dx: -4, dy: 3, r: -90, v: 60 }
	] as const;
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="blatt">
		<g class="links">
			<path class="papier" d={LINKS} />
			<path d="M23.6 10.5h11.2M28 4v4" />
		</g>
		<g class="rechts">
			<path class="papier" d={RECHTS} />
			<path d="M37.2 10.5h11.2M43 4v4" />
		</g>
		<path class="riss" d={RISS} pathLength="1" />
	</g>
	{#each FETZEN as f, i (i)}
		<path
			class="fetzen"
			d={f.d}
			transform="translate({f.x} {f.y})"
			style:--dx="{f.dx}px"
			style:--dy="{f.dy}px"
			style:--r="{f.r}deg"
			style:--v="{f.v}ms"
		/>
	{/each}
</svg>

<style>
	.papier {
		fill: var(--rm-grund);
	}
	.blatt {
		transform-origin: center;
		animation: erscheinen var(--rm-d) cubic-bezier(0.3, 1.3, 0.5, 1) both;
	}
	@keyframes erscheinen {
		0% {
			opacity: 0;
			transform: scale(0.8);
		}
		14%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}
	/* Der Riss zeichnet sich von oben nach unten, solange das Blatt noch ganz ist. */
	.riss {
		stroke-width: 1.3;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: reissen var(--rm-d) linear both;
	}
	@keyframes reissen {
		0%,
		18% {
			stroke-dashoffset: 1;
			opacity: 1;
		}
		40% {
			stroke-dashoffset: 0;
			opacity: 1;
		}
		46%,
		100% {
			stroke-dashoffset: 0;
			opacity: 0;
		}
	}
	.links {
		transform-origin: left bottom;
		animation: links var(--rm-d) both;
	}
	.rechts {
		transform-origin: right bottom;
		animation: rechts var(--rm-d) both;
	}
	/* Spannen (leichtes Zittern), dann mit Schwung auseinander und fallen. */
	@keyframes links {
		0%,
		18% {
			transform: none;
		}
		24% {
			transform: translateX(-0.5px) rotate(-1deg);
		}
		30% {
			transform: translateX(0.3px);
		}
		36% {
			transform: translateX(-0.6px) rotate(-1.5deg);
		}
		42% {
			transform: none;
			animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
		}
		60% {
			opacity: 1;
			transform: translate(-7px, -1px) rotate(-14deg);
			animation-timing-function: cubic-bezier(0.5, 0, 0.9, 0.5);
		}
		100% {
			opacity: 0;
			transform: translate(-11px, 14px) rotate(-34deg);
		}
	}
	@keyframes rechts {
		0%,
		18% {
			transform: none;
		}
		24% {
			transform: translateX(0.5px) rotate(1deg);
		}
		30% {
			transform: translateX(-0.3px);
		}
		36% {
			transform: translateX(0.6px) rotate(1.5deg);
		}
		42% {
			transform: none;
			animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
		}
		60% {
			opacity: 1;
			transform: translate(7px, -1.5px) rotate(12deg);
			animation-timing-function: cubic-bezier(0.5, 0, 0.9, 0.5);
		}
		100% {
			opacity: 0;
			transform: translate(12px, 15px) rotate(30deg);
		}
	}
	.fetzen {
		fill: currentColor;
		stroke: none;
		opacity: 0;
		animation: stieben var(--rm-d) ease-out calc(var(--rm-d) * 0.4 + var(--v)) both;
	}
	@keyframes stieben {
		0% {
			opacity: 1;
			translate: 0 0;
			rotate: 0deg;
		}
		45% {
			opacity: 1;
		}
		70%,
		100% {
			opacity: 0;
			translate: var(--dx) var(--dy);
			rotate: var(--r);
		}
	}
</style>
