<script lang="ts">
	import { farbenFuer, formen, seeGlanz } from '#lib/landschaft/huegelland.ts';
	import { tageszeitJetzt } from '#lib/tageszeit.ts';

	/*
	 * Vergleichsentwurf (6.12., Variante 3 „Neue Szene veredeln“, nur auf
	 * `/muster/landschaft`): die SVG-Szene vom 5.12. in zwei Ausschnitten wie die
	 * Ebenen von P6. Oben Himmel, Alpen, Kirchenhügel und See (am oberen Rand
	 * verankert, damit hinter der Begrüßung etwas zu sehen ist), unten der
	 * Lagerplatz mit mehr Einzelheiten: Wimpelkette, Rauch, Steinring,
	 * Sitzstamm, Wegweiser, Abspannleinen, Grasbüschel und Erdschichten.
	 * Dazwischen die Wiese in der Farbe der Tageszeit.
	 */
	let { jetzt }: { jetzt?: Date } = $props();

	let uhr = $state(new Date());
	$effect(() => {
		if (jetzt) return;
		const takt = setInterval(() => (uhr = new Date()), 60_000);
		return () => clearInterval(takt);
	});
	const zeit = $derived(tageszeitJetzt(jetzt ?? uhr));
	const f = $derived(farbenFuer(zeit));
	const glanz = $derived(seeGlanz(f.sonne.x));
	const uid = $props.id();
	const id = (name: string) => `${name}-${uid}`;
	const url = (name: string) => `url(#${id(name)})`;
	const k = formen;

	const z = (n: number) => n.toFixed(1);
	const nah = (x: number) => 716 + 26 * Math.sin(x / 300 + 4) + 6 * Math.sin(x / 97 + 1);
	const fx = k.feuer.x;
	const fy = k.feuer.y;

	// Wimpelkette von der Tanne zum großen Zelt.
	const kette = (() => {
		const a = [262, nah(262) - 46];
		const e = [360, nah(330) - 30];
		const c = [(a[0] + e[0]) / 2, Math.max(a[1], e[1]) + 16];
		const q = (t: number) => [
			(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * e[0],
			(1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * e[1]
		];
		const farben = ['#d1495b', '#edae49', '#00798c', '#66a182'];
		const wimpel = Array.from({ length: 7 }, (_, i) => {
			const t = (i + 1) / 8;
			const [x0, y0] = q(t - 0.04);
			const [x1, y1] = q(t + 0.04);
			const [xm, ym] = q(t);
			return {
				d: `M${z(x0)} ${z(y0)}L${z(x1)} ${z(y1)}L${z(xm)} ${z(ym + 11)}Z`,
				farbe: farben[i % 4]
			};
		});
		return { leine: `M${a[0]} ${z(a[1])}Q${z(c[0])} ${z(c[1])} ${e[0]} ${z(e[1])}`, wimpel };
	})();

	// Steinring ums Feuer.
	const steine = Array.from({ length: 9 }, (_, i) => {
		const w = (i / 9) * Math.PI * 2;
		return {
			x: fx + Math.cos(w) * 22,
			y: fy + Math.sin(w) * 7,
			rx: 5 + (i % 3),
			ry: 3.5 + (i % 2)
		};
	});

	// Grasbüschel entlang der vorderen Wiese, fest verteilt.
	const gras = (() => {
		let d = '';
		for (let x = 12, i = 0; x < 1440; x += 23 + (i % 5) * 9, i++) {
			if (x > 640 && x < 1010 && i % 2) continue;
			const y = nah(x) + 40 + ((i * 37) % 90);
			const h = 7 + (i % 4) * 2;
			d += `M${x - 4} ${z(y)}q2 ${-h * 0.6} 1 ${-h}M${x} ${z(y)}q0 ${-h * 0.7} 2 ${-h - 2}M${x + 4} ${z(y)}q-1 ${-h * 0.6} 1 ${-h * 0.9}`;
		}
		return d;
	})();
	const blumen = Array.from({ length: 26 }, (_, i) => ({
		x: (i * 131 + 40) % 1440,
		y: nah((i * 131 + 40) % 1440) + 50 + ((i * 53) % 80),
		farbe: ['#f6e7a8', '#f3c1c6', '#ffffff', '#c9d9f2'][i % 4]
	}));
	const erdsteine = Array.from({ length: 22 }, (_, i) => ({
		x: (i * 67 + 30) % 1440,
		y: 878 + ((i * 7) % 14),
		r: 3 + (i % 3)
	}));
	const wegweiserX = 760;
	const wegweiserY = 806;
</script>

<div class="landschaft" data-tageszeit={zeit} aria-hidden="true" style:--wiese={f.mitte}>
	<svg class="oben" viewBox="0 0 1440 700" preserveAspectRatio="xMidYMin slice">
		<defs>
			<linearGradient id={id('himmel')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0.1" stop-color={f.himmel[0]} />
				<stop offset="0.3" stop-color={f.himmel[1]} />
				<stop offset="0.45" stop-color={f.himmel[2]} />
				<stop offset="0.7" stop-color={f.himmel[3]} />
			</linearGradient>
			<radialGradient id={id('schein')}>
				<stop offset="0" stop-color={f.gestirn} stop-opacity="0.75" />
				<stop offset="1" stop-color={f.gestirn} stop-opacity="0" />
			</radialGradient>
			<linearGradient id={id('horizont')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.gestirn} stop-opacity="0" />
				<stop offset="0.7" stop-color={f.gestirn} stop-opacity={f.glut} />
				<stop offset="1" stop-color={f.gestirn} stop-opacity="0" />
			</linearGradient>
			<linearGradient id={id('nebel')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.nebelFarbe} stop-opacity="0" />
				<stop offset="0.5" stop-color={f.nebelFarbe} stop-opacity="0.45" />
				<stop offset="1" stop-color={f.nebelFarbe} stop-opacity="0" />
			</linearGradient>
			<linearGradient id={id('see')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.seeOben} />
				<stop offset="1" stop-color={f.seeUnten} />
			</linearGradient>
			<linearGradient id={id('dunst')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.dunst} stop-opacity="0" />
				<stop offset="1" stop-color={f.dunst} stop-opacity="0.45" />
			</linearGradient>
			<linearGradient id={id('auslauf')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.mitte} stop-opacity="0" />
				<stop offset="1" stop-color={f.mitte} />
			</linearGradient>
		</defs>
		<rect width="1440" height="700" fill={url('himmel')} />
		{#if f.sterne}<path
				d={k.sterne}
				fill="#fffbe9"
				opacity={f.sterne}
				transform="translate(0 -110)"
			/>{/if}
		<g transform="translate({f.sonne.x} {f.sonne.y - 150})">
			<circle r="190" fill={url('schein')} />
			<circle r={f.sonne.r} fill={f.gestirn} />
			{#if f.mond}<circle r={f.sonne.r} cx="12" cy="-8" fill={f.himmel[1]} />{/if}
		</g>
		{#if f.wolken}
			<g class="wolken" fill={f.wolke} opacity={f.wolken}>
				<path
					d="M180 150c0-22 20-36 40-30 8-20 40-26 56-8 22-6 44 8 42 30 16 2 24 12 24 22H160c-8-8-2-16 20-14z"
				/>
				<path
					d="M760 110c0-16 16-26 30-22 6-15 30-19 42-6 16-4 32 6 30 22 12 1 18 9 18 16H746c-6-6-2-12 14-10z"
				/>
				<path
					d="M1180 180c0-18 17-30 34-25 7-17 34-22 47-7 19-5 37 7 36 25 13 2 20 10 20 18h-150c-7-7-2-13 13-11z"
				/>
				<path
					d="M470 230c0-12 12-20 24-17 5-11 24-14 33-4 13-3 25 5 24 17 9 1 14 7 14 12H460c-5-5-2-9 10-8z"
					opacity="0.8"
				/>
			</g>
		{/if}
		{#if f.voegel}
			<path
				d={k.voegel}
				fill="none"
				stroke={f.vogel}
				stroke-width="1.6"
				stroke-linecap="round"
				opacity="0.7"
				transform="translate(0 -110)"
			/>
		{/if}
		<rect y="300" width="1440" height="220" fill={url('horizont')} />
		<path d={k.alpenFern} fill={f.alpenFern} />
		<path d={k.alpen} fill={f.alpen} />
		<path d={k.alpenLicht} fill={f.alpenLicht} opacity="0.55" />
		<path d={k.schnee} fill={f.schnee} />
		<rect y="380" width="1440" height="170" fill={url('dunst')} />
		<path d={k.fern} fill={f.fern} />
		<path d={k.fernWald} fill={f.fernWald} />
		<rect y="540" width="1440" height="90" fill={url('nebel')} opacity={f.nebel} />
		<path d={k.mitte} fill={f.mitte} />
		<path d={k.feld} fill={f.feld} opacity="0.85" />
		<path d={k.hecken} fill={f.hecke} />
		<path d={k.kirche.schiff} fill={f.kirche} />
		<path d={k.kirche.dach} fill={f.dach} />
		<path d={k.kirche.turm} fill={f.kircheLicht} />
		<path d={k.kirche.spitze} fill={f.dach} />
		<path d={k.kirche.fenster} fill={f.fenster} />
		<path d={k.see} fill={url('see')} />
		<path
			d={glanz}
			fill="none"
			stroke={f.gestirn}
			stroke-width="2"
			stroke-linecap="round"
			opacity={f.glanz}
		/>
		<path d={k.seeUfer} fill="none" stroke={f.licht} stroke-width="1.5" opacity="0.6" />
		<rect y="660" width="1440" height="40" fill={url('auslauf')} />
	</svg>

	<svg class="unten" viewBox="0 640 1440 260" preserveAspectRatio="xMidYMax slice">
		<defs>
			<radialGradient id={id('feuer')}>
				<stop offset="0" stop-color="#ffc56b" stop-opacity="0.8" />
				<stop offset="1" stop-color="#ffc56b" stop-opacity="0" />
			</radialGradient>
		</defs>
		<path d={k.nah} fill={f.nah} />
		<path d={k.nahKante} fill="none" stroke={f.licht} stroke-width="2.5" opacity="0.7" />
		<path d={k.weg} fill={f.weg} />
		<!-- Grasbüschel und Blumen auf der vorderen Wiese. -->
		<path
			d={gras}
			fill="none"
			stroke={f.tanne}
			stroke-width="1.6"
			stroke-linecap="round"
			opacity="0.55"
		/>
		{#each blumen as b, i (i)}<circle
				cx={b.x}
				cy={z(b.y)}
				r="2.2"
				fill={b.farbe}
				opacity={f.feuer ? 0.5 : 0.9}
			/>{/each}
		<!-- Abspannleinen der Zelte. -->
		<path
			d="M330 {z(nah(330) + 8 - 48)}L272 {z(nah(330) + 12)}M330 {z(nah(330) + 8 - 48)}L386 {z(
				nah(330) + 12
			)}M420 {z(nah(420) + 8 - 40)}L374 {z(nah(420) + 12)}M420 {z(nah(420) + 8 - 40)}L466 {z(
				nah(420) + 12
			)}"
			stroke={f.stamm}
			stroke-width="1"
			opacity="0.6"
		/>
		<path d={k.zelte.licht} fill={f.zeltLicht} />
		<path d={k.zelte.schatten} fill={f.zeltSchatten} />
		<path d={k.zelte.tuer} fill={f.zeltTuer} />
		<!-- Wimpelkette von der Tanne zum Zelt. -->
		<path d={kette.leine} fill="none" stroke={f.stamm} stroke-width="1.2" />
		{#each kette.wimpel as w, i (i)}<path
				d={w.d}
				fill={w.farbe}
				opacity={f.feuer ? 0.75 : 1}
			/>{/each}
		<!-- Wegweiser am Weg. -->
		<g fill={f.stamm}>
			<rect x={wegweiserX - 2.5} y={wegweiserY - 46} width="5" height="48" rx="1.5" />
			<path d="M{wegweiserX - 2} {wegweiserY - 42}h30l7 6-7 6h-30z" />
			<path d="M{wegweiserX + 2} {wegweiserY - 28}h-28l-7 6 7 6h28z" opacity="0.85" />
		</g>
		<!-- Lagerfeuer im Steinring, Sitzstamm, Rauch. -->
		<g>
			{#if f.feuer}<circle
					cx={fx}
					cy={fy - 10}
					r="120"
					fill={url('feuer')}
					opacity={f.feuer}
				/>{/if}
			{#each steine as s, i (i)}
				<ellipse cx={z(s.x)} cy={z(s.y)} rx={s.rx} ry={s.ry} fill={f.stamm} opacity="0.85" />
				<ellipse
					cx={z(s.x - 1)}
					cy={z(s.y - 1)}
					rx={z(s.rx * 0.6)}
					ry={z(s.ry * 0.5)}
					fill={f.licht}
					opacity="0.6"
				/>
			{/each}
			<path
				d="M{fx - 16} {fy + 2}l32-8M{fx - 16} {fy - 6}l32 8"
				stroke={f.stamm}
				stroke-width="5"
				stroke-linecap="round"
			/>
			<rect x={fx + 34} y={fy - 4} width="44" height="11" rx="5.5" fill={f.stamm} />
			<ellipse cx={fx + 78} cy={fy + 1.5} rx="4" ry="5.5" fill={f.weg} />
			<path
				class="flamme"
				d="M{fx} {fy -
					30}c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 5-10 6-16 2 5 4 7 6 8 1-6 0-10 0-14z"
				fill="#f6a03c"
				opacity={f.feuer ? f.feuer : 0.85}
			/>
			<path d="M{fx} {fy - 14}c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6 6-11z" fill="#ffe08a" />
			<path
				class="rauch"
				d="M{fx + 2} {fy - 36}c-8 -12 7 -18 1 -32c-3 -8 4 -13 3 -20"
				fill="none"
				stroke={f.licht}
				stroke-width="3"
				stroke-linecap="round"
				opacity="0.5"
			/>
		</g>
		<path d={k.baeume.stamm} fill={f.stamm} />
		<path d={k.baeume.schatten} fill={f.baumSchatten} />
		<path d={k.baeume.krone} fill={f.baum} />
		<path d={k.baeume.licht} fill={f.baumLicht} />
		<path d={k.tannen.dunkel} fill={f.tanne} />
		<path d={k.tannen.hell} fill={f.tanneLicht} />
		<!-- Erdschichten am unteren Rand mit Steinen. -->
		<path d="M0 872C240 864 480 878 720 868S1200 862 1440 870V900H0Z" fill={f.stamm} />
		<path
			d="M0 886C300 880 600 892 900 884S1300 880 1440 886V900H0Z"
			fill={f.baumSchatten}
			opacity="0.6"
		/>
		{#each erdsteine as s, i (i)}<ellipse
				cx={s.x}
				cy={s.y}
				rx={s.r + 2}
				ry={s.r}
				fill={f.weg}
				opacity="0.7"
			/>{/each}
	</svg>
</div>

<style>
	.landschaft {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		pointer-events: none;
		background: var(--wiese);
	}
	.oben,
	.unten {
		position: absolute;
		left: 50%;
		translate: -50% 0;
		width: max(100%, 980px);
		height: auto;
		display: block;
	}
	.oben {
		top: 0;
		aspect-ratio: 1440 / 700;
	}
	.unten {
		bottom: 0;
		aspect-ratio: 1440 / 260;
	}
	@media (prefers-reduced-motion: no-preference) {
		.wolken {
			animation: treiben 90s ease-in-out infinite alternate;
		}
		.flamme {
			transform-box: fill-box;
			transform-origin: 50% 100%;
			animation: flackern 2.4s ease-in-out infinite alternate;
		}
		.rauch {
			animation: steigen 5s ease-in-out infinite alternate;
		}
	}
	@keyframes treiben {
		from {
			translate: -40px 0;
		}
		to {
			translate: 40px 0;
		}
	}
	@keyframes flackern {
		from {
			scale: 1 1;
		}
		to {
			scale: 0.92 1.06;
		}
	}
	@keyframes steigen {
		from {
			opacity: 0.5;
		}
		to {
			opacity: 0.2;
		}
	}
</style>
