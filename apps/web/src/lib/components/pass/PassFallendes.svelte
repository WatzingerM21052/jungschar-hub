<script lang="ts">
	import type { Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Fallende Jahreszeit (User 12.12.): Wechselt die Jahreszeit des
	 * aufgeschlagenen Blatts (und beim Öffnen), wehen Blätter, Blüten,
	 * Schneeflocken oder Löwenzahnschirmchen herab und bleiben am Heft liegen:
	 * zwei kleine Haufen an den unteren Ecken, ein paar entlang der Unterkante und
	 * an den Seiten, im Winter dazu wachsende Schneewehen.
	 *
	 * Bewegung je Art (Web Animations API, nur `transform`/`opacity`):
	 * - Laub pendelt wie ein Blatt Papier: schwingt hin und her, kippt in
	 *   Schwungrichtung, gleitet an den Umkehrpunkten langsamer.
	 * - Schnee sinkt langsam und taumelt leicht.
	 * - Blüten trudeln mit schneller Drehung.
	 * - Schirmchen schweben weit mit dem Wind.
	 * Alle teilen eine Windböe aus derselben Richtung. Jede Bewegung läuft genau
	 * einmal und endet in Ruhe (keine Endlos-Animation); bei reduzierter
	 * Bewegung liegt alles sofort da. Dekorativ, fängt keine Klicks.
	 */
	/** `bewegt`: Einstellung „Lebendiger Abenteuer-Pass“; aus heißt, alles liegt schon da. */
	let { zeit, bewegt = false }: { zeit: Jahreszeit; bewegt?: boolean } = $props();

	type Teil = { x: number; y: number; groesse: number; dreh: number; farbe: number; z: number };

	function zufall(saat: number) {
		let t = saat;
		return () => {
			t = (t * 9301 + 49297) % 233280;
			return t / 233280;
		};
	}
	const SAAT: Record<Jahreszeit, number> = { herbst: 11, winter: 23, fruehling: 37, sommer: 53 };
	const GROESSE: Record<Jahreszeit, number> = { herbst: 30, winter: 17, fruehling: 19, sommer: 24 };
	const KANTE = 18;
	const SEITE = 6;

	/*
	 * Liegeplätze relativ zur Unterkante bzw. zu den Rändern des Hefts.
	 * Haufen: dichte Glocke an der Ecke, spätere Teile liegen höher (sie fallen
	 * auf die früheren). `x` in %, `y` in px über (negativ) oder unter der Kante.
	 */
	const teile = $derived.by<Teil[]>(() => {
		const r = zufall(SAAT[zeit]);
		const g = GROESSE[zeit];
		const liste: Teil[] = [];
		const teil = (x: number, y: number, z: number): Teil => ({
			x,
			y,
			z,
			groesse: g * (0.7 + r() * 0.55),
			dreh: Math.round(r() * 360),
			farbe: Math.floor(r() * 3)
		});
		// Haufen: groß an den Ecken, kleiner an zwei Stellen dazwischen.
		const HAUFEN_LAGE: [number, number, number][] = [
			[1, 18, 1],
			[99, 18, -1],
			[34, 8, 0],
			[71, 7, 0]
		];
		HAUFEN_LAGE.forEach(([mitte, anzahl, nachInnen], h) => {
			for (let i = 0; i < anzahl; i++) {
				const p = i / anzahl;
				const breite = anzahl > 10 ? 5.5 : 3.2;
				const streu = (r() + r() + r() - 1.5) * breite;
				const dx = nachInnen ? Math.abs(streu) * nachInnen : streu;
				const hoehe =
					Math.max(0, 1 - (streu / (breite * 1.3)) ** 2) * (5 + p * (anzahl > 10 ? 28 : 14));
				liste.push(teil(mitte + dx + (r() - 0.5) * 1.5, 6 - hoehe + r() * 4, 10 + h * 2 + i));
			}
		});
		// Streu über die ganze Unterkante, teils auf der Wiese davor.
		for (let i = 0; i < KANTE; i++)
			liste.push(teil(3 + ((i + r() * 0.9) / KANTE) * 94, 2 + r() * 26, 5));
		for (let i = 0; i < SEITE; i++) {
			const links = i % 2 === 0;
			liste.push({
				...teil(links ? -1.2 - r() * 1.5 : 101.2 + r() * 1.5, 0, 4),
				y: -(40 + r() * 320)
			});
		}
		return liste;
	});

	let rahmen = $state<HTMLDivElement>();

	$effect(() => {
		const art = zeit;
		const el = rahmen;
		if (!el) return;
		if (!bewegt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const kasten = el.getBoundingClientRect();
		const laeufe: Animation[] = [];
		const r = zufall(SAAT[art] + 101);
		const wind = r() < 0.5 ? -1 : 1;

		el.querySelectorAll<HTMLElement>('.teil').forEach((t, i) => {
			const ziel = teile[i];
			if (!ziel) return;
			const zielY = t.getBoundingClientRect().top - kasten.top;
			// Start knapp über dem oberen Fensterrand, gegen den Wind versetzt.
			const startY = -kasten.top - zielY - 30 - r() * 110;
			const strecke = Math.abs(startY);
			const tempo = { herbst: 175, winter: 115, fruehling: 150, sommer: 100 }[art];
			const dauer = Math.min(6500, Math.max(2600, (strecke / tempo) * 1000 * (0.85 + r() * 0.3)));
			// Von weit her geweht: Start bis zu einem Drittel der Fensterbreite gegen den Wind.
			const drift = -wind * (0.08 + r() * 0.28) * innerWidth;
			const schwung =
				{ herbst: 55, winter: 16, fruehling: 30, sommer: 45 }[art] * (0.7 + r() * 0.6);
			const takt =
				{ herbst: 2.6, winter: 3.2, fruehling: 4.5, sommer: 1.6 }[art] * (0.8 + r() * 0.4);
			const phase = r() * Math.PI * 2;
			const drehAnfang = ziel.dreh - wind * (art === 'fruehling' ? 720 : 220) * (0.6 + r() * 0.8);
			const schritte = 48;
			const bilder: Keyframe[] = [];
			for (let s = 0; s <= schritte; s++) {
				const p = s / schritte;
				const w = Math.sin(p * Math.PI * 2 * takt + phase);
				// Pendeln bremst an den Umkehrpunkten: dort fällt das Laub langsamer.
				const gleiten = art === 'herbst' ? 0.08 * Math.cos(p * Math.PI * 4 * takt + phase * 2) : 0;
				const fall = Math.min(1, p + gleiten * (1 - p) * p * 4);
				// Böe: zu Beginn kräftig, dann abflauend.
				const boe = drift * (1 - p) ** 1.6;
				const ruhe = (1 - p) ** 0.7;
				const x = boe + w * schwung * ruhe;
				const y = startY * (1 - fall);
				const kipp = art === 'winter' ? w * 25 * ruhe : w * 60 * ruhe;
				const drehen =
					drehAnfang + (ziel.dreh - drehAnfang) * p + (art === 'herbst' ? w * 35 * ruhe : 0);
				bilder.push({
					transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${drehen.toFixed(1)}deg) rotateX(${kipp.toFixed(1)}deg) rotateY(${(kipp * 0.6).toFixed(1)}deg)`,
					opacity: p < 0.03 ? p / 0.03 : 1,
					offset: p
				});
			}
			// Kurz vor dem Liegen: flach kippen und ein Stück nachrutschen.
			bilder[schritte - 1] = {
				transform: `translate(${(wind * 6).toFixed(1)}px, -5px) rotate(${ziel.dreh - wind * 8}deg) rotateX(35deg) rotateY(0deg)`,
				opacity: 1,
				offset: (schritte - 1) / schritte
			};
			bilder[schritte] = {
				transform: `translate(0px, 0px) rotate(${ziel.dreh}deg) rotateX(0deg) rotateY(0deg)`,
				opacity: 1,
				offset: 1
			};
			const verzug = ziel.z * 40 + r() * 650;
			laeufe.push(
				t.animate(bilder, { duration: dauer, delay: verzug, easing: 'linear', fill: 'both' })
			);
			// Schnee bleibt nicht als Haufen liegen: kurz glitzern, dann wegschmelzen.
			if (art === 'winter')
				laeufe.push(
					t.animate([{ opacity: 1 }, { opacity: 0 }], {
						duration: 900,
						delay: verzug + dauer + 300 + r() * 900,
						easing: 'ease-in',
						fill: 'forwards'
					})
				);
		});
		// Schneemann und Iglu entstehen, während der Schnee fällt.
		el.querySelectorAll<HTMLElement>('.winterbau').forEach((w) =>
			laeufe.push(
				w.animate(
					[
						{ transform: 'scale(0.4, 0.2)', opacity: 0 },
						{ transform: 'scale(1.04, 1.06)', opacity: 1, offset: 0.75 },
						{ transform: 'scale(1)', opacity: 1 }
					],
					{ duration: 4000, delay: 1000, easing: 'cubic-bezier(0.3, 0.6, 0.4, 1)', fill: 'both' }
				)
			)
		);
		return () => laeufe.forEach((a) => a.cancel());
	});
</script>

<div class={['fallendes', zeit]} bind:this={rahmen} aria-hidden="true">
	{#key zeit}
		{#if zeit === 'winter'}
			<!-- Schneemann an der linken, Iglu an der rechten Ecke. -->
			<svg class="winterbau schneemann" viewBox="0 0 80 110">
				<ellipse class="schnee" cx="40" cy="104" rx="38" ry="6" />
				<circle class="schnee" cx="40" cy="80" r="24" />
				<circle class="schnee" cx="40" cy="45" r="17" />
				<circle class="schnee" cx="40" cy="20" r="13" />
				<path class="schal" d="M27 31c8 5 18 5 26 0l1 6c-9 5-19 5-28 0z M45 34l4 14 5-2-4-12z" />
				<path class="hut" d="M28 10h24v-11h-24z M23 10h34v4H23z" />
				<circle class="kohle" cx="35" cy="17" r="1.8" /><circle
					class="kohle"
					cx="45"
					cy="17"
					r="1.8"
				/>
				<path class="karotte" d="M40 21l10 3-10 2z" />
				<circle class="kohle" cx="40" cy="44" r="1.8" /><circle
					class="kohle"
					cx="40"
					cy="52"
					r="1.8"
				/>
				<path class="ast" d="M24 44L6 32M10 35l-4-6M57 44l17-14M70 33l4-6" />
			</svg>
			<svg class="winterbau iglu" viewBox="0 0 120 70">
				<ellipse class="schnee" cx="60" cy="66" rx="58" ry="5" />
				<path class="schnee" d="M8 66C8 30 30 12 60 12s52 18 52 54z" />
				<path
					class="fuge"
					d="M14 50h92M10 34c14-1 86-1 100 0M22 20c20-2 56-2 76 0M40 66V50M74 66V50M30 50V34M60 50V34M90 50V34M46 34V20M76 34V20"
				/>
				<path class="eingang" d="M44 66V52c0-10 32-10 32 0v14z" />
			</svg>
		{/if}
		{#each teile as t, i (i)}
			<span
				class={['teil', zeit, `f${t.farbe}`]}
				style:left="{t.x}%"
				style:top="calc(100% + {t.y}px)"
				style:width="{t.groesse}px"
				style:height="{t.groesse}px"
				style:z-index={t.z}
				style:transform="rotate({t.dreh}deg)"
			>
				<svg viewBox="0 0 40 40">
					{#if zeit === 'herbst'}
						{#if t.farbe === 2}
							<path
								class="flaeche"
								d="M20 2l3 7 6-3-1 7 7-1-4 6 5 3-7 2 2 6-6-3-1 8h-8l-1-8-6 3 2-6-7-2 5-3-4-6 7 1-1-7 6 3z"
							/>
							<path class="ader" d="M20 6v32M20 18l-9-6M20 18l9-6M20 24l-10 1M20 24l10 1" />
						{:else}
							<path
								class="flaeche"
								d="M20 3c7 6 12 13 12 21 0 7-5 12-12 13-7-1-12-6-12-13 0-8 5-15 12-21z"
							/>
							<path class="ader" d="M20 6v32M20 16l-6-4M20 16l6-4M20 24l-7-4M20 24l7-4" />
						{/if}
					{:else if zeit === 'winter'}
						<path
							class="flocke"
							d="M20 3v34M5.3 11.5l29.4 17M5.3 28.5l29.4-17M15.5 6l4.5 4 4.5-4M15.5 34l4.5-4 4.5 4M6 17l6 1.5-1.5 5.5M34 23l-6-1.5 1.5-5.5"
						/>
					{:else if zeit === 'fruehling'}
						<g class="bluete">
							{#each [0, 72, 144, 216, 288] as w (w)}
								<path d="M20 20c-5-4-6-11 0-16 6 5 5 12 0 16z" transform="rotate({w} 20 20)" />
							{/each}
							<circle class="mitte" cx="20" cy="20" r="3.4" />
						</g>
					{:else}
						<g class="schirm">
							<path d="M20 38V17" />
							{#each [-70, -48, -26, -8, 8, 26, 48, 70] as w (w)}
								<path d="M20 17v-13" transform="rotate({w} 20 17)" />
							{/each}
							<ellipse cx="20" cy="37" rx="1.4" ry="2.4" />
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
		/* Unter Kompass und Bleistift: die liegen obenauf. */
		z-index: 1;
		pointer-events: none;
		perspective: 700px;
	}
	.teil {
		position: absolute;
		translate: -50% -50%;
		will-change: transform;
		filter: drop-shadow(0 2px 1.5px rgb(0 0 0 / 0.3));
	}
	.teil svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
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
		stroke: rgb(70 30 5 / 0.4);
		stroke-width: 1.2;
		stroke-linecap: round;
	}
	.winter .flocke {
		fill: none;
		stroke: #fff;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.teil.winter {
		filter: drop-shadow(0 0 2px rgb(170 205 240 / 0.95)) drop-shadow(0 1px 1px rgb(0 0 0 / 0.25));
	}
	.fruehling .bluete path {
		fill: #f7cfdb;
		stroke: #e7a6b9;
		stroke-width: 0.7;
	}
	.fruehling.f1 .bluete path {
		fill: #fff4f7;
	}
	.fruehling.f2 .bluete path {
		fill: #fbe0e8;
	}
	.fruehling .mitte {
		fill: #f2c94c;
	}
	.sommer .schirm path {
		fill: none;
		stroke: #fffaf0;
		stroke-width: 1.3;
		stroke-linecap: round;
	}
	.sommer .schirm ellipse {
		fill: #8a6a3a;
	}
	.teil.sommer {
		filter: drop-shadow(0 0 2px rgb(255 240 200 / 0.8)) drop-shadow(0 1px 1px rgb(0 0 0 / 0.3));
	}
	/* Schneemann und Iglu an den unteren Ecken, wachsen von unten. */
	.winterbau {
		position: absolute;
		transform-origin: 50% 100%;
		filter: drop-shadow(0 3px 3px rgb(20 40 70 / 0.35));
	}
	/* Links neben dem Kompass, damit er ihn nicht verdeckt. */
	.schneemann {
		left: -9.5%;
		top: calc(100% - 104px);
		width: 78px;
	}
	/* Ohne Bewegung liegt im Winter kein Schnee auf dem Papier, nur Schneemann und Iglu. */
	.fallendes.winter .teil {
		opacity: 0;
	}
	.iglu {
		right: -5.5%;
		top: calc(100% - 52px);
		width: 104px;
	}
	.winterbau .schnee {
		fill: #f6f9fd;
		stroke: #c9daea;
		stroke-width: 1;
	}
	.winterbau .fuge {
		fill: none;
		stroke: #c3d4e6;
		stroke-width: 1.4;
	}
	.winterbau .eingang {
		fill: #3c5268;
	}
	.winterbau .kohle {
		fill: #2a2a2a;
	}
	.winterbau .karotte {
		fill: #e8782c;
	}
	.winterbau .hut {
		fill: #2b2b33;
	}
	.winterbau .schal {
		fill: #b8302a;
	}
	.winterbau .ast {
		fill: none;
		stroke: #6b4a2a;
		stroke-width: 2.4;
		stroke-linecap: round;
	}
</style>
