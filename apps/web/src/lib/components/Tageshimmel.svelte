<!--
	Tageshimmel der Minis-Seiten (P9f2c Teil B, Landschaft neu in Teil C):
	sanftes Hügelland wie rund um Hofkirchen – ganz hinten die Alpen im Dunst,
	davor ein Waldkamm mit Kirche und Dorf, ein Hügel mit Feldern, Hecken und
	einem Vierkanthof, vorn eine Wiese mit Obstbäumen und einem Marterl. Der
	Weg führt von vorn zur Kirche. Die Formen bleiben immer gleich, Himmel und
	Licht folgen der lokalen Uhrzeit (Morgen, Vormittag, Nachmittag, Abend,
	Nacht). Alle Farben kommen aus `lib/tageszeit.ts`, die Formen aus
	`lib/landschaft/kit.ts`.

	Tiefe ohne Filter: jede Ebene weiter hinten rückt in den Dunst, Kämme haben
	eine Lichtkante, Bäume eine Licht- und eine Schattenseite. Kein Blur, keine
	Masken außer der Mondsichel: die Szene liegt fest hinter dem ganzen Fenster.

	Am Handy zeigt der Ausschnitt etwa x 500 bis 940 (`xMidYMax slice`): Kirche,
	Weg, Hof und Marterl stehen dort, am PC kommen Wald, Felder und große
	Obstbäume dazu.

	Wie das Dorf der Leitung (`leitung/Kulisse.svelte`) fest am Fenster hinter
	dem Inhalt, rein dekorativ (`aria-hidden`), fängt keine Klicks, ohne
	Bewegung. Solange der Himmel steht, treten Dorf und Lagerplatz zurück.

	`jetzt` lässt sich für Tests vorgeben; sonst zählt die Uhr und der Himmel
	wechselt höchstens einmal je Minute.
