<!--
	Tageshimmel der Minis-Seiten (P9f2c Teil B, Design „mehr Leben“): eine
	Landschaft mit Hügeln, Kirche, Weg und Bäumen, die immer gleich bleibt,
	davor ein Himmel nach der lokalen Tageszeit (Morgen, Vormittag,
	Nachmittag, Abend, Nacht). Alle Farben kommen aus `lib/tageszeit.ts`.

	Wie das Dorf der Leitung (`leitung/Kulisse.svelte`) fest am Fenster hinter
	dem Inhalt, rein dekorativ (`aria-hidden`), fängt keine Klicks, ohne
	Bewegung (darum auch nichts für `prefers-reduced-motion`). Solange der
	Himmel steht, treten Dorf und Lagerplatz der Fußzeile zurück.

	Lesbarkeit: Inhalt liegt auf Glas (`--glas`). Freier Text ohne eigene
	Fläche (Rücklink) bekommt hier eine Glas-Pille.

	`jetzt` lässt sich für Tests vorgeben; sonst zählt die Uhr und der Himmel
	wechselt höchstens einmal je Minute.
-->
<script lang="ts">
	import { HIMMEL, tageszeitJetzt } from '#lib/tageszeit.ts';

	let { jetzt }: { jetzt?: Date } = $props();

	let uhr = $state(new Date());
	$effect(() => {
		if (jetzt) return;
		const takt = setInterval(() => (uhr = new Date()), 60_000);
		return () => clearInterval(takt);
	});

	const zeit = $derived(tageszeitJetzt(jetzt ?? uhr));
	const h = $derived(HIMMEL[zeit]);
	const uid = $props.id();

	/* Stand von Sonne bzw. Mond je Tageszeit (Ausschnitt oben, 1440 × 400). */
	const STAND = {
		morgen: { x: 560, y: 270 },
		vormittag: { x: 860, y: 120 },
		nachmittag: { x: 900, y: 150 },
		abend: { x: 960, y: 300 },
		nacht: { x: 880, y: 110 }
	} as const;
	const stand = $derived(STAND[zeit]);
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
		[1260, 240, 1.1]
	];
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
				<stop offset="0" stop-color={h.land.gestirn} stop-opacity="0.9" />
				<stop offset="0.5" stop-color={h.land.gestirn} stop-opacity="0.45" />
				<stop offset="1" stop-color={h.land.gestirn} stop-opacity="0" />
			</radialGradient>
		</defs>
		{#if h.nacht}
			<g fill="#ffffff" opacity="0.85">
				{#each STERNE as [x, y, r] (`${x}-${y}`)}<circle cx={x} cy={y} {r} />{/each}
			</g>
			<circle cx={stand.x} cy={stand.y} r="60" fill="url(#schein-{uid})" opacity="0.4" />
			<!-- Sichel: eine Maske schneidet den Mond an. -->
			<mask id="sichel-{uid}">
				<rect width="1440" height="400" fill="#ffffff" />
				<circle cx={stand.x + 11} cy={stand.y - 7} r="21" fill="#000000" />
			</mask>
			<circle cx={stand.x} cy={stand.y} r="24" fill={h.land.gestirn} mask="url(#sichel-{uid})" />
		{:else}
			<circle cx={stand.x} cy={stand.y} r="150" fill="url(#schein-{uid})" />
			<circle cx={stand.x} cy={stand.y} r="30" fill={h.land.gestirn} />
		{/if}
		{#if h.wolken}
			<g fill={h.land.wolke} opacity="0.85">
				<ellipse cx="300" cy="120" rx="96" ry="17" />
				<ellipse cx="370" cy="106" rx="52" ry="15" />
				<ellipse cx="690" cy="180" rx="110" ry="18" />
				<ellipse cx="760" cy="166" rx="58" ry="16" />
				<ellipse cx="1180" cy="90" rx="84" ry="15" />
			</g>
		{/if}
		{#if zeit === 'vormittag'}
			<g class="voegel">
				<path d="M560 110q7-7 14 0q7-7 14 0M610 132q6-6 12 0q6-6 12 0" />
			</g>
		{/if}
	</svg>

	<svg class="land" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice">
		<!-- ferner Hügel mit Tannen und Kirche -->
		<path fill={h.land.fern} d="M0 200C220 140 430 180 640 150S1090 90 1440 130V560H0Z" />
		<path
			fill={h.land.tanne}
			d="m90 205 18-52 18 52zM126 210l15-42 15 42zM1250 140l16-46 16 46zM1284 144l13-36 13 36z"
		/>
		<g fill={h.land.kirche}>
			<path d="M800 168v-60h52v60z" />
			<path d="m795 111 31-38 31 38z" />
			<path d="M820 76V46h12v30z" />
		</g>
		<path class="kreuz" stroke={h.land.kirche} d="M826 46V24M818 32h16" />
		<path fill={h.land.fenster} d="M818 168v-26a8 8 0 0 1 16 0v26z" />
		<path fill={h.land.fenster} d="M806 126h8v10h-8zM838 126h8v10h-8z" />

		<!-- mittlerer Hügel mit Weg zur Kirche -->
		<path fill={h.land.mitte} d="M0 320C300 250 540 310 820 270s420-70 620-35V560H0Z" />
		<path class="weg" stroke={h.land.weg} d="M600 560C660 450 760 330 826 176" />
		<path
			fill={h.land.tanne}
			d="m400 300 16-44 16 44zM432 304l12-34 12 34zM1110 262l14-40 14 40z"
		/>

		<!-- naher Hügel mit Bäumen -->
		<path fill={h.land.nah} d="M0 450C320 400 640 450 940 425s360-45 500-20V560H0Z" />
		<g fill={h.land.baum}>
			<circle cx="250" cy="420" r="28" />
			<path d="M246 432h8v26h-8z" />
			<circle cx="1190" cy="398" r="24" />
			<path d="M1186 408h8v22h-8z" />
			<circle cx="1000" cy="420" r="18" />
			<path d="M997 428h6v16h-6z" />
		</g>
	</svg>
</div>

<style>
	.tageshimmel {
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
	.land {
		bottom: 0;
		height: 58%;
	}
	.kreuz {
		fill: none;
		stroke-width: 4;
		stroke-linecap: round;
	}
	.weg {
		fill: none;
		stroke-width: 22;
		stroke-linecap: round;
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
