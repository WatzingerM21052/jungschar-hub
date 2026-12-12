<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import PassWege from '#lib/components/pass/PassWege.svelte';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
	import {
		blattMit,
		erstesBlatt,
		jahrText,
		neigung,
		neuAb,
		ohneTrenner,
		passBlaetter,
		passJahre,
		stempelDatum,
		tagLang,
		wessenVon,
		type PassAbzeichen,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { monatJahr } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als aufgeklapptes Heft (Pass-Rework 12.12., Entwurf A,
	 * Standard): links der Steckbrief, rechts ein Blatt mit sechs Aufnähern
	 * samt Datumsstempel. Je Jungscharjahr eigene Blätter, geöffnet beim
	 * neuesten. Das Heft liegt abends unter der Lampe auf dem Tisch (Abendlicht
	 * aus Entwurf B). Am Handy steht der Steckbrief über dem Blatt.
	 *
	 * Jede Größe passt: gezeichnet wird nur ein Blatt; Pfeile, Lesezeichen je
	 * Jahr und ab vier Blättern der Wegweiser (Jahr, Blatt, Suche) führen
	 * überall hin. Ohne Zähler und ohne Rangliste (Brief §11.4).
	 */
	let {
		kind,
		angaben,
		seit,
		abzeichen
	}: {
		kind: PassKind;
		angaben: SeitAngaben;
		/** Rückfall für „Dabei seit“, wenn nichts eingetragen ist. */
		seit: string;
		abzeichen: PassAbzeichen[];
	} = $props();

	const PRO_BLATT = 6;
	const uid = $props.id();
	const titelId = `heft-${uid}`;
	const detailId = `heft-detail-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));

	const heute = tagSchluessel(demoJetzt());
	const neuSeit = neuAb(demoJetzt());
	const istNeu = (a: PassAbzeichen) => a.datum >= neuSeit;

	const blaetter = $derived(passBlaetter(abzeichen, PRO_BLATT, heute));
	const jahre = $derived(passJahre(blaetter));
	// Geöffnet beim neuesten Blatt; gewählt bleibt gewählt, solange es das Blatt gibt.
	let gewuenscht = $state<number | null>(null);
	const index = $derived(Math.min(gewuenscht ?? blaetter.length - 1, blaetter.length - 1));
	const blatt = $derived(blaetter[index]);
	let richtung = $state(1);

	let gewaehltId = $state<string | null>(null);
	const gewaehlt = $derived(blatt.abzeichen.find((a) => a.id === gewaehltId));

	function gehe(i: number) {
		const ziel = Math.max(0, Math.min(blaetter.length - 1, i));
		if (ziel === index) return;
		richtung = ziel > index ? 1 : -1;
		gewuenscht = ziel;
		gewaehltId = null;
	}
	function finden(id: string) {
		const i = blattMit(blaetter, id);
		if (i < 0) return;
		gehe(i);
		gewaehltId = id;
	}

	/* Steckbrief: erstes und letztes Erlebnis (echte Daten, kein Zähler). */
	const sortiert = $derived([...abzeichen].sort((a, b) => a.datum.localeCompare(b.datum)));
	const erstes = $derived(sortiert[0]);
	const letztes = $derived(sortiert.length > 1 ? sortiert.at(-1) : undefined);
	const seitZeilen = $derived(
		[
			angaben.jungschar && { was: 'Jungschar seit', wert: monatJahr(angaben.jungschar) },
			angaben.minis && { was: 'Minis seit', wert: monatJahr(angaben.minis) }
		].filter((z): z is { was: string; wert: string } => !!z)
	);

	const nachbar = (i: number) => {
		const b = blaetter[i];
		if (!b) return '';
		return b.jahr !== blatt.jahr ? jahrText(b.jahr) : `Blatt ${b.nr + 1}`;
	};
	// Lesezeichen je Jahr am Heftrand (bis acht Jahre, sonst reicht der Wegweiser).
	// Satte Bandfarben, weiße Schrift hält überall 4,5:1.
	const LESEZEICHEN = ['#a93226', '#8a5a00', '#23663f', '#2f4f8f', '#7b3b96', '#9c4100'];
</script>

<section class="heft" aria-labelledby={titelId}>
	<PassWege {blaetter} {index} {abzeichen} {wessen} ongehe={gehe} onfinden={finden} />

	<div class="tisch">
		<!-- Bleistift auf dem Tisch, nur Stimmung. -->
		<svg class="stift" viewBox="0 0 220 24" aria-hidden="true">
			<path d="M8 12 L30 4 H196 V20 H30 Z" fill="#e8b23a" />
			<path d="M30 4 H196 V9 H30 Z" fill="#f3c95a" />
			<path d="M8 12 L30 4 V20 Z" fill="#f1d7a8" />
			<path d="M8 12 L15 9.4 V14.6 Z" fill="#3b3b3b" />
			<rect x="196" y="4" width="16" height="16" rx="2" fill="#b9b9b9" />
			<rect x="212" y="4" width="8" height="16" rx="3" fill="#e58e9a" />
		</svg>

		<div class="buch">
			<!-- Linke Seite: Steckbrief -->
			<div class="seite links hell-bleiben">
				<p class="marke">Jungschar Hofkirchen · Abenteuer-Pass</p>
				<h2 id={titelId}>{wessen} Abenteuer-Pass</h2>

				<div class="ausweis">
					<div class="foto" style:--kind={kind.farbe} aria-hidden="true">
						<span class="klebeband"></span>
						<span class="initiale">{kind.vorname[0]}</span>
					</div>
					<div class="angaben">
						<p class="name">{kind.vorname}</p>
						<dl>
							{#each seitZeilen as z (z.was)}
								<dt>{z.was}</dt>
								<dd>{z.wert}</dd>
							{:else}
								<dt>Dabei seit</dt>
								<dd>{monatJahr(seit)}</dd>
							{/each}
							{#if kind.gruppen}
								<dt>Gruppe</dt>
								<dd>{kind.gruppen}</dd>
							{/if}
							<dt>Pfarre</dt>
							<dd>Hofkirchen a. d. Trattnach</dd>
						</dl>
					</div>
				</div>

				{#if erstes}
					<ul class="erinnerungen" aria-label="Erinnerungen">
						{#each [letztes && { a: letztes, was: 'Zuletzt erlebt' }, { a: erstes, was: 'Das erste Abenteuer' }].filter((x) => !!x) as e (e.was)}
							<li>
								<button type="button" onclick={() => finden(e.a.id)}>
									<img
										src={asset(abzeichenBild(e.a.motiv ?? e.a.id))}
										alt=""
										width="44"
										height="44"
									/>
									<span>
										<span class="was">{e.was}</span>
										<strong>{ohneTrenner(e.a.titel)}</strong>
										<span class="wann">{tagLang(e.a.datum)}</span>
									</span>
								</button>
							</li>
						{/each}
					</ul>
				{/if}

				<p class="satz">
					In diesem Heft steht, was {kind.vorname} bei der Jungschar erlebt hat. Jedes Abzeichen steht
					für ein Erlebnis, nicht für Fleißpunkte.
				</p>

				<div class="fuss">
					<span class="seitenzahl">Seite 1</span>
					<svg class="stempel" viewBox="0 0 120 120" aria-hidden="true">
						<circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" stroke-width="3" />
						<circle cx="60" cy="60" r="44" fill="none" stroke="currentColor" stroke-width="1.5" />
						<path d="M60 30 L66 60 L60 90 L54 60 Z" fill="currentColor" />
						<path
							d="M30 60 L60 54 L90 60 L60 66 Z"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
						/>
						<circle cx="60" cy="60" r="4" fill="#f6efdf" />
					</svg>
				</div>
			</div>

			<!-- Rechte Seite: ein Blatt Aufnäher -->
			<div class="seite rechts hell-bleiben">
				<div class="blatt-kopf">
					<h3>Jungscharjahr {jahrText(blatt.jahr)}</h3>
					<span class="seitenzahl"
						>{#if blatt.imJahr > 1}Blatt {blatt.nr + 1} von {blatt.imJahr}{:else}Seite {index +
								2}{/if}</span
					>
				</div>

				{#key index}
					<ul class="plaetze" style:--richtung={richtung}>
						{#each blatt.abzeichen as a, i (a.id)}
							<li>
								<button
									type="button"
									class="platz"
									class:gewaehlt={gewaehltId === a.id}
									aria-expanded={gewaehltId === a.id}
									aria-controls={detailId}
									onclick={() => (gewaehltId = gewaehltId === a.id ? null : a.id)}
								>
									<span class="bild" style:--neigung="{neigung(i)}deg" style:--i={i}>
										<span class="naht" aria-hidden="true"></span>
										<img
											src={asset(abzeichenBild(a.motiv ?? a.id))}
											alt=""
											width="96"
											height="96"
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
									<span class="titel"
										>{a.titel}{#if istNeu(a)}<span class="unsichtbar">, neu</span>{/if}</span
									>
									<span class="datum" style:--drehung="{-neigung(i + 3)}deg"
										>{stempelDatum(a.datum)}</span
									>
								</button>
							</li>
						{/each}
						{#if blatt.frei}
							<li class="platz frei">
								<span class="bild"
									><img src={asset(abzeichenBild('frei'))} alt="" width="96" height="96" /></span
								>
								<span class="titel">noch frei</span>
								<span class="datum">BALD</span>
							</li>
						{/if}
					</ul>
				{/key}

				<div class="zettel" id={detailId} aria-live="polite">
					{#if gewaehlt}
						<p>
							{#if istNeu(gewaehlt)}<span class="neu-klein">Neu</span>{/if}
							<strong>{ohneTrenner(gewaehlt.titel)}</strong>
							<span class="wann">{tagLang(gewaehlt.datum)}</span>
						</p>
						<p class="satz">{gewaehlt.wofuer}</p>
					{:else if blatt.abzeichen.length}
						<p class="tipp">Tippe auf ein Abzeichen und sieh, woran es erinnert.</p>
					{:else if abzeichen.length}
						<p class="tipp">In diesem Jungscharjahr wartet das erste Abzeichen noch.</p>
					{:else}
						<p class="tipp">Das erste Abzeichen wartet schon auf das erste Erlebnis.</p>
					{/if}
				</div>

				{#if blaetter.length > 1}
					<nav class="umblaettern" aria-label="Im Heft blättern">
						<button
							type="button"
							disabled={index === 0}
							aria-label={index > 0 ? `Zurückblättern zu ${nachbar(index - 1)}` : 'Zurückblättern'}
							onclick={() => gehe(index - 1)}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
							<span>{nachbar(index - 1)}</span>
						</button>
						{#if blaetter.length <= 7}
							<span class="punkte" aria-hidden="true">
								{#each blaetter, i (i)}<span class:an={i === index}></span>{/each}
							</span>
						{/if}
						<button
							type="button"
							disabled={index === blaetter.length - 1}
							aria-label={index < blaetter.length - 1
								? `Weiterblättern zu ${nachbar(index + 1)}`
								: 'Weiterblättern'}
							onclick={() => gehe(index + 1)}
						>
							<span>{nachbar(index + 1)}</span>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
						</button>
					</nav>
				{/if}
			</div>

			{#if jahre.length > 1 && jahre.length <= 8}
				<div class="lesezeichen" role="group" aria-label="Jungscharjahr aufschlagen">
					{#each jahre as j, i (j)}
						<button
							type="button"
							style:--band={LESEZEICHEN[i % LESEZEICHEN.length]}
							aria-pressed={blatt.jahr === j}
							aria-label="Jungscharjahr {jahrText(j)} aufschlagen"
							onclick={() => gehe(erstesBlatt(blaetter, j))}>{jahrText(j).slice(2)}</button
						>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	/*
	 * Papier bleibt Papier, auch im Dunkelmodus: feste helle Flächen mit fester
	 * dunkler Schrift (keine Rollen-Tokens als Schrift auf festem Papier).
	 */
	.heft {
		container: heft / inline-size;
		--tinte: #15282a;
		--tinte-leise: #4e6567;
		--tinte-braun: #6e5226;
		--stempel: #2f4f8f;
		--petrol: #0b4a50;
		--papier-l: #f6efdf;
		--papier-r: #fbf6ea;
	}

	/* Tisch am Abend: dunkles Holz, warmer Lichtkegel der Lampe von links oben. */
	.tisch {
		position: relative;
		padding: clamp(20px, 4vw, 56px) clamp(12px, 5vw, 72px) clamp(28px, 5vw, 64px);
		border-radius: var(--radius-gross);
		background:
			radial-gradient(
				ellipse 75% 70% at 22% -6%,
				rgb(255 206 130 / 0.62),
				rgb(255 170 80 / 0.2) 42%,
				transparent 72%
			),
			radial-gradient(ellipse 120% 95% at 40% 35%, transparent 50%, rgb(8 4 0 / 0.55)),
			repeating-linear-gradient(
				93deg,
				rgb(255 230 200 / 0.025) 0 3px,
				transparent 3px 11px,
				rgb(0 0 0 / 0.04) 11px 13px,
				transparent 13px 23px
			),
			linear-gradient(160deg, #5a3f29, #3a2717 60%, #2a1c10);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.04);
		overflow: hidden;
	}
	.stift {
		position: absolute;
		right: 6%;
		bottom: 14px;
		width: 190px;
		rotate: -8deg;
		filter: drop-shadow(0 6px 4px rgb(0 0 0 / 0.45));
		opacity: 0.95;
	}

	.buch {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		max-width: 1040px;
		margin: 0 auto;
		border-radius: 10px;
		box-shadow:
			0 34px 60px -22px rgb(0 0 0 / 0.75),
			0 6px 14px rgb(0 0 0 / 0.3);
	}
	.seite {
		position: relative;
		box-sizing: border-box;
		min-height: 580px;
		display: flex;
		flex-direction: column;
		gap: 18px;
		color: var(--tinte);
	}
	/* Warmes Lampenlicht fällt über beide Seiten, zur Mitte hin dunkler (Falz). */
	.seite::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		border-radius: inherit;
	}
	.links {
		padding: 40px 44px 32px 50px;
		background: var(--papier-l);
		border-left: 10px solid var(--petrol);
		border-radius: 10px 0 0 10px;
	}
	.links::after {
		background:
			radial-gradient(ellipse 90% 70% at 10% 0%, rgb(255 214 150 / 0.3), transparent 70%),
			linear-gradient(to left, rgb(60 40 10 / 0.24), transparent 9%);
	}
	.rechts {
		padding: 36px 40px 22px 46px;
		background: var(--papier-r);
		border-radius: 0 10px 10px 0;
	}
	.rechts::after {
		background:
			linear-gradient(115deg, rgb(255 214 150 / 0.14), transparent 45%, rgb(40 20 0 / 0.12)),
			linear-gradient(to right, rgb(60 40 10 / 0.22), transparent 9%);
	}

	.marke {
		margin: 0;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--tinte-braun);
	}
	h2 {
		margin: -8px 0 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(32px, 4vw, 44px);
		line-height: 1.05;
		color: var(--petrol);
	}

	/* Ausweis: Foto mit Klebeband, daneben die Angaben. */
	.ausweis {
		display: flex;
		gap: 20px;
		align-items: center;
		padding: 18px 20px;
		background: #fffaf0;
		border: 1px solid #e2d4b4;
		border-radius: 12px;
		box-shadow: 0 2px 0 rgb(161 125 73 / 0.12);
	}
	.foto {
		position: relative;
		flex: none;
		width: 84px;
		height: 96px;
		padding: 6px 6px 18px;
		box-sizing: border-box;
		background: #fff;
		rotate: -3deg;
		box-shadow:
			0 6px 10px -4px rgb(60 40 10 / 0.35),
			0 0 0 1px rgb(60 40 10 / 0.08);
	}
	.foto .initiale {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		background:
			radial-gradient(circle at 50% 120%, rgb(255 255 255 / 0.25), transparent 60%), var(--kind);
		color: #fff;
		font-family: var(--schrift-anzeige);
		font-size: 38px;
	}
	.klebeband {
		position: absolute;
		top: -9px;
		left: 50%;
		width: 46px;
		height: 16px;
		translate: -50% 0;
		rotate: 4deg;
		background: rgb(240 220 160 / 0.8);
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.08);
	}
	.angaben {
		min-width: 0;
	}
	.name {
		margin: 0 0 6px;
		font-family: var(--schrift-anzeige);
		font-size: 24px;
		line-height: 1.1;
		color: var(--petrol);
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 14px;
		font-size: 14px;
	}
	dt {
		color: var(--tinte-leise);
	}
	dd {
		margin: 0;
		font-weight: 700;
	}

	.erinnerungen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.erinnerungen button {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		min-height: 64px;
		padding: 8px 10px;
		border: 1px dashed #d8c7a2;
		border-radius: 10px;
		background: rgb(255 250 240 / 0.6);
		color: var(--tinte);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.erinnerungen button:hover {
		background: #fffaf0;
	}
	.erinnerungen img {
		flex: none;
		width: 44px;
		height: 44px;
	}
	.erinnerungen span {
		display: block;
		min-width: 0;
	}
	.erinnerungen .was {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--tinte-braun);
	}
	.erinnerungen strong {
		display: block;
		font-size: 15px;
		line-height: 1.2;
	}
	.erinnerungen .wann {
		font-size: 12px;
		color: var(--tinte-leise);
	}
	.satz {
		margin: 0;
		font-size: 15px;
		line-height: 1.55;
		color: var(--tinte-leise);
		max-width: 400px;
	}
	.fuss {
		margin-top: auto;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
	}
	.seitenzahl {
		font-size: 12px;
		color: var(--tinte-braun);
	}
	.stempel {
		width: 108px;
		height: 108px;
		color: var(--stempel);
		rotate: -12deg;
		opacity: 0.78;
		mix-blend-mode: multiply;
	}

	.blatt-kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 28px;
		color: var(--petrol);
	}

	.plaetze {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14px 12px;
		animation: umblaettern 0.35s ease-out;
	}
	@keyframes umblaettern {
		from {
			opacity: 0;
			translate: calc(var(--richtung, 1) * 18px) 0;
		}
	}
	.platz {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 44px;
		padding: 6px 4px 8px;
		border: 2px solid transparent;
		border-radius: 14px;
		background: transparent;
		color: var(--tinte);
		font: inherit;
		text-align: center;
		cursor: pointer;
		position: relative;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	button.platz:hover {
		background: rgb(255 255 255 / 0.55);
	}
	.platz.gewaehlt {
		background: rgb(255 255 255 / 0.75);
		border-color: #007883;
	}
	button.platz:focus-visible,
	.erinnerungen button:focus-visible,
	.umblaettern button:focus-visible,
	.lesezeichen button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.bild {
		position: relative;
		display: block;
		width: 96px;
		height: 96px;
		margin-top: 6px;
		rotate: var(--neigung, 0deg);
		animation: aufnaehen 0.55s cubic-bezier(0.3, 1.45, 0.5, 1) calc(0.1s + var(--i, 0) * 0.09s)
			backwards;
	}
	.bild img {
		display: block;
		width: 96px;
		height: 96px;
		filter: drop-shadow(0 3px 2px rgb(60 40 10 / 0.28));
	}
	/* Naht rund um den Aufnäher. */
	.naht {
		position: absolute;
		inset: -6px;
		border: 2px dashed #a17d49;
		border-radius: 50%;
		opacity: 0.6;
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.5;
			rotate: calc(var(--neigung, 0deg) - 30deg);
		}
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
		animation: glanz 1.1s ease-in-out calc(0.75s + var(--i, 0) * 0.09s) both;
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
	.neu-marke {
		position: absolute;
		top: 0;
		right: 8%;
		padding: 3px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: var(--tinte);
		font-size: 11px;
		font-weight: 700;
		line-height: 1.3;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.15);
		animation: marke 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) 0.9s backwards;
	}
	@keyframes marke {
		from {
			opacity: 0;
			scale: 0.4;
		}
	}
	.titel {
		font-size: 15px;
		font-weight: 700;
		line-height: 1.2;
		hyphens: manual;
		overflow-wrap: anywhere;
	}
	.datum {
		display: inline-block;
		padding: 3px 8px;
		border: 2px solid var(--stempel);
		border-radius: 4px;
		color: var(--stempel);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.1em;
		rotate: var(--drehung, 0deg);
		opacity: 0.85;
	}
	.frei {
		cursor: default;
		color: #5d7173;
	}
	.frei .bild img {
		opacity: 0.7;
		filter: none;
	}
	.frei .titel {
		font-weight: 500;
	}
	.frei .datum {
		border-style: dashed;
		border-color: #a9b6b7;
		color: #4e6567;
		opacity: 1;
	}

	.zettel {
		min-height: 56px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		padding: 8px 14px;
		border-radius: 8px;
		background: rgb(255 255 255 / 0.5);
	}
	.zettel p {
		margin: 0;
	}
	.zettel .wann {
		margin-left: 8px;
		font-size: 13px;
		color: var(--tinte-leise);
	}
	.zettel .satz {
		font-size: 14px;
	}
	.tipp {
		font-size: 14px;
		color: var(--tinte-leise);
	}
	.neu-klein {
		margin-right: 6px;
		padding: 1px 8px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		font-size: 11px;
		font-weight: 700;
	}

	.umblaettern {
		margin-top: auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding-top: 10px;
		border-top: 1px dashed #d8c7a2;
	}
	.umblaettern button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 44px;
		min-height: 44px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--tinte-leise);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.umblaettern button:hover:not(:disabled) {
		background: rgb(1 154 170 / 0.1);
		color: var(--petrol);
	}
	.umblaettern button:disabled {
		visibility: hidden;
	}
	.umblaettern svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.punkte {
		display: flex;
		gap: 6px;
	}
	.punkte span {
		width: 8px;
		height: 8px;
		border-radius: var(--radius-pille);
		background: #d8c7a2;
		transition: width 0.2s;
	}
	.punkte span.an {
		width: 22px;
		background: #007883;
	}

	/* Lesezeichen-Bänder je Jahr am rechten Heftrand. */
	.lesezeichen {
		position: absolute;
		top: 40px;
		left: 100%;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.lesezeichen button {
		min-width: 44px;
		min-height: 44px;
		padding: 0 10px 0 8px;
		border: 0;
		border-radius: 0 8px 8px 0;
		background: var(--band);
		color: #fff;
		font: inherit;
		font-size: 12px;
		font-weight: 700;
		text-shadow: 0 1px 1px rgb(0 0 0 / 0.35);
		box-shadow: 2px 3px 6px rgb(0 0 0 / 0.35);
		cursor: pointer;
		filter: brightness(0.82);
		transition:
			padding 0.2s,
			filter 0.2s;
	}
	.lesezeichen button[aria-pressed='true'] {
		padding-right: 18px;
		filter: none;
	}
	.lesezeichen button:hover {
		filter: none;
	}

	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Am Handy: Steckbrief über dem Blatt, zwei Aufnäher je Reihe. */
	/* Schmale Doppelseite (PC mit Seitenleiste, Tablet): enger gesetzt. */
	@container heft (max-width: 999px) {
		.links {
			padding: 32px 28px 26px 34px;
		}
		.rechts {
			padding: 30px 26px 18px 30px;
		}
		h2 {
			font-size: 34px;
		}
		h3 {
			font-size: 23px;
		}
		.blatt-kopf {
			flex-wrap: wrap;
			row-gap: 2px;
		}
		.ausweis {
			padding: 14px;
			gap: 14px;
		}
		.foto {
			width: 70px;
			height: 82px;
		}
		.erinnerungen {
			grid-template-columns: 1fr;
		}
		.erinnerungen button {
			min-height: 56px;
		}
		.bild,
		.bild img {
			width: 80px;
			height: 80px;
		}
		.plaetze {
			gap: 10px 6px;
		}
		.titel {
			font-size: 14px;
		}
	}
	/* Handy: Steckbrief über dem Blatt, zwei Aufnäher je Reihe. */
	@container heft (max-width: 759px) {
		.buch {
			grid-template-columns: 1fr;
			gap: 14px;
			box-shadow: none;
		}
		.seite {
			min-height: 0;
			box-shadow:
				0 22px 40px -18px rgb(0 0 0 / 0.7),
				0 4px 10px rgb(0 0 0 / 0.25);
		}
		.links {
			padding: 24px 20px 20px 26px;
			border-radius: 10px;
		}
		.rechts {
			padding: 22px 16px 14px;
			border-radius: 10px;
		}
		.links::after,
		.rechts::after {
			background: linear-gradient(115deg, rgb(255 214 150 / 0.18), transparent 45%);
		}
		.plaetze {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.lesezeichen,
		.stift {
			display: none;
		}
		.erinnerungen {
			grid-template-columns: 1fr;
		}
		.stempel {
			width: 84px;
			height: 84px;
		}
	}
	@container heft (max-width: 420px) {
		.ausweis {
			padding: 14px;
			gap: 14px;
		}
		.foto {
			width: 70px;
			height: 82px;
		}
		h3 {
			font-size: 23px;
		}
		dl {
			grid-template-columns: 1fr;
			gap: 0;
		}
		dd {
			margin-bottom: 4px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.plaetze,
		.bild,
		.glanz,
		.neu-marke {
			animation: none;
		}
	}
</style>
