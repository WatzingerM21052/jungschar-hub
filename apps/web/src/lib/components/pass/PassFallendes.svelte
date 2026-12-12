<script lang="ts">
	import type { Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Fallende Jahreszeit (User 12.12.): Beim Öffnen und wenn das aufgeschlagene
	 * Blatt die Jahreszeit wechselt, fallen ein paar Blätter, Blüten,
	 * Schneeflocken oder Löwenzahnschirmchen taumelnd herab und bleiben am
	 * unteren Rand und an den Seiten des Hefts liegen. Die Bewegung rechnet die
	 * Web Animations API aus (Fall mit Pendeln, Kippen, Drehen und kurzem
	 * Nachwippen beim Landen), läuft genau einmal und endet in Ruhe; bei
	 * reduzierter Bewegung liegen die Dinge sofort an ihrem Platz.
	 * Rein dekorativ, fängt keine Klicks. Liegt im Heftrahmen (`position: relative`).
	 */
	let { zeit }: { zeit: Jahreszeit } = $props();

	type Teil = {
		x: number;
		y: number;
		seite: 'unten' | 'links' | 'rechts';
		groesse: number;
		dreh: number;
		farbe: number;
	};

	// Kleiner fester Zufall je Jahreszeit: Liegeplätze bleiben gleich, nichts springt.
	function zufall(saat: number) {
		let t = saat;
		return () => {
			t = (t * 9301 + 49297) % 233280;
			return t / 233280;
		};
	}
	const SAAT: Record<Jahreszeit, number> = { herbst: 11, winter: 23, fruehling: 37, sommer: 53 };
	const ANZAHL = 14;

	const teile = $derived.by<Teil[]>(() => {
		const r = zufall(SAAT[zeit]);
		return Array.from({ length: ANZAHL }, (_, i) => {
			// Gut die Hälfte landet unten vor dem Heft, der Rest an den Seiten.
			const seite = i < 8 ? 'unten' : i % 2 ? 'links' : 'rechts';
			const groesse =
				{ herbst: 28, winter: 18, fruehling: 18, sommer: 24 }[zeit] * (0.75 + r() * 0.5);
			return {
				seite,
				x:
					seite === 'unten'
						? 4 + ((i + r() * 0.8) / 8) * 92
						: seite === 'links'
							? -1.5 - r() * 2
							: 101.5 + r() * 2,
				y: seite === 'unten' ? -4 + r() * 18 : 30 + r() * 60,
				groesse,
				dreh: Math.round(r() * 360),
				farbe: Math.floor(r() * 3)
			};
		});
	});

	let rahmen = $state<HTMLDivElement>();

	$effect(() => {
		const _z = zeit;
		const el = rahmen;
		if (!el) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const kasten = el.getBoundingClientRect();
		const laeufe: Animation[] = [];
		const r = zufall(SAAT[_z] + 101);
		el.querySelectorAll<HTMLElement>('.teil').forEach((t, i) => {
			const ziel = teile[i];
			if (!ziel) return;
			if (still) return;
			// Start oberhalb des sichtbaren Fensters, über dem Landeplatz versetzt.
			const zielY = t.offsetTop;
			const startY = -kasten.top - 80 - r() * 160 - zielY;
			const weite = (r() - 0.5) * 220;
			const pendel = 30 + r() * 40;
			const dauer = Math.min(7200, Math.max(3800, (Math.abs(startY) / 170) * 1000));
			const schritte = 14;
			const bilder: Keyframe[] = [];
			for (let s = 0; s <= schritte; s++) {
				const p = s / schritte;
				// Fast gleichmäßig fallen (Luftwiderstand), am Ende sanft auslaufen.
				const fall = 1 - Math.pow(1 - p, 1.35);
				const abklingen = 1 - p * 0.85;
				const x = weite * (1 - p) + Math.sin(p * Math.PI * 3.2 + i) * pendel * abklingen;
				const y = startY * (1 - fall);
				const kipp = Math.sin(p * Math.PI * 4 + i) * 55 * abklingen;
				bilder.push({
					transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(ziel.dreh - 260 * (1 - p)).toFixed(0)}deg) rotateX(${kipp.toFixed(0)}deg)`,
					opacity: s === 0 ? 0 : 1,
					offset: p
				});
			}
			// Kurzes Nachwippen auf dem Boden.
			bilder.splice(bilder.length - 1, 0, {
				transform: `translate(0px, -3px) rotate(${ziel.dreh + 6}deg) rotateX(10deg)`,
				opacity: 1,
				offset: 0.96
			});
			laeufe.push(
				t.animate(bilder, {
					duration: dauer,
					delay: 150 + i * 190 + r() * 400,
					easing: 'linear',
					fill: 'both'
				})
			);
		});
		return () => laeufe.forEach((a) => a.cancel());
	});
</script>

<div class="fallendes" bind:this={rahmen} aria-hidden="true">
	{#key zeit}
		{#each teile as t, i (i)}
			<span
				class={['teil', zeit, `f${t.farbe}`]}
				style:left="{t.x}%"
				style:top={t.seite === 'unten' ? `calc(100% + ${t.y}px)` : `${t.y}%`}
				style:width="{t.groesse}px"
				style:height="{t.groesse}px"
				style:transform="rotate({t.dreh}deg)"
			>
				<svg viewBox="0 0 40 40">
					{#if zeit === 'herbst'}
						<path
							class="flaeche"
							d="M20 3c7 6 12 13 12 21 0 7-5 12-12 13-7-1-12-6-12-13 0-8 5-15 12-21z"
						/>
						<path class="ader" d="M20 6v31M20 16l-6-4M20 16l6-4M20 24l-7-4M20 24l7-4" />
					{:else if zeit === 'winter'}
						<path
							class="flocke"
							d="M20 3v34M5 11.5l30 17M5 28.5l30-17M15 6l5 4 5-4M15 34l5-4 5 4"
						/>
					{:else if zeit === 'fruehling'}
						<g class="bluete">
							{#each [0, 72, 144, 216, 288] as w (w)}
								<ellipse cx="20" cy="10" rx="6" ry="9" transform="rotate({w} 20 20)" />
							{/each}
							<circle class="mitte" cx="20" cy="20" r="4" />
						</g>
					{:else}
						<g class="schirm">
							<path d="M20 38V18" />
							{#each [-60, -35, -12, 12, 35, 60] as w (w)}
								<path d="M20 18l0-13" transform="rotate({w} 20 18)" />
							{/each}
							<circle cx="20" cy="38" r="1.6" />
						</g>
					{/if}
				</svg>
			</span>
		{/each}
	{/key}
</div>

<style>
	.fallendes {
		position: absolute;
		inset: 0;
		z-index: 5;
		pointer-events: none;
		perspective: 600px;
	}
	.teil {
		position: absolute;
		translate: -50% -50%;
		will-change: transform;
		filter: drop-shadow(0 3px 2px rgb(0 0 0 / 0.28));
	}
	.teil svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	/* Herbstlaub in drei Tönen. */
	.herbst .flaeche {
		fill: #c8641f;
	}
	.herbst.f1 .flaeche {
		fill: #e0a02a;
	}
	.herbst.f2 .flaeche {
		fill: #a8401c;
	}
	.herbst .ader {
		fill: none;
		stroke: rgb(70 30 5 / 0.45);
		stroke-width: 1.3;
		stroke-linecap: round;
	}
	.winter .flocke {
		fill: none;
		stroke: #fff;
		stroke-width: 2.6;
		stroke-linecap: round;
	}
	.winter {
		filter: drop-shadow(0 0 3px rgb(160 200 240 / 0.9)) drop-shadow(0 2px 1px rgb(0 0 0 / 0.25));
	}
	.fruehling .bluete ellipse {
		fill: #f7cfdb;
		stroke: #e7a6b9;
		stroke-width: 0.8;
	}
	.fruehling.f1 .bluete ellipse {
		fill: #fff3f6;
	}
	.fruehling .mitte {
		fill: #f2c94c;
	}
	.sommer .schirm path {
		fill: none;
		stroke: #fffaf0;
		stroke-width: 1.4;
		stroke-linecap: round;
	}
	.sommer .schirm circle {
		fill: #8a6a3a;
	}
	.sommer {
		filter: drop-shadow(0 0 2px rgb(255 240 200 / 0.8)) drop-shadow(0 2px 1px rgb(0 0 0 / 0.3));
	}
</style>
