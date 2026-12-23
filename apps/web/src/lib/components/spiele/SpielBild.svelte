<script lang="ts">
	import type { Spiel } from '#lib/demo/spiele.ts';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { laubbaum, nachtTon, tanne, zufall } from '#lib/landschaft/kit.ts';

	/*
	 * Stimmungsbild je Spiel (Entwurfsrunde 30.11., Variante A): aus den Daten
	 * erzeugt statt gezeichnet, damit ein neues Spiel kein eigenes Bild braucht.
	 * Drinnen: Gruppenraum mit Fenster und Wimpelkette. Draußen: Wiese mit
	 * Sonne und Bäumen. Abends: Dämmerung mit Mond und Laternen. Die ID
	 * verschiebt Sonne, Fenster, Bäume und Gegenstand, damit jede Karte anders
	 * aussieht; `motiv` legt den Gegenstand drinnen fest. Die Tageszeit-Ebene
	 * färbt mit (wie bei den Szenen).
	 *
	 * `breit` (Kopf der Detailseite, randlos): größerer Ausschnitt, damit die
	 * Dinge in natürlicher Größe bleiben. Hügel, Wimpel und Himmel laufen
	 * seitlich weiter, Sterne, Laternen und Bäume verteilen sich auf die Breite.
	 *
	 * Nacht (12.12., im Dunkeln): draußen Nachthimmel mit Sternen und Mond,
	 * drinnen ein abendlicher Raum mit Nacht im Fenster; jede Farbe mit tiefem
	 * dunkler bei gleichem Farbton (`nachtTon`, farbig, nicht grau). „Abends“ ist schon Nacht.
	 */
	let {
		spiel,
		breit = false,
		tag = false
	}: {
		spiel: Pick<Spiel, 'id' | 'ort' | 'abends' | 'motiv'>;
		breit?: boolean;
		/** Immer die helle Fassung, auch im Dunkelmodus (Papier). */
		tag?: boolean;
	} = $props();

	/* Je Merkmal ein eigener, gut gemischter Wert (FNV-1a + Endmischung), sonst gleichen sich ähnliche IDs. */
	function wert(text: string): number {
		let x = 2166136261;
		for (const c of text) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
		x = Math.imul(x ^ (x >>> 16), 2246822507);
		x = Math.imul(x ^ (x >>> 13), 3266489909);
		return (x ^ (x >>> 16)) >>> 0;
	}
	const nacht = $derived(!tag && dunkel());
	/** Tagfarbe oder ihre Nachtfassung (drinnen heller, dort brennt Licht). */
	const f = (farbe: string, drinnen?: number) =>
		nacht ? (drinnen ? nachtTon(farbe, 0.5, 0.15, 0.5) : nachtTon(farbe)) : farbe;
	const v = (n: number, m: number) => wert(`${spiel.id}:${n}`) % m;
	const art = $derived(spiel.abends ? 'abends' : spiel.ort === 'drinnen' ? 'drinnen' : 'draussen');

	// Sichtbarer Bereich: Karte 0..320, breit -200..520 (die Mitte bleibt bei 160).
	const ansicht = $derived(breit ? '-200 -24 720 236' : '0 0 320 140');
	const L = $derived(breit ? -200 : 0);
	const R = $derived(breit ? 520 : 320);

	/** Ruhige Hügelkette über die ganze Breite: alle 80 Einheiten ein Bogen. */
	function kette(y: number, hub: number, versatz: number): string {
		let d = `M-480 ${y}`;
		for (let x = -480; x < 800; x += 80) {
			const oben = ((x + versatz) / 80) % 2 === 0;
			d += ` Q${x + 40} ${y + (oben ? -hub : hub * 0.6)} ${x + 80} ${y}`;
		}
		return `${d} V400 H-480Z`;
	}

	/* Dachziegel des Jungscharheims: Reihen aus kleinen Bögen, versetzt. */
	const ZIEGEL = [48.8, 53.6, 58.4, 63.2, 68]
		.map((y, i) => {
			const weit = ((y - 44) / 29) * 16;
			const links = 220 - weit + (i % 2 ? 2 : 0);
			const n = Math.floor((292 + weit - links) / 4.2);
			return `M${links.toFixed(1)} ${y}${'q2.1 2.6 4.2 0'.repeat(n)}`;
		})
		.join('');
	const WIMPEL = ['#b8312f', '#fdc638', '#019aaa', '#3b7a3f'];
	const WAENDE = ['#f1e7d2', '#e3eef0', '#f3e4dc', '#e8efe0'];
	const TEPPICH = ['#8fb0b8', '#c98f74', '#9fb98a'];
	/* Bretterfugen der Wandtäfelung. */
	const TAEFELUNG = Array.from({ length: 82 }, (_, i) => `M${-480 + i * 16} 78v23`).join('');
	const MOTIVE = ['ball', 'zeichnen', 'karten', 'sessel'] as const;
	const wand = $derived(WAENDE[v(6, 4)]);
	const fensterX = $derived(30 + v(1, 5) * 34);
	/* Einrichtung weicht dem Fenster aus: Regal und Zeichnungen auf der freien Seite. */
	const fensterLinks = $derived(fensterX < 116);
	const regale = $derived(
		breit ? [fensterX + 126] : fensterLinks ? [fensterX + 84 + (fensterX < 60 ? 30 : 0)] : [18]
	);
	const zeichnungen = $derived(
		breit
			? [fensterX + 206, fensterX + 230, fensterX + 336, fensterX + 360]
			: fensterLinks
				? [fensterX + 162 + (fensterX < 60 ? 30 : 0), 288].filter(
						(x, i, l) => x < 300 && (!i || x - l[0] > 20)
					)
				: [94, 262, 286].filter((x) => x + 20 < fensterX || x > fensterX + 70)
	);
	const pflanzeX = $derived(breit ? fensterX + 236 : fensterLinks ? 14 : 22);
	const garderobeX = $derived(fensterX - 94);
	const ding = $derived(spiel.motiv ? MOTIVE.indexOf(spiel.motiv) : v(3, 4));
	const wimpelZahl = $derived(Math.ceil((R - L) / 28) + 1);
	/* Beim Jungscharheim bleibt die Sonne links vom Dach. */
	const sonneX = $derived(40 + v(1, 6) * (spiel.ort === 'beides' ? 24 : 40));
	const baeume = $derived(
		Array.from({ length: (breit ? 6 : 2) + v(2, 3) }, (_, i) => ({
			x: breit ? -150 + i * 86 + v(i + 3, 5) * 10 : 170 + i * 38 + v(i + 3, 4) * 8,
			laub: v(i, 2) === 1,
			r: 12 + v(i, 3) * 2
		}))
	);
	const sterne = $derived(
		Array.from({ length: breit ? 30 : 9 }, (_, i) => ({
			x: L + 10 + (wert(`${spiel.id}:s${i}`) % (R - L - 20)),
			y: (breit ? -30 : 8) + (wert(`${spiel.id}:t${i}`) % (breit ? 90 : 50)),
			r: i % 3 ? 1 : 1.6
		}))
	);
	const laternen = $derived(
		Array.from({ length: breit ? 10 : 4 }, (_, i) => ({
			x: (breit ? -150 : 70) + i * 52 + v(i, 3) * 6,
			y: 98 - (i % 2) * 6
		}))
	);
	const mondX = $derived(250 - v(1, 4) * 20);

	/*
	 * Feinzeichnung (23.12.): Halme, Ferne, Holzfasern als je EIN Pfad, damit
	 * auch eine lange Liste mit vielen Karten leicht bleibt.
	 */
	const uid = $props.id();
	const r1 = (n: number) => Math.round(n * 10) / 10;
	const formen = $derived(
		baeume.map((b) => {
			if (b.laub) return { laub: true, ...laubbaum(b.x, 94 + b.r * 0.9, b.r) };
			const t = tanne(b.x, 97, 28);
			return { laub: false, stamm: t.stamm, krone: t.dunkel, licht: t.hell, schatten: '' };
		})
	);
	const fein = $derived.by(() => {
		const z = zufall(wert(`${spiel.id}:fein`));
		const oben = breit ? 118 : 112;
		const unten = breit ? 210 : 139;
		const halme = Array.from({ length: breit ? 130 : 34 }, () => {
			const x = L + z() * (R - L);
			const y = oben + z() * (unten - oben);
			const h = (breit ? 4 : 3) + z() * 3 + (y - oben) * 0.03;
			return {
				x,
				y,
				h,
				d: `M${r1(x)} ${r1(y)}q0 ${r1(-h * 0.6)} ${r1((z() - 0.4) * h * 0.7)} ${r1(-h)}`
			};
		});
		const blumen = Array.from({ length: breit ? 26 : 7 }, () => [
			r1(L + z() * (R - L)),
			r1(oben + 2 + z() * (unten - oben - 4))
		]);
		// Ferner Waldstreifen, steht auf der hinteren Hügelkette.
		let wald = '';
		for (let x = L; x < R; x += 5 + z() * 5) {
			const h = 5 + z() * 6;
			const q = (x + 480) / 80;
			const t = q - Math.floor(q);
			const hub = Math.floor(q) % 2 === 0 ? -14 : 8.4;
			const y = 82 + 2 * t * (1 - t) * hub + 1.5;
			if (z() < 0.72)
				wald += `M${r1(x)} ${r1(y)}l${r1(h * 0.32)} ${r1(-h)} ${r1(h * 0.32)} ${r1(h)}z`;
		}
		// Dielen: Fasern und Stöße.
		let fasern = '';
		for (let i = 0; i < (breit ? 120 : 34); i++) {
			const y = 108 + z() * (unten - 108);
			fasern += `M${r1(L + z() * (R - L))} ${r1(y)}q${r1(6 + z() * 10)} ${r1(z() * 1.4 - 0.7)} ${r1(14 + z() * 26)} 0`;
		}
		let stoesse = '';
		[106, 116, 128, 142, 158].forEach((y, i) => {
			const h = [10, 12, 14, 16, 60][i];
			for (let x = L + 20 + z() * 60; x < R; x += 90 + z() * 60) stoesse += `M${r1(x)} ${y}v${h}`;
		});
		return {
			halme: halme.map((h) => h.d).join(''),
			blumen: blumen.map(([x, y]) => `M${x} ${y}h0`).join(''),
			wald,
			fasern,
			stoesse
		};
	});
	/** Haufenwolke mit flachem Boden. */
	const wolke = (x: number, y: number, b: number) =>
		`M${x} ${y}a${b * 0.12} ${b * 0.12} 0 0 1 ${b * 0.13} ${-b * 0.13}a${b * 0.15} ${b * 0.15} 0 0 1 ${b * 0.27} ${-b * 0.08}a${b * 0.17} ${b * 0.17} 0 0 1 ${b * 0.32} ${b * 0.02}a${b * 0.13} ${b * 0.13} 0 0 1 ${b * 0.2} ${b * 0.19}z`;
	const wolken = $derived(
		breit
			? [wolke(-150, 44, 62), wolke(-62, 14, 44), wolke(392, 34, 70)].join('')
			: wolke(sonneX > 130 ? 24 : 196, 32, 46)
	);
