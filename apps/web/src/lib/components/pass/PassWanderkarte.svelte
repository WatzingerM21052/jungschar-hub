<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import PassAbzeichenDialog from '#lib/components/pass/PassAbzeichenDialog.svelte';
	import PassDeko from '#lib/components/pass/PassDeko.svelte';
	import PassUmblaettern from '#lib/components/pass/PassUmblaettern.svelte';
	import PassWege from '#lib/components/pass/PassWege.svelte';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
	import {
		blattMit,
		filtern,
		istGefiltert,
		OHNE_FILTER,
		jahrText,
		neuAb,
		ohneTrenner,
		passBlaetter,
		tagLang,
		wessenVon,
		type PassAbzeichen,
		type PassFilter,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { monatJahr, wanderkarte, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Wanderkarte (Entwurfsrunde 30.11., Umbau 12.12.):
	 * Je Jungscharjahr eine Wegkarte vom Herbst bis zum Sommer, die Abzeichen
	 * sind dort aufgenäht, wo sie vergeben wurden. Viele Abzeichen im Jahr
	 * teilen sich auf mehrere Karten zu höchstens acht, so bleibt jede Karte
	 * kurz, auch nach 100 Jahren oder mit 100 000 Abzeichen (User 12.12.;
	 * vorher wuchs eine einzige Karte endlos und brach ab). Suche, Filter und
	 * Blättern wie bei Heft, Tuch und Album; Antippen öffnet denselben Dialog.
	 * Die Karte liegt auf der Landschaft der Startseite. Ohne Zähler (Brief §11.4).
	 */
	let {
		kind,
		angaben,
		seit,
		abzeichen
	}: {
		kind: PassKind;
		angaben: SeitAngaben;
		seit: string;
		abzeichen: PassAbzeichen[];
	} = $props();

	const PRO_BLATT = 8;
	const uid = $props.id();
	const titelId = `pass-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));

	const heute = tagSchluessel(demoJetzt());
	const neuSeit = neuAb(demoJetzt());
	const istNeu = (a: PassAbzeichen | undefined) => !!a && a.datum >= neuSeit;

	// Filter (Jahr, Jahreszeit, Monat) wirken vor der Aufteilung; gefiltert ohne freien Platz.
	let filter = $state<PassFilter>(OHNE_FILTER);
	const sichtbar = $derived(filtern(abzeichen, filter));
	const gefiltert = $derived(istGefiltert(filter) && sichtbar.length > 0);
	const blaetter = $derived(
		gefiltert
			? passBlaetter(sichtbar, PRO_BLATT, heute, { frei: false })
			: passBlaetter(abzeichen, PRO_BLATT, heute)
	);
	let gewuenscht = $state<number | null>(null);
	const index = $derived(Math.min(gewuenscht ?? blaetter.length - 1, blaetter.length - 1));
	const blatt = $derived(blaetter[index]);

	/*
	 * Zeitraum der Karte: ein ganzes Jungscharjahr (ab Beitritt, bis heute),
	 * bei geteilten Jahren vom ersten bis zum letzten Abzeichen der Karte.
	 */
	const kleiner = (a: string, b: string) => (a < b ? a : b);
	const groesser = (a: string, b: string) => (a > b ? a : b);
	const zeitraum = $derived.by(() => {
		const jahrAnfang = groesser(`${blatt.jahr}-09-01`, seit);
		const jahrEnde = kleiner(`${blatt.jahr + 1}-08-31`, heute);
		const erstes = blatt.abzeichen[0]?.datum;
		const letztes = blatt.abzeichen.at(-1)?.datum;
		const von = blatt.nr === 0 || !erstes ? kleiner(jahrAnfang, erstes ?? jahrAnfang) : erstes;
		const letzteKarte = blatt.nr === blatt.imJahr - 1;
		const bis = letzteKarte ? groesser(jahrEnde, letztes ?? jahrEnde) : (letztes ?? jahrEnde);
		return { von, bis: groesser(bis, von) };
	});

	// Die Karte rechnet in Bildschirm-Pixeln, gerundet, damit kleine Änderungen nicht neu zeichnen.
	let breitePx = $state(0);
	const breite = $derived(breitePx ? Math.round(breitePx / 20) * 20 : 0);
	const karte = $derived(
		breite
			? wanderkarte(
					zeitraum.von,
					zeitraum.bis,
					blatt.abzeichen,
					`${kind.vorname}-${blatt.jahr}-${blatt.nr}`,
					breite
				)
			: null
	);
	const nachId = $derived(new Map(blatt.abzeichen.map((a) => [a.id, a])));
	const prozentX = (x: number) => (karte ? `${(x / karte.breite) * 100}%` : '0');
	const prozentY = (y: number) => (karte ? `${(y / karte.hoehe) * 100}%` : '0');

	// Dialog: blättert durch alle Abzeichen in Karten-Reihenfolge.
	let gewaehltId = $state<string | null>(null);
	const reihe = $derived(blaetter.flatMap((b) => b.abzeichen));
	const gewaehltPos = $derived(reihe.findIndex((a) => a.id === gewaehltId));
	const gewaehlt = $derived(gewaehltPos >= 0 ? reihe[gewaehltPos] : undefined);

	function gehe(i: number) {
		const ziel = Math.max(0, Math.min(blaetter.length - 1, i));
		if (ziel !== index) gewuenscht = ziel;
	}
	function zeige(pos: number) {
		const a = reihe[pos];
		if (!a) return;
		gehe(blattMit(blaetter, a.id));
		gewaehltId = a.id;
	}
	function filterSetzen(f: PassFilter) {
		filter = f;
		gewuenscht = null;
		gewaehltId = null;
	}
	function finden(id: string) {
		if (gefiltert && !sichtbar.some((a) => a.id === id)) filter = OHNE_FILTER;
		const i = blattMit(blaetter, id);
		if (i < 0) return;
		gehe(i);
		gewaehltId = id;
	}

	const seitSatz = $derived(
		[
			angaben.jungschar && `Bei der Jungschar seit ${monatJahr(angaben.jungschar)}`,
			angaben.minis && `bei den Minis seit ${monatJahr(angaben.minis)}`,
			kind.gruppen
		]
			.filter(Boolean)
			.join(' · ')
			.replace(/^b/, 'B') || `Dabei seit ${monatJahr(seit)}`
	);
	const ersteKarte = $derived(index === 0 && !gefiltert);
	const neigung = [-8, 6, -3, 4];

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
	<div class="lager">
		<div class="brett">
			<div class="leiste">
				<PassWege
					{blaetter}
					{index}
					{abzeichen}
					{filter}
					{wessen}
					wort="Karte"
					ton="holz"
					onfilter={filterSetzen}
					ongehe={gehe}
					onfinden={finden}
				/>
			</div>

			<div class="papier hell-bleiben">
				<header class="kopf">
					<div>
						<h2 id={titelId}>{wessen} Wanderkarte</h2>
						<p>{seitSatz}</p>
					</div>
					<p class="jahr">
						<span class="schild">Jungscharjahr {jahrText(blatt.jahr)}</span>
						{#if blatt.imJahr > 1}<span class="kartennr"
								>Karte {blatt.nr + 1} von {blatt.imJahr}</span
							>{/if}
					</p>
				</header>
				<div
					class="karte hell-bleiben"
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
										<stop offset={b.anteil} stop-color={BODEN[b.jahreszeit]} />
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
										<stop offset={b.anteil} stop-color={WEG[b.jahreszeit]} />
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
									<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" />
									<feDisplacementMap
										in="SourceGraphic"
										scale="9"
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
							{#each karte.flecken as f (f)}
								<ellipse
									cx={f.x}
									cy={f.y}
									rx={f.rx}
									ry={f.ry}
									fill={f.hell ? '#ffffff' : '#2f5a3a'}
									opacity={f.hell ? 0.16 : 0.05}
								/>
							{/each}

							{#each karte.baeche as b, i (i)}
								<path d={b.d} class="ufer" />
								<path d={b.d} class="wasser" stroke={BACH[b.jahreszeit]} />
								<path d={b.d} class="wasser-glanz" />
							{/each}

							<path d={karte.weiter} class="weg-weiter" />
							<g filter="url(#rau-{uid})" mask="url(#zeichnen-{uid})">
								<path d={karte.weg} class="weg-rand" />
								<path d={karte.weg} class="weg-sand" stroke="url(#wegfarbe-{uid})" />
								<path d={karte.weg} class="weg-mitte" />
							</g>

							{#each karte.stationen as s (s.id)}
								{#if s.abzweig}
									<g filter="url(#rau-{uid})">
										<path d={s.abzweig} class="abzweig-rand" />
										<path d={s.abzweig} class="abzweig" stroke="url(#wegfarbe-{uid})" />
									</g>
								{/if}
							{/each}

							{#each karte.wegrand as w (w)}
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
										d="M{w.x.toFixed(1)} {w.y.toFixed(1)} l{(w.r / 8).toFixed(1)} -7 M{(
											w.x + 2
										).toFixed(1)} {w.y.toFixed(1)} l{(w.r / 6 + 1).toFixed(1)} -5"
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
										fill="#173b2f"
										opacity="0.12"
										transform="translate(3 3)"
									/>
									<rect x="-24" y="-13" width="48" height="26" rx="2" fill="#b48a52" />
									{#each [-18, -12, -6, 0, 6, 12, 18] as px (px)}
										<path d="M{px} -13 v26" stroke="#8f6a38" stroke-width="1.2" />
									{/each}
									<rect x="-26" y="-16" width="52" height="3.5" rx="1.5" fill="#6b5226" />
									<rect x="-26" y="12.5" width="52" height="3.5" rx="1.5" fill="#6b5226" />
									{#each [-24, 24] as px (px)}
										<rect x={px - 2} y="-18" width="4" height="7" rx="1" fill="#5a4320" />
										<rect x={px - 2} y="11" width="4" height="7" rx="1" fill="#5a4320" />
									{/each}
								</g>
							{/each}

							{#each karte.deko as d (d)}
								<PassDeko {d} />
							{/each}

							{#each karte.monatssteine as m, i (i)}
								<g transform="translate({m.x.toFixed(1)} {m.y.toFixed(1)})" class="monatsstein">
									<ellipse cx="3" cy="1" rx={m.breit / 2} ry="3" fill="#173b2f" opacity="0.13" />
									<rect x="-1.6" y="-14" width="3.2" height="15" rx="1" fill="#6b5226" />
									<rect
										x={-m.breit / 2}
										y="-32"
										width={m.breit}
										height="20"
										rx="3"
										fill="#c99a5b"
									/>
									<rect
										x={-m.breit / 2}
										y="-15"
										width={m.breit}
										height="3"
										rx="1.5"
										fill="#a8783d"
									/>
									<path
										d="M{-m.breit / 2 + 4} -26 h{m.breit * 0.35} M{m.breit / 2 - 4} -19 h{-m.breit *
											0.25}"
										stroke="#b38548"
										stroke-width="0.8"
									/>
									<circle cx={-m.breit / 2 + 3.5} cy="-28.5" r="1" fill="#6b5226" />
									<circle cx={m.breit / 2 - 3.5} cy="-28.5" r="1" fill="#6b5226" />
									<text y="-18" text-anchor="middle">{m.text}</text>
								</g>
							{/each}

							<!-- Start: Wegweiser mit Fahne. -->
							<g transform="translate({karte.start.x} {karte.start.y})">
								<ellipse cx="4" cy="3" rx="22" ry="5" fill="#173b2f" opacity="0.12" />
								<path d="M0 4 V-42" stroke="#8a6a3c" stroke-width="3" />
								<path d="M2 -42 h24 l-5 7 l5 7 h-24z" fill="#b8312f" />
							</g>
							<!-- Tageszeit-Ebene (Paket 2). -->
							<rect class="ton" width={karte.breite} height={karte.hoehe} />
						</svg>

						<p
							class="start-schild"
							style:left={prozentX(karte.start.x)}
							style:top={prozentY(karte.start.y)}
						>
							<strong>{ersteKarte ? 'Hier ging’s los' : 'Weiter ab'}</strong>
							<span>{tagLang(zeitraum.von)}</span>
						</p>

						{#each karte.zeitmarken as z (z.y)}
							<p class={['zeit', z.jahreszeit, z.seite]} style:top={prozentY(z.y)}>
								<span class="punkt" style:background={PUNKT[z.jahreszeit]} aria-hidden="true"
								></span>{z.titel}
							</p>
						{/each}

						<ol class="stationen">
							{#each karte.stationen as s, i (s.id)}
								{@const a = nachId.get(s.id)}
								{#if a}
									<li class="station" style:left={prozentX(s.x)} style:top={prozentY(s.y)}>
										<button type="button" class="aufnaeher" onclick={() => (gewaehltId = a.id)}>
											<span
												class="bild"
												style:--neigung="{neigung[i % neigung.length]}deg"
												style:--i={i}
											>
												<img
													src={asset(abzeichenBild(a.motiv ?? a.id))}
													alt=""
													width="76"
													height="76"
												/>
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
												>{ohneTrenner(a.titel)}{#if istNeu(a)}<span class="unsichtbar">, neu</span
													>{/if}</span
											>
										</button>
									</li>
								{/if}
							{/each}
							{#if blatt.frei}<li
									class="station frei"
									style:left={prozentX(karte.ende.x)}
									style:top={prozentY(karte.ende.y)}
								>
									<img src={asset(abzeichenBild('frei'))} alt="" width="76" height="76" />
									<span class="name">noch frei</span>
								</li>{/if}
						</ol>
					{/if}
				</div>
			</div>

			<div class="fuss">
				<PassUmblaettern
					{blaetter}
					{index}
					was="Durch die Karten blättern"
					ton="hell"
					wort="Karte"
					ongehe={gehe}
				/>
			</div>
		</div>
	</div>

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
		container: wanderkarte / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.lager {
		position: relative;
		flex: 1;
		display: flex;
		justify-content: center;
		align-items: flex-start;
		/* Unten bleibt der Lagerplatz der Landschaft frei, wie beim Heft. */
		padding: 4px clamp(8px, 2vw, 32px) 300px;
	}
	.brett {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(14px, 1.6vw, 20px);
		width: min(100%, 1200px);
	}
	.leiste {
		width: 100%;
	}
	/* Gefaltete Wanderkarte aus Papier: Faltkanten, Rand, Schatten. */
	.papier {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 1080px);
		padding: 22px 22px 18px;
		border-radius: 6px;
		background: #f8f1e1;
		box-shadow:
			0 30px 40px -24px rgb(0 0 0 / 0.55),
			0 3px 8px rgb(0 0 0 / 0.18),
			inset 0 0 0 1px rgb(138 106 60 / 0.25);
	}
	.papier::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background:
			linear-gradient(
				90deg,
				transparent calc(33.3% - 1px),
				rgb(0 0 0 / 0.06) 33.3%,
				rgb(255 255 255 / 0.35) calc(33.3% + 1px),
				transparent calc(33.3% + 8px)
			),
			linear-gradient(
				90deg,
				transparent calc(66.6% - 1px),
				rgb(0 0 0 / 0.06) 66.6%,
				rgb(255 255 255 / 0.35) calc(66.6% + 1px),
				transparent calc(66.6% + 8px)
			),
			linear-gradient(
				transparent calc(50% - 1px),
				rgb(0 0 0 / 0.05) 50%,
				transparent calc(50% + 6px)
			);
		pointer-events: none;
		z-index: 3;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 8px 20px;
		margin: 0 4px 14px;
		color: var(--tinte, #15282a);
	}
	.kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(26px, 3cqi, 36px);
		color: #0b4a50;
	}
	.kopf p {
		margin: 4px 0 0;
		color: #4e6567;
		font-size: 14px;
	}
	.kopf .jahr {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		margin: 0;
	}
	.schild {
		white-space: nowrap;
		padding: 4px 14px;
		border-radius: 4px;
		background: #c99a5b;
		color: #2f1f08;
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.05em;
		box-shadow: inset 0 -3px 0 #a8783d;
	}
	.kartennr {
		white-space: nowrap;
		font-size: 13px;
		font-weight: 700;
		color: #6e5226;
	}
	.fuss {
		box-sizing: border-box;
		width: min(100%, 560px);
		margin-top: 18px;
		padding: 4px 8px;
		border-radius: var(--radius-pille);
		background: rgb(255 250 238 / 0.82);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.6),
			0 8px 24px -12px rgb(0 0 0 / 0.35);
		backdrop-filter: blur(8px);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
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
			#000 18px,
			#000 calc(100% - 18px),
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
		stroke: rgb(110 90 50 / 0.2);
		stroke-width: 36;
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
		stroke: rgb(255 255 255 / 0.32);
		stroke-width: 7;
		stroke-dasharray: 46 16 24 12;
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

	/*
	 * Sprechblase: schmal unter dem Abzeichen (an den Rändern begrenzt), ab
	 * 520 px Kartenbreite daneben, auf der Seite mit mehr Platz.
	 */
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
	@container wanderkarte (max-width: 599px) {
		.papier {
			padding: 14px 8px 10px;
		}
		.lager {
			padding-bottom: 200px;
		}
	}
</style>