-->
<script module lang="ts">
	import { dunkel as modusDunkel } from '#lib/darstellung/modus.svelte.ts';
	import { uhrTageszeit } from '#lib/darstellung/uhr.svelte.ts';
	import { szenenZeit } from '#lib/tageszeitDokument.ts';
	import {
		buschel,
		halme,
		hoeheBei,
		kamm,
		kammFlaeche,
		kammLinie,
		laubbaum,
		laubsaum,
		tanne,
		waldsaum,
		zufall,
		type Punkt
	} from '#lib/landschaft/kit.ts';

	/* ---------- Formen (fest, 1440 × 560, unten verankert) ---------- */

	const ALPEN =
		'M0 206L48 196L92 200L136 178L160 185L196 164L240 186L300 180L352 192L410 178L446 184L500 158L530 168L572 140L606 160L640 154L690 178L740 170L790 180L842 166L872 171L920 146L952 160L992 150L1040 172L1096 164L1150 180L1204 160L1236 166L1290 148L1330 168L1384 162L1440 170V300H0Z';
	/** Schneekappen auf den höchsten Gipfeln. */
	const SCHNEE = (
		[
			[196, 164, 11],
			[500, 158, 10],
			[572, 140, 14],
			[920, 146, 13],
			[992, 150, 9],
			[1290, 148, 12]
		] as const
	)
		.map(
			([x, y, b]) =>
				`M${x} ${y}L${x + b} ${y + b * 0.8}L${x + b * 0.45} ${y + b * 0.62}L${x + b * 0.1} ${y + b}L${x - b * 0.35} ${y + b * 0.6}L${x - b * 0.9} ${y + b * 0.85}Z`
		)
		.join('');

	const FERN: Punkt[] = [
		[0, 222],
		[160, 206],
		[330, 208],
		[470, 194],
		[620, 186],
		[760, 172],
		[860, 167],
		[980, 177],
		[1120, 190],
		[1270, 182],
		[1440, 172]
	];
	const MITTE: Punkt[] = [
		[0, 302],
		[200, 278],
		[400, 282],
		[560, 296],
		[700, 290],
		[860, 266],
		[1040, 250],
		[1220, 244],
		[1440, 236]
	];
	const ZWISCHEN: Punkt[] = [
		[0, 252],
		[150, 238],
		[300, 246],
		[460, 234],
		[600, 232],
		[700, 222],
		[790, 216],
		[900, 226],
		[1040, 220],
		[1200, 212],
		[1320, 206],
		[1440, 204]
	];
	const zwischen = {
		flaeche: kammFlaeche(ZWISCHEN, 560),
		kante: kammLinie(ZWISCHEN),
		wald: [
			waldsaum(ZWISCHEN, 110, 310, { hoehe: 24, breite: 12, saat: 31 }),
			waldsaum(ZWISCHEN, 1290, 1450, { hoehe: 26, breite: 12, saat: 32 })
		].join(''),
		gehoelz: [
			laubsaum(ZWISCHEN, 990, 1070, { hoehe: 16, breite: 12, saat: 33 }),
			laubsaum(ZWISCHEN, 480, 530, { hoehe: 14, breite: 11, saat: 34 })
		].join('')
	};
	const NAH: Punkt[] = [
		[0, 458],
		[220, 432],
		[430, 442],
		[640, 454],
		[820, 448],
		[1000, 430],
		[1200, 416],
		[1440, 426]
	];
	const unter = (p: Punkt[], o: number): Punkt[] => p.map(([x, y]) => [x, y + o]);

	const fern = {
		flaeche: kammFlaeche(FERN, 560),
		kante: kammLinie(FERN),
		wald: [
			waldsaum(FERN, -10, 430, { hoehe: 36, breite: 15, saat: 3 }),
			waldsaum(FERN, 1060, 1450, { hoehe: 32, breite: 14, saat: 7 })
		].join(''),
		/* Laubgruppen ums Dorf, die den Fuß der Kirche verdecken. */
		dorfbaeume: [
			laubsaum(FERN, 716, 772, { hoehe: 9, breite: 10, saat: 11 }),
			laubsaum(FERN, 878, 934, { hoehe: 8, breite: 10, saat: 12 })
		].join('')
	};

	/* Dorf rund um die Kirche: kleine Häuser mit Satteldach. */
	const haus = (x: number, b: number, h: number) => {
		const y = hoeheBei(FERN, x + b / 2) + 4;
		return {
			wand: `M${x} ${y}V${y - h}H${x + b}V${y}Z`,
			dach: `M${x - 2} ${y - h + 0.5}L${x + b * 0.3} ${y - h - b * 0.32}H${x + b * 0.7}L${x + b + 2} ${y - h + 0.5}Z`,
			kamin: `M${x + b * 0.66} ${y - h - b * 0.2}V${y - h - b * 0.38}H${x + b * 0.66 + 2.4}V${y - h - b * 0.2}Z`,
			traufe: `M${x} ${y - h}H${x + b}V${y - h + 1.2}H${x}Z`,
			fenster: `M${x + b * 0.2} ${y - h * 0.62}h${b * 0.14}v${h * 0.3}h${-b * 0.14}ZM${x + b * 0.62} ${y - h * 0.62}h${b * 0.14}v${h * 0.3}h${-b * 0.14}Z`
		};
	};
	const HAEUSER = [haus(736, 22, 10), haus(759, 15, 8), haus(884, 20, 9), haus(907, 15, 8)];

	/*
	 * Pfarrkirche Hofkirchen a. d. Trattnach (User 29.11., Vorlage: Fotos auf
	 * Wikimedia Commons): barock, ockergelbe Fassade mit weißen Lisenen und
	 * Gesimsen, Westgiebel, steiles dunkles Dach, im Langhaus oben
	 * Rundbogenfenster, darunter Ochsenaugen; schlanker Turm am Chor mit
	 * Schallfenster, geschwungenem Uhrgiebel und Zwiebelhaube mit Laterne.
	 * Vereinfacht gezeichnet, keine Kopie des Fotos.
	 */
	const rundbogen = (x: number, y: number, b: number, h: number) =>
		`M${x - b / 2} ${y + h}V${y + b / 2}a${b / 2} ${b / 2} 0 0 1 ${b} 0V${y + h}Z`;
	const oval = (x: number, y: number, rx: number, ry: number) =>
		`M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
	const JOCHE = [800, 816.5, 833, 849.5];
	const KIRCHE = {
		/* Westfassade (Lichtseite) mit Giebel */
		front: 'M776 180V140H792V180Z',
		giebel: 'M774.5 141L784 124.5L793.5 141Z',
		giebelRand: 'M773 142L784 122.6L795 142H792.6L784 127.2L775.4 142Z',
		/* Langhaus (Seite) */
		seite: 'M792 180V144.5H860V180Z',
		dach: 'M784 124.5H853L862.5 145.5H793.5Z',
		/* Gesimse, Sockel, Lisenen und Fensterrahmen in Weiß */
		weiss: [
			'M775 140.6h18v1.8h-18Z',
			'M791.5 144h70v2h-70Z',
			'M775 177.6h87v2.4h-87Z',
			'M775.6 141v38h1.6v-38Z',
			'M790.4 141v38h1.6v-38Z',
			...[808.2, 824.8, 841.3, 857.4].map((x) => `M${x} 146v32h1.6v-32Z`),
			...JOCHE.map((x) => rundbogen(x, 149.2, 6.6, 11.2)),
			...JOCHE.map((x) => oval(x, 168.5, 3.1, 3.9)),
			rundbogen(784, 146.2, 6.2, 10.6),
			oval(784, 165.4, 2.9, 3.6)
		].join(''),
		fenster: [
			...JOCHE.map((x) => rundbogen(x, 150.2, 4.6, 9.6)),
			...JOCHE.map((x) => oval(x, 168.5, 2, 2.8)),
			rundbogen(784, 147.2, 4.2, 9),
			oval(784, 165.4, 1.9, 2.6),
			rundbogen(784, 172.4, 4.6, 5.6)
		].join(''),
		giebelKreuz: 'M784 124.5V117.5M781.6 119.8H786.4',
		/* Turm am Chor */
		turm: 'M852 180V86H868V180Z',
		turmSchatten: 'M860 180V86H868V180Z',
		turmWeiss: [
			'M852 86h1.6v94H852ZM866.4 86h1.6v94h-1.6Z',
			'M851 140h18v1.8h-18ZM851 112h18v1.8h-18ZM851 98.4h18v1.8h-18Z',
			rundbogen(860, 101.4, 6, 10.6)
		].join(''),
		turmFenster: [
			rundbogen(860, 102.4, 4, 9.2),
			'M859 120h2v4.4h-2ZM859 150h2v4.4h-2ZM859 164h2v4.4h-2Z'
		].join(''),
		/* geschwungener Uhrgiebel mit Uhr */
		uhrGiebel:
			'M851 87.2C851 81.4 854.2 80.6 856 80.6C857 76.8 858.6 75.6 860 75.6C861.4 75.6 863 76.8 864 80.6C865.8 80.6 869 81.4 869 87.2Z',
		uhr: oval(860, 82.2, 2.8, 2.8),
		uhrZeiger: 'M860 82.2V80.2M860 82.2H861.6',
		/* Zwiebelhaube mit Laterne, kleiner Zwiebel, Kugel und Kreuz */
		zwiebel: 'M853.2 76.4C849.6 72.6 851 66.2 860 60.8C869 66.2 870.4 72.6 866.8 76.4Z',
		zwiebelLicht: 'M860 60.8C869 66.2 870.4 72.6 866.8 76.4H860Z',
		laterne: 'M858.4 61V54.4H861.6V61Z',
		zwiebelKlein: 'M857.4 54.6C856.4 52.6 857.4 50.2 860 48.4C862.6 50.2 863.6 52.6 862.6 54.6Z',
		kugel: oval(860, 47.2, 1.1, 1.1),
		kreuz: 'M860 46.2V37.2M857.4 40H862.6'
	};

	/*
	 * Felder auf dem mittleren Hügel: gebogene Bänder zwischen zwei Linien, die
	 * dem Kamm folgen; die Seitenkanten laufen schräg (Perspektive).
	 */
	const linie = (x1: number, x2: number, o: number, kipp: number): Punkt[] => {
		const n = Math.max(2, Math.round((x2 - x1) / 60));
		return Array.from({ length: n + 1 }, (_, i) => {
			const x = x1 + ((x2 - x1) * i) / n;
			return [x, hoeheBei(MITTE, x) + o + (kipp * i) / n] as Punkt;
		});
	};
	const feld = (x1: number, x2: number, o1: number, o2: number, kipp = 0, schraeg = 14) => {
		const oben = linie(x1, x2, o1, kipp);
		const unten = linie(x1 - schraeg, x2 + schraeg, o2, kipp).reverse();
		return `M${kamm(oben)}L${kamm(unten)}Z`;
	};
	/* Flickenteppich: Reihen den Hang hinab, jede in Stücke geteilt, zwei Töne. */
	const REIHEN: [number, number][] = [
		[14, 34],
		[34, 60],
		[60, 94],
		[94, 136],
		[136, 190]
	];
	const felder = (() => {
		const r = zufall(41);
		const a: string[] = [];
		const b: string[] = [];
		REIHEN.forEach(([o1, o2], reihe) => {
			let x = -60 + r() * 80;
			while (x < 1480) {
				const breite = 110 + r() * 170 + reihe * 25;
				const wahl = r();
				const stueck = feld(x, x + breite, o1, o2, (r() - 0.5) * 10, 4 + reihe * 5);
				if (wahl < 0.4) a.push(stueck);
				else if (wahl < 0.75) b.push(stueck);
				x += breite + 4;
			}
		});
		return { a: a.join(''), b: b.join('') };
	})();
	const mitte = {
		flaeche: kammFlaeche(MITTE, 560),
		kante: kammLinie(MITTE),
		/* Hecken in kurzen Stücken mit Lücken, wie zwischen echten Feldern. */
		hecken: (
			[
				[60, 40, 150],
				[60, 176, 300],
				[34, 960, 1060],
				[34, 1092, 1196],
				[34, 1228, 1300],
				[10, 1000, 1070],
				[94, 1190, 1290],
				[94, 70, 150]
			] as const
		)
			.map(([o, von, bis], i) =>
				laubsaum(unter(MITTE, o), von, bis, { hoehe: 7, breite: 9, saat: 21 + i })
			)
			.join('')
	};
	/* Obstbaumreihe am Feldweg und Tannengruppe am Hang. */
	const obst = [380, 404, 428, 452, 476].map((x, i) =>
		laubbaum(x, hoeheBei(MITTE, x) + 34 + i * 0.6, 7.5)
	);
	const tannen = [
		tanne(1148, hoeheBei(MITTE, 1148) + 6, 30),
		tanne(1166, hoeheBei(MITTE, 1166) + 8, 24),
		tanne(260, hoeheBei(MITTE, 260) + 8, 26)
	];

	/* Vierkanthof: Innenhof hinter den Dächern, vorn der Wohntrakt. */
	const hof = (x: number, b: number) => {
		const y = hoeheBei(MITTE, x + b / 2) + 18;
		const h = b * 0.17;
		return {
			hinten: `M${x + 6} ${y - h - 6}L${x + 14} ${y - h - 15}H${x + b - 14}L${x + b - 6} ${y - h - 6}Z`,
			wand: `M${x + 2} ${y}V${y - h}H${x + b - 2}V${y}Z`,
			dach: `M${x - 3} ${y - h + 1}L${x + 10} ${y - h - 10}H${x + b - 10}L${x + b + 3} ${y - h + 1}Z`,
			tor: `M${x + b / 2 - 4} ${y}v-7a4 4 0 0 1 8 0v7Z`,
			kamin: `M${x + b * 0.72} ${y - h - 6}V${y - h - 13}H${x + b * 0.72 + 3.4}V${y - h - 8.4}Z`,
			fenster: [0.14, 0.26, 0.66, 0.78].map((f) => `M${x + b * f} ${y - h * 0.66}h4v4h-4Z`).join('')
		};
	};
	const HOEFE = [hof(574, 76), hof(1196, 64)];

	/* Weg von vorn zur Kirche, mit der Tiefe schmaler. */
	const WEG_LINKS: Punkt[] = [
		[598, 560],
		[672, 486],
		[748, 410],
		[786, 336],
		[806, 260],
		[822, 182]
	];
	const WEG_RECHTS: Punkt[] = [
		[829, 182],
		[818, 262],
		[804, 338],
		[776, 412],
		[714, 488],
		[694, 560]
	];
	const WEG = `M${kamm(WEG_LINKS)}L${kamm(WEG_RECHTS)}Z`;

	const nah = {
		flaeche: kammFlaeche(NAH, 560),
		kante: kammLinie(NAH)
	};
	/* Große Obstbäume vorn (am PC), ein kleiner beim Weg (auch am Handy). */
	const VORN = [
		laubbaum(244, 446, 30),
		laubbaum(170, 456, 42),
		laubbaum(1316, 424, 24),
		laubbaum(1256, 432, 36),
		laubbaum(548, 470, 22),
		laubbaum(512, 474, 14)
	];
	/* Zaun am Weg: Pfosten und zwei Latten, nach hinten kleiner. */
	const ZAUN = [0, 1, 2, 3, 4, 5]
		.map((i) => {
			const x = 742 + i * 26;
			const y = 492 - i * 8;
			const h = 22 - i * 2;
			return `M${x} ${y}v${-h}`;
		})
		.join('');
	const LATTEN = 'M740 478L872 444M740 486L872 452';
	const MARTERL = {
		sockel: 'M877 467V463H893V467Z',
		saeule: 'M880 464V430H890V464Z',
		kasten: 'M876 432V414H894V432Z',
		dach: 'M872 415L885 402L898 415Z',
		nische: 'M881 428V420a4 4 0 0 1 8 0v8Z'
	};
	const GRAS = [
		[90, 470, 10],
		[340, 452, 9],
		[470, 458, 8],
		[600, 476, 9],
		[860, 474, 8],
		[930, 462, 10],
		[1080, 446, 9],
		[1380, 440, 10],
		[300, 520, 12],
		[980, 512, 11],
		[760, 530, 12]
	]
		.map(([x, y, h]) => buschel(x, y, h))
		.join('');
	/* Feine Halme über die ganze Wiese. */
	const HALME = halme(NAH, { zahl: 300, tief: 70, hoehe: 6, saat: 73 });
	const BLUMEN = [
		[120, 488],
		[150, 500],
		[860, 498],
		[905, 488],
		[1110, 470],
		[1330, 474],
		[470, 492],
		[640, 520]
	]
		.map(([x, y]) => `M${x - 2} ${y}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z`)
		.join('');

	/* ---------- Himmel (1440 × 400, oben verankert) ---------- */

	const STAND = {
		morgen: { x: 560, y: 270 },
		vormittag: { x: 860, y: 120 },
		nachmittag: { x: 900, y: 150 },
		abend: { x: 960, y: 300 },
		nacht: { x: 880, y: 110 }
	} as const;
	const STERNE: readonly [number, number, number][] = [
		[480, 60, 1.6],
		[560, 150, 1.1],
		[640, 40, 1.8],
		[700, 210, 1.2],
		[760, 90, 1.4],
		[940, 230, 1],
		[1000, 60, 1.6],
		[1080, 170, 1.2],
		[1180, 80, 1.5],
		[300, 120, 1.3],
		[380, 260, 1],
		[1260, 240, 1.1],
		[160, 60, 1.2],
		[620, 110, 0.8],
		[820, 40, 1],
		[1120, 30, 0.9],
		[1360, 130, 1.3],
		[220, 200, 0.8],
		[980, 140, 0.8],
		[520, 230, 0.9]
	];
	/* Haufenwolken mit flachem Boden; der Schatten liegt unten. */
	const wolke = (x: number, y: number, b: number) => {
		const r = b / 4;
		const teile = `M${x - b / 2} ${y}a${r} ${r * 0.8} 0 0 1 ${r * 1.2} ${-r * 0.7}a${r * 1.1} ${r} 0 0 1 ${r * 1.7} ${-r * 0.5}a${r * 0.9} ${r * 0.8} 0 0 1 ${r * 1.3} ${r * 0.5}a${r * 0.7} ${r * 0.6} 0 0 1 ${r * 0.8} ${r * 0.7}Z`;
		// Schatten im Boden der Wolke, nicht darunter.
		const schatten = `M${x - b / 2 + r * 0.3} ${y}h${b - r * 0.6}v${-r * 0.32}h${-(b - r * 0.6)}Z`;
		return { teile, schatten };
	};
	const WOLKEN = [wolke(330, 124, 190), wolke(720, 178, 220), wolke(1190, 96, 170)];
</script>

<script lang="ts">
	import { HIMMEL, tageszeitJetzt } from '#lib/tageszeit.ts';
	import { mische } from '#lib/landschaft/kit.ts';

	let { jetzt }: { jetzt?: Date } = $props();

	let uhr = $state(new Date());
	$effect(() => {
		if (jetzt) return;
		const takt = setInterval(() => (uhr = new Date()), 60_000);
		return () => clearInterval(takt);
	});

	// Im Dunkeln die Nachtfassung (Runde 7.12.), außer eine Uhrzeit ist fest vorgegeben.
	const zeit = $derived(
		jetzt ? tageszeitJetzt(jetzt) : szenenZeit(uhrTageszeit(uhr), modusDunkel())
	);
	const h = $derived(HIMMEL[zeit]);
	const l = $derived(h.land);
	const uid = $props.id();
	const stand = $derived(STAND[zeit]);
	/* Zwei Feldtöne nah am Hügel: ein Flickenteppich, keine Platten. */
	const feldA = $derived(mische(l.mitte, l.feld, 0.75));
	const feldB = $derived(mische(l.mitte, l.licht, 0.3));
	const zwischenFarbe = $derived(mische(l.fern, l.mitte, 0.5));
	/* Kirche: Ocker und Weiß wie das Original, ins Licht der Tageszeit gemischt. */
	const dunkel = $derived(!!h.nacht);
	const fassade = $derived(mische(l.kirche, '#e7c27a', dunkel ? 0.22 : 0.62));
	const fassadeLicht = $derived(mische(fassade, l.licht, dunkel ? 0.12 : 0.3));
	const weiss = $derived(mische(l.kircheLicht, '#ffffff', dunkel ? 0.05 : 0.55));
	const kirchenDach = $derived(mische(l.dach, '#4a5560', dunkel ? 0.3 : 0.5));
	const patina = $derived(mische(l.tanne, '#2f6f62', dunkel ? 0.25 : 0.55));
	const fensterFarbe = $derived(
		dunkel || zeit === 'abend' ? l.fenster : mische(l.kirche, '#26353c', 0.6)
	);
</script>

<div class="tageshimmel" data-tageszeit={zeit} aria-hidden="true">
	<svg class="himmel" viewBox="0 0 10 10" preserveAspectRatio="none">
		<defs>
			<linearGradient id="himmel-{uid}" x1="0" y1="0" x2="0" y2="1">
				{#each h.himmel as [offset, farbe] (offset)}
					<stop {offset} stop-color={farbe} />
				{/each}
			</linearGradient>
		</defs>
		<rect width="10" height="10" fill="url(#himmel-{uid})" />
	</svg>

	<svg class="oben" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMin slice">
		<defs>
			<radialGradient id="schein-{uid}">
				<stop offset="0" stop-color={l.gestirn} stop-opacity="0.9" />
				<stop offset="0.5" stop-color={l.gestirn} stop-opacity="0.4" />
				<stop offset="1" stop-color={l.gestirn} stop-opacity="0" />
			</radialGradient>
		</defs>
		{#if h.nacht}
			<g fill="#ffffff">
				{#each STERNE as [x, y, r] (`${x}-${y}`)}
					<circle cx={x} cy={y} {r} opacity={r > 1.3 ? 0.9 : 0.6} />
				{/each}
			</g>
			<circle cx={stand.x} cy={stand.y} r="70" fill="url(#schein-{uid})" opacity="0.35" />
			<!-- Sichel: eine Maske schneidet den Mond an. -->
			<mask id="sichel-{uid}">
				<rect width="1440" height="400" fill="#ffffff" />
				<circle cx={stand.x + 11} cy={stand.y - 7} r="21" fill="#000000" />
			</mask>
			<circle cx={stand.x} cy={stand.y} r="24" fill={l.gestirn} mask="url(#sichel-{uid})" />
		{:else}
			<!-- Der Schein endet vor dem Rand des Ausschnitts (sonst harte Kante). -->
			<circle
				cx={stand.x}
				cy={stand.y}
				r={Math.min(170, 396 - stand.y)}
				fill="url(#schein-{uid})"
			/>
			<circle cx={stand.x} cy={stand.y} r="30" fill={l.gestirn} />
		{/if}
		{#if h.wolken}
			<g class="wolken">
				{#each WOLKEN as w, i (i)}
					<path d={w.teile} fill={l.wolke} opacity="0.92" />
					<path d={w.schatten} fill={l.wolkeSchatten} opacity="0.45" />
				{/each}
			</g>
		{/if}
		{#if zeit === 'vormittag'}
			<g class="voegel">
				<path d="M560 110q7-7 14 0q7-7 14 0M610 132q6-6 12 0q6-6 12 0M590 150q5-5 10 0q5-5 10 0" />
			</g>
		{/if}
	</svg>

	<svg class="land" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMin slice">
		<defs>
			<!-- Jede Ebene läuft nach unten in den Dunst aus: so trennen sich die Hügel. -->
			<linearGradient
				id="alpen-{uid}"
				gradientUnits="userSpaceOnUse"
				x1="0"
				y1="140"
				x2="0"
				y2="236"
			>
				<stop offset="0" stop-color={l.alpen} />
				<stop offset="1" stop-color={l.dunst} />
			</linearGradient>
			<linearGradient
				id="fern-{uid}"
				gradientUnits="userSpaceOnUse"
				x1="0"
				y1="166"
				x2="0"
				y2="310"
			>
				<stop offset="0" stop-color={l.fern} />
				<stop offset="1" stop-color={mische(l.fern, l.dunst, 0.6)} />
			</linearGradient>
			<linearGradient
				id="zwischen-{uid}"
				gradientUnits="userSpaceOnUse"
				x1="0"
				y1="204"
				x2="0"
				y2="330"
			>
				<stop offset="0" stop-color={zwischenFarbe} />
				<stop offset="1" stop-color={mische(zwischenFarbe, l.dunst, 0.5)} />
			</linearGradient>
			<linearGradient
				id="mitte-{uid}"
				gradientUnits="userSpaceOnUse"
				x1="0"
				y1="236"
				x2="0"
				y2="460"
			>
				<stop offset="0" stop-color={l.mitte} />
				<stop offset="1" stop-color={mische(l.mitte, l.dunst, 0.45)} />
			</linearGradient>
			<linearGradient id="nah-{uid}" gradientUnits="userSpaceOnUse" x1="0" y1="416" x2="0" y2="560">
				<stop offset="0" stop-color={l.nah} />
				<stop offset="1" stop-color={mische(l.nah, l.baum, 0.22)} />
			</linearGradient>
			<!-- Dunst über dem Horizont, hinter den Alpen. -->
			<linearGradient id="dunst-{uid}" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={l.dunst} stop-opacity="0" />
				<stop offset="0.75" stop-color={l.dunst} stop-opacity="0.7" />
				<stop offset="1" stop-color={l.dunst} stop-opacity="0" />
			</linearGradient>
			<clipPath id="mitte-form-{uid}"><path d={mitte.flaeche} /></clipPath>
		</defs>

		<rect y="96" width="1440" height="140" fill="url(#dunst-{uid})" />

		<!-- Alpen ganz hinten -->
		<path d={ALPEN} fill="url(#alpen-{uid})" />
		<path d={SCHNEE} fill={l.schnee} opacity="0.85" />

		<!-- ferner Kamm mit Wald, Dorf und Kirche -->
		<path d={fern.flaeche} fill="url(#fern-{uid})" />
		<!-- Kammlinien immer direkt nach der Hügelfläche: Wald, Dorf und Kirche
		     stehen davor, keine Linie läuft durch Bäume oder Gebäude. -->
		<path class="kante" d={fern.kante} stroke={l.licht} opacity="0.55" />
		<path d={fern.wald} fill={l.fernWald} />
		<g>
			{#each HAEUSER as hs, i (i)}
				<path d={hs.kamin} fill={kirchenDach} />
				<path d={hs.wand} fill={l.kircheLicht} />
				<path d={hs.dach} fill={l.dach} />
				<path d={hs.traufe} fill={l.baumSchatten} opacity="0.35" />
				<path d={hs.fenster} fill={l.fenster} />
			{/each}
		</g>
		<g class="kirche">
			<path d={KIRCHE.seite} fill={fassade} />
			<path d={KIRCHE.front} fill={fassadeLicht} />
			<path d={KIRCHE.giebel} fill={fassadeLicht} />
			<path d={KIRCHE.dach} fill={kirchenDach} />
			<path d={KIRCHE.giebelRand} fill={weiss} />
			<path d={KIRCHE.weiss} fill={weiss} />
			<path d={KIRCHE.fenster} fill={fensterFarbe} />
			<path class="strich" d={KIRCHE.giebelKreuz} stroke={kirchenDach} />
			<path d={KIRCHE.turm} fill={fassade} />
			<path d={KIRCHE.turmSchatten} fill={l.baumSchatten} opacity="0.18" />
			<path d={KIRCHE.turmWeiss} fill={weiss} />
			<path d={KIRCHE.turmFenster} fill={fensterFarbe} />
			<path d={KIRCHE.uhrGiebel} fill={weiss} />
			<path d={KIRCHE.uhr} fill={fassade} />
			<path class="strich" d={KIRCHE.uhrZeiger} stroke={kirchenDach} />
			<path d={KIRCHE.zwiebel} fill={patina} />
			<path d={KIRCHE.zwiebelLicht} fill={mische(patina, l.licht, 0.28)} />
			<path d={KIRCHE.laterne} fill={weiss} />
			<path d={KIRCHE.zwiebelKlein} fill={patina} />
			<path d={KIRCHE.kugel} fill={l.gestirn} />
			<path class="kreuz" stroke={kirchenDach} d={KIRCHE.kreuz} />
		</g>
		<path d={fern.dorfbaeume} fill={l.fernWald} />

		<!-- Zwischenhügel mit Waldstücken -->
		<path d={zwischen.flaeche} fill="url(#zwischen-{uid})" />
		<path class="kante" d={zwischen.kante} stroke={l.licht} opacity="0.5" />
		<path d={zwischen.wald} fill={mische(l.tanne, l.fern, 0.25)} />
		<path d={zwischen.gehoelz} fill={mische(l.baum, l.fern, 0.35)} />

		<!-- mittlerer Hügel: Felder, Hecken, Hof, Obstbaumreihe -->
		<path d={mitte.flaeche} fill="url(#mitte-{uid})" />
		<g clip-path="url(#mitte-form-{uid})">
			<path d={felder.a} fill={feldA} />
			<path d={felder.b} fill={feldB} />
		</g>
		<!-- Kammlinie zuerst: Hecken, Tannen und Hof stehen davor -->
		<path class="kante" d={mitte.kante} stroke={l.licht} opacity="0.6" />
		<path d={mitte.hecken} fill={mische(l.hecke, l.mitte, 0.2)} />
		{#each tannen as t, i (i)}
			<path d={t.stamm} fill={l.stamm} />
			<path d={t.dunkel} fill={l.tanne} />
			<path d={t.hell} fill={l.tanneLicht} />
		{/each}
		{#each HOEFE as hf, i (i)}
			<path d={hf.hinten} fill={mische(l.dach, l.baumSchatten, 0.35)} />
			<path d={hf.wand} fill={l.kircheLicht} />
			<path d={hf.kamin} fill={kirchenDach} />
			<path d={hf.dach} fill={l.dach} />
			<path d={hf.tor} fill={l.kirche} />
			<path d={hf.fenster} fill={l.fenster} />
		{/each}
		{#each obst as b, i (i)}
			<path d={b.stamm} fill={l.stamm} />
			<path d={b.krone} fill={l.baum} />
			<path d={b.licht} fill={l.baumLicht} />
		{/each}

		<!-- nahe Wiese mit Obstbäumen, Marterl, Gras -->
		<path d={nah.flaeche} fill="url(#nah-{uid})" />
		<path class="kante breit" d={nah.kante} stroke={l.licht} opacity="0.7" />
		<path class="gras halme" d={HALME} stroke={l.baum} />
		<!-- Weg zur Kirche, über alle Hügel -->
		<path d={WEG} fill={l.weg} />
		<path class="wegrand" d={WEG} stroke={l.wegRand} />
		<path class="gras" d={GRAS} stroke={l.baum} />
		<path d={BLUMEN} fill={l.licht} />
		<path d={MARTERL.sockel} fill={l.kircheLicht} />
		<path d={MARTERL.saeule} fill={l.kirche} />
		<path d={MARTERL.kasten} fill={l.kircheLicht} />
		<path d={MARTERL.nische} fill={l.fenster} />
		<path d={MARTERL.dach} fill={l.dach} />
		<path class="zaun" d={ZAUN + LATTEN} stroke={l.stamm} />
		{#each VORN as b, i (i)}
			<path d={b.stamm} fill={l.stamm} />
			<path d={b.krone} fill={l.baum} />
			<path d={b.schatten} fill={l.baumSchatten} />
			<path d={b.licht} fill={l.baumLicht} />
		{/each}
	</svg>
</div>

<style>
	.tageshimmel {
		container-type: size;
		position: fixed;
		z-index: -1;
		inset: 0 0 0 var(--leiste-breite, 0px);
		overflow: hidden;
		pointer-events: none;
	}
	svg {
		position: absolute;
		left: 0;
		width: 100%;
		display: block;
	}
	.himmel {
		inset: 0;
		height: 100%;
	}
	.oben {
		top: 0;
		height: 50%;
	}
	/*
	 * Fix 29.11.: Die Szene ist breit (1440 × 560). Bei 58 % fester Höhe
	 * schnitt `slice` in breit-flachen Fenstern oben Alpen, Kirche und Dorf
	 * ab. Jetzt richtet sich die Höhe nach der Breite (38,89 % = 560/1440),
	 * zwischen 58 und 80 % des Fensters; muss doch etwas weg, dann unten an
	 * der Wiese (`xMidYMin`), nie am Horizont.
	 */
	.land {
		bottom: 0;
		height: clamp(58cqh, 38.89cqw, 80cqh);
	}
	.kreuz {
		fill: none;
		stroke-width: 1.4;
		stroke-linecap: round;
	}
	.kirche .strich {
		fill: none;
		stroke-width: 0.9;
		stroke-linecap: round;
	}
	.kante {
		fill: none;
		stroke-width: 2;
		stroke-linecap: round;
	}
	.kante.breit {
		stroke-width: 3;
	}
	.wegrand {
		fill: none;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.zaun {
		fill: none;
		stroke-width: 2.5;
		stroke-linecap: round;
		opacity: 0.75;
	}
	.gras {
		fill: none;
		stroke-width: 2;
		stroke-linecap: round;
		opacity: 0.8;
	}
	.halme {
		stroke-width: 1;
		opacity: 0.35;
	}
	.voegel path {
		fill: none;
		stroke: #5f8796;
		stroke-width: 2;
		stroke-linecap: round;
		opacity: 0.55;
	}

	/*
	 * Solange der Himmel steht, treten das Dorf der Leitung und der
	 * Lagerplatz der Fußzeile zurück (beide heißen `.kulisse`).
	 */
	:global(.rahmen:has(.tageshimmel) .kulisse) {
		display: none;
	}
	/*
	 * Freier Text ohne eigene Fläche (Rücklink „← Leitungsraum“ bzw.
	 * „← Minis verwalten“) steht als Glas-Pille vor dem Himmel, damit er
	 * auch abends und nachts lesbar bleibt.
	 */
	:global(.rahmen:has(.tageshimmel) .inhalt .zurueck) {
		padding: 0 var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-pille);
		background: var(--glas);
	}

	@media print {
		.tageshimmel {
			display: none;
		}
	}
</style>
