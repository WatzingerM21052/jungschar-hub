<!--
	Kulisse der Familienseiten (Durchsicht 15.11., neu gezeichnet in P9f2c
	Teil C): Die Startseite hat die Lagerlandschaft, die Leitung ihr Dorf am
	Abend. Alle anderen Seiten stehen auf dem Lagerplatz am Tag, als blasse
	Szene auf der Hügelkante der Fußzeile: Hügel mit Waldsaum, Zelte mit Licht-
	und Schattenseite, Wegweiser, Wimpelkette, Feuerstelle, Drachen. Dieselbe
	Welt wie Tageshimmel und Dorf (`lib/landschaft/kit.ts`). Reine Dekoration,
	ohne Bewegung, ohne Filter.

	Anders als das Dorf der Leitung klebt sie nicht am Fenster, sondern gehört
	zur Fußzeile (`Fusszeile szene`): So ist sie auch am Handy zu sehen, wo die
	Fußzeile den unteren Fensterrand füllt, und liegt nie mitten hinter einer
	langen Liste. Sie steht im Fluss und hat ihren eigenen Platz.

	Am Handy zeigt der Ausschnitt nur die Mitte (etwa x 420 bis 1020), darum
	stehen Zelt, Wegweiser, Wimpel und Feuer dort.
