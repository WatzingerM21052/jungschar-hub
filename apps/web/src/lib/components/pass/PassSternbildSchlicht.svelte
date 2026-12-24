<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import PassAbzeichenDialog from '#lib/components/pass/PassAbzeichenDialog.svelte';
	import PassUmblaettern from '#lib/components/pass/PassUmblaettern.svelte';
	import PassWege from '#lib/components/pass/PassWege.svelte';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
	import {
		jahrText,
		stempelDatum,
		wessenVon,
		type PassAbzeichen,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { blattwahl } from '#lib/pass/blattwahl.svelte.ts';
	import { STERNBILDER, STERNE_PRO_BILD, sternbilderFuer } from '#lib/pass/sternbilder.ts';
	import { monatJahr } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Sternenhimmel, schlichte Fassung für ältere Geräte (12.12.): ein
	 * Fenster in den Nachthimmel über der Landschaft der Startseite. Jedes
	 * Abzeichen ist ein Stern, die Sterne eines Jungscharjahrs sind in zeitlicher
	 * Folge zu einem Sternbild verbunden. Viele Abzeichen teilen sich auf mehrere
	 * Sternbilder zu acht Sternen. Antippen öffnet denselben Dialog wie die
	 * anderen Stile. Kein Funkeln in Dauerschleife; Sterne erscheinen nur beim
	 * Öffnen. Ohne Zähler (Brief §11.4).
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
	const titelId = `sternbild-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));
	const w = blattwahl(() => abzeichen, PRO_BLATT);

	const unterzeile = $derived(
		[
			angaben.jungschar
				? `Bei der Jungschar seit ${monatJahr(angaben.jungschar)}`
				: !angaben.minis && `Dabei seit ${monatJahr(seit)}`,
			angaben.minis && `bei den Minis seit ${monatJahr(angaben.minis)}`,
			kind.gruppen
		]
			.filter(Boolean)
			.join(' · ')
			.replace(/^b/, 'B')
	);

	function zahl(text: string) {
		let h = 2166136261;
		for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
		return h >>> 0;
	}
	/*
	 * Dieselben Sternbilder wie auf der Sternkarte (Tierkreis, Himmel,
	 * Abenteuer, Jungschar), die Sterne füllen die Punkte in zeitlicher Folge.
	 */
	const bilder = $derived(sternbilderFuer(w.blaetter, kind.vorname));
	const bild = $derived(bilder[w.index] ?? STERNBILDER[0]);
	const lagen = $derived(bild.punkte.map(([x, y]) => ({ x: 9 + x * 0.82, y: 4 + y * 0.84 })));
	const gefuellt = $derived(w.blatt.abzeichen.length);
	const freiLage = $derived(lagen[Math.min(gefuellt, STERNE_PRO_BILD - 1)]);

	// Hintergrundsterne: fest verteilt, damit nichts springt.
	const HIMMEL = Array.from({ length: 90 }, (_, i) => {
		const h = zahl(`himmel-${i}`);
		return {
			x: (h % 1000) / 10,
			y: ((h >>> 10) % 820) / 10,
			r: 0.12 + ((h >>> 20) % 10) / 55,
			o: 0.35 + ((h >>> 24) % 60) / 100
		};
	});
</script>

<section class="sternbild" aria-labelledby={titelId}>
	<div class="lager">
		<div class="brett">
			<div class="leiste">
				<PassWege
					blaetter={w.blaetter}
					index={w.index}
					{abzeichen}
					filter={w.filter}
					{wessen}
					wort="Sternbild"
					ton="holz"
					onfilter={w.filterSetzen}
					ongehe={w.gehe}
					onfinden={w.finden}
				/>
			</div>

			<div class="fenster">
				<svg class="himmel" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
					<defs>
						<radialGradient id="mond-{uid}">
							<stop offset="0" stop-color="#fdf6dc" stop-opacity="0.5" />
							<stop offset="1" stop-color="#fdf6dc" stop-opacity="0" />
						</radialGradient>
					</defs>
					<!-- Milchstraße -->
					<path
						d="M-5 70 C20 52 45 48 60 30 S90 6 105 0 V18 C85 22 70 40 58 52 S25 74 -5 92Z"
						fill="#9fb6ff"
						opacity="0.07"
					/>
					{#each HIMMEL as s, i (i)}
						<circle cx={s.x} cy={s.y} r={s.r} fill="#eaf0ff" opacity={s.o} />
					{/each}
				</svg>
				<span class="mond" aria-hidden="true"></span>

				<header class="kopf">
					<h2 id={titelId}>{wessen} Sternenhimmel</h2>
					<p>{unterzeile}</p>
					<p class="jahr">
						<span class="name">{bild.name} · {jahrText(w.blatt.jahr)}</span>
						{#if w.blatt.imJahr > 1}<span class="nr">{w.blatt.nr + 1} von {w.blatt.imJahr}</span
							>{/if}
					</p>
				</header>

				{#key w.index}
					<div class="bild">
						<svg class="linien" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
							{#each bild.linien as [a, b], i (i)}
								<line
									class={a < gefuellt && b < gefuellt ? 'voll' : 'weiter'}
									x1={lagen[a].x}
									y1={lagen[a].y}
									x2={lagen[b].x}
									y2={lagen[b].y}
									pathLength="1"
								/>
							{/each}
							{#each lagen as p, i (i)}
								{#if i >= gefuellt}<circle class="leer-punkt" cx={p.x} cy={p.y} r="0.5" />{/if}
							{/each}
						</svg>

						<ol class="sterne">
							{#each w.blatt.abzeichen as a, i (a.id)}
								{@const p = lagen[i]}
								<li style:left="{p.x}%" style:top="{p.y}%" style:--i={i}>
									<button type="button" class="stern" onclick={() => w.waehle(a.id)}>
										<span class="licht" aria-hidden="true"></span>
										<img
											src={asset(abzeichenBild(a.motiv ?? a.id))}
											alt=""
											width="52"
											height="52"
										/>
										<span class="schrift">
											<strong
												>{a.titel}{#if w.istNeu(a)}<span class="unsichtbar">, neu</span
													>{/if}</strong
											>
											<span>{stempelDatum(a.datum)}</span>
										</span>
										{#if w.istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
									</button>
								</li>
							{/each}
							{#if w.blatt.frei}
								{@const p = freiLage}
								<li class="frei" style:left="{p.x}%" style:top="{p.y}%">
									<span class="leer" aria-hidden="true">
										<svg viewBox="0 0 24 24"
											><path
												d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"
											/></svg
										>
									</span>
									<span class="schrift">
										<strong>noch frei</strong>
										<span>der {abzeichen.length ? 'nächste' : 'erste'} Stern</span>
									</span>
								</li>
							{/if}
						</ol>
					</div>
				{/key}

				<!-- Horizont mit Zelt und Tannen -->
				<svg class="horizont" viewBox="0 0 1000 90" preserveAspectRatio="none" aria-hidden="true">
					<path d="M0 54 C140 30 260 50 400 38 S700 22 1000 44 V90 H0Z" fill="#14294a" />
					<path d="M0 70 C180 56 340 72 520 62 S820 52 1000 66 V90 H0Z" fill="#0d1d36" />
					{#each [60, 92, 130, 830, 868, 905, 948] as x, i (x)}
						<path
							d="M{x} {62 - (i % 3) * 4} l9 22 h-18z M{x} {52 - (i % 3) * 4} l7 16 h-14z"
							fill="#0a1830"
						/>
					{/each}
					<path d="M700 70 l20 -26 l20 26z" fill="#0a1830" />
					<path d="M720 44 l-5 26 h10z" fill="#f4b860" opacity="0.75" />
				</svg>
			</div>

			<div class="fuss" hidden={w.blaetter.length < 2}>
				<PassUmblaettern
					blaetter={w.blaetter}
					index={w.index}
					was="Durch die Sternbilder blättern"
					ton="hell"
					wort="Sternbild"
					ongehe={w.gehe}
				/>
			</div>
		</div>
	</div>

	<PassAbzeichenDialog
		abzeichen={w.gewaehlt}
		neu={w.istNeu(w.gewaehlt)}
		onschliessen={() => w.waehle(null)}
		onvorher={w.vorher}
		onnachher={w.nachher}
	/>
</section>

<style>
	.sternbild {
		container: sternbild / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
		--licht: #fff3c4;
		--gold: #f4cf6a;
		--leise: #b9c6e6;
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

	/* --- Fenster in den Nachthimmel --- */
	.fenster {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 1080px);
		height: 620px;
		overflow: hidden;
		border-radius: 22px;
		color: #eef2ff;
		background:
			radial-gradient(ellipse 80% 60% at 70% 0%, #2b3f7a 0%, transparent 70%),
			linear-gradient(#0b1530, #14254d 70%, #1b2f5c);
		box-shadow:
			0 40px 50px -26px rgb(0 0 0 / 0.6),
			0 0 0 6px rgb(255 255 255 / 0.55),
			0 0 0 7px rgb(0 0 0 / 0.08);
	}
	.himmel {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.mond {
		position: absolute;
		top: 34px;
		right: 7%;
		width: 54px;
		height: 54px;
		border-radius: 50%;
		background: radial-gradient(circle at 38% 36%, #fffbe8, #f1e2b0 60%, #d8c58e);
		box-shadow:
			0 0 30px 8px rgb(253 246 220 / 0.25),
			0 0 90px 30px rgb(253 246 220 / 0.08);
	}
	.mond::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background:
			radial-gradient(circle at 62% 60%, rgb(160 140 90 / 0.25) 0 12%, transparent 13%),
			radial-gradient(circle at 34% 66%, rgb(160 140 90 / 0.2) 0 8%, transparent 9%),
			radial-gradient(circle at 56% 30%, rgb(160 140 90 / 0.18) 0 6%, transparent 7%);
	}
	.kopf {
		position: relative;
		z-index: 2;
		padding: 26px 32px 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(28px, 3.2cqi, 40px);
		line-height: 1.1;
		color: #fff;
		text-shadow: 0 0 18px rgb(159 182 255 / 0.35);
	}
	.kopf p {
		margin: 4px 0 0;
		font-size: var(--text-mittel);
		color: var(--leise);
	}
	.kopf .jahr {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-top: 10px;
	}
	.name {
		padding: 3px 12px;
		border-radius: var(--radius-pille);
		border: 1px solid rgb(244 207 106 / 0.6);
		color: var(--gold);
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.06em;
	}
	.nr {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--leise);
	}

	/* --- Sternbild --- */
	.bild {
		position: absolute;
		inset: 120px 4% 78px;
		z-index: 1;
	}
	.linien {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.linien line {
		fill: none;
		stroke: rgb(244 207 106 / 0.55);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}
	.linien .leer-punkt {
		fill: rgb(185 198 230 / 0.45);
	}
	.linien .weiter {
		stroke: rgb(185 198 230 / 0.35);
		stroke-dasharray: 2 6;
	}
	.sterne {
		position: absolute;
		inset: 0;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.sterne li {
		position: absolute;
		translate: -50% -32px;
	}
	.stern {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		width: 132px;
		padding: 6px 4px;
		border: 0;
		border-radius: 14px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		transition: background-color 0.2s;
	}
	.stern:hover {
		background: rgb(255 255 255 / 0.06);
	}
	.stern:focus-visible {
		outline: 3px solid var(--gold);
		outline-offset: 2px;
	}
	/* Leuchten mit vier Strahlen hinter dem Aufnäher */
	.licht {
		position: absolute;
		top: 32px;
		left: 50%;
		width: 120px;
		height: 120px;
		translate: -50% -50%;
		background:
			radial-gradient(
				circle,
				rgb(255 243 196 / 0.55) 0 10%,
				rgb(255 243 196 / 0.12) 30%,
				transparent 60%
			),
			linear-gradient(90deg, transparent 47%, rgb(255 243 196 / 0.45) 50%, transparent 53%),
			linear-gradient(0deg, transparent 47%, rgb(255 243 196 / 0.45) 50%, transparent 53%);
		mask: radial-gradient(circle, #000 20%, transparent 70%);
		pointer-events: none;
	}
	.stern img {
		position: relative;
		width: 52px;
		height: 52px;
		border-radius: 50%;
		filter: drop-shadow(0 0 10px rgb(255 243 196 / 0.6));
	}
	.schrift {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}
	.schrift strong {
		font-size: var(--text-klein);
		line-height: 1.2;
		color: #fff;
		overflow-wrap: anywhere;
		text-shadow: 0 1px 4px rgb(0 0 0 / 0.6);
	}
	.schrift > span {
		margin-top: 1px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
		color: var(--leise);
	}
	.neu-marke {
		position: absolute;
		top: -2px;
		right: 18px;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: #15282a;
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.4);
	}
	.frei {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		width: 132px;
		padding: 6px 4px;
	}
	.leer {
		display: grid;
		place-items: center;
		width: 52px;
		height: 52px;
		border-radius: 50%;
		border: 1.5px dashed rgb(185 198 230 / 0.5);
	}
	.leer svg {
		width: 22px;
		height: 22px;
		fill: none;
		stroke: rgb(185 198 230 / 0.7);
		stroke-width: 1.4;
		stroke-linejoin: round;
	}
	.frei .schrift strong {
		color: var(--leise);
	}
	.horizont {
		position: absolute;
		inset: auto 0 0;
		width: 100%;
		height: 90px;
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

	@media (prefers-reduced-motion: no-preference) {
		.linien .voll {
			stroke-dasharray: 1;
			animation: ziehen 1.6s ease-out 0.3s backwards;
		}
		.sterne li {
			animation: aufleuchten 0.6s ease-out calc(0.1s + var(--i, 0) * 0.12s) backwards;
		}
	}
	@keyframes ziehen {
		from {
			stroke-dashoffset: 1;
		}
	}
	@keyframes aufleuchten {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}

	/* Schmal: zwei Spalten, die Sterne stehen untereinander (Lage aus dem Raster). */
	@container sternbild (max-width: 699px) {
		.fenster {
			height: auto;
			min-height: 0;
			padding-bottom: 80px;
		}
		.bild {
			position: relative;
			inset: auto;
			margin: 18px 10px 0;
		}
		.linien {
			display: none;
		}
		.sterne {
			position: relative;
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 14px 6px;
		}
		.sterne li {
			position: relative;
			left: auto !important;
			top: auto !important;
			translate: none;
			display: flex;
			justify-content: center;
		}
		.stern,
		.frei {
			width: 100%;
		}
		.kopf {
			padding: 22px 18px 0;
		}
		.mond {
			width: 26px;
			height: 26px;
			top: 12px;
			right: 14px;
		}
		.lager {
			padding-bottom: 200px;
		}
	}

	/* Nachts: Blätterleiste dunkel wie die Filterleiste (13.12.). */
	:global(:root[data-modus='dunkel']) .fuss {
		background: rgb(8 24 34 / 0.72);
		color: #eef4f3;
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.12),
			0 8px 24px -12px rgb(0 0 0 / 0.5);
	}
</style>
