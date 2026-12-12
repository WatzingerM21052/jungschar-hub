<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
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
		tagLang,
		wessenVon,
		type PassAbzeichen,
		type PassFilter,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { monatJahr } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Aufnähertuch (Pass-Rework 12.12., Entwurf B): Am Abend
	 * beim Lagerfeuer hängt ein Filztuch zwischen zwei Stangen, die Aufnäher
	 * tragen Kartonanhänger mit Name und Tag. Antippen öffnet die Erinnerung
	 * daneben. Je Jungscharjahr eigene Tücher zu acht Plätzen; Wegweiser und
	 * Pfeile wie im Heft. Ohne Zähler (Brief §11.4).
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
	const detailId = `tuch-detail-${uid}`;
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
	let gewaehltId = $state<string | null>(null);
	const gewaehlt = $derived(blatt.abzeichen.find((a) => a.id === gewaehltId));

	function gehe(i: number) {
		const ziel = Math.max(0, Math.min(blaetter.length - 1, i));
		if (ziel === index) return;
		gewuenscht = ziel;
		gewaehltId = null;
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
	);
	// Anhänger in warmen Kartonfarben, abwechselnd.
	const KARTON = ['#f1e7d2', '#efd9a8', '#e9dcc0', '#f3e2b8'];
	const sterne = [
		[6, 8, 1.6],
		[17, 4, 1.2],
		[29, 11, 1.8],
		[41, 3, 1.3],
		[52, 9, 1.1],
		[66, 5, 1.7],
		[78, 13, 1.2],
		[88, 6, 1.4],
		[95, 16, 1],
		[3, 20, 1.3],
		[36, 18, 1],
		[72, 22, 1.1]
	];
</script>

