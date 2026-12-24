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
		tagLang,
		wessenVon,
		zeitVon,
		type PassAbzeichen,
		type PassFilter,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { monatJahr, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Fotoalbum (Pass-Rework 12.12., Entwurf C mit den
	 * Details vom 8.12.): ein in Leinen gebundenes Album mit dunklen
	 * Kartonseiten liegt in der Landschaft der Startseite. Jedes Abzeichen ist
	 * ein Foto mit Fotoecken und einer Landschaft der Jahreszeit, der Aufnäher
	 * ist in die Ecke des Fotos genäht; darunter steht in weißer Handschrift,
	 * was es war und woran es erinnert. Antippen öffnet denselben Dialog wie im
	 * Heft. Je Jungscharjahr eigene Seiten zu acht Fotos, feste Größe für jedes
	 * Kind (auch mit keinem oder 100 000 Abzeichen). Ohne Zähler (Brief §11.4).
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

	// Dialog: blättert durch alle Abzeichen in Album-Reihenfolge.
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

	const seitText = $derived(
		angaben.jungschar
			? `Bei der Jungschar seit ${monatJahr(angaben.jungschar)}`
			: angaben.minis
				? `Bei den Minis seit ${monatJahr(angaben.minis)}`
				: `Dabei seit ${monatJahr(seit)}`
	);

	// Landschaft je Jahreszeit (dieselben Farben wie im Dialog).
	const FOTO: Record<Jahreszeit, { himmel: [string, string]; fern: string; nah: string }> = {
		herbst: { himmel: ['#fde3b8', '#f3b26a'], fern: '#d9823b', nah: '#a9531e' },
		winter: { himmel: ['#e6f0f7', '#b4cfe3'], fern: '#f4f8fb', nah: '#d6e4ee' },
		fruehling: { himmel: ['#eef8e9', '#c4e6c2'], fern: '#9ad18a', nah: '#5fa75a' },
		sommer: { himmel: ['#d7f0fb', '#94d2ef'], fern: '#8cc874', nah: '#4f9a4a' }
	};
	// Hügel leicht verschieden je Foto, damit nicht alle gleich aussehen.
	const HUEGEL = [
		[
			'M0 34 C18 22 34 30 52 24 S84 16 100 26 V60 H0Z',
			'M0 46 C22 38 40 48 62 42 S90 36 100 42 V60 H0Z'
		],
		[
			'M0 28 C20 34 38 18 58 22 S88 30 100 20 V60 H0Z',
			'M0 44 C26 48 44 36 66 40 S92 46 100 38 V60 H0Z'
		],
		[
			'M0 30 C14 20 30 22 46 28 S80 34 100 22 V60 H0Z',
			'M0 42 C18 46 38 40 58 44 S86 40 100 46 V60 H0Z'
		]
	];
</script>

<section class="album" aria-labelledby={titelId}>
	<div class="lager">
		<div class="brett">
			<div class="leiste">
				<PassWege
					{blaetter}
					{index}
					{abzeichen}
					{filter}
					{wessen}
					wort="Seite"
					ton="holz"
					onfilter={filterSetzen}
					ongehe={gehe}
					onfinden={finden}
				/>
			</div>

			<div class="buch">
				<!-- Ringbindung links -->
				<div class="bindung" aria-hidden="true">
					{#each { length: 7 }, i (i)}<span></span>{/each}
				</div>
				<div class="seite">
					<span class="klebeband links" aria-hidden="true"></span>
					<span class="klebeband rechts" aria-hidden="true"></span>
					<header>
						<div>
							<h2 id={titelId}>{wessen} Erinnerungen</h2>
							<p class="unter">{seitText}{kind.gruppen ? ` · ${kind.gruppen}` : ''}</p>
						</div>
						<p class="jahr">
							<span class="schild">Jungscharjahr {jahrText(blatt.jahr)}</span>
							{#if blatt.imJahr > 1}<span class="seitennr"
									>Seite {blatt.nr + 1} von {blatt.imJahr}</span
								>{/if}
						</p>
					</header>

					{#key index}
						<ul class="karten">
							{#each blatt.abzeichen as a, i (a.id)}
								{@const f = FOTO[zeitVon(a.datum)]}
								{@const [fern, nah] = HUEGEL[i % HUEGEL.length]}
								{@const z = zeitVon(a.datum)}
								{@const sx = 14 + ((i * 37) % 70)}
								<li class="karte" style:--neigung="{neigung(i) * 0.5}deg" style:--i={i}>
									<button type="button" class="abzug" onclick={() => (gewaehltId = a.id)}>
										<span
											class="foto"
											style:--himmel-a={f.himmel[0]}
											style:--himmel-b={f.himmel[1]}
										>
											<svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
												<circle
													cx={sx}
													cy="12"
													r={z === 'winter' ? 5 : 6}
													fill={z === 'winter' ? '#fbfdff' : z === 'herbst' ? '#fff1c9' : '#ffe58a'}
													opacity={z === 'winter' ? 0.8 : 1}
												/>
												<path d={fern} fill={f.fern} />
												<!-- Tannen am Hügel -->
												{#each [((i * 23) % 80) + 6, ((i * 23 + 9) % 80) + 6] as tx, k (k)}
													<path
														d="M{tx} {30 + k * 3} l4 10 h-8z M{tx} {35 + k * 3} l5 10 h-10z"
														fill={z === 'winter' ? '#5f7f87' : '#2f5a3e'}
													/>
												{/each}
												<path d={nah} fill={f.nah} />
												{#if i % 3 === 0}
													<!-- Zelt -->
													<path d="M70 50 l8 -11 l8 11z" fill="#c8641f" />
													<path d="M78 39 l-2 11 h4z" fill="#7a3a12" />
												{:else if i % 3 === 1}
													<!-- Kirchturm in der Ferne -->
													<path d="M24 40 v-9 l2.5 -5 l2.5 5 v9z" fill="#f4efe4" opacity=".85" />
												{/if}
												{#if z === 'winter'}
													{#each { length: 14 }, k (k)}
														<circle
															cx={(k * 29 + i * 7) % 100}
															cy={(k * 17) % 46}
															r=".9"
															fill="#fff"
														/>
													{/each}
												{:else if z === 'herbst'}
													{#each { length: 5 }, k (k)}
														<ellipse
															cx={((k * 31 + i * 11) % 96) + 2}
															cy={((k * 13) % 30) + 8}
															rx="1.6"
															ry=".8"
															fill={k % 2 ? '#e0a92a' : '#c8641f'}
															transform="rotate({k * 40} {((k * 31 + i * 11) % 96) + 2} {((k * 13) %
																30) +
																8})"
														/>
													{/each}
												{:else if z === 'fruehling'}
													{#each { length: 7 }, k (k)}
														<circle
															cx={((k * 17 + i * 5) % 96) + 2}
															cy={52 + (k % 3) * 2}
															r="1.1"
															fill={k % 2 ? '#f0a8c0' : '#fff'}
														/>
													{/each}
												{/if}
											</svg>
											<span class="glanz" aria-hidden="true"></span>
											<span class="ecke lo" aria-hidden="true"></span>
											<span class="ecke ro" aria-hidden="true"></span>
											<span class="ecke lu" aria-hidden="true"></span>
											<span class="ecke ru" aria-hidden="true"></span>
											<img
												class="aufnaeher"
												src={asset(abzeichenBild(a.motiv ?? a.id))}
												alt=""
												width="64"
												height="64"
											/>
										</span>

										<span class="schrift">
											<strong
												>{ohneTrenner(a.titel)}{#if istNeu(a)}<span class="unsichtbar">, neu</span
													>{/if}</strong
											>
											<span class="wann">{tagLang(a.datum)}</span>
										</span>
										{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
									</button>
								</li>
							{/each}
							{#if blatt.frei}
								<li class="karte frei">
									<span class="leerfeld" aria-hidden="true">
										<span class="ecke lo"></span>
										<span class="ecke ro"></span>
										<span class="ecke lu"></span>
										<span class="ecke ru"></span>
									</span>
									<span class="schrift">
										<strong>noch frei</strong>
										<span class="wann"
											>für die {abzeichen.length ? 'nächste' : 'erste'} Erinnerung</span
										>
									</span>
								</li>
							{/if}
						</ul>
					{/key}
				</div>
			</div>

			<div class="fuss" hidden={blaetter.length < 2}>
				<PassUmblaettern
					{blaetter}
					{index}
					was="Im Album blättern"
					ton="hell"
					wort="Seite"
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
	.album {
		container: album / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
		--tinte: #15282a;
		--karton: #2a2926;
		--kreide: #f4efe4;
		--kreide-leise: #c9c1b0;
		--leinen: #20474b;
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

	/* --- Album: Leinendeckel, Ringbindung, dunkle Kartonseite --- */
	.buch {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 1120px);
		padding: 14px 14px 14px 40px;
		border-radius: 10px 14px 14px 10px;
		background-color: var(--leinen);
		background-image:
			repeating-linear-gradient(0deg, rgb(255 255 255 / 0.04) 0 1px, transparent 1px 3px),
			repeating-linear-gradient(90deg, rgb(0 0 0 / 0.06) 0 1px, transparent 1px 3px),
			linear-gradient(120deg, rgb(255 255 255 / 0.1), transparent 40%);
		box-shadow:
			0 40px 50px -26px rgb(0 0 0 / 0.6),
			0 4px 10px rgb(0 0 0 / 0.25),
			inset 0 0 0 1px rgb(255 255 255 / 0.08);
	}
	.bindung {
		position: absolute;
		left: 10px;
		top: 30px;
		bottom: 30px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		z-index: 2;
	}
	.bindung span {
		width: 40px;
		height: 12px;
		border-radius: 6px;
		background: linear-gradient(#e8e8e8, #a9a9a9 45%, #6e6e6e 55%, #c8c8c8);
		box-shadow: 0 2px 3px rgb(0 0 0 / 0.45);
	}
	.seite {
		position: relative;
		box-sizing: border-box;
		/* Feste Seitengröße für jedes Kind (zwei Reihen à vier Fotos). */
		min-height: 640px;
		padding: 30px clamp(18px, 3cqi, 44px) 34px;
		border-radius: 4px 8px 8px 4px;
		color: var(--kreide);
		background-color: var(--karton);
		background-image:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E"),
			linear-gradient(90deg, rgb(0 0 0 / 0.35), transparent 40px),
			radial-gradient(ellipse at 70% 0%, rgb(255 255 255 / 0.05), transparent 60%);
		box-shadow:
			inset 0 0 0 1px rgb(0 0 0 / 0.4),
			2px 0 0 #3a3934,
			4px 0 0 #2f2e2a,
			6px 1px 0 #3a3934;
	}
	.klebeband {
		position: absolute;
		top: -10px;
		width: 92px;
		height: 26px;
		background: rgb(240 214 140 / 0.75);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
		mask: linear-gradient(90deg, transparent 0 3px, #000 3px calc(100% - 3px), transparent 0);
	}
	.klebeband.links {
		left: 22%;
		rotate: -4deg;
	}
	.klebeband.rechts {
		right: 18%;
		rotate: 3deg;
		background: rgb(180 214 210 / 0.75);
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 10px 20px;
		margin-bottom: 26px;
	}
	/* Mit weißem Gelstift geschrieben */
	h2 {
		margin: 0;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(32px, 3.6cqi, 46px);
		line-height: 1;
		color: var(--kreide);
		rotate: -1deg;
	}
	.unter {
		margin: 8px 0 0;
		font-size: var(--text-mittel);
		color: var(--kreide-leise);
	}
	.jahr {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		margin: 0;
	}
	/* Jahr auf einem eingeklebten Papierschild */
	.schild {
		white-space: nowrap;
		padding: 5px 14px;
		background: #f1e7d2;
		color: #3d2c12;
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.05em;
		rotate: 1.5deg;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.4);
	}
	.seitennr {
		white-space: nowrap;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-size: 18px;
		color: var(--kreide-leise);
	}

	/* --- Fotos --- */
	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 30px clamp(14px, 2.4cqi, 30px);
		animation: einblenden 0.35s ease-out;
	}
	@keyframes einblenden {
		from {
			opacity: 0;
		}
	}
	.karte {
		position: relative;
		rotate: var(--neigung, 0deg);
	}
	.abzug {
		position: relative;
		display: flex;
		flex-direction: column;
		width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.abzug:focus-visible {
		outline: 3px solid #fdc638;
		outline-offset: 6px;
		border-radius: 4px;
	}
	/* Abzug mit weißem Rand, Landschaft der Jahreszeit */
	.foto {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		border: 7px solid #fbfaf6;
		background: linear-gradient(var(--himmel-a), var(--himmel-b));
		box-shadow: 0 6px 10px -2px rgb(0 0 0 / 0.55);
		transition: box-shadow 0.2s;
	}
	.abzug:hover .foto {
		box-shadow:
			0 0 0 2px #fdc638,
			0 10px 16px -2px rgb(0 0 0 / 0.6);
	}
	.foto svg {
		position: absolute;
		inset: auto 0 0;
		width: 100%;
		height: 100%;
	}
	.glanz {
		position: absolute;
		inset: 0;
		background: linear-gradient(125deg, rgb(255 255 255 / 0.28), transparent 35%);
		pointer-events: none;
	}
	/* Fotoecken aus schwarzem Papier mit hellem Rand */
	.ecke {
		position: absolute;
		width: 20px;
		height: 20px;
		background: #1c1b19;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.08);
	}
	.ecke.lo {
		left: -11px;
		top: -11px;
		clip-path: polygon(0 0, 100% 0, 0 100%);
	}
	.ecke.ro {
		right: -11px;
		top: -11px;
		clip-path: polygon(0 0, 100% 0, 100% 100%);
	}
	.ecke.lu {
		left: -11px;
		bottom: -11px;
		clip-path: polygon(0 0, 100% 100%, 0 100%);
	}
	.ecke.ru {
		right: -11px;
		bottom: -11px;
		clip-path: polygon(100% 0, 100% 100%, 0 100%);
	}
	/* Der Aufnäher steckt in der Fotoecke rechts unten */
	.aufnaeher {
		position: absolute;
		right: -24px;
		bottom: -26px;
		z-index: 1;
		width: 72px;
		height: 72px;
		filter: drop-shadow(0 3px 3px rgb(0 0 0 / 0.5));
		rotate: 8deg;
		animation: aufkleben 0.5s cubic-bezier(0.3, 1.4, 0.5, 1) calc(0.12s + var(--i, 0) * 0.06s)
			backwards;
	}
	@keyframes aufkleben {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}
	/* Beschriftung in Handschrift */
	.schrift {
		display: block;
		margin-top: 12px;
		padding-right: 4px;
	}
	.schrift strong {
		display: block;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
		line-height: 1.1;
		color: var(--kreide);
		overflow-wrap: anywhere;
	}
	.schrift .wann {
		display: block;
		margin-top: 2px;
		font-size: var(--text-etikett);
		color: var(--kreide-leise);
	}
	.neu-marke {
		position: absolute;
		top: -10px;
		left: 8px;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: var(--tinte);
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.35);
	}
	/* Freier Platz: nur die Fotoecken warten */
	.leerfeld {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		border: 1.5px dashed rgb(244 239 228 / 0.3);
	}
	.leerfeld .ecke {
		background: #1c1b19;
	}
	.frei .schrift strong {
		color: var(--kreide-leise);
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

	@container album (max-width: 899px) {
		.karten {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.seite {
			min-height: 0;
		}
	}
	@container album (max-width: 599px) {
		.buch {
			padding: 8px 8px 8px 26px;
		}
		.bindung {
			left: 6px;
		}
		.bindung span {
			width: 28px;
			height: 9px;
		}
		.seite {
			padding: 26px 16px 24px;
		}
		.karten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 26px 18px;
		}
		.aufnaeher {
			width: 48px;
			height: 48px;
		}
		.schrift strong {
			font-size: var(--text-h3);
		}
		.klebeband {
			width: 64px;
		}
		.lager {
			padding-bottom: 200px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.karten,
		.aufnaeher {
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

	:global(:root[data-modus='dunkel']) .schild {
		background: #d9cfb8;
	}
	:global(:root[data-modus='dunkel']) .foto {
		border-color: #d6d1c4;
	}
</style>