</script>

<svg class="spielbild" viewBox={ansicht} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
	<defs>
		<linearGradient id="himmel-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color={art === 'abends' ? '#1f2d50' : nacht ? '#101c3a' : '#c4e0ea'} />
			<stop offset="1" stop-color={art === 'abends' ? '#5b7099' : nacht ? '#2a3d66' : '#f1f5ee'} />
		</linearGradient>
		<linearGradient id="hang-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#fff" stop-opacity={nacht || art === 'abends' ? 0.06 : 0.28} />
			<stop offset="1" stop-color="#1c3a28" stop-opacity=".16" />
		</linearGradient>
	</defs>
	{#if art === 'drinnen'}
		<rect x="-480" y="-100" width="1300" height="500" fill={f(wand, 1)} />
		<rect x="-480" y="106" width="1300" height="300" fill={f('#d2b27b', 1)} />
		<path d="M-480 116h1300M-480 128h1300M-480 142h1300M-480 158h1300" stroke={f('#c19f68', 1)} />
		<path d={fein.stoesse} stroke={f('#b38f58', 1)} stroke-width=".8" />
		<path d={fein.fasern} fill="none" stroke={f('#a9834a', 1)} stroke-width=".5" opacity=".55" />
		<!-- Eingerichteter Gruppenraum (23.12.): Täfelung, Regal, Zeichnungen, Garderobe, Teppich, Pflanze -->
		<rect x="-480" y="76" width="1300" height="26" fill={f('#c9a873', 1)} opacity=".55" />
		<path d={TAEFELUNG} stroke={f('#a9834a', 1)} stroke-width=".6" opacity=".5" />
		<path d="M-480 76h1300" stroke={f('#fff', 1)} stroke-width="2" opacity=".75" />
		<ellipse
			cx="220"
			cy={breit ? 128 : 124}
			rx={breit ? 128 : 84}
			ry={breit ? 15 : 11}
			fill={f(TEPPICH[v(7, 3)], 1)}
		/>
		<ellipse
			cx="220"
			cy={breit ? 128 : 124}
			rx={breit ? 118 : 76}
			ry={breit ? 12.4 : 8.8}
			fill="none"
			stroke={f('#fff6da', 1)}
			stroke-width="1.6"
			stroke-dasharray="5 3"
			opacity=".8"
		/>
		<!-- Licht vom Fenster am Boden, Sesselleiste an der Wand -->
		<path
			d="M{fensterX - 4} 140l14 -32h50l22 32z"
			fill={nacht ? '#8fa8d8' : '#fff6da'}
			opacity={nacht ? 0.08 : 0.34}
		/>
		<rect x="-480" y="101" width="1300" height="5" fill={f('#e9e6df', 1)} />
		<path d="M-480 101h1300M-480 106h1300" stroke={f('#c9b48a', 1)} stroke-width=".7" />
		<rect x={fensterX} y="36" width="64" height="52" rx="4" fill={f('#fff', 1)} />
		<rect x={fensterX + 5} y="41" width="54" height="42" fill={nacht ? '#1f3152' : '#cfe6ee'} />
		<path d="M{fensterX + 5} 70 q14 -12 27 -2 t27 -4 V83 H{fensterX + 5}z" fill={f('#a9cfb1', 1)} />
		<path
			d="M{fensterX + 32} 41 v42 M{fensterX + 5} 62 h54"
			stroke={f('#fff', 1)}
			stroke-width="3"
		/>
		<!-- Fensterbank, Griff und ein Lichtstreif im Glas -->
		<rect x={fensterX - 3} y="87" width="70" height="3.5" rx="1" fill={f('#e6dcc4', 1)} />
		<path d="M{fensterX - 3} 91h70" stroke={f('#b9a880', 1)} stroke-width=".7" />
		<path d="M{fensterX + 9} 58l9 -14h5l-12 19z" fill="#fff" opacity={nacht ? 0.08 : 0.45} />
		<path
			d="M{fensterX + 34.5} 63v5"
			stroke={f('#b9a880', 1)}
			stroke-width="1.2"
			stroke-linecap="round"
		/>
		{#if breit}
			<!-- Zweites Fenster und eine Pinnwand, damit der breite Raum nicht leer wirkt. -->
			<rect x={fensterX + 260} y="36" width="64" height="52" rx="4" fill={f('#fff', 1)} />
			<rect x={fensterX + 265} y="41" width="54" height="42" fill={nacht ? '#1f3152' : '#cfe6ee'} />
			<path
				d="M{fensterX + 292} 41 v42 M{fensterX + 265} 62 h54"
				stroke={f('#fff', 1)}
				stroke-width="3"
			/>
			<rect x={fensterX + 257} y="87" width="70" height="3.5" rx="1" fill={f('#e6dcc4', 1)} />
			<path d="M{fensterX + 269} 58l9 -14h5l-12 19z" fill="#fff" opacity={nacht ? 0.08 : 0.45} />
			<rect x="-153" y="41" width="76" height="52" rx="3" fill={f('#8a6a3c', 1)} />
			<rect x="-150" y="44" width="70" height="46" rx="2" fill={f('#c99d64', 1)} />
			<rect x="-142" y="50" width="20" height="16" fill={f('#fff', 1)} />
			<rect x="-116" y="54" width="18" height="22" fill={f('#fdc638', 1)} />
			<rect x="-94" y="50" width="8" height="8" fill={f('#b8312f', 1)} />
			<path
				d="M-139 55h14M-139 58h10M-139 61h12M-113 61h12M-113 65h9"
				stroke={f('#8a7a5c', 1)}
				stroke-width=".9"
			/>
			<path
				d="M-132 51.5h0M-107 55.5h0M-90 51.5h0"
				stroke={f('#019aaa', 1)}
				stroke-width="2.2"
				stroke-linecap="round"
			/>
		{/if}
		{#each regale as x, i (i)}
			<!-- Wandregal mit Büchern, Spielschachteln und Zeichnungen daneben -->
			<g transform="translate({x} 0)">
				<path d="M2 61h64l-4 5h-56z" fill="#3a2508" opacity=".16" />
				<path d="M4 45h4v13H4zM19 42h5v16h-5zM54 47h4v11h-4z" fill={f('#b8312f', 1)} />
				<path d="M8.5 42.5h4.5v15.5H8.5zM24.5 45h4v13h-4z" fill={f('#3f7f8c', 1)} />
				<path d="M13.5 44.5h5v13.5h-5zM58.5 45l4 .8-2.5 12.4-4-.8z" fill={f('#dca62a', 1)} />
				<path d="M32 51h19v7H32z" fill={f('#3b7a3f', 1)} />
				<path d="M34 45h15v6H34z" fill={f('#d9785f', 1)} />
				<path
					d="M35.5 48h12M34 54.5h15M5 48h2M20 46h3M9.5 46h2.5M14.5 48h3"
					stroke="#fff"
					stroke-width=".9"
					opacity=".65"
				/>
				<rect y="58" width="67" height="3.4" rx="1" fill={f('#a17d49', 1)} />
				<path d="M.5 58.7h66" stroke={f('#dcc08c', 1)} stroke-width=".8" />
				<path d="M9 61.4v5M58 61.4v5" stroke={f('#6b4f28', 1)} stroke-width="1.6" />
			</g>
		{/each}
		{#each zeichnungen as x, i (i)}
			<g transform="translate({x} {i % 2 ? 43 : 40}) rotate({i % 2 ? 3 : -3})">
				<rect x=".8" y="1.2" width="17" height="21" fill="#3a2508" opacity=".16" />
				<rect width="17" height="21" fill={f('#fffdf6', 1)} />
				{#if i % 2}
					<path d="M2 17q4-5 7 0t6-1v3H2z" fill={f('#7fae72', 1)} />
					<circle cx="12.5" cy="6" r="2.4" fill={f('#fdc638', 1)} />
					<path d="M4 14.5v-5l3-2.5 3 2.5v5z" fill={f('#d9785f', 1)} />
				{:else}
					<path
						d="M3 13a5.5 5.5 0 0 1 11 0"
						fill="none"
						stroke={f('#b8312f', 1)}
						stroke-width="1.4"
					/>
					<path
						d="M4.6 13a3.9 3.9 0 0 1 7.8 0"
						fill="none"
						stroke={f('#fdc638', 1)}
						stroke-width="1.4"
					/>
					<path
						d="M6.2 13a2.3 2.3 0 0 1 4.6 0"
						fill="none"
						stroke={f('#3f7f8c', 1)}
						stroke-width="1.4"
					/>
				{/if}
				<path d="M5.5-1.5h6v3h-6z" fill={f('#e9d9a6', 1)} opacity=".9" />
			</g>
		{/each}
		<!-- Topfpflanze am Boden -->
		<g transform="translate({pflanzeX} 112)">
			<ellipse cx="1" cy=".5" rx="13" ry="2" fill="#3a2508" opacity=".22" />
			<path
				d="M0-13C-3-24-12-28-15-24C-14-17-7-13 0-13C-2-30-5-37 0-42C6-36 3-25 0-13C4-25 13-29 16-24C14-17 7-13 0-13"
				fill={f('#4c8b57', 1)}
			/>
			<path
				d="M0-13Q-6-20-13-23M0-13V-38M0-13Q7-20 14-23"
				fill="none"
				stroke={f('#8fc07c', 1)}
				stroke-width=".8"
			/>
			<path d="M-8-14H8L6 0H-6z" fill={f('#c1694a', 1)} />
			<path d="M-9-15.5H9v4H-9z" fill={f('#d27f5f', 1)} />
			<path d="M3-11.5H7.6L6 0H3z" fill="#3a1408" opacity=".18" />
		</g>
		{#if breit}
			<!-- Garderobe mit Jacken und Rucksack -->
			<g transform="translate({garderobeX} 46)">
				<rect width="78" height="4" rx="1.5" fill={f('#a17d49', 1)} />
				<path
					d="M12 4v3M32 4v3M52 4v3M70 4v3"
					stroke={f('#5f4524', 1)}
					stroke-width="1.6"
					stroke-linecap="round"
				/>
				<path d="M12 7l-7 5-2 25q9 3 18 0l-2-25z" fill={f('#dca62a', 1)} />
				<path d="M12 8v29M5.5 27h5M13.5 27h5" stroke={f('#8a5a04', 1)} stroke-width=".8" />
				<path d="M32 7l-6 5-2 21q8 3 16 0l-2-21z" fill={f('#3f7f8c', 1)} />
				<path d="M32 8v26M27 14l-1 18M37 14l1 18" stroke={f('#1f4a54', 1)} stroke-width=".7" />
				<path d="M45 14q7-8 14 0l2 17q-9 4-18 0z" fill={f('#b8453a', 1)} />
				<path
					d="M44.5 17q7.5 6 15 0M47 25h10"
					fill="none"
					stroke={f('#6d1712', 1)}
					stroke-width="1"
				/>
				<path d="M70 7q-4 8-3 22 3 2 6 0 1-14-3-22z" fill={f('#7a5b9c', 1)} />
			</g>
		{/if}
		<path d="M{L} 14 Q{(L + R) / 2} 30 {R} 14" stroke={f('#8a6a3c', 1)} fill="none" />
		{#each { length: wimpelZahl }, i (i)}
			<path
				d="M{L + i * 28} {14 + (i % 2) * 2} l14 0 l-7 13z"
				fill={f(WIMPEL[(i + v(2, 4)) % 4], 1)}
			/>
			<path
				d="M{L + i * 28 + 7} {14 + (i % 2) * 2}h7l-7 13zM{L + i * 28} {14 +
					(i % 2) * 2}h14v1.6h-13z"
				fill="#2b1a0c"
				opacity=".14"
			/>
		{/each}
		{#if ding === 0}
			<g transform="translate({230 - v(4, 4) * 20} 98)">
				<ellipse cx="2" cy="11.5" rx="13" ry="2.4" fill="#3a2508" opacity=".28" />
				<circle r="11" fill={f('#b8312f', 1)} />
				<path d="M-11 0q11 5 22 0" fill="none" stroke={f('#fff', 1)} stroke-width="3" />
				<path
					d="M0 -11q-6 11 0 22M-8 -7.5q8 5 16 0"
					fill="none"
					stroke={f('#8c1f1c', 1)}
					stroke-width=".8"
				/>
				<path d="M8 -7.5A11 11 0 0 1 -5 9.8A13 13 0 0 0 8 -7.5z" fill="#2b0f0c" opacity=".22" />
				<path
					d="M-7 -5q2 -3.5 5 -4"
					fill="none"
					stroke="#fff"
					stroke-width="1.6"
					stroke-linecap="round"
					opacity=".7"
				/>
			</g>
		{:else if ding === 1}
			<rect
				x="200"
				y="74"
				width="54"
				height="34"
				rx="3"
				fill={f('#fff', 1)}
				stroke={f('#d9cdb1', 1)}
			/>
			<path
				d="M208 84 q10 -8 20 0 t18 0 M208 96 h30"
				stroke={f('#019aaa', 1)}
				stroke-width="2"
				fill="none"
			/>
			<path d="M201.5 107h51" stroke={f('#c9b98c', 1)} stroke-width="1.4" />
			<circle cx="246" cy="98" r="3.5" fill={f('#fdc638', 1)} />
			<!-- Buntstift am Blatt -->
			<g transform="translate(243 92) rotate(-38)">
				<path d="M0 -1.8h20v3.6h-20z" fill={f('#b8312f', 1)} />
				<path d="M0 -1.8h20v1.2h-20z" fill="#fff" opacity=".3" />
				<path d="M0 -1.8l-5 1.8 5 1.8z" fill={f('#ecd0a0', 1)} />
				<path d="M-3.4 -.6l-1.6 .6 1.6 .6z" fill={f('#8c1f1c', 1)} />
			</g>
		{:else if ding === 2}
			<!-- Tisch mit Spielkarten -->
			<rect x="190" y="84" width="74" height="6" rx="2" fill={f('#a17d49', 1)} />
			<rect x="196" y="90" width="4" height="16" fill={f('#8a6a3c', 1)} />
			<rect x="254" y="90" width="4" height="16" fill={f('#8a6a3c', 1)} />
			<rect
				x="206"
				y="70"
				width="14"
				height="20"
				rx="2"
				fill={f('#fff', 1)}
				stroke={f('#d9cdb1', 1)}
				transform="rotate(-12 213 80)"
			/>
			<rect
				x="222"
				y="69"
				width="14"
				height="20"
				rx="2"
				fill={f('#fff', 1)}
				stroke={f('#d9cdb1', 1)}
			/>
			<rect
				x="238"
				y="70"
				width="14"
				height="20"
				rx="2"
				fill={f('#fff', 1)}
				stroke={f('#d9cdb1', 1)}
				transform="rotate(12 245 80)"
			/>
			<circle cx="229" cy="79" r="3" fill={f('#b8312f', 1)} />
			<path
				d="M225 72.5h0M233 86h0M210 75h0M248 75h0"
				stroke={f('#b8312f', 1)}
				stroke-width="1.8"
				stroke-linecap="round"
			/>
			<path d="M192 85.5h70" stroke={f('#d2b27b', 1)} stroke-width=".9" />
			<ellipse cx="227" cy="107" rx="36" ry="2.2" fill="#3a2508" opacity=".2" />
		{:else}
			<!-- Sesselkreis -->
			<g fill={f('#a17d49', 1)}>
				{#each breit ? [120, 166, 226, 272, 318] : [180, 226] as x (x)}
					<rect {x} y="86" width="16" height="4" rx="2" />
					<rect x={x + 2} y="90" width="2" height="16" />
					<rect x={x + 12} y="90" width="2" height="16" />
					<!-- Lehne mit Sprossen, Querstrebe und Lichtkante -->
					<path
						d="M{x + 1.5} 86V69.5a2 2 0 0 1 2 -2h9a2 2 0 0 1 2 2V86M{x + 2} 74h12M{x + 2} 79h12M{x +
							3} 99h10"
						fill="none"
						stroke={f('#a17d49', 1)}
						stroke-width="1.7"
					/>
					<path d="M{x + 1} 86.7h14" stroke={f('#d2b27b', 1)} stroke-width=".9" />
					<ellipse cx={x + 8} cy="106.5" rx="10" ry="1.6" fill="#3a2508" opacity=".2" />
				{/each}
			</g>
		{/if}
	{:else if art === 'abends'}
		<rect
			x="-480"
			y={breit ? -40 : 0}
			width="1300"
			height={breit ? 170 : 110}
			fill="url(#himmel-{uid})"
		/>
		{#each sterne as s, i (i)}
			<circle cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity="0.8" />
		{/each}
		<circle cx={mondX} cy="30" r="21" fill="#f3e6b8" opacity=".1" />
		<path
			d="M{mondX + 1.5} 18.1A12 12 0 1 0 {mondX + 11.3} 34.2A11 11 0 0 1 {mondX + 1.5} 18.1z"
			fill="#f3e6b8"
		/>
		<path
			d="M{mondX - 7} 30h0M{mondX - 4} 36h0"
			stroke="#d9c88f"
			stroke-width="2.4"
			stroke-linecap="round"
		/>
		<path d={wolken} fill="#8fa3c8" opacity=".22" />
		<path d={kette(96, 12, 0)} fill="#2f5546" />
		{#each formen as b, i (i)}
			<path d={b.stamm} fill="#1c2f2a" />
			<path d={b.krone} fill="#21443a" />
			<path d={b.licht} fill="#35604f" />
		{/each}
		<path d={kette(114, 8, 80)} fill="#24443a" />
		<path d={kette(114, 8, 80)} fill="url(#hang-{uid})" />
		<path
			d={fein.halme}
			fill="none"
			stroke="#4f7d66"
			stroke-width=".8"
			stroke-linecap="round"
			opacity=".6"
		/>
		<!-- Schnur, an der die Laternen hängen -->
		<path
			d="M{L - 10} 82{laternen.map((l) => `L${l.x} ${l.y - 13}`).join('')}L{R + 10} 80"
			fill="none"
			stroke="#1b2540"
			stroke-width="1"
		/>
		{#each laternen as l, i (i)}
			<circle class="schein" cx={l.x} cy={l.y} r="11" fill="#ffd07a" opacity="0.25" />
			<rect x={l.x - 4} y={l.y - 5} width="8" height="10" rx="2" fill="#ffc861" />
			<line x1={l.x} y1={l.y - 5} x2={l.x} y2={l.y - 13} stroke="#2b3550" />
			<path
				d="M{l.x - 4} {l.y - 4.5}h8M{l.x - 4} {l.y + 4.5}h8M{l.x - 1.5} {l.y - 4}v8M{l.x +
					1.5} {l.y - 4}v8"
				stroke="#a86a1c"
				stroke-width=".8"
			/>
			<path d="M{l.x} {l.y + 3}q-1.8 -2.5 0 -5.5q1.8 3 0 5.5z" fill="#fff6d0" />
		{/each}
	{:else}
		<rect
			x="-480"
			y={breit ? -40 : 0}
			width="1300"
			height={breit ? 160 : 110}
			fill="url(#himmel-{uid})"
		/>
		{#if nacht}
			{#each sterne as s, i (i)}
				<circle cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity="0.75" />
			{/each}
		{/if}
		<circle
			cx={sonneX}
			cy="34"
			r="22"
			fill={nacht ? '#f3efe0' : '#f8dc8a'}
			opacity={nacht ? 0.12 : 0.3}
		/>
		<circle cx={sonneX} cy="34" r={nacht ? 10 : 14} fill={nacht ? '#f3efe0' : '#f8dc8a'} />
		{#if nacht}
			<path
				d="M{sonneX - 3} 31h0M{sonneX + 4} 36h0M{sonneX + 2} 29h0"
				stroke="#d6cfb6"
				stroke-width="2.6"
				stroke-linecap="round"
			/>
		{:else}
			<path d={wolken} fill="#fff" opacity=".9" />
			<path
				d="M{sonneX + 34} 26q2.5 -3 5 0q2.5 -3 5 0M{sonneX + 48} 32q2 -2.4 4 0q2 -2.4 4 0"
				fill="none"
				stroke="#6d8b96"
				stroke-width="1"
				stroke-linecap="round"
			/>
		{/if}
		<path d={fein.wald} fill={f('#9cc3ac')} />
		<path d={kette(82, 14, 0)} fill={f('#b9d6bf')} />
		<path d={kette(82, 14, 0)} fill="url(#hang-{uid})" />
		{#each formen as b, i (i)}
			<path d={b.stamm} fill={f('#6b5226')} />
			{#if b.laub}
				<path d={b.krone} fill={f('#5f9a6a')} />
				<path d={b.schatten} fill={f('#4a8257')} />
				<path d={b.licht} fill={f('#7db582')} />
			{:else}
				<path d={b.krone} fill={f('#3f6f63')} />
				<path d={b.licht} fill={f('#578a7a')} />
			{/if}
		{/each}
		<path d={kette(104, 9, 80)} fill={f('#8fbf98')} />
		<path d={kette(104, 9, 80)} fill="url(#hang-{uid})" />
		<path
			d={fein.halme}
			fill="none"
			stroke={f('#5f9a6a')}
			stroke-width=".9"
			stroke-linecap="round"
			opacity=".7"
		/>
		<path d={fein.blumen} stroke={f('#fffdf4')} stroke-width="2.6" stroke-linecap="round" />
		<path d={fein.blumen} stroke={f('#fdc638')} stroke-width="1" stroke-linecap="round" />
		{#if spiel.ort === 'beides'}
			<!-- Drinnen und draußen: das Jungscharheim ganz im Bild, die Tür steht offen (H-GRA-01). -->
			<g transform="translate({breit ? -18 : 0} 0)">
				<path d="M250 113 q-6 14 -26 24 t-34 60 h62 q-8 -40 10 -58 t8 -26z" fill={f('#e6d3a4')} />
				<rect x="276" y="38" width="9" height="20" fill={f('#a8765a')} />
				<rect x="274.5" y="36" width="12" height="4" rx="1" fill={f('#8f5f47')} />
				<path d="M212 70 h88 v44 h-88z" fill={f('#f6ecd6')} />
				<path d="M212 70 h88 v5 h-88z" fill={f('#dccba6')} />
				<path d="M204 73 L220 44 H292 L308 73z" fill={f('#b5573f')} />
				<path d={ZIEGEL} fill="none" stroke={f('#8d3f2d')} stroke-width=".8" />
				<path d="M221 45.2H291" stroke={f('#d98a6c')} stroke-width="1.4" stroke-linecap="round" />
				<path
					d="M276.5 42h8M280.5 40v2M278.5 42v2M282.5 42v2"
					stroke={f('#7d4f3a')}
					stroke-width=".6"
				/>
				<path d="M203 73 H309" stroke={f('#8d3f2d')} stroke-width="3" stroke-linecap="round" />
				<rect x="212" y="110" width="88" height="5" fill={f('#c9b48a')} />
				<!-- Putz und Steinsockel -->
				<path
					d="M240 79h4M271 80h3M240 105h3M272 104h3M294 79h3M215 80h3M296 105h2M216 106h3"
					stroke={f('#dccba6')}
					stroke-width=".9"
					stroke-linecap="round"
				/>
				<path
					d="M212 112.5h88M222 110v2.5M233 112.5v2.5M276 110v2.5M288 112.5v2.5M243 110v2.5"
					stroke={f('#a8946a')}
					stroke-width=".6"
				/>
				<!-- Tür mit Licht, Flügel nach außen offen -->
				<rect x="247" y="82" width="22" height="33" rx="2" fill={f('#8a6a3c')} />
				<rect x="249.5" y="84.5" width="17" height="30.5" fill={nacht ? '#ffd27a' : '#fff3cf'} />
				<path d="M247 83 l-9 3.5 v31 l9 -2.5z" fill={f('#3b7a3f')} />
				<path d="M241 86.5v29.5M244 85.5v31" stroke={f('#2a5a2f')} stroke-width=".7" />
				<circle cx="240.5" cy="102" r="1" fill={f('#fdc638')} />
				<rect x="244" y="114.5" width="28" height="3" rx="1" fill={f('#b9a98a')} />
				{#each [219, 278] as x (x)}
					<rect {x} y="83" width="15" height="15" rx="1.5" fill={f('#fffaf0')} />
					<rect x={x + 1.5} y="84.5" width="12" height="12" fill={nacht ? '#ffd27a' : '#bfdfe8'} />
					<path
						d="M{x + 7.5} 84.5 v12 M{x + 1.5} 90.5 h12"
						stroke={f('#fffaf0')}
						stroke-width="1.4"
					/>
					<path d="M{x + 2.5} 89l3.5 -4h1.5l-5 5.8z" fill="#fff" opacity=".45" />
					<!-- Blumenkisterl am Fenster -->
					<path
						d="M{x} 97.5q1.5 -2.6 3 0q1.5 -2.6 3 0q1.5 -2.6 3 0q1.5 -2.6 3 0q1.5 -2.6 3 0z"
						fill={f('#5f9a6a')}
					/>
					<path
						d="M{x + 2} 96.3h0M{x + 7.5} 95.9h0M{x + 13} 96.3h0"
						stroke={f('#d9473f')}
						stroke-width="2"
						stroke-linecap="round"
					/>
					<rect x={x - 1} y="98" width="17" height="2.5" rx="1" fill={f('#a17d49')} />
				{/each}
				<path d="M283 114 a7 6 0 0 1 13 -3 a6 5 0 0 1 9 4z" fill={f('#5f9a6a')} />
				<path
					d="M286 111q2 -2.5 4 0M292 109q2 -2 4 0M298 112q2 -2 4 0"
					fill="none"
					stroke={f('#8fc592')}
					stroke-width="1"
					stroke-linecap="round"
				/>
				<!-- Steine am Weg -->
				<path
					d="M246 122h0M240 130h0M228 136h0M232 146h0M214 152h0M205 168h0M222 164h0"
					stroke={f('#c2aa74')}
					stroke-width="2.4"
					stroke-linecap="round"
				/>
			</g>
		{:else if v(5, 2)}
			<g transform="translate(40 96)">
				<rect width="22" height="14" rx="2" fill={f('#a17d49')} />
				<rect width="22" height="4" fill={f('#fdc638')} />
				<path d="M7 4.5v9M14.5 4.5v9" stroke={f('#7d5e33')} stroke-width=".9" />
				<path d="M1 .8h20" stroke="#fff" stroke-width=".9" opacity=".5" />
				<ellipse cx="11" cy="14.5" rx="13" ry="1.8" fill="#1c3a28" opacity=".22" />
			</g>
		{:else}
			<path d="M60 112 l6 -14 l6 14" stroke={f('#8a6a3c')} stroke-width="2" fill="none" />
			<path d="M66 98 l10 3 l-10 3z" fill={f('#b8312f')} />
		{/if}
	{/if}
	<!-- Tageszeit-Ebene (Paket 2): leichter Farbton je nach Uhrzeit. -->
	<rect class="ton" x="-480" y="-100" width="1300" height="500" />
</svg>

<style>
	.spielbild {
		display: block;
		width: 100%;
		height: 100%;
	}
	.ton {
		fill: var(--szene-ton);
		opacity: var(--szene-anteil);
		mix-blend-mode: multiply;
	}
	/* Im Dunkeln malt das Bild seine Nacht selbst, kein Schleier darüber. */
	:global([data-modus='dunkel']) .ton {
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.schein {
			animation: flackern 2.4s ease-in-out infinite alternate;
		}
		.schein:nth-of-type(2n) {
			animation-delay: -1.1s;
		}
	}
	@keyframes flackern {
		to {
			opacity: 0.45;
		}
	}
</style>
