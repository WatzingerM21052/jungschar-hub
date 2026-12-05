<!--
	Kulisse der Leitungsseiten (Feinschliff 13./14.11., neu gezeichnet in
	P9f2c Teil C): Familien sehen auf ihrer Startseite die Lagerlandschaft, die
	Leitung bekommt ihren Arbeitsort, das Dorf mit Pfarrkirche und Pfarrheim am
	Abend. Dieselbe Welt wie der Tageshimmel der Minis (`lib/landschaft/kit.ts`):
	Alpen im Dunst, Waldkamm, eine zweite Häuserreihe, vorn Kirche, Pfarrheim
	und Giebelhäuser mit Licht- und Schattenseite, Laternen am Weg. Die Fenster
	leuchten warm.

	Reine Dekoration hinter dem Inhalt: blass genug, dass Text darüber lesbar
	bleibt, fest am Fenster, ohne Bewegung, ohne Filter. Am Handy zeigt der
	Ausschnitt etwa x 380 bis 1060: Pfarrheim und Kirche stehen dort.
-->
<script module lang="ts">
	import {
		buschel,
		giebelhaus,
		hoeheBei,
		kammFlaeche,
		kammLinie,
		langhaus,
		laubbaum,
		laubsaum,
		tanne,
		waldsaum,
		type Punkt
	} from '#lib/landschaft/kit.ts';

	const ALPEN =
		'M0 168L70 150L120 158L190 128L230 146L300 132L380 152L450 140L520 156L590 124L640 142L700 136L780 156L860 138L910 146L980 118L1030 140L1090 132L1160 150L1230 128L1280 142L1350 134L1440 148V300H0Z';
	const SCHNEE = (
		[
			[190, 128, 10],
			[590, 124, 11],
			[980, 118, 12],
			[1230, 128, 9]
		] as const
	)
		.map(
			([x, y, b]) =>
				`M${x} ${y}L${x + b} ${y + b * 0.8}L${x + b * 0.45} ${y + b * 0.62}L${x + b * 0.1} ${y + b}L${x - b * 0.35} ${y + b * 0.6}L${x - b * 0.9} ${y + b * 0.85}Z`
		)
		.join('');

	const FERN: Punkt[] = [
		[0, 196],
		[200, 182],
		[420, 188],
		[640, 176],
		[860, 182],
		[1080, 170],
		[1300, 178],
		[1440, 172]
	];
	const MITTE: Punkt[] = [
		[0, 232],
		[300, 222],
		[600, 228],
		[900, 222],
		[1200, 228],
		[1440, 220]
	];
	const VORNE: Punkt[] = [
		[0, 264],
		[360, 258],
		[720, 264],
		[1080, 254],
		[1440, 260]
	];

	const fern = {
		flaeche: kammFlaeche(FERN, 300),
		kante: kammLinie(FERN),
		wald: [
			waldsaum(FERN, -10, 400, { hoehe: 26, breite: 12, saat: 51 }),
			waldsaum(FERN, 1090, 1450, { hoehe: 24, breite: 12, saat: 52 })
		].join(''),
		gehoelz: laubsaum(FERN, 700, 800, { hoehe: 12, breite: 12, saat: 53 })
	};
	const mitte = { flaeche: kammFlaeche(MITTE, 300), kante: kammLinie(MITTE) };
	const vorne = { flaeche: kammFlaeche(VORNE, 300), kante: kammLinie(VORNE) };

	/* Hintere Häuserreihe: klein, auf dem Kamm des Ortes. */
	const hinten = [90, 330, 430, 1000, 1290, 1380].map((x, i) =>
		giebelhaus(x, hoeheBei(MITTE, x + 10) + 3, 18 + (i % 2) * 4, 10 + (i % 3) * 2)
	);

	/* Vorn links und rechts: Giebelhäuser. */
	const haeuser = [
		giebelhaus(196, 244, 44, 22),
		giebelhaus(262, 246, 34, 18),
		giebelhaus(1120, 240, 42, 22),
		giebelhaus(1186, 244, 32, 17),
		giebelhaus(470, 246, 30, 16)
	];
	/* Pfarrheim: langes Haus mit Walmdach, davor der Eingang. */
	const pfarrheim = langhaus(580, 240, 160, 32, 22, 6);
	const PFARRHEIM_TUER = 'M650 240v-20a10 10 0 0 1 20 0v20Z';

	/* Pfarrkirche mit Zwiebelturm, Langhaus und Sakristei. */
	const kirchenschiff = langhaus(880, 236, 132, 56, 30, 4);
	const KIRCHE = {
		turm: 'M842 236V112H880V236Z',
		turmLicht: 'M862 236V112H880V236Z',
		zwiebel: 'M838 113c0-13 8-17 14-24 4-5 6-10 9-20 3 10 5 15 9 20 6 7 14 11 14 24Z',
		zwiebelLicht: 'M861 69c3 10 5 15 9 20 6 7 14 11 14 24H861Z',
		laterne: 'M855 69V58H867V69Z',
		kreuz: 'M861 58V40M854 47h14',
		uhr: 'M853 130a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z',
		schall: 'M851 160a5 5 0 0 1 10 0v12h-10ZM864 160a5 5 0 0 1 10 0v12h-10Z',
		apsis: 'M1012 236V196a26 26 0 0 1 30 0V236Z',
		tuer: 'M852 236v-24a9 9 0 0 1 18 0v24Z',
		bogenfenster:
			'M900 204a7 7 0 0 1 14 0v20h-14ZM932 204a7 7 0 0 1 14 0v20h-14ZM964 204a7 7 0 0 1 14 0v20h-14ZM994 204a7 7 0 0 1 14 0v20h-14Z'
	};

	const baeume = [
		laubbaum(150, 250, 20),
		laubbaum(360, 252, 17),
		laubbaum(548, 246, 22),
		laubbaum(784, 240, 20),
		laubbaum(1078, 244, 21),
		laubbaum(1262, 248, 18)
	];
	const tannen = [tanne(420, 250, 34), tanne(444, 252, 26), tanne(1340, 250, 36)];

	/* Weg zum Pfarrheim mit Laternen. */
	const WEG = 'M630 300C648 284 654 272 652 262H676C682 272 690 286 706 300Z';
	/* Sterne nur nachts (Landschafts-Runde Paket 2, 5.12.). */
	const STERNE = Array.from({ length: 34 }, (_, i) => {
		const x = (i * 211 + 37) % 1440;
		const y = 18 + ((i * 53) % 110);
		const r = i % 6 === 0 ? 1.7 : 1;
		return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
	}).join('');

	const LATERNEN = [
		{ mast: 'M614 266V236', lampe: 'M609 238h10l-2 -8h-6Z', x: 614, y: 234 },
		{ mast: 'M722 268V238', lampe: 'M717 240h10l-2 -8h-6Z', x: 722, y: 236 }
	];
	const ZAUN =
		'M370 266v-12M392 266v-12M414 265v-12M436 265v-12M458 264v-12M364 257l100 -2M364 262l100 -2M940 264v-12M962 263v-12M984 262v-12M1006 262v-12M1028 261v-12M934 255l100 -3M934 260l100 -3';
	const GRAS = (
		[
			[80, 274, 8],
			[300, 270, 7],
			[520, 276, 8],
			[860, 274, 7],
			[1160, 268, 8],
			[1390, 272, 7]
		] as const
	)
		.map(([x, y, h]) => buschel(x, y, h))
		.join('');