-->
<script module lang="ts">
	import {
		buschel,
		kammFlaeche,
		kammLinie,
		laubbaum,
		tanne,
		waldsaum,
		type Punkt
	} from '#lib/landschaft/kit.ts';

	const FERN: Punkt[] = [
		[0, 204],
		[180, 184],
		[360, 190],
		[540, 196],
		[740, 176],
		[940, 182],
		[1120, 166],
		[1300, 178],
		[1440, 172]
	];
	const MITTE: Punkt[] = [
		[0, 234],
		[240, 220],
		[480, 226],
		[720, 228],
		[960, 216],
		[1200, 220],
		[1440, 214]
	];
	const VORNE: Punkt[] = [
		[0, 262],
		[360, 255],
		[720, 262],
		[1080, 251],
		[1440, 257]
	];
	const fern = {
		flaeche: kammFlaeche(FERN, 280),
		kante: kammLinie(FERN),
		wald: [
			waldsaum(FERN, -10, 250, { hoehe: 30, breite: 12, saat: 61 }),
			waldsaum(FERN, 1000, 1190, { hoehe: 28, breite: 12, saat: 62 }),
			waldsaum(FERN, 1290, 1450, { hoehe: 26, breite: 12, saat: 63 })
		].join('')
	};
	const mitte = { flaeche: kammFlaeche(MITTE, 280), kante: kammLinie(MITTE) };
	const vorne = { flaeche: kammFlaeche(VORNE, 300), kante: kammLinie(VORNE) };

	const baeume = [laubbaum(352, 240, 22), laubbaum(924, 236, 24), laubbaum(1104, 240, 17)];
	const tannen = [
		tanne(250, 246, 44),
		tanne(284, 250, 32),
		tanne(1144, 240, 42),
		tanne(1174, 244, 30),
		tanne(1380, 240, 40)
	];

	/* Zelt: Firststange oben, linke Bahn im Licht, rechte im Schatten. */
	const zelt = (x: number, y: number, b: number, h: number) => ({
		licht: `M${x - b / 2} ${y}L${x} ${y - h}L${x + b * 0.06} ${y}Z`,
		schatten: `M${x} ${y - h}L${x + b / 2} ${y}H${x + b * 0.06}Z`,
		tuer: `M${x - b * 0.14} ${y}L${x} ${y - h * 0.62}L${x + b * 0.14} ${y}Z`,
		klappe: `M${x} ${y - h * 0.62}L${x + b * 0.14} ${y}L${x + b * 0.26} ${y}Z`,
		schnuere: `M${x - b / 2 + 4} ${y - 4}L${x - b / 2 - 14} ${y + 4}M${x + b / 2 - 4} ${y - 4}L${x + b / 2 + 14} ${y + 4}M${x} ${y - h}L${x - b * 0.62} ${y + 2}`,
		stange: `M${x} ${y - h}v${-h * 0.3}`,
		fahne: `M${x} ${y - h * 1.3}l${h * 0.28} ${h * 0.08}l${-h * 0.28} ${h * 0.08}Z`
	});
	const ZELT = zelt(744, 252, 116, 64);
	const ZELT_KLEIN = zelt(1252, 250, 72, 40);

	/* Wimpelkette: hängt zwischen den Stangen durch (quadratische Kurve). */
	const A: Punkt = [436, 196];
	const C: Punkt = [501, 228];
	const B: Punkt = [566, 200];
	const aufKette = (t: number): Punkt => [
		(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t ** 2 * B[0],
		(1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t ** 2 * B[1]
	];
	const WIMPEL = [0.1, 0.24, 0.38, 0.52, 0.66, 0.8].map((t, i) => {
		const [x, y] = aufKette(t);
		return { d: `M${x - 6} ${y}h12l-6 13Z`, farbe: i % 3 };
	});
	const LEINE = `M${A[0]} ${A[1]}Q${C[0]} ${C[1]} ${B[0]} ${B[1]}`;

	/* Feuerstelle: Steinkranz, gekreuzte Scheite, Flamme in zwei Tönen. */
	const STEINE = [
		[834, 258, 5],
		[844, 261, 4.5],
		[856, 262, 5],
		[868, 260, 4.5],
		[876, 257, 4]
	]
		.map(
			([x, y, r]) =>
				`M${x - r} ${y}a${r} ${r * 0.7} 0 1 0 ${2 * r} 0a${r} ${r * 0.7} 0 1 0 ${-2 * r} 0Z`
		)
		.join('');

	const GRAS = (
		[
			[300, 268, 9],
			[420, 272, 8],
			[640, 270, 9],
			[700, 274, 8],
			[960, 270, 9],
			[1090, 266, 8],
			[1330, 266, 9]
		] as const
	)
		.map(([x, y, h]) => buschel(x, y, h))
		.join('');
</script>

<div class="kulisse" aria-hidden="true">
	<svg viewBox="0 96 1440 176" preserveAspectRatio="xMidYMax slice">
		<!-- ferne Hügel mit Waldsaum -->
		<path class="fern" d={fern.flaeche} />
		<!-- Kammlinie vor dem Waldsaum, nie durch die Bäume -->
		<path class="kante" d={fern.kante} />
		<path class="wald-fern" d={fern.wald} />
		<!-- mittlerer Hügel -->
		<path class="mitte" d={mitte.flaeche} />
		<path class="kante" d={mitte.kante} />

		<!-- Drachen am Himmel, die Schnur führt zur Wiese -->
		<path class="schnur" d="M1002 152c-6 34-30 58-44 90" />
		<path class="drachen-a" d="m1002 112 16 20-16 20-16-20z" />
		<path class="drachen-b" d="m1002 112 16 20h-32z" />
		<path class="drachen-c" d="m1002 112v40l16-20z" />
		<path class="schleife" d="m996 168 8 3-8 3zM992 186l8 3-8 3zM984 204l8 3-8 3z" />

		<!-- Bäume -->
		{#each tannen as t, i (i)}
			<path class="stamm" d={t.stamm} />
			<path class="tanne" d={t.dunkel} />
			<path class="tanne-licht" d={t.hell} />
		{/each}
		{#each baeume as b, i (i)}
			<path class="stamm" d={b.stamm} />
			<path class="baum" d={b.krone} />
			<path class="baum-schatten" d={b.schatten} />
			<path class="baum-licht" d={b.licht} />
		{/each}

		<!-- Wimpelkette zwischen zwei Stangen -->
		<path class="stange" d="M436 252v-58M566 252v-54" />
		<path class="leine" d={LEINE} />
		{#each WIMPEL as w, i (i)}
			<path class="wimpel-{w.farbe}" d={w.d} />
		{/each}

		<!-- Wegweiser -->
		<path class="stange" d="M610 254v-44" />
		<path class="schild" d="M598 214h26l7 5-7 5h-26zM622 228h-24l-7 5 7 5h24z" />
		<path class="schild-kante" d="M598 214h26l7 5M622 228h-24l-7 5" />

		<!-- Zelte -->
		{#each [ZELT, ZELT_KLEIN] as z, i (i)}
			<path class="schnur" d={z.schnuere} />
			<path class="zelt" d={z.licht} />
			<path class="zelt-schatten" d={z.schatten} />
			<path class="zelt-tuer" d={z.tuer} />
			<path class="zelt-klappe" d={z.klappe} />
			<path class="stange" d={z.stange} />
			<path class="fahne" d={z.fahne} />
		{/each}

		<!-- Feuerstelle und Ball -->
		<path class="holz" d="m840 256 32-10M840 246l32 10" />
		<path class="flamme" d="M856 252c-12-9-5-19 0-28 5 9 13 17 0 28Z" />
		<path class="flamme-innen" d="M856 252c-6-5-3-10 0-15 3 5 7 9 0 15Z" />
		<path class="stein" d={STEINE} />
		<circle class="ball" cx="900" cy="262" r="7" />
		<path class="ball-naht" d="M893 262h14M900 255v14" />

		<!-- Zaun links -->
		<path
			class="zaun"
			d="M100 262v-14M124 262v-14M148 263v-14M172 263v-14M92 252l90 3M92 258l90 3"
		/>

		<!-- Wiese vorn mit Weg -->
		<path class="vorne" d={vorne.flaeche} />
		<path class="kante" d={vorne.kante} />
		<path class="weg" d="M584 300c16-20 28-32 26-44h16c8 14-2 28-8 44Z" />
		<path class="gras" d={GRAS} />
	</svg>
</div>

<style>
	/*
	 * Im Fluss, nicht über dem Inhalt: Die Szene hat ihren eigenen Platz über
	 * der Hügelkante, so steht nie Text auf Zelt oder Wimpeln.
	 */
	.kulisse {
		position: relative;
		z-index: -1;
		height: 96px;
		/* Die Szene steht auf der Hügelkante: Ihr Fuß verschwindet hinter dem Hügel. */
		margin-bottom: -28px;
		pointer-events: none;
		/* Nach oben weich in den Seitengrund auslaufen. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 30%);
	}
	@media (min-width: 960px) {
		.kulisse {
			height: 160px;
		}
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	/* Blasse Töne nah am Seitengrund: Text und Karten darüber bleiben klar lesbar. */
	.fern {
		fill: color-mix(in oklab, #e8f1e9, var(--szene-ton) var(--szene-anteil));
	}
	.wald-fern {
		fill: color-mix(in oklab, #d6e6da, var(--szene-ton) var(--szene-anteil));
	}
	.mitte {
		fill: color-mix(in oklab, #dcebdc, var(--szene-ton) var(--szene-anteil));
	}
	.vorne {
		fill: color-mix(in oklab, #cde2cc, var(--szene-ton) var(--szene-anteil));
	}
	.kante {
		fill: none;
		stroke: color-mix(in oklab, #f4f9f2, var(--szene-ton) var(--szene-anteil));
		stroke-width: 2;
	}
	.weg {
		fill: color-mix(in oklab, #e8ecdc, var(--szene-ton) var(--szene-anteil));
	}
	.baum {
		fill: color-mix(in oklab, #bdd8c4, var(--szene-ton) var(--szene-anteil));
	}
	.baum-licht {
		fill: color-mix(in oklab, #d2e6d6, var(--szene-ton) var(--szene-anteil));
	}
	.baum-schatten {
		fill: color-mix(in oklab, #afcfb8, var(--szene-ton) var(--szene-anteil));
	}
	.tanne {
		fill: color-mix(in oklab, #adcdbb, var(--szene-ton) var(--szene-anteil));
	}
	.tanne-licht {
		fill: color-mix(in oklab, #c3dccd, var(--szene-ton) var(--szene-anteil));
	}
	.stamm {
		fill: color-mix(in oklab, #c3b594, var(--szene-ton) var(--szene-anteil));
	}
	.zelt {
		fill: color-mix(in oklab, #f6efde, var(--szene-ton) var(--szene-anteil));
	}
	.zelt-schatten {
		fill: color-mix(in oklab, #e7dabb, var(--szene-ton) var(--szene-anteil));
	}
	.zelt-tuer {
		fill: color-mix(in oklab, #a9c8c5, var(--szene-ton) var(--szene-anteil));
	}
	.zelt-klappe {
		fill: color-mix(in oklab, #efe4c8, var(--szene-ton) var(--szene-anteil));
	}
	.fahne,
	.wimpel-0,
	.drachen-b {
		fill: color-mix(in oklab, #f6dc96, var(--szene-ton) var(--szene-anteil));
	}
	.wimpel-1,
	.drachen-a,
	.ball {
		fill: color-mix(in oklab, #f1c4b3, var(--szene-ton) var(--szene-anteil));
	}
	.wimpel-2,
	.schleife {
		fill: color-mix(in oklab, #b5d8dc, var(--szene-ton) var(--szene-anteil));
	}
	.drachen-c {
		fill: color-mix(in oklab, #f7d0c2, var(--szene-ton) var(--szene-anteil));
	}
	.schild {
		fill: color-mix(in oklab, #dcc9a2, var(--szene-ton) var(--szene-anteil));
	}
	.flamme {
		fill: #f3c98f;
	}
	.flamme-innen {
		fill: #f8e2a8;
	}
	.stein {
		fill: color-mix(in oklab, #cfd6cc, var(--szene-ton) var(--szene-anteil));
	}
	.stange,
	.leine,
	.schnur,
	.holz,
	.zaun,
	.gras,
	.schild-kante,
	.ball-naht {
		fill: none;
		stroke: color-mix(in oklab, #c3b594, var(--szene-ton) var(--szene-anteil));
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.leine,
	.schnur {
		stroke-width: 1.3;
	}
	.schild-kante {
		stroke: color-mix(in oklab, #ece0c4, var(--szene-ton) var(--szene-anteil));
		stroke-width: 1.2;
	}
	.ball-naht {
		stroke: color-mix(in oklab, #f8dcd1, var(--szene-ton) var(--szene-anteil));
		stroke-width: 1.2;
	}
	.zaun {
		stroke: color-mix(in oklab, #bdd8c4, var(--szene-ton) var(--szene-anteil));
		stroke-width: 2.5;
	}
	.gras {
		stroke: color-mix(in oklab, #b4d4b6, var(--szene-ton) var(--szene-anteil));
		stroke-width: 2;
	}
	@media print {
		.kulisse {
			display: none;
		}
	}
</style>
