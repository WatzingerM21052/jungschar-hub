<script lang="ts">
	import { tick } from 'svelte';
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import PassAbzeichenDialog from '#lib/components/pass/PassAbzeichenDialog.svelte';
	import PassDeko from '#lib/components/pass/PassDeko.svelte';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { nachtTon } from '#lib/landschaft/kit.ts';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
	import { neuAb, wessenVon, type PassAbzeichen, type PassKind } from '#lib/pass/blaetter.ts';
	import {
		JAHRESZEITEN,
		JZ_NAME,
		monatJahr,
		wanderkarte,
		zeitmarkeBei,
		type Jahreszeit
	} from '#lib/pass/wanderkarte.ts';
	import { ruhig } from '#lib/rueckmeldung.ts';

	/*
	 * Abenteuer-Pass als Wanderkarte (Entwurfsrunde 30.11., zurück 13.12.):
	 * Ein Feldweg beginnt am Tag des Beitritts und führt über die ganze Breite
	 * durch die Jahreszeiten bis heute, das Neueste steht oben. Die Abzeichen
	 * sind dort aufgenäht, wo sie vergeben wurden; Antippen öffnet denselben
	 * Dialog wie in den anderen Ansichten. Ohne Zähler (Brief §11.4).
	 *
	 * User 13.12.: wieder der lange, durchgehende Weg statt Karten zum
	 * Umblättern. Damit er nicht endlos wächst (so brach er vor dem 12.12.
	 * nach vielen Jahren ab), zeigt er zuerst die letzten zwei Jungscharjahre;
	 * „Ein Jahr mehr“ und „Alle Jahre“ (bei sehr vielen Jahren je zehn) holen
	 * den Rest. Landschaft wird nur um die sichtbare Stelle gezeichnet.
	 *
	 * Wegweiser: Jahr und Jahreszeit springen an die Stelle, die Suche findet
	 * jedes Abzeichen (auch ältere, die Karte wächst dann bis dorthin).
	 */
	let {
		kind,
		angaben,
		seit,
		abzeichen
	}: {
		kind: PassKind;
		angaben: SeitAngaben;
		/** Anfang des Wegs (JJJJ-MM-TT): der frühere Beitritt. */
		seit: string;
		abzeichen: PassAbzeichen[];
	} = $props();
	const seitSatz = $derived(
		[
			angaben.jungschar && `Bei der Jungschar seit ${monatJahr(angaben.jungschar)}`,
			angaben.minis && `bei den Minis seit ${monatJahr(angaben.minis)}`
		]
			.filter(Boolean)
			.join(', ')
			.replace(/^b/, 'B') || `Dabei seit ${monatJahr(seit)}`
	);

	const uid = $props.id();
	const titelId = `pass-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));

	const heute = tagSchluessel(demoJetzt());
	/*
	 * Der Weg reicht bis heute, oder bis zum neuesten Abzeichen, falls eines
	 * später liegt (die Testversion läuft in einer Datumsschleife): sonst
	 * stapeln sich diese am Wegende.
	 */
	const bis = $derived(abzeichen.reduce((m, a) => (a.datum > m ? a.datum : m), heute));

	/* Zeitfenster: Jungscharjahre beginnen im September. */
	const jungscharjahr = (iso: string) => {
		const [j, m] = iso.split('-').map(Number);
		return m >= 9 ? j : j - 1;
	};
	/*
	 * Ein Stück Weg: höchstens zwei Jungscharjahre und höchstens 40 Abzeichen,
	 * was zuerst erreicht ist (User 13.12.: mit 10 000 Abzeichen ruckelte es).
	 * „Mehr laden“ holt ein Stück dazu, „Alles laden“ den Rest, solange es
	 * überschaubar bleibt, sonst 300 auf einmal.
	 */
	const STUECK = 40;
	const VIEL = 300;
	let jahreZeigen = $state(2);
	let anzahl = $state(STUECK);
	const neueste = $derived([...abzeichen].sort((x, y) => y.datum.localeCompare(x.datum)));
	const ab = $derived.by(() => {
		const nachJahren = `${jungscharjahr(bis) - jahreZeigen + 1}-09-01`;
		const nachAnzahl =
			anzahl < neueste.length ? `${neueste[anzahl - 1].datum.slice(0, 7)}-01` : seit;
		return [seit, nachJahren, nachAnzahl].reduce((m, d) => (d > m ? d : m));
	});
	const alles = $derived(ab <= seit);
	const imFensterAbzeichen = $derived(alles ? neueste : neueste.filter((a) => a.datum >= ab));
	const rest = $derived(neueste.length - imFensterAbzeichen.length);
	function mehrLaden(viel: boolean) {
		if (viel && rest <= VIEL) {
			jahreZeigen = Infinity;
			anzahl = Infinity;
			return;
		}
		jahreZeigen += viel ? 10 : 1;
		anzahl += viel ? VIEL : STUECK;
	}

	// Die Karte rechnet in Bildschirm-Pixeln, gerundet, damit kleine Änderungen nicht neu zeichnen.
	let breitePx = $state(0);
	const breite = $derived(breitePx ? Math.round(breitePx / 20) * 20 : 0);
	const karte = $derived(
		breite ? wanderkarte(ab, bis, imFensterAbzeichen, kind.vorname + seit, breite) : null
	);
	const nachId = $derived(new Map(abzeichen.map((a) => [a.id, a])));
	const prozentX = (x: number) => (karte ? `${(x / karte.breite) * 100}%` : '0');
	const prozentY = (y: number) => (karte ? `${(y / karte.hoehe) * 100}%` : '0');

	/* Dialog wie in den anderen Ansichten. */
	// Wie in den anderen Ansichten: „Voriges“ ist das ältere, „Nächstes“ das neuere.
	const reihe = $derived([...imFensterAbzeichen].reverse());
	let gewaehltId = $state<string | null>(null);
	const gewaehltPos = $derived(reihe.findIndex((a) => a.id === gewaehltId));
	// Sehr alte Treffer der Suche liegen außerhalb des Wegs: dann nur der Dialog.
	const gewaehlt = $derived(
		gewaehltPos >= 0 ? reihe[gewaehltPos] : gewaehltId ? nachId.get(gewaehltId) : undefined
	);
	function zeige(pos: number) {
		const a = reihe[pos];
		if (!a) return;
		gewaehltId = a.id;
		const ort = karte?.stationen.find((s) => s.id === a.id);
		if (ort) springen(ort.y);
	}

	const datumLang = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const tag = (iso: string) => datumLang.format(new Date(iso + 'T12:00'));
	/* Dasselbe ohne Intl, für die Suchliste mit bis zu Tausenden Einträgen. */
	const MONATE =
		'Jänner Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ');
	const tagKurz = (iso: string) => {
		const [j, m, t] = iso.split('-').map(Number);
		return `${t}. ${MONATE[m - 1]} ${j}`;
	};
	const neigung = [-8, 6, -3, 4];
	const neuSeit = neuAb(demoJetzt());
	const istNeu = (a: PassAbzeichen | undefined) => !!a && a.datum >= neuSeit;

	/* Wo man gerade ist: Höhe auf der Karte bei 40 % der Fensterhöhe. */
	let kartenEl = $state<HTMLDivElement>();
	let blickY = $state(0);
	$effect(() => {
		const el = kartenEl;
		if (!el) return;
		let rahmen = 0;
		const messen = () => {
			rahmen = 0;
			const r = el.getBoundingClientRect();
			if (!r.height || !karte) return;
			blickY = ((innerHeight * 0.4 - r.top) / r.height) * karte.hoehe;
		};
		const planen = () => {
			if (!rahmen) rahmen = requestAnimationFrame(messen);
		};
		// Scrollt man selbst, gilt wieder die Stelle im Blick statt des Sprungziels.
		const selbst = () => (sprungZiel = null);
		messen();
		addEventListener('scroll', planen, { passive: true });
		addEventListener('resize', planen);
		for (const art of ['wheel', 'touchstart', 'keydown'] as const)
			addEventListener(art, selbst, { passive: true });
		return () => {
			removeEventListener('scroll', planen);
			removeEventListener('resize', planen);
			for (const art of ['wheel', 'touchstart', 'keydown'] as const)
				removeEventListener(art, selbst);
			cancelAnimationFrame(rahmen);
		};
	});
	/*
	 * Während eines Sprungs zeigt die Leiste schon das Ziel, nicht die Jahre,
	 * durch die gerade gescrollt wird.
	 */
	let sprungZiel = $state<number | null>(null);
	const aktuell = $derived(karte ? zeitmarkeBei(karte, sprungZiel ?? blickY) : undefined);
	const jahre = $derived([...new Set(karte?.zeitmarken.map((z) => z.jahr) ?? [])]);
	const marke = (jahr: number, jz: Jahreszeit) =>
		karte?.zeitmarken.find((z) => z.jahr === jahr && z.jahreszeit === jz);

	function springen(y: number) {
		if (!kartenEl || !karte) return;
		const r = kartenEl.getBoundingClientRect();
		const ziel = scrollY + r.top + (y / karte.hoehe) * r.height - innerHeight * 0.38;
		sprungZiel = y;
		scrollTo({ top: Math.max(0, ziel), behavior: ruhig() ? 'auto' : 'smooth' });
	}
	function jahrWaehlen(wert: string) {
		const erste = karte?.zeitmarken.find((z) => z.jahr === Number(wert));
		if (erste) springen(erste.y + 20);
	}
	/* Abzeichen-Suche: ein Eintrag je Abzeichen, nach Jahren gruppiert, neueste zuerst. */
	const sucheEintraege = $derived(
		neueste.map((a) => ({
			id: a.id,
			wert: `${a.titel.replaceAll('\u00ad', '')} · ${tagKurz(a.datum)}`,
			gruppe: a.datum.slice(0, 4)
		}))
	);
	let suchText = $state('');
	async function abzeichenFinden(wert: string) {
		const a = nachId.get(sucheEintraege.find((e) => e.wert === wert)?.id ?? '');
		suchText = '';
		if (!a) return;
		gewaehltId = a.id;
		// Älteres Abzeichen: der Weg wächst bis dorthin, wenn es nicht zu weit zurück liegt.
		if (!alles && a.datum < ab) {
			const pos = neueste.indexOf(a);
			if (pos - imFensterAbzeichen.length > VIEL) return;
			anzahl = Math.max(anzahl, pos + 1);
			jahreZeigen = Math.max(jahreZeigen, jungscharjahr(bis) - jungscharjahr(a.datum) + 1);
			await tick();
		}
		const ort = karte?.stationen.find((s) => s.id === a.id);
		if (ort) springen(ort.y);
	}

	/*
	 * Nur in der Nähe der sichtbaren Stelle zeichnen (Abschnitte zu 800 px, zwei
	 * darüber und drei darunter), auch die Abzeichen: So bleibt es bei Hunderten
	 * flüssig; die Suche findet trotzdem jedes.
	 */
	const ABSCHNITT = 800;
	const abschnitt = $derived(Math.floor((sprungZiel ?? blickY) / ABSCHNITT));
	const imFenster = (y: number) =>
		y > (abschnitt - 2) * ABSCHNITT && y < (abschnitt + 3) * ABSCHNITT;
	const dekoSichtbar = $derived(karte ? karte.deko.filter((d) => imFenster(d.y)) : []);
	const fleckenSichtbar = $derived(karte ? karte.flecken.filter((f) => imFenster(f.y)) : []);
	const wegrandSichtbar = $derived(karte ? karte.wegrand.filter((w) => imFenster(w.y)) : []);
	const stationenSichtbar = $derived(
		karte ? karte.stationen.map((s, i) => ({ s, i })).filter(({ s }) => imFenster(s.y)) : []
	);

	/* Nachts dieselbe Karte im Mondlicht (13.12., wie die Spielbilder). */
	const nf = (c: string) => (dunkel() && c.startsWith('#') ? nachtTon(c) : c);
	/* Boden und Weg ruhiger: helle Sandtöne würden nachts sonst olivgelb. */
	const nb = (c: string) => (dunkel() ? nachtTon(c, 0.4, 0.32, 0.4) : c);

	const BODEN: Record<Jahreszeit, string> = {
		winter: '#e6eef1',
		fruehling: '#dcebc6',
		sommer: '#cfe3b2',
		herbst: '#e8dbb4'
	};
	const WEG: Record<Jahreszeit, string> = {
		winter: '#f2f4f2',
		fruehling: '#e2cc9c',
		sommer: '#e6cf9a',
		herbst: '#d8bd88'
	};
	const BACH: Record<Jahreszeit, string> = {
		winter: '#d6e7ee',
		fruehling: '#8fc6d4',
		sommer: '#7fc0cf',
		herbst: '#86b2bb'
	};
	const PUNKT: Record<Jahreszeit, string> = {
		winter: '#8fb3c4',
		fruehling: '#e48fb0',
		sommer: '#5f9a6a',
		herbst: '#d9822b'
	};
</script>

<section class="wanderkarte" aria-labelledby={titelId}>
	<header class="kopf">
		<h2 id={titelId}>{wessen} Wanderkarte</h2>
		<p>
			{seitSatz}.
			{#if abzeichen.length}Tippe auf ein Abzeichen und erlebe es noch einmal.{:else}Das erste
				Abzeichen wartet schon auf das nächste Erlebnis.{/if}
		</p>
	</header>

	{#if karte && aktuell}
		<nav class="leiste" aria-label="Wegweiser durch {wessen} Jahre">
			<div class="jahr">
				<Klappwahl
					icon="calendar"
					aria-label="Jahr"
					wert={String(aktuell.jahr)}
					optionen={jahre.map((j) => ({ wert: String(j), text: String(j) }))}
					onwahl={jahrWaehlen}
				/>
			</div>
			<!-- Am Handy: Jahreszeit als Auswahl, sonst wird die Leiste zu lang. -->
			<div class="jz-wahl nur-schmal">
				<Klappwahl
					aria-label="Jahreszeit"
					wert={aktuell.jahreszeit}
					optionen={JAHRESZEITEN.filter((jz) => marke(aktuell.jahr, jz)).map((jz) => ({
						wert: jz,
						text: JZ_NAME[jz]
					}))}
					onwahl={(w) => {
						const ziel = marke(aktuell.jahr, w as Jahreszeit);
						if (ziel) springen(ziel.y + 20);
					}}
				/>
			</div>
			<div class="jahreszeiten nur-breit" role="group" aria-label="Jahreszeit {aktuell.jahr}">
				{#each JAHRESZEITEN as jz (jz)}
					{@const ziel = marke(aktuell.jahr, jz)}
					<button
						type="button"
						class="pille"
						disabled={!ziel}
						aria-pressed={ziel === aktuell}
						onclick={() => ziel && springen(ziel.y + 20)}
						><span class="punkt" style:background={PUNKT[jz]} aria-hidden="true"></span>{JZ_NAME[
							jz
						]}</button
					>
				{/each}
			</div>
			{#if abzeichen.length}
				<div class="finden">
					<Auswahlfeld
						typ="search"
						icon="search"
						bind:wert={suchText}
						vorschlaege={sucheEintraege}
						placeholder="Suchen"
						aria-label="Abzeichen suchen (Name oder Datum)"
						listeName="Abzeichen"
						listeMinBreite={360}
						onwahl={abzeichenFinden}
					/>
				</div>
			{/if}
		</nav>
	{/if}

	<div
		class="karte"
		bind:this={kartenEl}
		bind:clientWidth={breitePx}
		style:aspect-ratio={karte ? `${karte.breite} / ${karte.hoehe}` : '3 / 4'}
	>
		{#if karte}
			<svg viewBox="0 0 {karte.breite} {karte.hoehe}" aria-hidden="true" class="landschaft">
				<defs>
					<linearGradient
						id="boden-{uid}"
						gradientUnits="userSpaceOnUse"
						x1="0"
						y1="0"
						x2="0"
						y2={karte.hoehe}
					>
						{#each karte.boden as b, i (i)}
							<stop offset={b.anteil} stop-color={nb(BODEN[b.jahreszeit])} />
						{/each}
					</linearGradient>
					<linearGradient
						id="wegfarbe-{uid}"
						gradientUnits="userSpaceOnUse"
						x1="0"
						y1="0"
						x2="0"
						y2={karte.hoehe}
					>
						{#each karte.boden as b, i (i)}
							<stop
								offset={b.anteil}
								stop-color={dunkel()
									? nachtTon(WEG[b.jahreszeit], 0.56, 0.2, 0.3)
									: WEG[b.jahreszeit]}
							/>
						{/each}
					</linearGradient>
					<!-- Raue Wegränder: Rauschen verschiebt die Kanten ein wenig. -->
					<filter
						id="rau-{uid}"
						filterUnits="userSpaceOnUse"
						x="0"
						y="0"
						width={karte.breite}
						height={karte.hoehe}
					>
						<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" />
						<feDisplacementMap
							in="SourceGraphic"
							scale="5"
							xChannelSelector="R"
							yChannelSelector="G"
						/>
					</filter>
					<!-- Der Weg wird beim Öffnen gezeichnet (Maske), danach bleibt er. -->
					<mask id="zeichnen-{uid}" maskUnits="userSpaceOnUse">
						<path d={karte.weg} class="zeichnen" pathLength="1" />
					</mask>
				</defs>

				<rect width={karte.breite} height={karte.hoehe} fill="url(#boden-{uid})" />
				{#each fleckenSichtbar as f (f)}
					<ellipse
						cx={f.x}
						cy={f.y}
						rx={f.rx}
						ry={f.ry}
						fill={nf(f.hell ? '#ffffff' : '#2f5a3a')}
						opacity={f.hell ? 0.16 : 0.05}
					/>
				{/each}

				{#each karte.baeche as b, i (i)}
					<path d={b.d} class="ufer" />
					<path d={b.d} class="wasser" stroke={nf(BACH[b.jahreszeit])} />
					<path d={b.d} class="wasser-glanz" />
				{/each}

				<path d={karte.weiter} class="weg-weiter" />
				<g filter="url(#rau-{uid})" mask="url(#zeichnen-{uid})">
					<path d={karte.weg} class="weg-rand" />
					<path d={karte.weg} class="weg-sand" stroke="url(#wegfarbe-{uid})" />
					<path d={karte.weg} class="weg-mitte" />
				</g>

				{#each stationenSichtbar as { s } (s.id)}
					{#if s.abzweig}
						<g filter="url(#rau-{uid})">
							<path d={s.abzweig} class="abzweig-rand" />
							<path d={s.abzweig} class="abzweig" stroke="url(#wegfarbe-{uid})" />
						</g>
					{/if}
				{/each}

				{#each wegrandSichtbar as w (w)}
					{#if w.art === 'kiesel'}
						<ellipse
							cx={w.x.toFixed(1)}
							cy={w.y.toFixed(1)}
							rx="2.3"
							ry="1.6"
							transform="rotate({w.r.toFixed(0)} {w.x.toFixed(1)} {w.y.toFixed(1)})"
							class="kiesel"
						/>
					{:else}
						<path
							d="M{w.x.toFixed(1)} {w.y.toFixed(1)} l{(w.r / 8).toFixed(1)} -7 M{(w.x + 2).toFixed(
								1
							)} {w.y.toFixed(1)} l{(w.r / 6 + 1).toFixed(1)} -5"
							class="halm"
						/>
					{/if}
				{/each}

				{#each karte.baeche as b, i (i)}
					<!-- Holzbrücke, ausgerichtet am Weg. -->
					<g
						transform="translate({b.bruecke.x.toFixed(1)} {b.bruecke.y.toFixed(
							1
						)}) rotate({b.bruecke.winkel.toFixed(1)})"
					>
						<rect
							x="-24"
							y="-15"
							width="48"
							height="30"
							rx="2"
							fill={nf('#173b2f')}
							opacity="0.12"
							transform="translate(3 3)"
						/>
						<rect x="-24" y="-13" width="48" height="26" rx="2" fill={nf('#b48a52')} />
						{#each [-18, -12, -6, 0, 6, 12, 18] as px (px)}
							<path d="M{px} -13 v26" stroke={nf('#8f6a38')} stroke-width="1.2" />
						{/each}
						<rect x="-26" y="-16" width="52" height="3.5" rx="1.5" fill={nf('#6b5226')} />
						<rect x="-26" y="12.5" width="52" height="3.5" rx="1.5" fill={nf('#6b5226')} />
						{#each [-24, 24] as px (px)}
							<rect x={px - 2} y="-18" width="4" height="7" rx="1" fill={nf('#5a4320')} />
							<rect x={px - 2} y="11" width="4" height="7" rx="1" fill={nf('#5a4320')} />
						{/each}
					</g>
				{/each}

				{#each dekoSichtbar as d (d)}
					<PassDeko {d} />
				{/each}

				{#each karte.monatssteine as m, i (i)}
					<g transform="translate({m.x.toFixed(1)} {m.y.toFixed(1)})" class="monatsstein">
						<ellipse cx="3" cy="1" rx={m.breit / 2} ry="3" fill={nf('#173b2f')} opacity="0.13" />
						<rect x="-1.6" y="-14" width="3.2" height="15" rx="1" fill={nf('#6b5226')} />
						<rect
							x={-m.breit / 2}
							y="-32"
							width={m.breit}
							height="20"
							rx="3"
							fill={nf('#c99a5b')}
						/>
						<rect
							x={-m.breit / 2}
							y="-15"
							width={m.breit}
							height="3"
							rx="1.5"
							fill={nf('#a8783d')}
						/>
						<path
							d="M{-m.breit / 2 + 4} -26 h{m.breit * 0.35} M{m.breit / 2 - 4} -19 h{-m.breit *
								0.25}"
							stroke={nf('#b38548')}
							stroke-width="0.8"
						/>
						<circle cx={-m.breit / 2 + 3.5} cy="-28.5" r="1" fill={nf('#6b5226')} />
						<circle cx={m.breit / 2 - 3.5} cy="-28.5" r="1" fill={nf('#6b5226')} />
						<text y="-18" text-anchor="middle">{m.text}</text>
					</g>
				{/each}

				<!-- Start: Wegweiser mit Fahne. -->
				<g transform="translate({karte.start.x} {karte.start.y})">
					<ellipse cx="4" cy="3" rx="22" ry="5" fill={nf('#173b2f')} opacity="0.12" />
					<path d="M0 4 V-42" stroke={nf('#8a6a3c')} stroke-width="3" />
					<path d="M2 -42 h24 l-5 7 l5 7 h-24z" fill={nf('#b8312f')} />
				</g>
				<!-- Tageszeit-Ebene (Paket 2). -->
				<rect class="ton" width={karte.breite} height={karte.hoehe} />
			</svg>

			<p
				class="start-schild"
				style:left={prozentX(karte.start.x)}
				style:top={prozentY(karte.start.y)}
			>
				{#if alles}
					<strong>Hier ging’s los</strong>
					<span>{tag(seit)}</span>
				{:else}
					<strong>Weiter zurück</strong>
					<span>ab {tag(ab)}</span>
				{/if}
			</p>

			{#each karte.zeitmarken as z (z.y)}
				<p class={['zeit', z.jahreszeit, z.seite]} style:top={prozentY(z.y)}>
					<span class="punkt" style:background={PUNKT[z.jahreszeit]} aria-hidden="true"
					></span>{z.titel}
				</p>
			{/each}

			<ol class="stationen">
				{#each stationenSichtbar as { s, i } (s.id)}
					{@const a = nachId.get(s.id)}
					{#if a}
						<li class="station" style:left={prozentX(s.x)} style:top={prozentY(s.y)}>
							<button
								type="button"
								class={['aufnaeher', { gewaehlt: gewaehltId === a.id }]}
								aria-haspopup="dialog"
								onclick={() => (gewaehltId = a.id)}
							>
								<span
									class="bild"
									style:--neigung="{neigung[i % neigung.length]}deg"
									style:--i={Math.min(i, 8)}
								>
									<img src={asset(abzeichenBild(a.motiv ?? a.id))} alt="" width="76" height="76" />
									{#if istNeu(a)}
										<span
											class="glanz"
											aria-hidden="true"
											style:mask-image="url({asset(abzeichenBild(a.motiv ?? a.id))})"
										></span>
									{/if}
								</span>
								{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
								<span class="name"
									>{a.titel}{#if istNeu(a)}<span class="unsichtbar">, neu</span>{/if}</span
								>
							</button>
						</li>
					{/if}
				{/each}
				<li
					class="station frei"
					style:left={prozentX(karte.ende.x)}
					style:top={prozentY(karte.ende.y)}
				>
					<img src={asset(abzeichenBild('frei'))} alt="" width="76" height="76" />
					<span class="name">noch frei</span>
				</li>
			</ol>
		{/if}
	</div>
	{#if karte && !alles}
		<div class="mehr">
			<p>Weiter zurück geht der Weg bis {monatJahr(seit)}.</p>
			<div class="mehr-knoepfe">
				<button type="button" class="mehr-knopf" onclick={() => mehrLaden(false)}>Mehr laden</button
				>
				<button type="button" class="mehr-knopf haupt" onclick={() => mehrLaden(true)}
					>{rest > VIEL ? `${VIEL} weitere laden` : 'Alles laden'}</button
				>
			</div>
		</div>
	{/if}

	<PassAbzeichenDialog
		abzeichen={gewaehlt}
		neu={istNeu(gewaehlt)}
		onschliessen={() => (gewaehltId = null)}
		onvorher={gewaehltPos > 0 ? () => zeige(gewaehltPos - 1) : undefined}
		onnachher={gewaehltPos >= 0 && gewaehltPos < reihe.length - 1
			? () => zeige(gewaehltPos + 1)
			: undefined}
	/>
</section>

<style>
	.wanderkarte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	/*
	 * Die Karte reicht über die ganze Fläche (User 30.11.: „wirklich die GANZE
	 * Breite“); Kopf und Leiste bleiben in der gewohnten Inhaltsspalte.
	 */
	.kopf,
	.leiste {
		box-sizing: border-box;
		width: min(100% - 2 * var(--inhalt-rand, 16px), 1360px);
		margin-inline: auto;
	}
	/* Glaskarte wie die Leiste: auf Bäumen und Himmel bleibt der Text lesbar. */
	.kopf {
		margin-bottom: var(--abstand-2);
		padding: 12px 16px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--flaeche) 86%, transparent);
		backdrop-filter: blur(12px);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 6px 18px rgb(11 74 80 / 0.1);
	}
	.kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.kopf p {
		margin: var(--abstand-1) 0 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Wegweiser-Leiste: bleibt beim Scrollen unter der Kopfleiste stehen. */
	.leiste {
		position: sticky;
		top: calc(56px + var(--abstand-2));
		z-index: 5;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: 6px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--flaeche) 86%, transparent);
		backdrop-filter: blur(12px);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 6px 18px rgb(11 74 80 / 0.1);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.jahreszeiten {
		display: flex;
		gap: 4px;
	}
	.nur-schmal {
		display: none !important;
	}
	@media (max-width: 639px) {
		.nur-schmal {
			display: inline-flex !important;
		}
		.nur-breit {
			display: none !important;
		}
		/* Drei Auswahllisten teilen sich die Breite, nichts muss seitlich wischen. */
		.leiste {
			gap: 4px;
			overflow: visible;
		}
		.leiste > .jahr,
		.leiste > .jz-wahl {
			flex: 1 1 0;
			min-width: 0;
		}
		.leiste > .finden {
			flex: 1.4 1 0;
			width: auto;
			min-width: 0;
			margin-left: 0;
		}
	}
	.pille {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	/* Suche als Pille: das Auswahlfeld mit runden Ecken, rechts in der Leiste. */
	.finden {
		margin-left: auto;
		width: 360px;
		flex: none;
	}
	.finden :global(input) {
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		border-color: transparent;
	}
	button.pille:hover:not(:disabled) {
		background-color: var(--flaeche-zart);
	}
	button.pille[aria-pressed='true'] {
		background: var(--akzent-hell);
		color: var(--text-stark);
		box-shadow: inset 0 0 0 1.5px var(--akzent);
	}
	button.pille:disabled {
		opacity: 0.38;
		cursor: default;
	}
	.pille:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.punkt {
		flex: none;
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}

	.karte {
		position: relative;
		width: 100%;
		overflow: hidden;
		mask-image: linear-gradient(
			to bottom,
			transparent,
			#000 56px,
			#000 calc(100% - 56px),
			transparent
		);
	}
	/* Feine Papierstruktur über der ganzen Karte. */
	.karte::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.25 0 0 0 0 0.15 0 0 0 0.5 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");
		opacity: 0.22;
		mix-blend-mode: multiply;
	}
	.landschaft {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.ufer {
		fill: none;
		stroke: rgb(70 90 60 / 0.16);
		stroke-width: 26;
		stroke-linecap: round;
	}
	.wasser {
		fill: none;
		stroke-width: 15;
		stroke-linecap: round;
	}
	.wasser-glanz {
		fill: none;
		stroke: #fff;
		stroke-width: 2;
		stroke-dasharray: 14 26;
		opacity: 0.65;
	}
	.weg-weiter {
		fill: none;
		stroke: #c9b07a;
		stroke-width: 6;
		stroke-dasharray: 2 13;
		stroke-linecap: round;
		opacity: 0.6;
	}
	.weg-rand {
		fill: none;
		stroke: rgb(110 85 45 / 0.3);
		stroke-width: 34;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.weg-sand {
		fill: none;
		stroke-width: 23;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.weg-mitte {
		fill: none;
		stroke: rgb(255 255 255 / 0.22);
		stroke-width: 7;
		stroke-dasharray: 60 30 34 22;
		stroke-linecap: round;
	}
	.abzweig-rand {
		fill: none;
		stroke: rgb(110 90 50 / 0.18);
		stroke-width: 20;
		stroke-linecap: round;
	}
	.abzweig {
		fill: none;
		stroke-width: 11;
		stroke-linecap: round;
	}
	.zeichnen {
		fill: none;
		stroke: #fff;
		stroke-width: 60;
		stroke-linecap: round;
	}
	.kiesel {
		fill: #b2ab98;
	}
	.halm {
		fill: none;
		stroke: #7f9a5c;
		stroke-width: 1.2;
		stroke-linecap: round;
		opacity: 0.8;
	}
	.monatsstein text {
		font-family: var(--schrift-text);
		font-size: 11.5px;
		font-weight: 700;
		fill: #3a2610;
	}
	.ton {
		fill: var(--szene-ton);
		opacity: var(--szene-anteil);
		mix-blend-mode: multiply;
		pointer-events: none;
	}

	/* Schilder: Jahreszeiten am Rand (Seite ohne Weg), Start beim Wegweiser. */
	.zeit,
	.start-schild {
		position: absolute;
		z-index: 1;
		margin: 0;
		pointer-events: none;
	}
	.zeit {
		translate: 0 -50%;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 5px 14px 5px 10px;
		border-radius: 6px;
		background: #f8f1e1;
		box-shadow:
			0 0 0 1px rgb(138 106 60 / 0.25),
			0 3px 8px rgb(21 40 42 / 0.14);
		font-family: var(--schrift-anzeige);
		font-size: 16px;
		color: var(--text);
	}
	.zeit.links {
		left: 12px;
	}
	.zeit.rechts {
		right: 12px;
	}
	.start-schild {
		display: grid;
		margin-left: 36px;
		translate: 0 -100%;
		padding: 4px 10px;
		border-radius: var(--radius-mittel);
		background: rgb(255 255 255 / 0.92);
		box-shadow: 0 1px 4px rgb(21 40 42 / 0.12);
		font-size: var(--text-etikett);
		line-height: 1.3;
		white-space: nowrap;
	}
	.start-schild span {
		color: var(--text-leise);
	}

	.stationen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.station {
		position: absolute;
		translate: -50% -48px;
		z-index: 2;
	}
	.aufnaeher,
	.frei {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		text-align: center;
	}
	.aufnaeher {
		position: relative;
		width: 104px;
		min-height: 44px;
		padding: 2px;
		border: 2px solid transparent;
		border-radius: var(--radius-mittel);
		background: transparent;
		font: inherit;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.aufnaeher:hover {
		background: rgb(255 255 255 / 0.45);
	}
	.aufnaeher.gewaehlt {
		background: rgb(255 255 255 / 0.7);
		border-color: var(--akzent);
	}
	.aufnaeher:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.name {
		padding: 1px 9px;
		border-radius: var(--radius-pille);
		background: rgb(255 255 255 / 0.94);
		box-shadow: 0 1px 3px rgb(21 40 42 / 0.14);
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.4;
		color: var(--text);
		hyphens: manual;
	}
	.frei .name {
		font-weight: 500;
		color: var(--text-leise);
	}
	.frei img {
		border-radius: 50%;
		background: rgb(255 255 255 / 0.55);
	}
	img {
		display: block;
		width: 76px;
		height: 76px;
		filter: drop-shadow(0 3px 4px rgb(21 40 42 / 0.28));
	}
	.bild {
		position: relative;
		display: block;
		width: 76px;
		height: 76px;
		rotate: var(--neigung, 0deg);
	}
	.glanz {
		position: absolute;
		inset: 0;
		mask-size: 100% 100%;
		background: linear-gradient(
				105deg,
				transparent 43%,
				rgb(255 255 255 / 0.7) 50%,
				transparent 57%
			)
			no-repeat;
		background-size: 300% 100%;
		background-position: 100% 0;
		opacity: 0;
	}
	.neu-marke {
		position: absolute;
		top: 0;
		right: 8px;
		padding: 1px 7px;
		border-radius: var(--radius-pille);
		background: var(--farbe-gelb);
		color: var(--farbe-tinte);
		font-size: 11px;
		font-weight: 700;
		line-height: 1.5;
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
	}

	/* Bewegung: Weg wird gezeichnet, Aufnäher werden aufgenäht, Neues glänzt einmal. */
	.zeichnen {
		stroke-dasharray: 1;
		stroke-dashoffset: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.zeichnen {
			animation: weg-zeichnen 2.6s cubic-bezier(0.3, 0.1, 0.2, 1) both;
		}
		.bild {
			animation: aufnaehen 0.55s cubic-bezier(0.3, 1.45, 0.5, 1) calc(0.3s + var(--i) * 0.12s)
				backwards;
		}
		.glanz {
			animation: glanz 1.1s ease-in-out calc(1s + var(--i) * 0.12s) both;
		}
		.neu-marke {
			animation: marke 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) 1.1s backwards;
		}
	}
	@keyframes weg-zeichnen {
		from {
			stroke-dashoffset: 1;
		}
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.5;
			rotate: calc(var(--neigung, 0deg) - 30deg);
		}
	}
	@keyframes glanz {
		0% {
			opacity: 1;
			background-position: 100% 0;
		}
		100% {
			opacity: 1;
			background-position: 0% 0;
		}
	}
	@keyframes marke {
		from {
			opacity: 0;
			scale: 0.4;
		}
	}

	/* Mehr vom Weg (User 13.12.): ältere Jahre auf Wunsch. */
	.mehr {
		box-sizing: border-box;
		width: min(100% - 2 * var(--inhalt-rand, 16px), 1360px);
		margin: 0 auto var(--abstand-5);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2) var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-gross);
		background: color-mix(in srgb, var(--flaeche) 88%, transparent);
		backdrop-filter: blur(10px);
		box-shadow: 0 0 0 1px var(--farbe-linie);
		text-align: center;
	}
	.mehr p {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.mehr-knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		justify-content: center;
	}
	.mehr-knopf {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.mehr-knopf:hover {
		background: var(--flaeche-zart);
	}
	.mehr-knopf.haupt {
		border-color: transparent;
		background: var(--navigation);
		color: #fff;
	}
	.mehr-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.jahr,
	.jz-wahl {
		flex: none;
	}

	/*
	 * Nachtfassung (13.12.): Karte im Mondlicht (Farben über `nachtTon` im
	 * Markup), Schilder und Leiste dunkel mit heller Schrift.
	 */
	:global(:root[data-modus='dunkel']) .ufer {
		stroke: rgb(0 0 0 / 0.25);
	}
	:global(:root[data-modus='dunkel']) .wasser-glanz,
	:global(:root[data-modus='dunkel']) .weg-mitte {
		opacity: 0.35;
	}
	:global(:root[data-modus='dunkel']) .weg-weiter {
		stroke: #6b6046;
	}
	:global(:root[data-modus='dunkel']) .weg-rand,
	:global(:root[data-modus='dunkel']) .abzweig-rand {
		stroke: rgb(0 0 0 / 0.3);
	}
	:global(:root[data-modus='dunkel']) .kiesel {
		fill: #5d5a52;
	}
	:global(:root[data-modus='dunkel']) .halm {
		stroke: #4a5e3a;
	}
	:global(:root[data-modus='dunkel']) .monatsstein text {
		fill: #e9d9b8;
	}
	:global(:root[data-modus='dunkel']) .ton {
		opacity: 0;
	}
	:global(:root[data-modus='dunkel']) .zeit {
		background: #24373a;
		color: #e6eeed;
		box-shadow:
			0 0 0 1px rgb(255 255 255 / 0.1),
			0 3px 8px rgb(0 0 0 / 0.3);
	}
	:global(:root[data-modus='dunkel']) .name,
	:global(:root[data-modus='dunkel']) .start-schild {
		background: rgb(28 43 45 / 0.94);
		color: #e6eeed;
	}
	:global(:root[data-modus='dunkel']) .frei .name,
	:global(:root[data-modus='dunkel']) .start-schild span {
		color: #a8babb;
	}
	:global(:root[data-modus='dunkel']) .aufnaeher:hover {
		background: rgb(255 255 255 / 0.08);
	}
	:global(:root[data-modus='dunkel']) .aufnaeher.gewaehlt {
		background: rgb(255 255 255 / 0.14);
	}
	:global(:root[data-modus='dunkel']) .frei img {
		background: rgb(255 255 255 / 0.1);
	}
</style>
