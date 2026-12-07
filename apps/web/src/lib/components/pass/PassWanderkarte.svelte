<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import type { PassAbzeichen } from '#lib/components/AbenteuerPass.svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import PassDeko from '#lib/components/pass/PassDeko.svelte';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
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
	 * Abenteuer-Pass als Wanderkarte (Entwurfsrunde 30.11., Variante A, Standard):
	 * Ein Feldweg beginnt am Tag des Beitritts und führt über die ganze Breite
	 * durch die Jahreszeiten bis heute. Die Abzeichen sind dort aufgenäht, wo
	 * sie vergeben wurden; Antippen öffnet eine Sprechblase mit Datum und
	 * Erinnerung. Ohne Zähler und ohne Rangliste (Brief §11.4).
	 *
	 * Wegweiser (User 30.11. abends): Jahr als Auswahl, darin die vier
	 * Jahreszeiten (Frühling bis Winter) als Knöpfe, am Handy als Auswahl, und
	 * eine Abzeichen-Suche nach Name oder Datum. Die Leiste bleibt beim
	 * Scrollen oben und zeigt, wo man gerade ist; so bleibt sie auch nach zehn
	 * Jahren kurz. Das Neueste steht oben, „Heute“ braucht es deshalb nicht.
	 *
	 * Lazy (User 30.11.): Landschaft wird nur um die sichtbare Stelle
	 * gezeichnet, auch nach Jahren mit tausenden Bäumchen bleibt die Seite flott.
	 */
	let {
		kind,
		kindId,
		seit,
		angaben,
		abzeichen
	}: {
		kind: string;
		kindId: string;
		/** Anfang des Wegs (JJJJ-MM-TT): der frühere Beitritt. */
		seit: string;
		/** Jungschar und Minis getrennt für den Satz im Kopf (User 6.12.). */
		angaben: SeitAngaben;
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
	const detailId = `pass-detail-${uid}`;
	const wessen = $derived(/[sßxz]$/i.test(kind) ? `${kind}’` : `${kind}s`);

	const heute = tagSchluessel(demoJetzt());
	// Die Karte rechnet in Bildschirm-Pixeln, gerundet, damit kleine Änderungen nicht neu zeichnen.
	let breitePx = $state(0);
	const breite = $derived(breitePx ? Math.round(breitePx / 20) * 20 : 0);
	const karte = $derived(breite ? wanderkarte(seit, heute, abzeichen, kindId, breite) : null);
	const nachId = $derived(new Map(abzeichen.map((a) => [a.id, a])));
	const prozentX = (x: number) => (karte ? `${(x / karte.breite) * 100}%` : '0');
	const prozentY = (y: number) => (karte ? `${(y / karte.hoehe) * 100}%` : '0');

	let gewaehltId = $state<string | null>(null);
	const gewaehlt = $derived(gewaehltId ? nachId.get(gewaehltId) : undefined);
	const gewaehltOrt = $derived(karte?.stationen.find((s) => s.id === gewaehltId));

	const datumLang = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const tag = (iso: string) => datumLang.format(new Date(iso + 'T12:00'));
	const neigung = [-8, 6, -3, 4];
	const neuAb = (() => {
		const d = demoJetzt();
		d.setDate(d.getDate() - 30);
		return tagSchluessel(d);
	})();
	const istNeu = (a: PassAbzeichen | undefined) => !!a && a.datum >= neuAb;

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
	 * durch die gerade gescrollt wird (sonst führt „Herbst“ kurz nach der
	 * Jahreswahl ins falsche Jahr).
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
	function jahrWaehlen(e: Event) {
		const jahr = Number((e.currentTarget as HTMLSelectElement).value);
		const erste = karte?.zeitmarken.find((z) => z.jahr === jahr);
		if (erste) springen(erste.y + 20);
	}
	/* Abzeichen-Suche: ein Eintrag je Abzeichen, nach Jahren gruppiert, neueste zuerst. */
	const datumSuche = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const sucheEintraege = $derived(
		[...abzeichen]
			.sort((x, y) => y.datum.localeCompare(x.datum))
			.map((a) => ({
				id: a.id,
				wert: `${a.titel.replaceAll('­', '')} · ${datumSuche.format(new Date(a.datum + 'T12:00'))}`,
				gruppe: a.datum.slice(0, 4)
			}))
	);
	let suchText = $state('');
	function abzeichenFinden(wert: string) {
		const id = sucheEintraege.find((e) => e.wert === wert)?.id;
		const ort = karte?.stationen.find((s) => s.id === id);
		if (!ort) return;
		gewaehltId = ort.id;
		springen(ort.y);
		suchText = '';
	}

	/*
	 * Nur in der Nähe der sichtbaren Stelle zeichnen (Abschnitte zu 800 px, zwei
	 * darüber und drei darunter). Die Abzeichen selbst bleiben immer da, damit
	 * Suche, Tastatur und Screenreader alle finden.
	 */
	const ABSCHNITT = 800;
	const abschnitt = $derived(Math.floor((sprungZiel ?? blickY) / ABSCHNITT));
	const imFenster = (y: number) =>
		y > (abschnitt - 2) * ABSCHNITT && y < (abschnitt + 3) * ABSCHNITT;
	const dekoSichtbar = $derived(karte ? karte.deko.filter((d) => imFenster(d.y)) : []);
	const fleckenSichtbar = $derived(karte ? karte.flecken.filter((f) => imFenster(f.y)) : []);
	const wegrandSichtbar = $derived(karte ? karte.wegrand.filter((w) => imFenster(w.y)) : []);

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
		<h2 id={titelId}>{wessen} Abenteuer-Pass</h2>
		<p>
			{seitSatz}.
			{#if abzeichen.length}Tippe auf ein Abzeichen und sieh, woran es erinnert.{:else}Das erste
				Abzeichen wartet schon auf das nächste Erlebnis.{/if}
		</p>
	</header>

	{#if karte && aktuell}
		<nav class="leiste hell-bleiben" aria-label="Wegweiser durch {wessen} Jahre">
			<label class="pille jahr">
				<span class="unsichtbar">Jahr</span>
				<select value={aktuell.jahr} onchange={jahrWaehlen}>
					{#each jahre as j (j)}<option value={j}>{j}</option>{/each}
				</select>
			</label>
			<!-- Am Handy: Jahreszeit als Auswahl, sonst wird die Leiste zu lang. -->
			<label class="pille jz-wahl nur-schmal">
				<span class="unsichtbar">Jahreszeit</span>
				<select
					value={aktuell.jahreszeit}
					onchange={(e) => {
						const ziel = marke(aktuell.jahr, e.currentTarget.value as Jahreszeit);
						if (ziel) springen(ziel.y + 20);
					}}
				>
					{#each JAHRESZEITEN as jz (jz)}
						<option value={jz} disabled={!marke(aktuell.jahr, jz)}>{JZ_NAME[jz]}</option>
					{/each}
				</select>
			</label>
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
		class="karte hell-bleiben"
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
				{#each fleckenSichtbar as f (f)}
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

				{#each dekoSichtbar as d (d)}
					<PassDeko {d} />
				{/each}

				{#each karte.monatssteine as m, i (i)}
					<g transform="translate({m.x.toFixed(1)} {m.y.toFixed(1)})" class="monatsstein">
						<ellipse cx="3" cy="1" rx={m.breit / 2} ry="3" fill="#173b2f" opacity="0.13" />
						<rect x="-1.6" y="-14" width="3.2" height="15" rx="1" fill="#6b5226" />
						<rect x={-m.breit / 2} y="-32" width={m.breit} height="20" rx="3" fill="#c99a5b" />
						<rect x={-m.breit / 2} y="-15" width={m.breit} height="3" rx="1.5" fill="#a8783d" />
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
				<strong>Hier ging’s los</strong>
				<span>{tag(seit)}</span>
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
							<button
								type="button"
								class={['aufnaeher', { gewaehlt: gewaehltId === a.id }]}
								aria-expanded={gewaehltId === a.id}
								aria-controls={detailId}
								onclick={() => (gewaehltId = gewaehltId === a.id ? null : a.id)}
							>
								<span class="bild" style:--neigung="{neigung[i % neigung.length]}deg" style:--i={i}>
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

			<div id={detailId} class="detail" aria-live="polite">
				{#if gewaehlt && gewaehltOrt}
					<div
						class={['blase', gewaehltOrt.x < karte.breite / 2 ? 'rechts' : 'links']}
						style:top={prozentY(gewaehltOrt.y)}
						style:--x={prozentX(gewaehltOrt.x)}
					>
						<strong>{gewaehlt.titel.replaceAll('­', '')}</strong>
						<span class="wann">{tag(gewaehlt.datum)}</span>
						<span class="satz">{gewaehlt.wofuer}</span>
					</div>
				{/if}
			</div>
		{/if}
	</div>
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
		background: rgb(255 255 255 / 0.86);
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
		.leiste > label.pille {
			flex: 1 1 0;
			min-width: 0;
		}
		.leiste > label.pille select {
			width: 100%;
			min-width: 0;
			padding-left: var(--abstand-2);
			padding-right: 24px;
			background-position: right 8px center;
			text-overflow: ellipsis;
		}
		.leiste > .finden {
			flex: 1.4 1 0;
			width: auto;
			min-width: 0;
			margin-left: 0;
		}
	}
	.pille,
	.pille select {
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
	label.pille {
		padding: 0;
	}
	.pille select {
		appearance: none;
		padding-right: 30px;
		background: var(--flaeche-zart)
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%230b4a50' stroke-width='2'/%3E%3C/svg%3E")
			no-repeat right 12px center;
	}
	.jz-wahl select {
		background-color: var(--akzent-hell);
		color: var(--text-stark);
	}
	.jahr select {
		background-color: var(--navigation);
		color: #fff;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23fff' stroke-width='2'/%3E%3C/svg%3E");
		font-size: 1rem;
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
	.pille:focus-visible,
	.pille select:focus-visible {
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
	.detail {
		position: absolute;
		inset: 0;
		pointer-events: none;
		z-index: 3;
		container-type: inline-size;
	}
	.blase {
		position: absolute;
		width: min(240px, calc(100% - 16px));
		left: clamp(8px, calc(var(--x) - 120px), calc(100% - min(240px, calc(100% - 16px)) - 8px));
		margin-top: 62px;
		box-sizing: border-box;
		display: grid;
		gap: 2px;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		box-shadow: 0 8px 24px rgb(11 74 80 / 0.2);
		pointer-events: auto;
		font-size: var(--text-klein);
	}
	@container (min-width: 520px) {
		.blase {
			width: 230px;
			margin-top: 0;
			translate: 0 -50%;
		}
		.blase.rechts {
			left: calc(var(--x) + 62px);
		}
		.blase.links {
			left: auto;
			right: calc(100% - var(--x) + 62px);
		}
		.blase::before {
			content: '';
			position: absolute;
			top: 50%;
			width: 12px;
			height: 12px;
			background: inherit;
			rotate: 45deg;
			translate: 0 -50%;
		}
		.blase.rechts::before {
			left: -5px;
		}
		.blase.links::before {
			right: -5px;
		}
	}
	.blase strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.15rem;
	}
	.wann {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	.satz {
		color: var(--text);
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
		.blase {
			animation: blase 0.2s ease-out;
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
	@keyframes blase {
		from {
			opacity: 0;
		}
	}
</style>