</script>

<script lang="ts">
	/*
	 * `ruhig` (Paket 2, Designplan 29.11.): Auf Formularen und langen Listen
	 * steht das Dorf nur als flaches Band unten, nicht hinter dem Inhalt.
	 */
	let { ruhig = false }: { ruhig?: boolean } = $props();
</script>

<div class="kulisse" class:ruhig aria-hidden="true">
	<svg viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice">
		<defs>
			<radialGradient id="kulisse-schein" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#f6e3ad" stop-opacity="0.55" />
				<stop offset="1" stop-color="#f6e3ad" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="kulisse-licht" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#f8e2a4" stop-opacity="0.55" />
				<stop offset="1" stop-color="#f8e2a4" stop-opacity="0" />
			</radialGradient>
			<linearGradient
				id="kulisse-fern"
				gradientUnits="userSpaceOnUse"
				x1="0"
				y1="170"
				x2="0"
				y2="240"
			>
				<stop offset="0" stop-color="#dfecea" />
				<stop offset="1" stop-color="#e8f1ef" />
			</linearGradient>
			<linearGradient id="kulisse-nachthimmel" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#8c9cc2" />
				<stop offset="0.55" stop-color="#a7b3d1" />
				<stop offset="1" stop-color="#bfc8de" />
			</linearGradient>
		</defs>
		<!-- Nachthimmel nur im Band; nach oben läuft er über die Maske in den Seitengrund aus. -->
		<rect class="nachthimmel" width="1440" height="300" fill="url(#kulisse-nachthimmel)" />
		<path class="sterne" d={STERNE} />
		<!-- Abendsonne hinter den Bergen, nachts der Mond -->
		<circle class="schein" cx="1210" cy="150" r="140" fill="url(#kulisse-schein)" />
		<circle class="sonne" cx="1210" cy="150" r="28" />
		<circle class="mondschatten" cx="1221" cy="142" r="26" />

		<path class="alpen" d={ALPEN} />
		<path class="schnee" d={SCHNEE} />

		<!-- Waldkamm -->
		<path d={fern.flaeche} fill="url(#kulisse-fern)" />
		<!-- Kammlinie gleich nach der Fläche, damit sie nie durch Wald oder Häuser läuft -->
		<path class="kante" d={fern.kante} />
		<path class="wald-fern" d={fern.wald} />
		<path class="gehoelz" d={fern.gehoelz} />

		<!-- hintere Häuserreihe -->
		<path class="mitte" d={mitte.flaeche} />
		<path class="kante" d={mitte.kante} />
		{#each hinten as h, i (i)}
			<path class="bau-fern" d={h.wand} />
			<path class="dach-fern" d={h.dach} />
			<path class="fenster" d={h.fenster} />
		{/each}

		<!-- Bäume und Tannen im Ort -->
		{#each tannen as t, i (i)}
			<path class="stamm" d={t.stamm} />
			<path class="tanne" d={t.dunkel} />
			<path class="tanne-licht" d={t.hell} />
		{/each}

		<!-- Pfarrheim -->
		<path class="bau" d={pfarrheim.wand} />
		<path class="dach" d={pfarrheim.dach} />
		<path class="dach-licht" d={pfarrheim.dachLicht} />
		<path class="fenster" d={pfarrheim.fenster} />
		<path class="tuer" d={PFARRHEIM_TUER} />

		<!-- Pfarrkirche -->
		<path class="bau" d={kirchenschiff.wand} />
		<path class="dach" d={kirchenschiff.dach} />
		<path class="dach-licht" d={kirchenschiff.dachLicht} />
		<path class="bau" d={KIRCHE.apsis} />
		<path class="fenster" d={KIRCHE.bogenfenster} />
		<path class="bau" d={KIRCHE.turm} />
		<path class="bau-licht" d={KIRCHE.turmLicht} />
		<path class="dach" d={KIRCHE.zwiebel} />
		<path class="dach-licht" d={KIRCHE.zwiebelLicht} />
		<path class="bau" d={KIRCHE.laterne} />
		<path class="kreuz" d={KIRCHE.kreuz} />
		<path class="uhr" d={KIRCHE.uhr} />
		<path class="fenster" d={KIRCHE.schall} />
		<path class="tuer" d={KIRCHE.tuer} />

		<!-- Giebelhäuser -->
		{#each haeuser as h, i (i)}
			<path class="bau" d={h.wand} />
			<path class="bau-licht" d={h.wandLicht} />
			<path class="dach" d={h.dach} />
			<path class="dach-licht" d={h.dachLicht} />
			<path class="fenster" d={h.fenster} />
		{/each}

		{#each baeume as b, i (i)}
			<path class="stamm" d={b.stamm} />
			<path class="baum" d={b.krone} />
			<path class="baum-schatten" d={b.schatten} />
			<path class="baum-licht" d={b.licht} />
		{/each}

		<!-- Wiese vorn mit Weg, Laternen, Zaun -->
		<path class="vorne" d={vorne.flaeche} />
		<path class="kante" d={vorne.kante} />
		<path class="weg" d={WEG} />
		{#each LATERNEN as l (l.x)}
			<circle class="laternenschein" cx={l.x} cy={l.y} r="16" fill="url(#kulisse-licht)" />
			<path class="mast" d={l.mast} />
			<path class="fenster" d={l.lampe} />
		{/each}
		<path class="zaun" d={ZAUN} />
		<path class="gras" d={GRAS} />
	</svg>
</div>

<style>
	.kulisse {
		position: fixed;
		z-index: -1;
		left: var(--leiste-breite, 0px);
		right: 0;
		/* Am Handy über der unteren Leiste. */
		bottom: calc(56px + env(safe-area-inset-bottom, 0px));
		height: 170px;
		pointer-events: none;
		/* Nach oben weich in den Seitengrund auslaufen. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 34%);
	}
	@media (min-width: 960px) {
		.kulisse {
			bottom: 0;
			height: 300px;
		}
	}
	.kulisse.ruhig {
		height: 96px;
		mask-image: linear-gradient(to bottom, transparent 0, #000 55%);
	}
	@media (min-width: 960px) {
		.kulisse.ruhig {
			height: 150px;
		}
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	/* Blasse Töne nah am Seitengrund: Text darüber bleibt klar lesbar. */
	.sonne {
		fill: var(--szene-gestirn);
	}
	.alpen {
		fill: color-mix(in oklab, #eaf2f2, var(--szene-ton) var(--szene-anteil));
	}
	.schnee {
		fill: color-mix(in oklab, #f7fbfa, var(--szene-ton) var(--szene-anteil));
	}
	.wald-fern {
		fill: color-mix(in oklab, #d3e4e1, var(--szene-ton) var(--szene-anteil));
	}
	.gehoelz {
		fill: color-mix(in oklab, #cde0dc, var(--szene-ton) var(--szene-anteil));
	}
	.mitte {
		fill: color-mix(in oklab, #d8e8e5, var(--szene-ton) var(--szene-anteil));
	}
	.vorne {
		fill: color-mix(in oklab, #c6ddd9, var(--szene-ton) var(--szene-anteil));
	}
	.weg {
		fill: color-mix(in oklab, #e2ebe5, var(--szene-ton) var(--szene-anteil));
	}
	.kante {
		fill: none;
		stroke: color-mix(in oklab, #f2f7f5, var(--szene-ton) var(--szene-anteil));
		stroke-width: 2;
		opacity: 0.9;
	}
	.bau-fern {
		fill: color-mix(in oklab, #c4dad6, var(--szene-ton) var(--szene-anteil));
	}
	.dach-fern {
		fill: color-mix(in oklab, #b6cfcb, var(--szene-ton) var(--szene-anteil));
	}
	.bau {
		fill: color-mix(in oklab, #aecbc7, var(--szene-ton) var(--szene-anteil));
	}
	.bau-licht {
		fill: color-mix(in oklab, #bcd5d1, var(--szene-ton) var(--szene-anteil));
	}
	.dach {
		fill: color-mix(in oklab, #9dbcb8, var(--szene-ton) var(--szene-anteil));
	}
	.dach-licht {
		fill: color-mix(in oklab, #b0cbc7, var(--szene-ton) var(--szene-anteil));
	}
	.tanne {
		fill: color-mix(in oklab, #a9c7c2, var(--szene-ton) var(--szene-anteil));
	}
	.tanne-licht {
		fill: color-mix(in oklab, #bdd6d1, var(--szene-ton) var(--szene-anteil));
	}
	.baum {
		fill: color-mix(in oklab, #b2cfca, var(--szene-ton) var(--szene-anteil));
	}
	.baum-licht {
		fill: color-mix(in oklab, #c7ddd9, var(--szene-ton) var(--szene-anteil));
	}
	.baum-schatten {
		fill: color-mix(in oklab, #a5c4bf, var(--szene-ton) var(--szene-anteil));
	}
	.stamm {
		fill: color-mix(in oklab, #a3bbb5, var(--szene-ton) var(--szene-anteil));
	}
	/* Warmes Licht in den Fenstern: Am Abend wird geplant. */
	.fenster {
		fill: color-mix(in oklab, #f6dc96, var(--szene-ton) var(--szene-anteil));
	}
	.uhr {
		fill: color-mix(in oklab, #e9f1ef, var(--szene-ton) var(--szene-anteil));
	}
	.tuer {
		fill: color-mix(in oklab, #93b6b2, var(--szene-ton) var(--szene-anteil));
	}
	.kreuz,
	.mast,
	.zaun,
	.gras {
		fill: none;
		stroke: color-mix(in oklab, #a3bfbb, var(--szene-ton) var(--szene-anteil));
		stroke-width: 3;
		stroke-linecap: round;
	}
	.mast {
		stroke-width: 2;
	}
	.zaun {
		stroke: color-mix(in oklab, #b4d0cc, var(--szene-ton) var(--szene-anteil));
		stroke-width: 2.5;
	}
	.gras {
		stroke: color-mix(in oklab, #b0ccc7, var(--szene-ton) var(--szene-anteil));
		stroke-width: 1.8;
	}
	/*
	 * Nacht (Landschafts-Runde Paket 2, 5.12.): Nur das Band wird dunkel –
	 * Nachthimmel, Sterne, Mond statt Sonne, das Dorf als blaue Silhouette,
	 * Fenster und Laternen leuchten. Der Seitengrund darüber bleibt hell.
	 */
	.nachthimmel,
	.sterne,
	.mondschatten {
		opacity: 0;
		transition: opacity 2s ease;
	}
	.sterne {
		fill: #fffbe9;
	}
	.mondschatten {
		fill: #93a2c6;
	}
	:global(:root[data-tageszeit='nacht']) .kulisse {
		--szene-ton: #2c3d63;
		--szene-anteil: 46%;
	}
	:global(:root[data-tageszeit='nacht']) .nachthimmel {
		opacity: 1;
	}
	:global(:root[data-tageszeit='nacht']) .sterne {
		opacity: 0.85;
	}
	:global(:root[data-tageszeit='nacht']) .mondschatten {
		opacity: 1;
	}
	:global(:root[data-tageszeit='nacht']) .schein {
		opacity: 0.35;
	}
	:global(:root[data-tageszeit='nacht']) .sonne {
		fill: #f1efe2;
	}
	:global(:root[data-tageszeit='nacht']) .fenster {
		fill: var(--szene-fenster);
	}
	:global(:root[data-tageszeit='nacht']) .laternenschein {
		r: 34px;
	}
	:global(:root[data-tageszeit='nacht']) .kante {
		opacity: 0.25;
	}
	@media print {
		.kulisse {
			display: none;
		}
	}
</style>
