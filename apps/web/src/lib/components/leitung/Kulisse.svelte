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
	/* Vorwiese bis 360: hebt das Dorf über die Fußzeile, die unten über der Kulisse liegt. */
	const vorne = { flaeche: kammFlaeche(VORNE, 360), kante: kammLinie(VORNE) };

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
	const WEG = 'M598 360C626 330 648 290 652 262H676C686 292 712 330 746 360Z';
	/*
	 * Himmel und Hochalpen (Landschafts-Runde Paket 2, 5.12.): Die Szene ist
	 * 1440 × 560 groß; das Dorf von früher (1440 × 300) steht unten ab y 260,
	 * darüber kommen die Hochalpen und der Himmel mit Sonne, Mond und Sternen.
	 */
	const DORF_Y = 260;
	const HOCH: Punkt[] = [
		[0, 330],
		[60, 302],
		[120, 318],
		[200, 262],
		[250, 292],
		[310, 242],
		[370, 282],
		[430, 270],
		[500, 302],
		[560, 252],
		[620, 228],
		[680, 264],
		[740, 290],
		[800, 252],
		[860, 276],
		[930, 234],
		[990, 210],
		[1050, 254],
		[1110, 280],
		[1180, 246],
		[1240, 264],
		[1300, 230],
		[1370, 272],
		[1440, 258]
	];
	const HOCHALPEN = `M${HOCH.map(([x, y]) => `${x} ${y}`).join('L')}V470H0Z`;
	/* Gipfel: höher als beide Nachbarn. Lichtseite links (Sonne), Schneekappe oben. */
	const GIPFEL = HOCH.filter(
		([, y], i) => i > 0 && i < HOCH.length - 1 && y < HOCH[i - 1][1] && y < HOCH[i + 1][1]
	).map(([x, y]) => {
		const i = HOCH.findIndex((p) => p[0] === x);
		const [lx, ly] = HOCH[i - 1];
		const [rx, ry] = HOCH[i + 1];
		return { x, y, lx, ly, rx, ry };
	});
	const HOCH_LICHT = GIPFEL.map(
		({ x, y, lx, ly }) => `M${x} ${y}L${lx} ${ly}L${lx + (x - lx) * 0.55} ${ly + 40}Z`
	).join('');
	const HOCH_SCHNEE = GIPFEL.filter(({ y }) => y < 275)
		.map(({ x, y, lx, ly, rx, ry }) => {
			const t = 0.32;
			const a = [x + (lx - x) * t, y + (ly - y) * t];
			const b = [x + (rx - x) * t, y + (ry - y) * t];
			const m = (y + Math.min(a[1], b[1])) / 2 + 6;
			return `M${x} ${y}L${b[0]} ${b[1]}L${x + (b[0] - x) * 0.45} ${m - 2}L${x} ${m + 4}L${x + (a[0] - x) * 0.5} ${m}L${a[0]} ${a[1]}Z`;
		})
		.join('');

	/* Sterne: viele feine, wenige helle mit Glanzkreuz – nur im Himmel über den Bergen. */
	const punkt = (x: number, y: number, r: number) =>
		`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
	const STERN_LISTE = Array.from({ length: 90 }, (_, i) => {
		const x = (i * 211 + 37) % 1440;
		const y = 14 + ((i * 53 + (i % 7) * 17) % 230);
		return punkt(x, y, i % 3 === 0 ? 1.1 : 0.7);
	});
	/* Zwei Gruppen, die versetzt funkeln. */
	const STERNE = STERN_LISTE.filter((_, i) => i % 2 === 0).join('');
	const STERNE_B = STERN_LISTE.filter((_, i) => i % 2 === 1).join('');
	const STERNE_HELL = (
		[
			[230, 70],
			[420, 40],
			[690, 96],
			[930, 34],
			[1180, 120],
			[1380, 64]
		] as const
	)
		.map(([x, y]) => `${punkt(x, y, 1.5)}M${x - 5} ${y}h10M${x} ${y - 5}v10`)
		.join('');

	/* Wolken am Tag: weiche Haufen mit flacher Unterkante, darunter ein Schattenstreif. */
	function wolke(x: number, y: number, b: number) {
		const h = b * 0.32;
		return {
			koerper: `M${x} ${y}h${b}c${b * 0.12} 0 ${b * 0.14} ${-h * 0.7} ${-b * 0.04} ${-h * 0.8}c${-b * 0.02} ${-h * 0.9} ${-b * 0.26} ${-h * 1.2} ${-b * 0.36} ${-h * 0.5}c${-b * 0.08} ${-h * 1.1} ${-b * 0.38} ${-h * 1.1} ${-b * 0.42} ${-h * 0.1}c${-b * 0.2} ${-h * 0.4} ${-b * 0.36} ${h * 0.3} ${-b * 0.18} ${h * 1.4}Z`,
			schatten: `M${x + b * 0.06} ${y}h${b * 0.88}c${-b * 0.1} ${h * 0.16} ${-b * 0.78} ${h * 0.16} ${-b * 0.88} 0Z`
		};
	}
	/* Nur in den freien Rändern: halb verdeckte Wolken hinter Karten sähen wie Fehler aus. */
	const WOLKEN = [wolke(4, 214, 96), wolke(1322, 110, 104)];
	const VOEGEL = (
		[
			[40, 96, 6],
			[62, 86, 4.5],
			[1360, 210, 5],
			[1384, 200, 4]
		] as const
	)
		.map(
			([x, y, s]) =>
				`M${x - s} ${y - s * 0.5}Q${x - s * 0.4} ${y - s * 0.75} ${x} ${y}Q${x + s * 0.4} ${y - s * 0.75} ${x + s} ${y - s * 0.5}`
		)
		.join('');

	const LATERNEN = [
		{ mast: 'M614 266V236', lampe: 'M609 238h10l-2 -8h-6Z', x: 614, y: 234 },
		{ mast: 'M722 268V238', lampe: 'M717 240h10l-2 -8h-6Z', x: 722, y: 236 }
	];
	const ZAUN =
		'M370 266v-12M392 266v-12M414 265v-12M436 265v-12M458 264v-12M364 257l100 -2M364 262l100 -2M940 264v-12M962 263v-12M984 262v-12M1006 262v-12M1028 261v-12M934 255l100 -3M934 260l100 -3';
	/*
	 * Leben im Dorf (Landschafts-Runde 5.12., „nicht so leblos“): Kamine mit
	 * Rauch, Wimpelkette und Jungschar-Fahne am Pfarrheim, Blumen in der
	 * Wiese, Kinder mit Drachen (Tag) oder Laternen (Abend, Nacht).
	 */
	const KAMINE = [
		[226, 203],
		[1149, 200],
		[491, 219]
	] as const;
	const KAMIN = KAMINE.map(([x, y]) => `M${x} ${y + 11}V${y}h5v11Z`).join('');
	/* Rauchfahne: sanfte S-Kurve nach oben, drei versetzte Schwaden je Kamin. */
	const RAUCH = (x: number, y: number) => `M${x + 2.5} ${y}c-5 -6 6 -10 1 -17c-4 -6 5 -9 2 -16`;

	const WIMPEL_FARBEN = ['#d9776a', '#e8c35f', '#5fa89e', '#8e7cc3', '#e39a5c', '#6f9fd6'];
	const WIMPEL = Array.from({ length: 12 }, (_, i) => {
		const x = 588 + i * 12.5;
		const t = (x + 4.5 - 582) / 156;
		const y = 208 + Math.sin(t * Math.PI) * 7;
		return { d: `M${x} ${y}h9l-4.5 9Z`, farbe: WIMPEL_FARBEN[i % WIMPEL_FARBEN.length], i };
	});
	const WIMPEL_SCHNUR = 'M582 208Q660 222 738 208';
	const FAHNE = {
		mast: 'M752 262V190',
		tuch: 'M752.5 191h24c-4 4-4 10 0 14h-24Z',
		streif: 'M752.5 196h22v4h-22Z'
	};

	/* Blumen in der Vorwiese: Tupfen in Weiß, Gelb, Rosa (nur bei Tag). */
	const BLUMEN = Array.from({ length: 70 }, (_, i) => {
		const x = (i * 157 + 23) % 1440;
		const y = 296 + ((i * 37) % 56);
		if (x > 590 && x < 760) return '';
		return `M${x - 2.2} ${y}a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0z`;
	});
	const BLUMEN_A = BLUMEN.filter((_, i) => i % 3 === 0).join('');
	const BLUMEN_B = BLUMEN.filter((_, i) => i % 3 === 1).join('');
	const BLUMEN_C = BLUMEN.filter((_, i) => i % 3 === 2).join('');

	/* Kind als kleine Figur, Füße bei (x, y), Größe s. */
	function kind(x: number, y: number, s: number) {
		return {
			beine: `M${x - 1.5 * s} ${y}v${-4.2 * s}M${x + 1.5 * s} ${y}v${-4.2 * s}`,
			jacke: `M${x - 3.4 * s} ${y - 3.8 * s}L${x - 2.6 * s} ${y - 10 * s}Q${x} ${y - 11.6 * s} ${x + 2.6 * s} ${y - 10 * s}L${x + 3.4 * s} ${y - 3.8 * s}Z`,
			kopf: { cx: x, cy: y - 13.6 * s, r: 2.7 * s },
			haar: `M${x - 2.8 * s} ${y - 13.6 * s}a${2.8 * s} ${2.8 * s} 0 0 1 ${5.6 * s} 0q${-2.8 * s} ${-1.2 * s} ${-5.6 * s} 0Z`,
			hand: [x + 3 * s, y - 7.5 * s] as const
		};
	}
	const UMZUG = (
		[
			[640, 312, 1.25, '#d9776a', '#6b4a3a'],
			[664, 322, 1.35, '#e8c35f', '#3e3530'],
			[690, 316, 1.25, '#5fa89e', '#8a5a3a'],
			[712, 330, 1.4, '#8e7cc3', '#4a3a30']
		] as const
	).map(([x, y, s, jacke, haar], i) => {
		const k = kind(x, y, s);
		const [hx, hy] = k.hand;
		return {
			...k,
			farbe: jacke,
			haarFarbe: haar,
			stab: `M${hx} ${hy}L${hx + 3 * s} ${hy - 6 * s}`,
			laterne: { cx: hx + 3 * s, cy: hy - 3.6 * s, r: 2.2 * s },
			i
		};
	});
	const DRACHEN_KIND = kind(1336, 334, 1.5);
	const DRACHEN = {
		oben: 'M1384 -118L1397 -98L1371 -98Z',
		unten: 'M1371 -98L1397 -98L1384 -70Z',
		kreuz: 'M1384 -118V-70M1371 -98H1397',
		schwanz: 'M1384 -70c-6 10 6 16 0 26c-6 10 6 16 0 26',
		schleifen: 'M1380 -56l8 -4v8ZM1380 -32l8 -4v8ZM1380 -8l8 -4v8Z',
		schnur: `M1384 -70Q1400 150 ${DRACHEN_KIND.hand[0]} ${DRACHEN_KIND.hand[1] - 8}`,
		arm: `M${DRACHEN_KIND.hand[0] - 1} ${DRACHEN_KIND.hand[1] + 1}L${DRACHEN_KIND.hand[0] + 1} ${DRACHEN_KIND.hand[1] - 9}`
	};

	const GRAS = (
		[
			[80, 274, 8],
			[300, 270, 7],
			[520, 276, 8],
			[860, 274, 7],
			[1160, 268, 8],
			[1390, 272, 7],
			[180, 318, 9],
			[470, 330, 8],
			[900, 322, 9],
			[1260, 334, 8],
			[1420, 316, 7]
		] as const
	)
		.map(([x, y, h]) => buschel(x, y, h))
		.join('');
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { DORF, dorfStil } from '#lib/landschaft/dorf.ts';
	import { TAGESZEITEN, tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';

	/*
	 * `ruhig` (Paket 2, Designplan 29.11.): Auf Formularen und langen Listen
	 * steht das Dorf nur als flaches Band unten, ohne Himmel und Hochalpen.
	 */
	let { ruhig = false }: { ruhig?: boolean } = $props();

	/* Eine Uhr für die ganze Seite: `data-tageszeit` am <html> (lib/tageszeitDokument.ts). */
	let zeit = $state<Tageszeit>(tageszeitJetzt(new Date()));
	onMount(() => {
		const el = document.documentElement;
		const lesen = () => {
			const z = el.dataset.tageszeit;
			if (z && (TAGESZEITEN as readonly string[]).includes(z)) zeit = z as Tageszeit;
		};
		lesen();
		const beobachter = new MutationObserver(lesen);
		beobachter.observe(el, { attributes: true, attributeFilter: ['data-tageszeit'] });
		return () => beobachter.disconnect();
	});

	/*
	 * Auf die Fußzeile setzen: Kommt sie ins Bild, rückt die Landschaft mit
	 * ihr hoch (nur `translate`, kein Layout), damit das Dorf nie hinter ihr
	 * verschwindet. Ein paar Pixel bleiben hinter der Wellenkante.
	 */
	let kulisse: HTMLDivElement | undefined = $state();
	let hub = $state(0);
	onMount(() => {
		let bild = 0;
		const messen = () => {
			bild = 0;
			const fuss = document.querySelector('.fusszeile');
			if (!fuss || !kulisse) return;
			const ueber = kulisse.getBoundingClientRect().bottom - fuss.getBoundingClientRect().top;
			hub = Math.max(0, Math.round(ueber - 28));
		};
		const planen = () => {
			if (!bild) bild = requestAnimationFrame(messen);
		};
		messen();
		addEventListener('scroll', planen, { passive: true });
		addEventListener('resize', planen);
		const groesse = new ResizeObserver(planen);
		groesse.observe(document.body);
		return () => {
			removeEventListener('scroll', planen);
			removeEventListener('resize', planen);
			groesse.disconnect();
			cancelAnimationFrame(bild);
		};
	});
	const f = $derived(DORF[zeit]);
	const stil = $derived(dorfStil(zeit));
</script>

<div
	bind:this={kulisse}
	class="kulisse"
	class:ruhig
	class:leuchten={f.leuchten}
	data-tageszeit={zeit}
	style={stil}
	aria-hidden="true"
>
	{#if !ruhig}<div class="himmel"></div>{/if}
	<svg
		class="land"
		style:translate={hub ? `0 ${-hub}px` : undefined}
		viewBox={ruhig ? `0 ${DORF_Y + 20} 1440 310` : '0 0 1440 620'}
		preserveAspectRatio="xMidYMax slice"
	>
		<defs>
			<radialGradient id="kulisse-schein" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" style="stop-color: var(--k-gestirn)" stop-opacity="0.6" />
				<stop offset="0.4" style="stop-color: var(--k-gestirn)" stop-opacity="0.22" />
				<stop offset="1" style="stop-color: var(--k-gestirn)" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="kulisse-licht" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#f8e2a4" stop-opacity="0.6" />
				<stop offset="1" stop-color="#f8e2a4" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="kulisse-warm" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#ffd98a" stop-opacity="0.5" />
				<stop offset="1" stop-color="#ffd98a" stop-opacity="0" />
			</radialGradient>
			<linearGradient id="kulisse-dunst" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" style="stop-color: var(--k-himmel-horizont)" stop-opacity="0" />
				<stop offset="1" style="stop-color: var(--k-himmel-horizont)" stop-opacity="0.9" />
			</linearGradient>
			<linearGradient id="kulisse-glut" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" style="stop-color: var(--k-gestirn)" stop-opacity="0" />
				<stop offset="0.75" style="stop-color: var(--k-gestirn)" stop-opacity="0.5" />
				<stop offset="1" style="stop-color: var(--k-gestirn)" stop-opacity="0" />
			</linearGradient>
			<linearGradient
				id="kulisse-fern"
				gradientUnits="userSpaceOnUse"
				x1="0"
				y1={DORF_Y + 170}
				x2="0"
				y2={DORF_Y + 240}
			>
				<stop class="fern-oben" offset="0" />
				<stop class="fern-unten" offset="1" />
			</linearGradient>
			<!-- Sichel: Mondscheibe minus versetzte Scheibe -->
			<mask
				id="kulisse-sichel"
				maskUnits="userSpaceOnUse"
				x={f.sonne.x - 40}
				y={f.sonne.y - 40}
				width="80"
				height="80"
			>
				<circle cx={f.sonne.x} cy={f.sonne.y} r={f.sonne.r} fill="#fff" />
				<circle
					cx={f.sonne.x + f.sonne.r * 0.4}
					cy={f.sonne.y - f.sonne.r * 0.32}
					r={f.sonne.r * 0.8}
					fill="#000"
				/>
			</mask>
		</defs>

		{#if !ruhig}
			<!-- Himmel der Szene: Sterne, Gestirn, Wolken, Vögel -->
			{#if f.nacht}
				<path class="sterne" d={STERNE} />
				<path class="sterne funkeln" d={STERNE_B} />
				<path class="sterne-hell" d={STERNE_HELL} />
			{/if}
			<circle cx={f.sonne.x} cy={f.sonne.y} r={f.sonne.r * 6} fill="url(#kulisse-schein)" />
			{#if f.nacht}
				<circle
					class="mond"
					cx={f.sonne.x}
					cy={f.sonne.y}
					r={f.sonne.r}
					mask="url(#kulisse-sichel)"
				/>
			{:else}
				<circle class="sonne" cx={f.sonne.x} cy={f.sonne.y} r={f.sonne.r} />
			{/if}
			{#if f.wolken}
				<g class="wolken">
					{#each WOLKEN as w, i (i)}
						<path class="wolke" d={w.koerper} />
						<path class="wolke-schatten" d={w.schatten} />
					{/each}
				</g>
			{/if}
			{#if f.voegel}<g class="schwarm"><path class="voegel" d={VOEGEL} /></g>{/if}

			<!-- Hochalpen mit Lichtseite und Schnee, davor Dunst und Glut am Horizont -->
			<rect y="250" width="1440" height="200" fill="url(#kulisse-glut)" class="glut" />
			<path class="hochalpen" d={HOCHALPEN} />
			<path class="hochalpen-licht" d={HOCH_LICHT} />
			<path class="hochschnee" d={HOCH_SCHNEE} />
			<rect y="300" width="1440" height="170" fill="url(#kulisse-dunst)" />
		{/if}

		<g transform="translate(0 {DORF_Y})">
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

			<!-- Pfarrheim; nachts mit warmem Schein aus den Fenstern -->
			<ellipse class="warm" cx="660" cy="228" rx="120" ry="34" fill="url(#kulisse-warm)" />
			<path class="bau" d={pfarrheim.wand} />
			<path class="dach" d={pfarrheim.dach} />
			<path class="dach-licht" d={pfarrheim.dachLicht} />
			<path class="fenster" d={pfarrheim.fenster} />
			<path class="tuer" d={PFARRHEIM_TUER} />
			<!-- Wimpelkette unter der Traufe und Jungschar-Fahne -->
			<path class="schnur" d={WIMPEL_SCHNUR} />
			{#each WIMPEL as w (w.i)}
				<path class="wimpel" d={w.d} fill={w.farbe} style:animation-delay="{-w.i * 0.35}s" />
			{/each}
			<path class="mast" d={FAHNE.mast} />
			<g class="fahne">
				<path d={FAHNE.tuch} fill="#3f8f8a" />
				<path d={FAHNE.streif} fill="#f2c94c" />
			</g>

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
			<path class="dach" d={KAMIN} />
			{#if zeit === 'morgen' || zeit === 'abend' || zeit === 'nacht'}
				{#each KAMINE as [kx, ky], i (i)}
					{#each [0, 1, 2] as n (n)}
						<path class="rauch" d={RAUCH(kx, ky)} style:animation-delay="{-(n * 2.6 + i * 1.1)}s" />
					{/each}
				{/each}
			{/if}

			{#each baeume as b, i (i)}
				<path class="stamm" d={b.stamm} />
				<path class="baum" d={b.krone} />
				<path class="baum-schatten" d={b.schatten} />
				<path class="baum-licht" d={b.licht} />
			{/each}

			<!-- Wiese vorn mit Weg, Laternen, Zaun -->
			<path class="vorne" d={vorne.flaeche} />
			<path class="kante" d={vorne.kante} />
			{#if !f.leuchten}
				<path d={BLUMEN_A} fill="#ffffff" opacity="0.85" />
				<path d={BLUMEN_B} fill="#f3d36b" opacity="0.9" />
				<path d={BLUMEN_C} fill="#eaa3b4" opacity="0.85" />
			{/if}

			<path class="weg" d={WEG} />
			{#each LATERNEN as l (l.x)}
				<ellipse class="warm" cx={l.x} cy={l.y + 32} rx="26" ry="6" fill="url(#kulisse-warm)" />
				<circle class="laternenschein" cx={l.x} cy={l.y} r="16" fill="url(#kulisse-licht)" />
				<path class="mast" d={l.mast} />
				<path class="fenster" d={l.lampe} />
			{/each}
			<path class="zaun" d={ZAUN} />
			<path class="gras" d={GRAS} />
			{#if f.leuchten}
				<!-- Laternenumzug zum Pfarrheim -->
				{#each UMZUG as k (k.i)}
					<g class="kind" style:animation-delay="{-k.i * 0.4}s">
						<circle
							cx={k.laterne.cx}
							cy={k.laterne.cy}
							r={k.laterne.r * 5}
							fill="url(#kulisse-warm)"
						/>
						<path class="beine" d={k.beine} />
						<path d={k.jacke} fill={k.farbe} class="jacke" />
						<circle cx={k.kopf.cx} cy={k.kopf.cy} r={k.kopf.r} class="haut" />
						<path d={k.haar} fill={k.haarFarbe} />
						<path class="stab" d={k.stab} />
						<circle class="laterne" cx={k.laterne.cx} cy={k.laterne.cy} r={k.laterne.r} />
					</g>
				{/each}
			{:else if !ruhig}
				<!-- Drachen steigen lassen, rechts im freien Rand -->
				<path class="schnur" d={DRACHEN.schnur} />
				<g class="drachen">
					<path d={DRACHEN.oben} fill="#d9776a" />
					<path d={DRACHEN.unten} fill="#f2c94c" />
					<path class="drachen-kreuz" d={DRACHEN.kreuz} />
					<path class="drachen-schwanz" d={DRACHEN.schwanz} />
					<path d={DRACHEN.schleifen} fill="#5fa89e" />
				</g>
				<path class="beine" d={DRACHEN_KIND.beine} />
				<path d={DRACHEN_KIND.jacke} fill="#6f9fd6" class="jacke" />
				<circle
					cx={DRACHEN_KIND.kopf.cx}
					cy={DRACHEN_KIND.kopf.cy}
					r={DRACHEN_KIND.kopf.r}
					class="haut"
				/>
				<path d={DRACHEN_KIND.haar} fill="#7a4e32" />
				<path class="beine" d={DRACHEN.arm} />
			{/if}
		</g>
	</svg>
</div>

<style>
	/*
	 * Fest am Fenster hinter dem Inhalt: Himmel über die ganze Höhe, die
	 * Landschaft unten. Am Handy über der unteren Leiste.
	 */
	.kulisse {
		position: fixed;
		z-index: -1;
		top: 0;
		left: var(--leiste-breite, 0px);
		right: 0;
		bottom: calc(56px + env(safe-area-inset-bottom, 0px));
		pointer-events: none;
	}
	.himmel {
		position: absolute;
		/* Bis unter die Leiste, damit am Handy kein Streifen Seitengrund bleibt. */
		inset: 0 0 calc(-56px - env(safe-area-inset-bottom, 0px));
		background: linear-gradient(
			to bottom,
			var(--k-himmel-oben) 0,
			var(--k-himmel-oben) 20%,
			var(--k-himmel-mitte) 58%,
			var(--k-himmel-horizont) 100%
		);
	}
	.land {
		position: absolute;
		left: 0;
		bottom: 0;
		display: block;
		width: 100%;
		height: min(320px, 48vh);
	}
	@media (min-width: 960px) {
		.kulisse {
			bottom: 0;
		}
		.himmel {
			inset: 0;
		}
		/* Dorf in Originalgröße; wird das Fenster niedrig, fällt oben Himmel weg. */
		.land {
			height: auto;
			aspect-ratio: 1440 / 620;
			max-height: 66vh;
		}
	}
	.kulisse.ruhig {
		top: auto;
		height: 96px;
		/* Nach oben weich in den Seitengrund auslaufen. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 30%);
	}
	.ruhig .land {
		height: 100%;
		aspect-ratio: auto;
		max-height: none;
	}
	@media (min-width: 960px) {
		.kulisse.ruhig {
			height: 150px;
		}
	}

	/* Alle Flächen aus der Palette (lib/landschaft/dorf.ts), weich überblendet. */
	path,
	stop {
		transition:
			fill 2s ease,
			stroke 2s ease,
			stop-color 2s ease;
	}
	.sonne {
		fill: var(--k-gestirn);
	}
	.mond {
		fill: var(--k-gestirn);
	}
	/* Auf dem mondhellen Himmel: weiße Punkte mit feinem blauen Rand, helle Sterne als Glanzkreuz. */
	.sterne {
		fill: #ffffff;
		stroke: #a9b5d8;
		stroke-width: 0.6;
	}
	.sterne-hell {
		fill: #ffffff;
		stroke: #93a2cc;
		stroke-width: 1;
		stroke-linecap: round;
	}
	.wolke {
		fill: var(--k-wolke);
		opacity: 0.92;
	}
	.wolke-schatten {
		fill: var(--k-hochalpen);
		opacity: 0.55;
	}
	.voegel {
		fill: none;
		stroke: var(--k-dach);
		stroke-width: 1.6;
		stroke-linecap: round;
	}
	.glut {
		opacity: 0.6;
	}
	.kulisse[data-tageszeit='vormittag'] .glut,
	.kulisse[data-tageszeit='nachmittag'] .glut {
		opacity: 0.2;
	}
	.hochalpen {
		fill: var(--k-hochalpen);
	}
	.hochalpen-licht {
		fill: var(--k-hochalpen-licht);
	}
	.hochschnee {
		fill: var(--k-hochschnee);
	}
	.alpen {
		fill: var(--k-alpen);
	}
	.schnee {
		fill: var(--k-schnee);
	}
	.fern-oben {
		stop-color: var(--k-fern-oben);
	}
	.fern-unten {
		stop-color: var(--k-fern-unten);
	}
	.wald-fern {
		fill: var(--k-wald-fern);
	}
	.gehoelz {
		fill: var(--k-gehoelz);
	}
	.mitte {
		fill: var(--k-mitte);
	}
	.vorne {
		fill: var(--k-vorne);
	}
	.weg {
		fill: var(--k-weg);
	}
	.kante {
		fill: none;
		stroke: var(--k-kante);
		stroke-width: 2;
		opacity: 0.9;
	}
	.bau-fern {
		fill: var(--k-bau-fern);
	}
	.dach-fern {
		fill: var(--k-dach-fern);
	}
	.bau {
		fill: var(--k-bau);
	}
	.bau-licht {
		fill: var(--k-bau-licht);
	}
	.dach {
		fill: var(--k-dach);
	}
	.dach-licht {
		fill: var(--k-dach-licht);
	}
	.tanne {
		fill: var(--k-tanne);
	}
	.tanne-licht {
		fill: var(--k-tanne-licht);
	}
	.baum {
		fill: var(--k-baum);
	}
	.baum-licht {
		fill: var(--k-baum-licht);
	}
	.baum-schatten {
		fill: var(--k-baum-schatten);
	}
	.stamm {
		fill: var(--k-stamm);
	}
	.fenster {
		fill: var(--k-fenster);
	}
	.uhr {
		fill: var(--k-uhr);
	}
	.tuer {
		fill: var(--k-tuer);
	}
	.kreuz,
	.mast,
	.zaun,
	.gras {
		fill: none;
		stroke: var(--k-linie);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.mast {
		stroke-width: 2;
	}
	.zaun {
		stroke: var(--k-zaun);
		stroke-width: 2.5;
	}
	.gras {
		stroke: var(--k-gras);
		stroke-width: 1.8;
	}
	/* Abends und nachts leuchten Fenster und Laternen warm. */
	.warm {
		opacity: 0;
		transition: opacity 2s ease;
	}
	.leuchten .warm {
		opacity: 1;
	}
	.laternenschein {
		transition: r 2s ease;
	}
	.leuchten .laternenschein {
		r: 34px;
	}
	.kulisse[data-tageszeit='nacht'] .kante {
		opacity: 0.6;
	}
	/* Leben im Dorf */
	.schnur {
		fill: none;
		stroke: var(--k-linie);
		stroke-width: 0.9;
		opacity: 0.8;
	}
	.wimpel {
		transform-box: fill-box;
		transform-origin: 50% 0;
	}
	.fahne,
	.drachen {
		transform-box: fill-box;
	}
	.fahne {
		transform-origin: 0 50%;
	}
	.drachen {
		transform-origin: 50% 100%;
	}
	.rauch {
		fill: none;
		stroke: var(--k-kante);
		stroke-width: 3.2;
		stroke-linecap: round;
		opacity: 0;
	}
	.beine,
	.stab,
	.drachen-kreuz,
	.drachen-schwanz {
		fill: none;
		stroke: #4d4037;
		stroke-width: 1.8;
		stroke-linecap: round;
	}
	.stab,
	.drachen-kreuz,
	.drachen-schwanz {
		stroke-width: 1;
	}
	.haut {
		fill: #edc9a8;
	}
	.laterne {
		fill: #ffd27a;
		stroke: #e39a5c;
		stroke-width: 0.6;
	}
	/* Nachts sind Figuren, Fahne und Wimpel im Mondlicht gedämpft. */
	.kulisse[data-tageszeit='nacht'] .jacke,
	.kulisse[data-tageszeit='nacht'] .wimpel,
	.kulisse[data-tageszeit='nacht'] .fahne {
		opacity: 0.7;
	}
	.kulisse[data-tageszeit='nacht'] .haut {
		fill: #c9b3b0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.wolken {
			animation: treiben 120s ease-in-out infinite alternate;
		}
		.funkeln {
			animation: funkeln 3.6s ease-in-out infinite alternate;
		}
		.sterne-hell {
			animation: funkeln 5s ease-in-out infinite alternate;
		}
		.rauch {
			animation: rauch 7.8s linear infinite;
		}
		.wimpel {
			animation: wehen 3.4s ease-in-out infinite alternate;
		}
		.fahne {
			animation: flattern 2.6s ease-in-out infinite alternate;
		}
		.schwarm {
			animation: fliegen 9s ease-in-out infinite alternate;
		}
		.drachen {
			animation: wehen 4.2s ease-in-out infinite alternate;
		}
		.kind {
			animation: gehen 1.4s ease-in-out infinite alternate;
		}
		.laternenschein {
			animation: glimmen 3s ease-in-out infinite alternate;
		}
	}
	@keyframes funkeln {
		from {
			opacity: 0.35;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes rauch {
		0% {
			opacity: 0;
			translate: 0 0;
		}
		15% {
			opacity: 0.55;
		}
		100% {
			opacity: 0;
			translate: 4px -22px;
		}
	}
	@keyframes wehen {
		from {
			rotate: -6deg;
		}
		to {
			rotate: 6deg;
		}
	}
	@keyframes flattern {
		from {
			scale: 1 1;
		}
		to {
			scale: 0.9 1.04;
		}
	}
	@keyframes fliegen {
		from {
			translate: 0 0;
		}
		to {
			translate: -26px -8px;
		}
	}
	@keyframes gehen {
		from {
			translate: 0 0;
		}
		to {
			translate: 0 -1.2px;
		}
	}
	@keyframes glimmen {
		from {
			opacity: 0.75;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes treiben {
		from {
			translate: -30px 0;
		}
		to {
			translate: 30px 0;
		}
	}
	@media print {
		.kulisse {
			display: none;
		}
	}
</style>
