<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import PassAbzeichenDialog from '#lib/components/pass/PassAbzeichenDialog.svelte';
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
		neigung,
		neuAb,
		ohneTrenner,
		passBlaetter,
		stempelDatum,
		wessenVon,
		type PassAbzeichen,
		type PassFilter,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { monatJahr } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Aufnähertuch (Pass-Rework 12.12., Feinschliff „wie das
	 * Heft“): Ein Filzbanner hängt an einem Seil zwischen zwei Holzstangen
	 * mitten in der Landschaft der Startseite, unten bleibt der Lagerplatz frei.
	 * Die Aufnäher sind mit sichtbaren Stichen aufgenäht, an jedem hängt ein
	 * Kartonanhänger mit Name und Tag. Antippen öffnet denselben Dialog wie im
	 * Heft. Je Jungscharjahr eigene Tücher zu acht Plätzen, die Größe bleibt
	 * für jedes Kind gleich (auch mit keinem oder 100 000 Abzeichen).
	 * Ohne Zähler (Brief §11.4).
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
	const titelId = `tuch-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));

	const heute = tagSchluessel(demoJetzt());
	const neuSeit = neuAb(demoJetzt());
	const istNeu = (a: PassAbzeichen) => a.datum >= neuSeit;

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

	// Dialog: blättert durch alle Abzeichen in Tuch-Reihenfolge.
	let gewaehltId = $state<string | null>(null);
	const reihe = $derived(blaetter.flatMap((b) => b.abzeichen));
	const gewaehltPos = $derived(reihe.findIndex((a) => a.id === gewaehltId));
	const gewaehlt = $derived(gewaehltPos >= 0 ? reihe[gewaehltPos] : undefined);

	function gehe(i: number) {
		const ziel = Math.max(0, Math.min(blaetter.length - 1, i));
		if (ziel === index) return;
		gewuenscht = ziel;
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
	// Anhänger in warmen Kartonfarben, abwechselnd.
	const KARTON = ['#f3e6c8', '#efd9a8', '#ecdcbc', '#f4e2b4'];
	// Acht Zipfel unten, an jedem eine Quaste.
	const ZIPFEL = 8;
</script>

<section class="tuch" aria-labelledby={titelId}>
	<div class="lager">
		<div class="brett">
			<div class="leiste">
				<PassWege
					{blaetter}
					{index}
					{abzeichen}
					{filter}
					{wessen}
					wort="Tuch"
					ton="holz"
					onfilter={filterSetzen}
					ongehe={gehe}
					onfinden={finden}
				/>
			</div>

			<div class="gestell">
				<!-- Zwei Holzstangen, im Boden verankert, oben mit Knauf. -->
				<span class="stange links" aria-hidden="true"><span class="knauf"></span></span>
				<span class="stange rechts" aria-hidden="true"><span class="knauf"></span></span>
				<!-- Seil mit leichtem Durchhang und Knoten an den Stangen. -->
				<svg class="seil" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
					<path d="M0 8 Q500 30 1000 8" />
					<path class="drall" d="M0 8 Q500 30 1000 8" />
				</svg>

				<div class="banner">
					<!-- Schlaufen, mit denen der Filz am Seil hängt. -->
					<div class="schlaufen" aria-hidden="true">
						{#each { length: 6 }, i (i)}<span></span>{/each}
					</div>
					<div class="filz">
						<div class="kopf">
							<h2 id={titelId}>{wessen} Aufnähertuch</h2>
							<p class="unter">{unterzeile}</p>
							<p class="jahr">
								<span class="band">Jungscharjahr {jahrText(blatt.jahr)}</span>
								{#if blatt.imJahr > 1}<span class="tuchnr"
										>Tuch {blatt.nr + 1} von {blatt.imJahr}</span
									>{/if}
							</p>
						</div>

						{#key index}
							<ul class="flecken">
								{#each blatt.abzeichen as a, i (a.id)}
									<li>
										<button type="button" class="fleck" onclick={() => (gewaehltId = a.id)}>
											<span class="bild" style:--neigung="{neigung(i)}deg" style:--i={i}>
												<img
													src={asset(abzeichenBild(a.motiv ?? a.id))}
													alt=""
													width="96"
													height="96"
												/>
											</span>
											<span
												class="anhaenger"
												style:--karton={KARTON[i % KARTON.length]}
												style:--schief="{-neigung(i) / 2}deg"
											>
												<strong
													>{ohneTrenner(a.titel)}{#if istNeu(a)}<span class="unsichtbar">, neu</span
														>{/if}</strong
												>
												<span class="tag">{stempelDatum(a.datum)}</span>
											</span>
											{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
										</button>
									</li>
								{/each}
								{#if blatt.frei}
									<li class="frei">
										<span class="platz" aria-hidden="true">
											<svg viewBox="0 0 24 24"
												><path
													d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"
												/></svg
											>
										</span>
										<span class="anhaenger leer"><strong>noch frei</strong><span>bald</span></span>
									</li>
								{/if}
							</ul>
						{/key}

						{#if !blatt.abzeichen.length}
							<p class="hinweis">Am Tuch ist noch Platz für das erste Erlebnis.</p>
						{/if}
					</div>
					<!-- Zipfel mit Quasten -->
					<div class="quasten" aria-hidden="true">
						{#each { length: ZIPFEL }, i (i)}<span style:--i={i}></span>{/each}
					</div>
				</div>
			</div>

			<div class="fuss">
				<PassUmblaettern
					{blaetter}
					{index}
					was="Durch die Tücher blättern"
					ton="hell"
					wort="Tuch"
					ongehe={gehe}
				/>
			</div>
		</div>
	</div>

	<PassAbzeichenDialog
		abzeichen={gewaehlt}
		neu={!!gewaehlt && istNeu(gewaehlt)}
		onschliessen={() => (gewaehltId = null)}
		onvorher={gewaehltPos > 0 ? () => zeige(gewaehltPos - 1) : undefined}
		onnachher={gewaehltPos >= 0 && gewaehltPos < reihe.length - 1
			? () => zeige(gewaehltPos + 1)
			: undefined}
	/>
</section>

<style>
	.tuch {
		container: tuch / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
		--tinte: #15282a;
		--filz: #8a2c27;
		--filz-dunkel: #6c201c;
		--garn: #f1e2bf;
		--karton-tinte: #3d2c12;
		--karton-leise: #6e5226;
		--holz: #6b4724;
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
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(14px, 1.6vw, 20px);
		width: min(100%, 1200px);
	}
	.leiste {
		width: 100%;
	}

	/* --- Gestell: Stangen, Seil, Banner --- */
	.gestell {
		position: relative;
		width: min(100%, 1080px);
		padding: 34px 46px 0;
		box-sizing: border-box;
	}
	.stange {
		position: absolute;
		top: 0;
		bottom: -150px;
		width: 16px;
		border-radius: 6px 6px 3px 3px;
		background:
			repeating-linear-gradient(
				180deg,
				transparent 0 22px,
				rgb(0 0 0 / 0.08) 22px 23px,
				transparent 23px 41px
			),
			linear-gradient(90deg, #4a2f14, #7a522a 35%, #8c6034 50%, #6b4724 70%, #3e2810);
		box-shadow: 4px 0 8px -2px rgb(0 0 0 / 0.35);
		z-index: 1;
	}
	.stange.links {
		left: 14px;
	}
	.stange.rechts {
		right: 14px;
	}
	/* Unten in die Wiese gesteckt: ein Grasbüschel verdeckt den Übergang. */
	.stange::after {
		content: '';
		position: absolute;
		left: -16px;
		right: -16px;
		bottom: -6px;
		height: 22px;
		background: radial-gradient(ellipse at 50% 100%, rgb(40 70 30 / 0.55), transparent 70%);
	}
	.knauf {
		position: absolute;
		top: -14px;
		left: 50%;
		width: 24px;
		height: 24px;
		translate: -50% 0;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #b98a52, #7a522a 55%, #4a2f14);
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.4);
	}
	.seil {
		position: absolute;
		top: 12px;
		left: 22px;
		right: 22px;
		width: calc(100% - 44px);
		height: 34px;
		overflow: visible;
		z-index: 2;
	}
	.seil path {
		fill: none;
		stroke: #c9ad7c;
		stroke-width: 5;
		vector-effect: non-scaling-stroke;
		filter: drop-shadow(0 2px 1px rgb(0 0 0 / 0.35));
	}
	/* Gedrehtes Seil: feine Schrägstriche. */
	.seil .drall {
		stroke: #8f7347;
		stroke-width: 5;
		stroke-dasharray: 2 4;
		filter: none;
	}

	.banner {
		position: relative;
		z-index: 1;
	}
	.schlaufen {
		position: relative;
		z-index: 3;
		display: flex;
		justify-content: space-around;
		height: 22px;
		margin: -6px 30px -10px;
	}
	.schlaufen span {
		width: 26px;
		height: 22px;
		border-radius: 12px 12px 4px 4px;
		background: linear-gradient(var(--filz-dunkel), var(--filz));
		box-shadow:
			inset 0 3px 3px rgb(0 0 0 / 0.35),
			0 1px 2px rgb(0 0 0 / 0.3);
	}
	.filz {
		position: relative;
		box-sizing: border-box;
		/* Feste Größe für jedes Kind (zwei Reihen à vier Aufnäher). */
		min-height: 620px;
		padding: 30px clamp(20px, 3vw, 44px) 44px;
		border-radius: 4px 4px 0 0;
		color: var(--garn);
		background-color: var(--filz);
		background-image:
			/* Filzfasern */
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.4' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 0.85  0 0 0 0 0.7  0 0 0 0.12 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E"),
			/* Licht von oben links, Falten */
			linear-gradient(105deg, rgb(255 200 140 / 0.12), transparent 45%),
			repeating-linear-gradient(
				90deg,
				transparent 0 120px,
				rgb(0 0 0 / 0.05) 160px,
				transparent 200px
			),
			linear-gradient(rgb(0 0 0 / 0.18), transparent 60px);
		box-shadow:
			0 30px 40px -18px rgb(0 0 0 / 0.55),
			inset 0 -30px 40px -30px rgb(0 0 0 / 0.35);
	}
	/* Umlaufende Naht in Garnfarbe. */
	.filz::before {
		content: '';
		position: absolute;
		inset: 12px 12px 14px;
		border: 2px dashed rgb(241 226 191 / 0.55);
		border-radius: 3px;
		pointer-events: none;
	}
	.kopf {
		position: relative;
		text-align: center;
		margin-bottom: 22px;
	}
	/* Aufgestickt: helle Schrift mit leichtem Relief. */
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(28px, 3.2cqi, 40px);
		line-height: 1.1;
		color: var(--garn);
		text-shadow:
			0 1px 0 rgb(255 255 255 / 0.25),
			0 -1px 0 rgb(0 0 0 / 0.35),
			0 3px 6px rgb(0 0 0 / 0.3);
	}
	.unter {
		margin: 6px 0 0;
		font-size: var(--text-mittel);
		color: #f3d9b2;
	}
	.jahr {
		display: flex;
		justify-content: center;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		margin: 12px 0 0;
	}
	/* Jahr als aufgenähtes Stoffband. */
	.band {
		padding: 4px 16px;
		border-radius: 3px;
		background: #f1e2bf;
		color: var(--filz-dunkel);
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.06em;
		box-shadow:
			0 0 0 2px #f1e2bf,
			0 0 0 3px rgb(108 32 28 / 0.6),
			0 2px 3px 3px rgb(0 0 0 / 0.2);
		outline: 1px dashed rgb(108 32 28 / 0.55);
		outline-offset: -4px;
	}
	.tuchnr {
		font-size: var(--text-klein);
		font-weight: 700;
		color: #f3d9b2;
	}

	/* --- Aufnäher --- */
	.flecken {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 22px 16px;
		animation: einblenden 0.35s ease-out;
	}
	@keyframes einblenden {
		from {
			opacity: 0;
		}
	}
	.fleck {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		min-height: 44px;
		padding: 6px 4px 8px;
		border: 0;
		border-radius: 14px;
		background: transparent;
		font: inherit;
		color: inherit;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.fleck:hover {
		background: rgb(255 255 255 / 0.07);
	}
	.fleck:focus-visible {
		outline: 3px solid #fdc638;
		outline-offset: 2px;
	}
	.bild {
		position: relative;
		display: block;
		width: 96px;
		height: 96px;
		rotate: var(--neigung, 0deg);
		animation: aufnaehen 0.55s cubic-bezier(0.3, 1.45, 0.5, 1) calc(0.1s + var(--i, 0) * 0.07s)
			backwards;
	}
	.bild img {
		display: block;
		width: 96px;
		height: 96px;
		filter: drop-shadow(0 3px 2px rgb(0 0 0 / 0.45));
	}
	/* Sichtbare Stiche rundherum: der Aufnäher ist aufgenäht. */
	.bild::after {
		content: '';
		position: absolute;
		inset: -5px;
		border-radius: 50%;
		border: 2px dashed rgb(241 226 191 / 0.7);
		pointer-events: none;
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.5;
			rotate: calc(var(--neigung, 0deg) - 30deg);
		}
	}
	/* Kartonanhänger hängt an einem Faden mittig unter dem Aufnäher. */
	.anhaenger {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 150px);
		margin-top: 22px;
		padding: 16px 10px 8px;
		border-radius: 4px;
		background: linear-gradient(rgb(255 255 255 / 0.25), transparent 40%), var(--karton, #f3e6c8);
		color: var(--karton-tinte);
		text-align: center;
		rotate: var(--schief, 0deg);
		transform-origin: 50% -22px;
		box-shadow: 0 3px 4px rgb(0 0 0 / 0.35);
	}
	/* Loch mit Öse */
	.anhaenger::before {
		content: '';
		position: absolute;
		left: 50%;
		top: 5px;
		width: 7px;
		height: 7px;
		translate: -50% 0;
		border-radius: 50%;
		background: var(--filz-dunkel);
		box-shadow: 0 0 0 2px rgb(255 255 255 / 0.55);
	}
	/* Faden zum Aufnäher */
	.anhaenger::after {
		content: '';
		position: absolute;
		left: 50%;
		top: -22px;
		width: 1.5px;
		height: 30px;
		translate: -50% 0;
		background: #e7d2a6;
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.3);
		z-index: -1;
	}
	.anhaenger strong {
		display: block;
		font-size: var(--text-klein);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.anhaenger .tag,
	.anhaenger > span {
		display: block;
		margin-top: 2px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		color: var(--karton-leise);
	}
	.neu-marke {
		position: absolute;
		top: 0;
		right: 8%;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: var(--tinte);
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.25);
	}
	/* Freier Platz: mit Kreide vorgezeichnet. */
	.frei {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 6px 4px 8px;
	}
	.platz {
		display: grid;
		place-items: center;
		width: 96px;
		height: 96px;
		border-radius: 50%;
		border: 2px dashed rgb(241 226 191 / 0.6);
		background: rgb(0 0 0 / 0.08);
	}
	.platz svg {
		width: 34px;
		height: 34px;
		fill: none;
		stroke: rgb(241 226 191 / 0.7);
		stroke-width: 1.4;
		stroke-linejoin: round;
	}
	.anhaenger.leer {
		background: transparent;
		color: var(--garn);
		box-shadow: inset 0 0 0 1px rgb(241 226 191 / 0.5);
		rotate: 0deg;
	}
	.anhaenger.leer > span {
		color: #f3d9b2;
	}
	.anhaenger.leer::before {
		background: rgb(241 226 191 / 0.5);
	}
	.hinweis {
		margin: 18px 0 0;
		text-align: center;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-size: 20px;
		color: #f3d9b2;
	}

	/* --- Zipfel und Quasten --- */
	.quasten {
		position: relative;
		display: flex;
		height: 34px;
		filter: drop-shadow(0 10px 8px rgb(0 0 0 / 0.35));
	}
	.quasten span {
		position: relative;
		flex: 1;
	}
	/* Zipfel: Dreieck aus Filz. */
	.quasten span::before {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(rgb(0 0 0 / 0.25), transparent 50%), var(--filz);
		clip-path: polygon(0 0, 100% 0, 50% 100%);
	}
	/* Quaste an der Spitze: Kordel und Fransen. */
	.quasten span::after {
		content: '';
		position: absolute;
		left: 50%;
		top: calc(100% - 4px);
		width: 10px;
		height: 22px;
		translate: -50% 0;
		border-radius: 3px 3px 5px 5px;
		background: repeating-linear-gradient(90deg, #e9c46a 0 2px, #c99a3c 2px 3px);
	}

	.fuss {
		box-sizing: border-box;
		width: min(100%, 560px);
		margin-top: 30px;
		padding: 4px 8px;
		border-radius: var(--radius-pille);
		background: rgb(255 250 238 / 0.82);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.6),
			0 8px 24px -12px rgb(0 0 0 / 0.35);
		backdrop-filter: blur(8px);
	}
	.fuss:empty {
		display: none;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@container tuch (max-width: 899px) {
		.flecken {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.filz {
			min-height: 0;
		}
	}
	@container tuch (max-width: 599px) {
		.gestell {
			padding: 26px 22px 0;
		}
		.stange {
			width: 10px;
			bottom: -60px;
		}
		.stange.links {
			left: 4px;
		}
		.stange.rechts {
			right: 4px;
		}
		.knauf {
			width: 16px;
			height: 16px;
			top: -9px;
		}
		.seil {
			left: 9px;
			right: 9px;
			width: calc(100% - 18px);
		}
		.filz {
			padding: 26px 14px 36px;
		}
		.flecken {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 18px 8px;
		}
		.lager {
			padding-bottom: 200px;
		}
		.bild,
		.bild img,
		.platz {
			width: 74px;
			height: 74px;
		}
		.anhaenger {
			margin-top: 16px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flecken,
		.bild {
			animation: none;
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
