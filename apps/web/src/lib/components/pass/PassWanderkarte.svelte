<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import type { PassAbzeichen } from '#lib/components/AbenteuerPass.svelte';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { ruhig } from '#lib/rueckmeldung.ts';
	import { monatJahr, wanderkarte, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Wanderkarte (Entwurfsrunde 30.11., Variante A, Standard):
	 * Der Weg beginnt am Tag des Beitritts und führt durch die Jahreszeiten bis
	 * heute. Jede Jahreszeit hat ihre eigene Landschaft (Schnee und Tannen,
	 * Blüten, Sommerwiese mit Zelt, buntes Laub); an den Grenzen mischen sie
	 * sich unregelmäßig. Die Abzeichen sind dort aufgenäht, wo sie vergeben
	 * wurden; Antippen öffnet eine Sprechblase mit Datum und Erinnerung. Ohne
	 * Zähler und ohne Rangliste (Brief §11.4).
	 */
	let {
		kind,
		kindId,
		seit,
		abzeichen
	}: { kind: string; kindId: string; seit: string; abzeichen: PassAbzeichen[] } = $props();

	const uid = $props.id();
	const titelId = `pass-${uid}`;
	const detailId = `pass-detail-${uid}`;
	const wessen = $derived(/[sßxz]$/i.test(kind) ? `${kind}’` : `${kind}s`);

	const heute = tagSchluessel(demoJetzt());
	const karte = $derived(wanderkarte(seit, heute, abzeichen, kindId));
	const nachId = $derived(new Map(abzeichen.map((a) => [a.id, a])));
	const prozentX = (x: number) => `${(x / karte.breite) * 100}%`;
	const prozentY = (y: number) => `${(y / karte.hoehe) * 100}%`;

	let gewaehltId = $state<string | null>(null);
	const gewaehlt = $derived(gewaehltId ? nachId.get(gewaehltId) : undefined);
	const gewaehltOrt = $derived(karte.stationen.find((s) => s.id === gewaehltId));
	// Kind wechselt: Sprechblase schließen.
	$effect(() => {
		void kindId;
		gewaehltId = null;
	});

	const datumLang = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const tag = (iso: string) => datumLang.format(new Date(iso + 'T12:00'));
	const neigung = [-8, 6, -3, 4];

	function springen(id: string) {
		document
			.getElementById(id)
			?.scrollIntoView({ behavior: ruhig() ? 'auto' : 'smooth', block: 'center' });
	}

	// „Neu“ wie im Pass-Heft (User 28.11.): Abzeichen der letzten 30 Tage.
	const neuAb = (() => {
		const d = demoJetzt();
		d.setDate(d.getDate() - 30);
		return tagSchluessel(d);
	})();
	const istNeu = (a: PassAbzeichen | undefined) => !!a && a.datum >= neuAb;

	const BODEN: Record<Jahreszeit, string> = {
		winter: '#e8eff2',
		fruehling: '#e2edcf',
		sommer: '#d3e6bb',
		herbst: '#efdfc0'
	};
	const LAUB = ['#d9822b', '#b8312f', '#e0b23a'];
	const BLUMEN = ['#f2a7c3', '#fdc638', '#ffffff'];
	const GRUEN = ['#5f9a6a', '#4f8a5d', '#77aa6c'];
</script>

<section class="wanderkarte" aria-labelledby={titelId}>
	<header class="kopf">
		<h2 id={titelId}>{wessen} Abenteuer-Pass</h2>
		<p>
			Dabei seit {monatJahr(seit)}.
			{#if abzeichen.length}Tippe auf ein Abzeichen und sieh, woran es erinnert.{:else}Das erste
				Abzeichen wartet schon auf das nächste Erlebnis.{/if}
		</p>
	</header>

	<div class="flaeche">
		<!-- Wegweiser: springt zu jeder Jahreszeit und zu heute (PC links, Handy als Leiste). -->
		<nav class="wegweiser" aria-label="Wegweiser durch {wessen} Jahr">
			<p class="wegweiser-titel">Wegweiser</p>
			<ul>
				{#each karte.zeitmarken as z, i (z.y)}
					<li>
						<button type="button" class={z.jahreszeit} onclick={() => springen(`zeit-${uid}-${i}`)}
							><span class="punkt" aria-hidden="true"></span>{z.titel}</button
						>
					</li>
				{/each}
				<li>
					<button type="button" class="heute" onclick={() => springen(`heute-${uid}`)}
						><span class="punkt" aria-hidden="true"></span>Heute</button
					>
				</li>
			</ul>
		</nav>
		<div class="karte" style:aspect-ratio="{karte.breite} / {karte.hoehe}">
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
				</defs>
				<rect width={karte.breite} height={karte.hoehe} fill="url(#boden-{uid})" />

				<!-- Der Weg: Rand, Sandbahn, Fußspuren. -->
				<path d={karte.weiter} class="weg-weiter" />
				<path d={karte.weg} class="weg-rand" />
				<path d={karte.weg} class="weg-sand" pathLength="1" />
				<path d={karte.weg} class="weg-spur" />

				{#each karte.deko as d, i (i)}
					<g transform="translate({d.x.toFixed(1)} {d.y.toFixed(1)}) scale({d.s.toFixed(2)})">
						{#if d.art === 'tanne-schnee'}
							<rect x="-2" y="-6" width="4" height="7" fill="#6b5226" />
							<path d="M0 -46 L15 -24 H8 L19 -6 H-19 L-8 -24 H-15Z" fill="#3f6f63" />
							<path
								d="M0 -46 L7 -35 Q0 -32 -7 -35Z M-8 -24 L8 -24 L11 -20 Q0 -17 -11 -20Z M-19 -6 L-16 -10 Q0 -6 16 -10 L19 -6Z"
								fill="#fff"
							/>
						{:else if d.art === 'schneefleck'}
							<ellipse rx="18" ry="5" fill="#fff" opacity="0.9" />
							<ellipse cx="12" cy="3" rx="8" ry="3" fill="#fff" opacity="0.75" />
						{:else if d.art === 'flocke'}
							<g
								transform="rotate({d.r})"
								stroke="#a9c3cf"
								stroke-width="1.3"
								stroke-linecap="round"
							>
								<path d="M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3" />
							</g>
						{:else if d.art === 'schneemann'}
							<ellipse cx="0" cy="1" rx="16" ry="3" fill="#fff" />
							<circle cy="-10" r="11" fill="#fff" stroke="#cbd8dd" />
							<circle cy="-27" r="8" fill="#fff" stroke="#cbd8dd" />
							<path d="M-7 -21 h14 v4 h-4 v7 h-4 v-7 h-6z" fill="#b8312f" />
							<path d="M0 -27 l7 2 l-7 1z" fill="#e58a2e" />
							<circle cx="-3" cy="-30" r="1.2" fill="#15282a" />
							<circle cx="3" cy="-30" r="1.2" fill="#15282a" />
						{:else if d.art === 'bluetenbaum'}
							<rect x="-2" y="-14" width="4" height="15" fill="#6b5226" />
							<circle cy="-24" r="15" fill="#f4bfd0" />
							<circle cx="-8" cy="-28" r="2" fill="#fff" />
							<circle cx="6" cy="-20" r="2" fill="#fff" />
							<circle cx="3" cy="-33" r="1.6" fill="#fff" />
						{:else if d.art === 'blumen'}
							{#each [-7, 0, 7] as dx, k (k)}
								<path d="M{dx} 0 v-{6 + k * 2}" stroke="#4f8a5d" stroke-width="1.2" />
								<circle cx={dx} cy={-6 - k * 2} r="2.6" fill={BLUMEN[(d.v + k) % 3]} />
								<circle cx={dx} cy={-6 - k * 2} r="0.9" fill="#e0a020" />
							{/each}
						{:else if d.art === 'tulpe'}
							<path d="M0 0 v-12" stroke="#4f8a5d" stroke-width="1.5" />
							<path d="M-2 -6 q-5 -2 -5 -7" stroke="#4f8a5d" stroke-width="1.5" fill="none" />
							<path d="M-4 -12 v-6 l2 2 l2 -3 l2 3 l2 -2 v6 q-4 3 -8 0z" fill={LAUB[d.v]} />
						{:else if d.art === 'laubbaum'}
							<rect x="-2" y="-14" width="4" height="15" fill="#6b5226" />
							<circle cy="-26" r="15" fill={GRUEN[d.v]} />
							<circle cx="-7" cy="-31" r="7" fill="#fff" opacity="0.12" />
						{:else if d.art === 'gras'}
							<path
								d="M-5 0 q1 -6 -2 -10 M0 0 q0 -7 2 -12 M5 0 q-1 -5 3 -8"
								stroke="#6f9f5f"
								stroke-width="1.4"
								fill="none"
								stroke-linecap="round"
							/>
						{:else if d.art === 'zelt'}
							<ellipse rx="24" ry="4" fill="#000" opacity="0.06" />
							<path d="M-22 0 L0 -28 L22 0Z" fill="#e8d6ad" stroke="#c9ad78" />
							<path d="M0 -28 L-6 0 H6Z" fill="#1b4e48" />
							<path d="M0 -28 v-10" stroke="#8a6a3c" stroke-width="1.5" />
							<path d="M0 -38 l9 3 l-9 3z" fill="#b8312f" />
						{:else if d.art === 'schmetterling'}
							<g transform="rotate({(d.r % 40) - 20})">
								<ellipse
									cx="-4"
									cy="-3"
									rx="4"
									ry="3"
									fill={BLUMEN[d.v] === '#ffffff' ? '#019aaa' : BLUMEN[d.v]}
								/>
								<ellipse
									cx="4"
									cy="-3"
									rx="4"
									ry="3"
									fill={BLUMEN[d.v] === '#ffffff' ? '#019aaa' : BLUMEN[d.v]}
								/>
								<path d="M0 -6 v6" stroke="#15282a" stroke-width="1" />
							</g>
						{:else if d.art === 'herbstbaum'}
							<rect x="-2" y="-14" width="4" height="15" fill="#6b5226" />
							<circle cy="-26" r="15" fill={LAUB[d.v]} />
							<circle cx="9" cy="-19" r="7" fill={LAUB[(d.v + 1) % 3]} />
						{:else if d.art === 'blatt'}
							<path transform="rotate({d.r})" d="M0 -5 q5 3 0 10 q-5 -7 0 -10z" fill={LAUB[d.v]} />
						{:else if d.art === 'pilz'}
							<rect x="-2" y="-6" width="4" height="6" rx="1" fill="#f6ecd8" />
							<path d="M-8 -5 q8 -12 16 0z" fill="#b8312f" />
							<circle cx="-2" cy="-8" r="1.2" fill="#fff" />
							<circle cx="3" cy="-7" r="1" fill="#fff" />
						{:else if d.art === 'kuerbis'}
							<ellipse cx="-4" cy="-6" rx="6" ry="6" fill="#d9822b" />
							<ellipse cx="4" cy="-6" rx="6" ry="6" fill="#d9822b" />
							<ellipse cy="-6" rx="5" ry="6.5" fill="#e8973a" />
							<path d="M0 -12 q1 -4 3 -5" stroke="#4f6b2f" stroke-width="1.6" fill="none" />
						{/if}
					</g>
				{/each}

				<!-- Start: Wegweiser mit Fahne. -->
				<g transform="translate({karte.start.x} {karte.start.y})">
					<ellipse cy="4" rx="22" ry="5" fill="#000" opacity="0.07" />
					<path d="M0 4 V-40" stroke="#8a6a3c" stroke-width="3" />
					<path d="M2 -40 h22 l-5 7 l5 7 h-22z" fill="#b8312f" />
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

			{#each karte.zeitmarken as z, i (z.y)}
				<p id="zeit-{uid}-{i}" class={['zeit', z.jahreszeit]} style:top={prozentY(z.y)}>
					{z.titel}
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
									<img src={asset(abzeichenBild(a.id))} alt="" width="76" height="76" />
									{#if istNeu(a)}
										<span
											class="glanz"
											aria-hidden="true"
											style:mask-image="url({asset(abzeichenBild(a.id))})"
										></span>
									{/if}
								</span>
								{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
								<span class="name"
									>{a.titel}{#if istNeu(a)}<span class="vorlesen">, neu</span>{/if}</span
								>
							</button>
						</li>
					{/if}
				{/each}
				<li
					id="heute-{uid}"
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
		</div>
	</div>
</section>

<style>
	.wanderkarte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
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
	/* Wegweiser und Karte: schmal untereinander, ab 760 px Containerbreite nebeneinander. */
	.wanderkarte {
		container-type: inline-size;
	}
	.flaeche {
		display: grid;
		/* minmax(0, …): sonst macht die Chip-Leiste die Spalte (und die Karte) breit. */
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	.wegweiser-titel {
		display: none;
		margin: 0 0 var(--abstand-2);
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h3);
	}
	.wegweiser ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		gap: var(--abstand-1);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.wegweiser button {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.wegweiser button:hover {
		background: var(--farbe-petrol-50);
	}
	.wegweiser button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.punkt {
		flex: none;
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
	.winter .punkt {
		background: #8fb3c4;
	}
	.fruehling .punkt {
		background: #e48fb0;
	}
	.sommer .punkt {
		background: #5f9a6a;
	}
	.herbst .punkt {
		background: #d9822b;
	}
	.heute .punkt {
		background: var(--farbe-gelb);
		box-shadow: 0 0 0 2px var(--navigation);
	}
	@container (min-width: 760px) {
		.flaeche {
			grid-template-columns: 220px minmax(0, 560px);
			gap: var(--abstand-5);
			align-items: start;
		}
		.wegweiser {
			position: sticky;
			/* Unter der Kopfleiste (56 px) stehen bleiben. */
			top: calc(56px + var(--abstand-4));
			padding: var(--abstand-4);
			border-radius: var(--radius-gross);
			background: var(--flaeche);
		}
		.wegweiser-titel {
			display: block;
		}
		.wegweiser ul {
			flex-direction: column;
			overflow: visible;
		}
		.wegweiser button {
			width: 100%;
			border-color: transparent;
			background: none;
		}
		.wegweiser button:hover {
			background: var(--farbe-petrol-50);
		}
	}
	.karte {
		position: relative;
		width: 100%;
		border-radius: var(--radius-gross);
		overflow: hidden;
		box-shadow:
			inset 0 0 0 1px rgb(21 40 42 / 0.06),
			0 8px 24px rgb(11 74 80 / 0.08);
		/* Sanfte Ränder oben und unten, wie eine Karte, die weitergeht. */
		mask-image: linear-gradient(
			to bottom,
			transparent,
			#000 18px,
			#000 calc(100% - 18px),
			transparent
		);
	}
	.landschaft {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.weg-weiter {
		fill: none;
		stroke: #d4bd8a;
		stroke-width: 6;
		stroke-dasharray: 2 12;
		stroke-linecap: round;
		opacity: 0.7;
	}
	.weg-rand {
		fill: none;
		stroke: #d4bd8a;
		stroke-width: 24;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.weg-sand {
		fill: none;
		stroke: #ecdcb6;
		stroke-width: 19;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.weg-spur {
		fill: none;
		stroke: #b48a4e;
		stroke-width: 2.2;
		stroke-dasharray: 3 9;
		stroke-linecap: round;
		opacity: 0.6;
	}
	.ton {
		fill: var(--szene-ton);
		opacity: var(--szene-anteil);
		mix-blend-mode: multiply;
		pointer-events: none;
	}

	/* Schilder: Jahreszeiten am Rand, Start beim Wegweiser. */
	.zeit,
	.start-schild {
		position: absolute;
		margin: 0;
		translate: 0 -50%;
		pointer-events: none;
	}
	.zeit {
		left: 10px;
		padding: 3px 12px 3px 10px;
		border-radius: var(--radius-pille);
		background: rgb(255 255 255 / 0.88);
		box-shadow: 0 1px 4px rgb(21 40 42 / 0.12);
		font-family: var(--schrift-anzeige);
		font-size: 15px;
		color: var(--text);
		border-left: 4px solid;
	}
	.zeit.winter {
		border-color: #8fb3c4;
	}
	.zeit.fruehling {
		border-color: #e48fb0;
	}
	.zeit.sommer {
		border-color: #5f9a6a;
	}
	.zeit.herbst {
		border-color: #d9822b;
	}
	.start-schild {
		display: grid;
		margin-left: 36px;
		translate: 0 -100%;
		padding: 4px 10px;
		border-radius: var(--radius-mittel);
		background: rgb(255 255 255 / 0.9);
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
		z-index: 1;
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
		width: 96px;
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
		padding: 1px 8px;
		border-radius: var(--radius-pille);
		background: rgb(255 255 255 / 0.9);
		box-shadow: 0 1px 3px rgb(21 40 42 / 0.12);
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.35;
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
		filter: drop-shadow(0 2px 3px rgb(21 40 42 / 0.25));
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
		right: 6px;
		padding: 1px 7px;
		border-radius: var(--radius-pille);
		background: var(--farbe-gelb);
		color: var(--farbe-tinte);
		font-size: 11px;
		font-weight: 700;
		line-height: 1.5;
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/*
	 * Sprechblase: schmal unter dem Abzeichen (an den Rändern begrenzt), ab
	 * 520 px Kartenbreite daneben, auf der Seite mit mehr Platz.
	 */
	.detail {
		position: absolute;
		inset: 0;
		pointer-events: none;
		z-index: 2;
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
			width: min(220px, 50%);
			margin-top: 0;
			translate: 0 -50%;
		}
		.blase.rechts {
			left: calc(var(--x) + 58px);
		}
		.blase.links {
			left: auto;
			right: calc(100% - var(--x) + 58px);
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
	@media (prefers-reduced-motion: no-preference) {
		.weg-sand {
			stroke-dasharray: 1;
			animation: weg-zeichnen 2.4s cubic-bezier(0.3, 0.1, 0.2, 1) both;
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
		to {
			stroke-dashoffset: 0;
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
		0%,
		100% {
			opacity: 1;
		}
		0% {
			background-position: 100% 0;
		}
		100% {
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
