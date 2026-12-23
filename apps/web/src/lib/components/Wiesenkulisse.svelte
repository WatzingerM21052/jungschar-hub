<!--
	Kulisse der Familienseiten (Durchsicht 15.11., neu gezeichnet in P9f2c
	Teil C): Die Startseite hat die Lagerlandschaft, die Leitung ihr Dorf am
	Abend. Alle anderen Seiten stehen auf dem Lagerplatz am Tag, als blasse
	Szene auf der Hügelkante der Fußzeile: Hügel mit Waldsaum, Zelte mit Licht-
	und Schattenseite, Wegweiser, Wimpelkette, Feuerstelle, Drachen. Dieselbe
	Welt wie Tageshimmel und Dorf (`lib/landschaft/kit.ts`). Reine Dekoration,
	ohne Filter.

	Landschafts-Runde Paket 3 (5.12.): Farben je Tageszeit (`lib/landschaft/
	lager.ts`). Bei Tag wehen Wimpel und Drachen, ein Kind hält die Schnur;
	abends und nachts brennt das Lagerfeuer mit Funken, zwei Kinder sitzen
	daran, die Zelte leuchten von innen, an der Wimpelleine hängt eine
	Lichterkette, nachts tanzen Glühwürmchen. Bewegung nur ohne „weniger
	Bewegung“.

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
		halme,
		kammFlaeche,
		kind,
		sitzkind,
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
		naht: `M${x + b * 0.13} ${y - h * 0.74}L${x + b * 0.2} ${y}M${x + b * 0.27} ${y - h * 0.46}L${x + b * 0.35} ${y}M${x - b * 0.13} ${y - h * 0.74}L${x - b * 0.24} ${y}`,
		saum: `M${x - b / 2 + 2} ${y - 2.5}H${x - b * 0.14}M${x + b * 0.27} ${y - 2.5}H${x + b / 2 - 2}`,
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
	/* Feine Halme auf beiden Wiesen, dazu Maserung und Moos an Holz und Steinen. */
	const HALME_MITTE = halme(MITTE, { zahl: 130, tief: 14, hoehe: 4, saat: 71 });
	const HALME_VORNE = halme(VORNE, { zahl: 190, tief: 14, hoehe: 5.5, saat: 72 });

	/* Lichterkette an der Wimpelleine (Abend, Nacht). */
	const LICHTER = Array.from({ length: 9 }, (_, i) => {
		const [x, y] = aufKette(0.05 + i * 0.1125);
		return { x, y: y + 2.5, i };
	});

	/* Lagerfeuer: Funken steigen auf, zwei Kinder sitzen auf Baumstämmen. */
	const FUNKEN = [
		[852, 226],
		[860, 222],
		[855, 230],
		[863, 228]
	] as const;
	const SITZ = [sitzkind(818, 249, 2, 1), sitzkind(896, 249, 2, -1)];

	/* Kind mit der Drachenschnur (Tag). */
	const DRACHEN_KIND = kind(952, 252, 2);
	const SCHNUR = `M1002 166c-6 28-26 50-${1002 - DRACHEN_KIND.hand[0]} ${DRACHEN_KIND.hand[1] - 166}`;
	const ARM = `M${DRACHEN_KIND.hand[0] - 1} ${DRACHEN_KIND.hand[1] + 2}L${DRACHEN_KIND.hand[0]} ${DRACHEN_KIND.hand[1] - 1}`;

	/* Glühwürmchen (nur nachts), über Wiese und Waldrand verteilt. */
	const GLUEH = (
		[
			[320, 226],
			[470, 236],
			[540, 214],
			[690, 232],
			[980, 222],
			[1060, 238],
			[1200, 214],
			[1320, 232]
		] as const
	).map(([x, y], i) => ({ x, y, i }));
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { LAGER, lagerStil } from '#lib/landschaft/lager.ts';
	import { tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';
	import { tageszeitBeobachten } from '#lib/tageszeitDokument.ts';
	import { dunkel as modusDunkel } from '#lib/darstellung/modus.svelte.ts';

	let zeit = $state<Tageszeit>(tageszeitJetzt(new Date()));
	onMount(() => tageszeitBeobachten((z) => (zeit = z)));
	const f = $derived(LAGER[zeit]);
</script>

<div
	class="kulisse"
	class:leuchten={f.leuchten}
	data-tageszeit={zeit}
	style={lagerStil(zeit, modusDunkel())}
	aria-hidden="true"
>
	<svg viewBox="0 96 1440 176" preserveAspectRatio="xMidYMax slice">
		<defs>
			<radialGradient id="lager-glut">
				<stop offset="0" stop-color="#ffcf7a" stop-opacity="0.75" />
				<stop offset="0.45" stop-color="#ffb35c" stop-opacity="0.28" />
				<stop offset="1" stop-color="#ffb35c" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="lager-licht">
				<stop offset="0" stop-color="#fff3c4" stop-opacity="0.95" />
				<stop offset="1" stop-color="#ffd98a" stop-opacity="0" />
			</radialGradient>
		</defs>
		<!-- ferne Hügel mit Waldsaum -->
		<path class="fern" d={fern.flaeche} />
		<!-- Kammlinie vor dem Waldsaum, nie durch die Bäume -->
		<path class="kante" d={fern.kante} />
		<path class="wald-fern" d={fern.wald} />
		<!-- mittlerer Hügel -->
		<path class="mitte" d={mitte.flaeche} />
		<path class="kante" d={mitte.kante} />
		<path class="halme" d={HALME_MITTE} />

		<!-- Drachen am Himmel, die Schnur führt zur Wiese -->
		{#if !f.leuchten}
			<path class="schnur" d={SCHNUR} />
			<g class="drachen">
				<path class="drachen-a" d="m1002 126 16 20-16 20-16-20z" />
				<path class="drachen-b" d="m1002 126 16 20h-32z" />
				<path class="drachen-c" d="m1002 126v40l16-20z" />
				<path class="schleife" d="m996 182 8 3-8 3zM992 200l8 3-8 3zM984 218l8 3-8 3z" />
			</g>
		{/if}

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
			<path class="wimpel wimpel-{w.farbe}" d={w.d} style:animation-delay="{-i * 0.4}s" />
		{/each}
		{#if f.leuchten}
			{#each LICHTER as l (l.i)}
				<circle
					class="lichtschein"
					cx={l.x}
					cy={l.y}
					r="7"
					fill="url(#lager-licht)"
					style:animation-delay="{-l.i * 0.5}s"
				/>
				<circle class="birne" cx={l.x} cy={l.y} r="1.6" />
			{/each}
		{/if}

		<!-- Wegweiser -->
		<path class="stange" d="M610 254v-44" />
		<path class="schild" d="M598 214h26l7 5-7 5h-26zM622 228h-24l-7 5 7 5h24z" />
		<path class="schild-kante" d="M598 214h26l7 5M622 228h-24l-7 5" />
		<path class="naht" d="M601 217.500h9M603 221h17M612 217h10M600 231.500h12M598 235h20" />

		<!-- Zelte -->
		{#each [ZELT, ZELT_KLEIN] as z, i (i)}
			<path class="schnur" d={z.schnuere} />
			<path class={i ? 'zelt2' : 'zelt'} d={z.licht} />
			<path class={i ? 'zelt2-schatten' : 'zelt-schatten'} d={z.schatten} />
			<path class="naht" d={z.naht} />
			<path class="naht gestrichelt" d={z.saum} />
			<path class="zelt-tuer" d={z.tuer} />
			<path class="zelt-klappe" d={z.klappe} />
			<path class="stange" d={z.stange} />
			<path class="fahne" d={z.fahne} />
		{/each}

		<!-- Feuerstelle: bei Tag nur Glut, abends und nachts ein Lagerfeuer mit Kindern -->
		{#if f.leuchten}
			<ellipse class="glut-schein" cx="856" cy="244" rx="70" ry="44" fill="url(#lager-glut)" />
			<ellipse cx="744" cy="250" rx="40" ry="12" fill="url(#lager-glut)" opacity="0.7" />
			<path class="holz" d="M804 249h26v5h-26ZM882 249h26v5h-26Z" />
			{#each SITZ as k, i (i)}
				<path class="kind-beine" d={k.beine} />
				<path class="jacke" d={k.jacke} fill={i ? '#5fa89e' : '#d9776a'} />
				<circle class="haut" cx={k.kopf.cx} cy={k.kopf.cy} r={k.kopf.r} />
				<path d={k.haar} fill={i ? '#3e3530' : '#8a5a3a'} />
			{/each}
		{/if}
		<path class="holz" d="m840 256 32-10M840 246l32 10" />
		{#if f.leuchten}
			<g class="feuer">
				<path class="flamme" d="M856 254c-16-11-8-25 0-38 7 12 18 23 0 38Z" />
				<path class="flamme-innen" d="M856 254c-8-6-4-14 0-21 4 7 9 13 0 21Z" />
			</g>
			{#each FUNKEN as [x, y], i (i)}
				<circle class="funke" cx={x} cy={y} r="1.3" style:animation-delay="{-i * 0.55}s" />
			{/each}
		{:else}
			<path class="flamme blass" d="M856 252c-8-6-4-12 0-18 4 6 8 11 0 18Z" />
		{/if}
		<path class="stein" d={STEINE} />
		<path
			class="steinlicht"
			d="M831 256q3-2 6 0M841.500 259q3-2 5 0M853 260q3-2 6 0M865.500 258q3-2 5 0"
		/>
		{#if !f.leuchten}
			<circle class="ball" cx="900" cy="262" r="7" />
			<path class="ball-naht" d="M893 262h14M900 255v14" />
			<!-- Kind mit der Drachenschnur -->
			<path class="kind-beine" d={DRACHEN_KIND.beine} />
			<path class="jacke" d={DRACHEN_KIND.jacke} fill="#6f9fd6" />
			<circle
				class="haut"
				cx={DRACHEN_KIND.kopf.cx}
				cy={DRACHEN_KIND.kopf.cy}
				r={DRACHEN_KIND.kopf.r}
			/>
			<path d={DRACHEN_KIND.haar} fill="#7a4e32" />
			<path class="kind-beine" d={ARM} />
		{/if}

		<!-- Zaun links -->
		<path
			class="zaun"
			d="M100 262v-14M124 262v-14M148 263v-14M172 263v-14M92 252l90 3M92 258l90 3"
		/>

		<!-- Wiese vorn mit Weg -->
		<path class="vorne" d={vorne.flaeche} />
		<path class="kante" d={vorne.kante} />
		<path class="halme" d={HALME_VORNE} />
		<path class="weg" d="M584 300c16-20 28-32 26-44h16c8 14-2 28-8 44Z" />
		<path class="gras" d={GRAS} />

		{#if f.nacht}
			{#each GLUEH as g (g.i)}
				<g class="gluehwurm" style:animation-delay="{-g.i * 1.3}s">
					<circle cx={g.x} cy={g.y} r="6" fill="url(#lager-licht)" />
					<circle cx={g.x} cy={g.y} r="1.2" fill="#fff6c8" />
				</g>
			{/each}
		{/if}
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
		height: 136px;
		/* Die Szene steht auf der Hügelkante: nur ihr Fuß verschwindet hinter dem Hügel. */
		margin-bottom: -16px;
		pointer-events: none;
		/* Nach oben weich in den Seitengrund auslaufen. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 22%);
	}
	@media (min-width: 960px) {
		.kulisse {
			height: 170px;
			margin-bottom: -22px;
		}
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	/* Blasse Töne nah am Seitengrund: Text und Karten darüber bleiben klar lesbar. */
	.fern {
		fill: var(--l-fern);
	}
	.wald-fern {
		fill: var(--l-wald-fern);
	}
	.mitte {
		fill: var(--l-mitte);
	}
	.vorne {
		fill: var(--l-vorne);
	}
	.kante {
		fill: none;
		stroke: var(--l-kante);
		stroke-width: 2;
	}
	.weg {
		fill: var(--l-weg);
	}
	.baum {
		fill: var(--l-baum);
	}
	.baum-licht {
		fill: var(--l-baum-licht);
	}
	.baum-schatten {
		fill: var(--l-baum-schatten);
	}
	.tanne {
		fill: var(--l-tanne);
	}
	.tanne-licht {
		fill: var(--l-tanne-licht);
	}
	.stamm {
		fill: var(--l-stamm);
	}
	.zelt {
		fill: var(--l-zelt);
	}
	.zelt-schatten {
		fill: var(--l-zelt-schatten);
	}
	.zelt-tuer {
		fill: var(--l-zelt-tuer);
	}
	.zelt-klappe {
		fill: var(--l-zelt-klappe);
	}
	.zelt2 {
		fill: var(--l-zelt2);
	}
	.zelt2-schatten {
		fill: var(--l-zelt2-schatten);
	}
	.fahne,
	.wimpel-0,
	.drachen-b {
		fill: #e8c35f;
	}
	.wimpel-1,
	.drachen-a,
	.ball {
		fill: #d9776a;
	}
	.wimpel-2,
	.schleife {
		fill: #5fa89e;
	}
	.drachen-c {
		fill: #e9927f;
	}
	/* Nachts im Mondlicht gedämpft. */
	.kulisse[data-tageszeit='nacht'] :is(.fahne, .wimpel, .jacke) {
		opacity: 0.72;
	}
	.kulisse[data-tageszeit='nacht'] .haut {
		fill: #c9b3b0;
	}
	.haut {
		fill: #edc9a8;
	}
	.kind-beine {
		fill: none;
		stroke: #4d4037;
		stroke-width: 2.4;
		stroke-linecap: round;
	}
	.birne {
		fill: #fff1b8;
	}
	.funke {
		fill: #ffd27a;
		opacity: 0;
	}
	.flamme.blass {
		opacity: 0.45;
	}
	.wimpel,
	.drachen,
	.feuer {
		transform-box: fill-box;
	}
	.wimpel {
		transform-origin: 50% 0;
	}
	.drachen {
		transform-origin: 50% 100%;
	}
	.feuer {
		transform-origin: 50% 100%;
	}
	/* Weicher Wechsel der Tageszeit. */
	path,
	circle {
		transition:
			fill 2s ease,
			stroke 2s ease;
	}
	@media (prefers-reduced-motion: no-preference) {
		.wimpel {
			animation: wehen 3.4s ease-in-out infinite alternate;
		}
		.drachen {
			animation: wehen 4.4s ease-in-out infinite alternate;
		}
		.feuer {
			animation: flackern 0.9s ease-in-out infinite alternate;
		}
		.glut-schein,
		.lichtschein {
			animation: glimmen 2.4s ease-in-out infinite alternate;
		}
		.funke {
			animation: funke 2.2s ease-out infinite;
		}
		.gluehwurm {
			animation: schwirren 7s ease-in-out infinite alternate;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.funke {
			opacity: 0.8;
		}
	}
	@keyframes wehen {
		from {
			rotate: -5deg;
		}
		to {
			rotate: 5deg;
		}
	}
	@keyframes flackern {
		from {
			scale: 1 1;
		}
		to {
			scale: 0.92 1.08;
		}
	}
	@keyframes glimmen {
		from {
			opacity: 0.7;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes funke {
		0% {
			opacity: 0;
			translate: 0 0;
		}
		20% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			translate: 6px -30px;
		}
	}
	@keyframes schwirren {
		0% {
			opacity: 0.2;
			translate: 0 0;
		}
		50% {
			opacity: 1;
		}
		100% {
			opacity: 0.3;
			translate: 14px -9px;
		}
	}
	.schild {
		fill: var(--l-schild);
	}
	.flamme {
		fill: #f4a24c;
	}
	.flamme-innen {
		fill: #ffe08a;
	}
	.stein {
		fill: var(--l-stein);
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
		stroke: var(--l-linie);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.leine,
	.schnur {
		stroke-width: 1.3;
	}
	.schild-kante {
		stroke: var(--l-schild-kante);
		stroke-width: 1.2;
	}
	.ball-naht {
		stroke: #f6d2c8;
		stroke-width: 1.2;
	}
	.zaun {
		stroke: var(--l-zaun);
		stroke-width: 2.5;
	}
	.gras {
		stroke: var(--l-gras);
		stroke-width: 2;
	}
	.halme {
		fill: none;
		stroke: var(--l-baum);
		stroke-width: 0.8;
		stroke-linecap: round;
		opacity: 0.45;
	}
	/* Nähte, Maserung und Lichtkanten als Schatten bzw. Schimmer: passt zu jeder Tageszeit. */
	.naht {
		fill: none;
		stroke: #2b2116;
		stroke-width: 0.7;
		stroke-linecap: round;
		opacity: 0.22;
	}
	.gestrichelt {
		stroke-dasharray: 2 1.6;
	}
	.steinlicht {
		fill: none;
		stroke: #fff;
		stroke-width: 1;
		stroke-linecap: round;
		opacity: 0.35;
	}
	@media print {
		.kulisse {
			display: none;
		}
	}
</style>
