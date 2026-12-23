<script lang="ts">
	import type { Spiel } from '#lib/demo/spiele.ts';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { nachtTon } from '#lib/landschaft/kit.ts';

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

	const WIMPEL = ['#b8312f', '#fdc638', '#019aaa', '#3b7a3f'];
	const WAENDE = ['#f1e7d2', '#e3eef0', '#f3e4dc', '#e8efe0'];
	const MOTIVE = ['ball', 'zeichnen', 'karten', 'sessel'] as const;
	const wand = $derived(WAENDE[v(6, 4)]);
	const fensterX = $derived(30 + v(1, 5) * 34);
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
</script>

<svg class="spielbild" viewBox={ansicht} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
	{#if art === 'drinnen'}
		<rect x="-480" y="-100" width="1300" height="500" fill={f(wand, 1)} />
		<rect x="-480" y="106" width="1300" height="300" fill={f('#d2b27b', 1)} />
		<path d="M-480 116h1300M-480 128h1300M-480 142h1300M-480 158h1300" stroke={f('#c19f68', 1)} />
		<rect x={fensterX} y="36" width="64" height="52" rx="4" fill={f('#fff', 1)} />
		<rect x={fensterX + 5} y="41" width="54" height="42" fill={nacht ? '#1f3152' : '#cfe6ee'} />
		<path d="M{fensterX + 5} 70 q14 -12 27 -2 t27 -4 V83 H{fensterX + 5}z" fill={f('#a9cfb1', 1)} />
		<path
			d="M{fensterX + 32} 41 v42 M{fensterX + 5} 62 h54"
			stroke={f('#fff', 1)}
			stroke-width="3"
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
			<rect x="-150" y="44" width="70" height="46" rx="3" fill={f('#c99d64', 1)} />
			<rect x="-142" y="50" width="20" height="16" fill={f('#fff', 1)} />
			<rect x="-116" y="54" width="18" height="22" fill={f('#fdc638', 1)} />
			<rect x="-94" y="50" width="8" height="8" fill={f('#b8312f', 1)} />
		{/if}
		<path d="M{L} 14 Q{(L + R) / 2} 30 {R} 14" stroke={f('#8a6a3c', 1)} fill="none" />
		{#each { length: wimpelZahl }, i (i)}
			<path
				d="M{L + i * 28} {14 + (i % 2) * 2} l14 0 l-7 13z"
				fill={f(WIMPEL[(i + v(2, 4)) % 4], 1)}
			/>
		{/each}
		{#if ding === 0}
			<circle cx={230 - v(4, 4) * 20} cy="98" r="11" fill={f('#b8312f', 1)} />
			<path d="M{219 - v(4, 4) * 20} 98 h22" stroke={f('#fff', 1)} stroke-width="3" />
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
		{:else}
			<!-- Sesselkreis -->
			<g fill={f('#a17d49', 1)}>
				{#each breit ? [120, 166, 226, 272, 318] : [180, 226] as x (x)}
					<rect {x} y="86" width="16" height="4" rx="2" />
					<rect x={x + 2} y="90" width="2" height="16" />
					<rect x={x + 12} y="90" width="2" height="16" />
				{/each}
			</g>
		{/if}
	{:else if art === 'abends'}
		<rect x="-480" y="-100" width="1300" height="500" fill="#2c3d63" />
		<rect x="-480" y="62" width="1300" height="40" fill="#556f99" opacity="0.55" />
		{#each sterne as s, i (i)}
			<circle cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity="0.8" />
		{/each}
		<circle cx={mondX} cy="30" r="12" fill="#f3e6b8" />
		<circle cx={mondX + 6} cy="26" r="11" fill="#2c3d63" />
		<path d={kette(96, 12, 0)} fill="#2f5546" />
		<path d={kette(114, 8, 80)} fill="#24443a" />
		{#each laternen as l, i (i)}
			<circle class="schein" cx={l.x} cy={l.y} r="11" fill="#ffd07a" opacity="0.25" />
			<rect x={l.x - 4} y={l.y - 5} width="8" height="10" rx="2" fill="#ffc861" />
			<line x1={l.x} y1={l.y - 5} x2={l.x} y2={l.y - 13} stroke="#2b3550" />
		{/each}
	{:else}
		<rect x="-480" y="-100" width="1300" height="500" fill={nacht ? '#17264a' : '#dcecf1'} />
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
		<path d={kette(82, 14, 0)} fill={f('#b9d6bf')} />
		{#each baeume as b, i (i)}
			{#if b.laub}
				<rect x={b.x - 2} y="86" width="4" height={b.r + 6} fill={f('#6b5226')} />
				<circle cx={b.x} cy={86 - b.r * 0.3} r={b.r} fill={f('#5f9a6a')} />
			{:else}
				<path d="M{b.x} 72l8 13h-3.5l6 8.5h-21l6 -8.5h-3.5z" fill={f('#3f6f63')} />
				<rect x={b.x - 1.2} y="93" width="2.4" height="4" fill={f('#6b5226')} />
			{/if}
		{/each}
		<path d={kette(104, 9, 80)} fill={f('#8fbf98')} />
		{#if spiel.ort === 'beides'}
			<!-- Drinnen und draußen: das Jungscharheim ganz im Bild, die Tür steht offen (H-GRA-01). -->
			<g transform="translate({breit ? -18 : 0} 0)">
				<path d="M250 113 q-6 14 -26 24 t-34 60 h62 q-8 -40 10 -58 t8 -26z" fill={f('#e6d3a4')} />
				<rect x="276" y="38" width="9" height="20" fill={f('#a8765a')} />
				<rect x="274.5" y="36" width="12" height="4" rx="1" fill={f('#8f5f47')} />
				<path d="M212 70 h88 v44 h-88z" fill={f('#f6ecd6')} />
				<path d="M212 70 h88 v5 h-88z" fill={f('#dccba6')} />
				<path d="M204 73 L220 44 H292 L308 73z" fill={f('#b5573f')} />
				<path d="M209.5 63 H302.5 M215 53 H297" stroke={f('#9c4733')} stroke-width="1.2" />
				<path d="M203 73 H309" stroke={f('#8d3f2d')} stroke-width="3" stroke-linecap="round" />
				<rect x="212" y="110" width="88" height="5" fill={f('#c9b48a')} />
				<!-- Tür mit Licht, Flügel nach außen offen -->
				<rect x="247" y="82" width="22" height="33" rx="2" fill={f('#8a6a3c')} />
				<rect x="249.5" y="84.5" width="17" height="30.5" fill={nacht ? '#ffd27a' : '#fff3cf'} />
				<path d="M247 83 l-9 3.5 v31 l9 -2.500z" fill={f('#3b7a3f')} />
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
					<rect x={x - 1} y="98" width="17" height="2.5" rx="1" fill={f('#a17d49')} />
				{/each}
				<path d="M283 114 a7 6 0 0 1 13 -3 a6 5 0 0 1 9 4z" fill={f('#5f9a6a')} />
			</g>
		{:else if v(5, 2)}
			<g transform="translate(40 96)">
				<rect width="22" height="14" rx="2" fill={f('#a17d49')} />
				<rect width="22" height="4" fill={f('#fdc638')} />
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
