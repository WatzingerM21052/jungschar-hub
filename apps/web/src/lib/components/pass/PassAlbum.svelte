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
		passBlaetter,
		tagLang,
		wessenVon,
		type PassAbzeichen,
		type PassFilter,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { JZ_NAME, jahreszeit, monatJahr, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Erinnerungsalbum (Pass-Rework 12.12., Entwurf C): Jedes
	 * Abzeichen ist eine Fotokarte mit Jahreszeit-Bild, Tag und dem Satz, woran
	 * es erinnert. Alles steht gleich auf der Karte, Antippen braucht es nicht.
	 * Je Jungscharjahr eigene Albumseiten zu acht Karten; Wegweiser und Pfeile
	 * wie im Heft. Ohne Zähler (Brief §11.4).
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
	const titelId = `album-${uid}`;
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
	let markiertId = $state<string | null>(null);

	function gehe(i: number) {
		gewuenscht = Math.max(0, Math.min(blaetter.length - 1, i));
		markiertId = null;
	}
	function filterSetzen(f: PassFilter) {
		filter = f;
		gewuenscht = null;
		markiertId = null;
	}
	function finden(id: string) {
		if (gefiltert && !sichtbar.some((a) => a.id === id)) filter = OHNE_FILTER;
		const i = blattMit(blaetter, id);
		if (i < 0) return;
		gehe(i);
		markiertId = id;
	}

	const seitText = $derived(
		angaben.jungschar
			? `Bei der Jungschar seit ${monatJahr(angaben.jungschar)}`
			: angaben.minis
				? `Bei den Minis seit ${monatJahr(angaben.minis)}`
				: `Dabei seit ${monatJahr(seit)}`
	);
	const jz = (a: PassAbzeichen): Jahreszeit => jahreszeit(Number(a.datum.slice(5, 7)) - 1);
	// Grund und Hügel je Jahreszeit (wie die Bänder der Wanderkarte).
	const FARBE: Record<Jahreszeit, { grund: string; huegel: string; text: string }> = {
		herbst: { grund: '#f6e6c8', huegel: '#e0b878', text: '#6e5226' },
		winter: { grund: '#dcecf0', huegel: '#ffffff', text: '#0b4a50' },
		fruehling: { grund: '#f8e3ec', huegel: '#9fcf8f', text: '#7d1f4d' },
		sommer: { grund: '#def0d6', huegel: '#7fb86a', text: '#2c5e30' }
	};
</script>

<section class="album hell-bleiben" aria-labelledby={titelId}>
	<PassWege
		{blaetter}
		{index}
		{abzeichen}
		{filter}
		{wessen}
		wort="Seite"
		onfilter={filterSetzen}
		ongehe={gehe}
		onfinden={finden}
	/>

	<div class="seite">
		<header>
			<div>
				<p class="marke">Abenteuer-Pass · Erinnerungsalbum</p>
				<h2 id={titelId}>{wessen} Erinnerungen</h2>
				<p class="unter">{seitText}{kind.gruppen ? ` · ${kind.gruppen}` : ''}</p>
			</div>
			<p class="jahr">
				Jungscharjahr {jahrText(blatt.jahr)}{#if blatt.imJahr > 1}<span
						>Seite {blatt.nr + 1} von {blatt.imJahr}</span
					>{/if}
			</p>
		</header>

		{#key index}
			<ul class="karten">
				{#each blatt.abzeichen as a, i (a.id)}
					{@const f = FARBE[jz(a)]}
					<li
						class="karte"
						class:markiert={markiertId === a.id}
						style:--neigung="{neigung(i) * 0.4}deg"
						style:--i={i}
					>
						<span class="foto" style:background={f.grund}>
							<svg viewBox="0 0 168 40" preserveAspectRatio="none" aria-hidden="true">
								<path d="M0 26 C30 14 60 30 90 20 S140 12 168 22 V40 H0Z" fill={f.huegel} />
							</svg>
							<img src={asset(abzeichenBild(a.motiv ?? a.id))} alt="" width="84" height="84" />
							<span class="jz" style:color={f.text}>{JZ_NAME[jz(a)]}</span>
						</span>
						<span class="text">
							<strong
								>{a.titel}{#if istNeu(a)}<span class="unsichtbar">, neu</span>{/if}</strong
							>
							<span class="wann">{tagLang(a.datum)}</span>
							<span class="satz">{a.wofuer}</span>
						</span>
						{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
					</li>
				{/each}
				{#if blatt.frei}
					<li class="karte frei">
						<span class="foto">
							<img src={asset(abzeichenBild('frei'))} alt="" width="84" height="84" />
						</span>
						<span class="text">
							<strong>noch frei</strong>
							<span class="satz"
								>Hier kommt die {abzeichen.length ? 'nächste' : 'erste'} Erinnerung hin.</span
							>
						</span>
					</li>
				{/if}
			</ul>
		{/key}

		<div class="fuss">
			<PassUmblaettern {blaetter} {index} was="Im Album blättern" wort="Seite" ongehe={gehe} />
		</div>
	</div>
</section>

<style>
	.album {
		--tinte: #15282a;
		--tinte-leise: #4e6567;
		--petrol: #0b4a50;
	}
	.seite {
		padding: clamp(20px, 3.5vw, 44px) clamp(14px, 4vw, 52px) clamp(14px, 2vw, 24px);
		border-radius: var(--radius-gross);
		background: radial-gradient(circle at 12% 0%, rgb(255 255 255 / 0.9), transparent 55%), #f3f7f6;
		box-shadow:
			0 0 0 1px #d5e3e2,
			0 12px 30px -16px rgb(11 74 80 / 0.35);
		color: var(--tinte);
		display: flex;
		flex-direction: column;
		gap: 26px;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px 24px;
	}
	.marke {
		margin: 0 0 6px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #6e5226;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(30px, 3.6vw, 42px);
		line-height: 1.05;
		color: var(--petrol);
	}
	.unter {
		margin: 6px 0 0;
		font-size: 14px;
		color: var(--tinte-leise);
	}
	.jahr {
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		padding: 8px 18px;
		border-radius: var(--radius-pille);
		background: #fff;
		box-shadow: inset 0 0 0 1px #d5e3e2;
		font-weight: 700;
		color: var(--petrol);
	}
	.jahr span {
		font-size: 12px;
		font-weight: 500;
		color: var(--tinte-leise);
	}

	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 24px 20px;
		align-items: start;
	}
	.karte {
		position: relative;
		padding: 8px 8px 14px;
		border-radius: 6px;
		background: #fff;
		rotate: var(--neigung, 0deg);
		box-shadow:
			0 10px 22px -10px rgb(11 74 80 / 0.35),
			0 1px 2px rgb(0 0 0 / 0.08);
		animation: einkleben 0.5s cubic-bezier(0.3, 1.3, 0.5, 1) calc(0.05s + var(--i, 0) * 0.07s)
			backwards;
		transition: box-shadow 0.2s;
	}
	@keyframes einkleben {
		from {
			opacity: 0;
			translate: 0 14px;
		}
	}
	.karte.markiert {
		box-shadow:
			0 0 0 3px #007883,
			0 14px 28px -10px rgb(11 74 80 / 0.45);
	}
	.foto {
		position: relative;
		display: grid;
		place-items: center;
		height: 124px;
		border-radius: 3px;
		background: #eef3f2;
		overflow: hidden;
	}
	.foto svg {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
		height: 40px;
	}
	.foto img {
		position: relative;
		width: 84px;
		height: 84px;
		filter: drop-shadow(0 3px 2px rgb(0 0 0 / 0.2));
	}
	.jz {
		position: absolute;
		top: 6px;
		left: 8px;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.text {
		display: block;
		padding: 12px 6px 0;
	}
	.text strong {
		display: block;
		font-size: 16px;
		line-height: 1.2;
		color: var(--petrol);
		hyphens: manual;
		overflow-wrap: anywhere;
	}
	.wann {
		display: block;
		margin-top: 2px;
		font-size: 12px;
		color: var(--tinte-leise);
	}
	.satz {
		display: block;
		margin-top: 8px;
		font-size: 13px;
		line-height: 1.4;
	}
	.frei {
		background: transparent;
		box-shadow: inset 0 0 0 2px #c9d6d5;
		border: 0;
	}
	.frei .foto img {
		opacity: 0.6;
		filter: none;
	}
	.frei .text strong {
		color: #5d7173;
		font-weight: 500;
	}
	.frei .satz {
		color: var(--tinte-leise);
	}
	.neu-marke {
		position: absolute;
		top: -8px;
		right: -8px;
		padding: 3px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: var(--tinte);
		font-size: 11px;
		font-weight: 700;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.15);
	}
	.fuss {
		border-top: 1px solid #d5e3e2;
		padding-top: 10px;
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
	@media (max-width: 899px) {
		.karten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 18px 14px;
		}
		.jahr {
			align-items: flex-start;
		}
	}
	@media (max-width: 380px) {
		.foto {
			height: 104px;
		}
		.foto img {
			width: 70px;
			height: 70px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.karte {
			animation: none;
		}
	}
</style>