<section class="tuch-szene" aria-labelledby={titelId}>
	<PassWege
		{blaetter}
		{index}
		{abzeichen}
		{filter}
		{wessen}
		wort="Tuch"
		onfilter={filterSetzen}
		ongehe={gehe}
		onfinden={finden}
	/>

	<div class="nacht">
		<svg
			class="himmel"
			viewBox="0 0 100 60"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
		>
			<g fill="#e6f1f2">
				{#each sterne as [x, y, r] (`${x}-${y}`)}<circle cx={x} cy={y + 2} r={r * 0.07} />{/each}
			</g>
			<circle cx="86" cy="15" r="2.6" fill="#f1e7d2" />
			<circle cx="87.1" cy="14.2" r="2.35" fill="#0b2f36" />
			<path d="M0 44 C18 39 34 42 52 39 S86 36 100 40 V60 H0Z" fill="#0d3a3f" />
			<path d="M0 50 C22 47 42 49 62 47 S90 46 100 48 V60 H0Z" fill="#0a2b2e" />
			<ellipse cx="88" cy="55" rx="20" ry="6" fill="#fdc638" opacity="0.1" />
			<ellipse cx="88" cy="55.5" rx="10" ry="3" fill="#fdc638" opacity="0.16" />
		</svg>
		<!-- Lagerfeuer rechts unten -->
		<svg class="feuer" viewBox="-50 -80 100 100" aria-hidden="true">
			<path
				d="M-40 18 L40 -2 M-40 -2 L40 18"
				stroke="#5a3a1c"
				stroke-width="10"
				stroke-linecap="round"
			/>
			<path
				class="flamme"
				d="M0 -70 C18 -40 26 -22 22 0 C18 14 -18 14 -22 0 C-26 -20 -10 -40 0 -70Z"
				fill="#f08a24"
			/>
			<path
				class="flamme innen"
				d="M2 -40 C12 -22 14 -10 10 2 C6 10 -8 10 -10 2 C-12 -10 -6 -24 2 -40Z"
				fill="#fdc638"
			/>
		</svg>

		<div class="buehne">
			<div class="rahmen">
				<div class="filz">
					<div class="kopf">
						<h2 id={titelId}>{wessen} Aufnähertuch</h2>
						<p>{unterzeile}</p>
						<p class="jahr">
							Jungscharjahr {jahrText(blatt.jahr)}{#if blatt.imJahr > 1}&nbsp;· Tuch {blatt.nr + 1} von
								{blatt.imJahr}{/if}
						</p>
					</div>
					{#key index}
						<ul class="flecken">
							{#each blatt.abzeichen as a, i (a.id)}
								<li>
									<button
										type="button"
										class="fleck"
										class:gewaehlt={gewaehltId === a.id}
										aria-expanded={gewaehltId === a.id}
										aria-controls={detailId}
										onclick={() => (gewaehltId = gewaehltId === a.id ? null : a.id)}
									>
										<span class="bild" style:--neigung="{neigung(i)}deg" style:--i={i}>
											<img
												src={asset(abzeichenBild(a.motiv ?? a.id))}
												alt=""
												width="92"
												height="92"
											/>
										</span>
										<span class="anhaenger" style:background={KARTON[i % KARTON.length]}>
											<strong
												>{a.titel}{#if istNeu(a)}<span class="unsichtbar">, neu</span>{/if}</strong
											>
											<span>{tagLang(a.datum)}</span>
										</span>
										{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
									</button>
								</li>
							{/each}
							{#if blatt.frei}
								<li class="fleck frei">
									<span class="bild"
										><img src={asset(abzeichenBild('frei'))} alt="" width="92" height="92" /></span
									>
									<span class="anhaenger"><strong>noch frei</strong><span>bald</span></span>
								</li>
							{/if}
						</ul>
					{/key}
				</div>
			</div>

			<aside class="erinnerung" id={detailId} aria-live="polite">
				{#if gewaehlt}
					{#if istNeu(gewaehlt)}<span class="neu-klein">Neu</span>{/if}
					<h3>{ohneTrenner(gewaehlt.titel)}</h3>
					<p class="wann">{tagLang(gewaehlt.datum)}</p>
					<p class="satz"><span>Woran es erinnert:</span> {gewaehlt.wofuer}</p>
					<button
						type="button"
						class="zu"
						aria-label="Erinnerung schließen"
						onclick={() => (gewaehltId = null)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
					</button>
				{:else if blatt.abzeichen.length}
					<p class="tipp">Tippe auf einen Aufnäher und sieh, woran er erinnert.</p>
				{:else}
					<p class="tipp">Am Tuch ist noch Platz für das nächste Erlebnis.</p>
				{/if}
			</aside>
		</div>

		<div class="fuss">
			<PassUmblaettern
				{blaetter}
				{index}
				was="Durch die Tücher blättern"
				ton="dunkel"
				wort="Tuch"
				ongehe={gehe}
			/>
		</div>
	</div>
</section>

<style>
	.tuch-szene {
		--tinte: #15282a;
		--karton-tinte: #3d2c12;
		--karton-leise: #6e5226;
	}
	.nacht {
		position: relative;
		overflow: hidden;
		padding: clamp(18px, 3vw, 36px) clamp(12px, 4vw, 48px) clamp(14px, 2vw, 24px);
		border-radius: var(--radius-gross);
		background: linear-gradient(to bottom, #082a30, #0b2f36 55%, #0a2b2e);
		color: #f1e7d2;
	}
	.himmel {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.feuer {
		position: absolute;
		right: 4%;
		bottom: 18px;
		width: 92px;
		filter: drop-shadow(0 0 22px rgb(253 198 56 / 0.55));
	}
	.flamme {
		transform-origin: 0 10px;
		animation: flackern 2.4s ease-in-out infinite alternate;
	}
	.flamme.innen {
		animation-duration: 1.7s;
	}
	@keyframes flackern {
		0% {
			scale: 1 1;
		}
		50% {
			scale: 0.94 1.06;
		}
		100% {
			scale: 1.04 0.96;
		}
	}

	.buehne {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 260px;
		gap: clamp(16px, 3vw, 36px);
		align-items: center;
	}
	/* Zwei Stangen und eine Schnur, daran hängt der Filz. */
	.rahmen {
		position: relative;
		padding: 22px 30px 0;
	}
	.rahmen::before,
	.rahmen::after {
		content: '';
		position: absolute;
		top: 0;
		bottom: -40px;
		width: 12px;
		border-radius: 4px;
		background: linear-gradient(to right, #6b4724, #5a3a1c 60%, #46300f);
	}
	.rahmen::before {
		left: 0;
	}
	.rahmen::after {
		right: 0;
	}
	.filz {
		position: relative;
		padding: 26px clamp(16px, 3vw, 36px) 64px;
		background-color: #7f2a28;
		background-image:
			radial-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1.5px),
			linear-gradient(115deg, rgb(255 190 110 / 0.08), transparent 50%);
		background-size:
			5px 5px,
			100% 100%;
		clip-path: polygon(
			0 0,
			100% 0,
			100% calc(100% - 26px),
			87.5% 100%,
			75% calc(100% - 26px),
			62.5% 100%,
			50% calc(100% - 26px),
			37.5% 100%,
			25% calc(100% - 26px),
			12.5% 100%,
			0 calc(100% - 26px)
		);
		filter: drop-shadow(0 24px 30px rgb(0 0 0 / 0.55));
	}
	.filz::before {
		content: '';
		position: absolute;
		inset: 10px 10px 44px;
		border: 2px dashed rgb(241 231 210 / 0.45);
		pointer-events: none;
	}
	.kopf {
		position: relative;
		text-align: center;
		margin-bottom: 20px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(26px, 3vw, 36px);
		color: #f1e7d2;
	}
	.kopf p {
		margin: 4px 0 0;
		font-size: 14px;
		color: #f0dbb4;
	}
	.kopf .jahr {
		font-weight: 700;
		letter-spacing: 0.04em;
	}
	.flecken {
		position: relative;
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 18px 14px;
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
		gap: 8px;
		width: 100%;
		min-height: 44px;
		padding: 4px;
		border: 2px solid transparent;
		border-radius: 14px;
		background: transparent;
		font: inherit;
		color: inherit;
		cursor: pointer;
	}
	button.fleck:hover {
		background: rgb(255 255 255 / 0.06);
	}
	.fleck.gewaehlt {
		border-color: #fdc638;
		background: rgb(255 255 255 / 0.08);
	}
	button.fleck:focus-visible,
	.zu:focus-visible {
		outline: 3px solid #fdc638;
		outline-offset: 2px;
	}
	.bild {
		display: block;
		width: 92px;
		height: 92px;
		rotate: var(--neigung, 0deg);
		animation: aufnaehen 0.55s cubic-bezier(0.3, 1.45, 0.5, 1) calc(0.1s + var(--i, 0) * 0.08s)
			backwards;
	}
	.bild img {
		display: block;
		width: 92px;
		height: 92px;
		filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.4));
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.5;
			rotate: calc(var(--neigung, 0deg) - 30deg);
		}
	}
	.anhaenger {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 140px);
		padding: 6px 8px 6px 20px;
		border-radius: 3px 8px 8px 3px;
		color: var(--karton-tinte);
		text-align: left;
		box-shadow: 0 2px 3px rgb(0 0 0 / 0.3);
	}
	.anhaenger::before {
		content: '';
		position: absolute;
		left: 7px;
		top: 50%;
		width: 7px;
		height: 7px;
		margin-top: -4px;
		border-radius: 50%;
		background: #7f2a28;
	}
	.anhaenger strong {
		display: block;
		font-size: 13px;
		line-height: 1.2;
		hyphens: manual;
		overflow-wrap: anywhere;
	}
	.anhaenger > span {
		display: block;
		font-size: 11px;
		color: var(--karton-leise);
	}
	.frei {
		cursor: default;
	}
	.frei .bild img {
		opacity: 0.55;
		filter: none;
	}
	.frei .anhaenger {
		background: rgb(241 231 210 / 0.15);
		color: #f1e7d2;
		box-shadow: inset 0 0 0 1px rgb(241 231 210 / 0.4);
	}
	.frei .anhaenger > span {
		color: #f0dbb4;
	}
	.neu-marke {
		position: absolute;
		top: 0;
		right: 6%;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: var(--tinte);
		font-size: 11px;
		font-weight: 700;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.25);
	}

	.erinnerung {
		position: relative;
		box-sizing: border-box;
		min-height: 140px;
		padding: 18px 18px 20px;
		border-radius: 14px;
		background: #fffaf0;
		color: var(--tinte);
		box-shadow: 0 20px 40px -12px rgb(0 0 0 / 0.6);
	}
	.erinnerung h3 {
		margin: 8px 40px 2px 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		color: #0b4a50;
	}
	.erinnerung p {
		margin: 0;
	}
	.erinnerung .wann {
		font-size: 13px;
		color: #4e6567;
	}
	.erinnerung .satz {
		margin-top: 14px;
		font-size: 14px;
		line-height: 1.5;
	}
	.erinnerung .satz span {
		font-weight: 700;
	}
	.tipp {
		font-size: 14px;
		line-height: 1.5;
		color: #4e6567;
	}
	.neu-klein {
		display: inline-block;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		font-size: 11px;
		font-weight: 700;
	}
	.zu {
		position: absolute;
		top: 10px;
		right: 10px;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: #4e6567;
		cursor: pointer;
	}
	.zu:hover {
		background: #f3ead6;
	}
	.zu svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
	}
	.fuss {
		position: relative;
		margin-top: 52px;
		max-width: calc(100% - 300px);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (max-width: 999px) {
		.buehne {
			grid-template-columns: 1fr;
		}
		.fuss {
			max-width: none;
			margin-top: 20px;
		}
		.flecken {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.feuer {
			width: 64px;
			bottom: auto;
			top: 12px;
		}
	}
	@media (max-width: 599px) {
		.rahmen {
			padding: 16px 16px 0;
		}
		.rahmen::before,
		.rahmen::after {
			width: 8px;
		}
		.flecken {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.feuer {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flamme,
		.flecken,
		.bild {
			animation: none;
		}
	}
</style>
