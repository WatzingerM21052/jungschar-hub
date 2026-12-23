<script lang="ts">
	import { asset } from '$app/paths';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { szeneBild } from '#lib/bilder.ts';
	import { urkundeText, type UrkundeDaten, type UrkundeStil } from '#lib/minis/urkunde.ts';

	/*
	 * Urkunde als A4-Blatt im Querformat (H8 Runde 2, 23.12.; vorher hoch,
	 * Issue #146). Drei Stile für Aufnahme, Jubiläum und Abschied:
	 * - feierlich: Papierton, doppelter Rahmen, Lorbeerkranz um die Zahl.
	 * - fröhlich: zwei Wimpelketten, Konfetti am Rand, gezackter Stempel.
	 * - Mit Bild: Kirchweg-Szene unten, Text im Himmel darüber.
	 * Das Blatt ist Papier: feste Farben, kein Dunkelmodus. Alle Maße hängen an
	 * der Breite des Blatts (`cqw`, --m entspricht 1 px bei 1123 px Breite).
	 * So sieht es am Handy, am PC und auf Papier gleich aus, nur anders groß.
	 */
	let { daten, stil }: { daten: UrkundeDaten; stil: UrkundeStil } = $props();
	const t = $derived(urkundeText(daten, stil));
	const zahl = $derived.by(() => {
		const [wert, ...wort] = (t.zahl ?? '').split(' ');
		return t.zahl ? { wert, wort: wort.join(' ') } : null;
	});
	// Lange Namen werden kleiner gesetzt, damit der Titel in einer Zeile bleibt.
	const gross = $derived(stil === 'feierlich' ? 76 : 94);
	const titelGroesse = $derived(
		Math.min(gross, (stil === 'froehlich' ? 1250 : 1560) / Math.max(1, t.titel.length))
	);

	// Lorbeer: ein Zweig als Blätterpaare auf einem Bogen, der zweite gespiegelt.
	const BLAETTER = Array.from({ length: 18 }, (_, n) => {
		const grad = 101 + Math.floor(n / 2) * 14;
		const a = (grad * Math.PI) / 180;
		return `translate(${(130 + 104 * Math.cos(a)).toFixed(1)} ${(130 + 104 * Math.sin(a)).toFixed(1)}) rotate(${grad + 180 + (n % 2 ? 38 : -38)})`;
	});

	const FARBEN = ['#b8312f', '#fdc638', '#007883', '#3b7a3f', '#6a3d9a'] as const;
	function kette(y0: number, h: number, anzahl: number, versatz: number) {
		const q = (s: number): [number, number] => [-10 + 1143 * s, y0 + 4 * h * s * (1 - s)];
		return {
			schnur: `M-10 ${y0}Q561.5 ${y0 + 2 * h} 1133 ${y0}`,
			fahnen: Array.from({ length: anzahl }, (_, i) => {
				const s = (i + 0.5) / anzahl;
				const [a, m, b] = [q(s - 0.34 / anzahl), q(s), q(s + 0.34 / anzahl)];
				return {
					d: `M${a.map(Math.round).join(' ')}L${b.map(Math.round).join(' ')}L${Math.round(m[0])} ${Math.round(m[1]) + 62}z`,
					farbe: FARBEN[(i + versatz) % FARBEN.length]
				};
			})
		};
	}
	const KETTEN = [kette(-12, 92, 15, 0), kette(24, 120, 13, 2)];
	// Konfetti nur an den Rändern, nie hinter Text oder Linien. Feste Folge statt Zufall.
	const KONFETTI = Array.from({ length: 40 }, (_, i) => {
		const links = i % 2 === 0;
		const x = 22 + ((i * 67) % 172);
		const y = 205 + ((i * 131) % 560);
		return { x: links ? x : 1123 - x, y, farbe: FARBEN[i % FARBEN.length], rund: i % 3 === 0, i };
	}).filter(({ x, y }) => y < 640 || x < 130 || x > 993);
	const ZACKEN = Array.from({ length: 40 }, (_, i) => {
		const r = i % 2 ? 92 : 80;
		const a = (i * Math.PI) / 20;
		return `${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`;
	}).join(' ');
</script>

<div class="rahmen">
	<article class="urkunde stil-{stil}" aria-label={t.titel} style:--titel={titelGroesse}>
		{#if stil === 'feierlich'}
			<span class="linie-aussen" aria-hidden="true"></span>
			<span class="linie-innen" aria-hidden="true"></span>
			<div class="inhalt">
				{#if zahl}<img class="zeichen" src={zeichen} alt="Jungschar-Zeichen" />{/if}
				<p class="ueberzeile">{t.ueberzeile}</p>
				<h1>{t.titel}</h1>
				{#if t.unterzeile}<p class="unterzeile">{t.unterzeile}</p>{/if}
				<div class="kranz">
					<svg viewBox="0 0 260 260" aria-hidden="true">
						{#each ['', 'translate(260 0) scale(-1 1)'] as seite (seite)}
							<g transform={seite}>
								<path
									d="M130 234A104 104 0 0 1 45.9 68.9"
									fill="none"
									stroke="#b08a50"
									stroke-width="2.5"
								/>
								{#each BLAETTER as b, i (b)}<path
										class="blatt"
										style:--i={i}
										d="M0 0C9 -9 9 -23 0 -34C-9 -23 -9 -9 0 0Z"
										fill="#b08a50"
										transform={b}
									/>{/each}
							</g>
						{/each}
					</svg>
					{#if zahl}<p class="zahl"><b>{zahl.wert}</b> {zahl.wort}</p>{:else}<img
							class="siegel"
							src={zeichen}
							alt="Jungschar-Zeichen"
						/>{/if}
				</div>
				<p class="text">{t.text}</p>
			</div>
		{:else if stil === 'froehlich'}
			<svg class="fest" viewBox="0 0 1123 794" aria-hidden="true">
				{#each KETTEN as k (k.schnur)}
					<path d={k.schnur} fill="none" stroke="#4e6567" stroke-width="3" />
					{#each k.fahnen as f, i (i)}<path
							class="fahne"
							d={f.d}
							fill={f.farbe}
							style:--i={i}
						/>{/each}
				{/each}
				{#each KONFETTI as k (k.i)}
					{#if k.rund}<circle
							class="schnipsel"
							cx={k.x}
							cy={k.y}
							r="6"
							fill={k.farbe}
							style:--i={k.i}
						/>{:else}<rect
							class="schnipsel"
							x={k.x - 8}
							y={k.y - 4}
							width="16"
							height="8"
							rx="2"
							fill={k.farbe}
							transform="rotate({k.i * 37} {k.x} {k.y})"
							style:--i={k.i}
						/>{/if}
				{/each}
			</svg>
			<div class="inhalt">
				<p class="ueberzeile">{t.ueberzeile}</p>
				<h1>{t.titel}</h1>
				<div class="mitte">
					<div class="stempel">
						<svg viewBox="0 0 200 200" aria-hidden="true">
							<polygon points={ZACKEN} fill="#b8312f" />
							<circle
								cx="100"
								cy="100"
								r="70"
								fill={zahl ? 'none' : '#fff'}
								stroke="#fff"
								stroke-width="2"
								stroke-dasharray={zahl ? '5 5' : undefined}
							/>
						</svg>
						{#if zahl}<p class="zahl"><b>{zahl.wert}</b> {zahl.wort}</p>{:else}<img
								class="siegel"
								src={zeichen}
								alt=""
							/>{/if}
					</div>
					<div>
						<p class="text">{t.text}</p>
						{#if t.unterzeile}<p class="unterzeile">{t.unterzeile}</p>{/if}
					</div>
				</div>
			</div>
			<img class="zeichen ecke" src={zeichen} alt="Jungschar-Zeichen" />
		{:else}
			<img class="szene" src={asset(szeneBild('kirchweg'))} alt="" />
			<svg class="papier" viewBox="0 0 1123 120" preserveAspectRatio="none" aria-hidden="true"
				><path d="M0 34Q260 4 540 26T1123 14V120H0z" fill="#fffdf7" /></svg
			>
			<div class="inhalt">
				<img class="zeichen" src={zeichen} alt="Jungschar-Zeichen" />
				<p class="ueberzeile">{t.ueberzeile}</p>
				<h1>{t.titel}</h1>
				{#if t.unterzeile || t.zahl}<p class="unterzeile">
						{#if t.unterzeile}<span>{t.unterzeile}</span
							>{/if}{#if t.unterzeile && t.zahl}&nbsp;·&nbsp;{/if}{#if t.zahl}<span>{t.zahl}</span
							>{/if}
					</p>{/if}
				<p class="text">{t.text}</p>
			</div>
		{/if}
		<div class="linien">
			<p>Ort, Datum</p>
			<p>Unterschrift</p>
		</div>
	</article>
</div>

<style>
	.rahmen {
		container-type: inline-size;
		width: 100%;
		max-width: 297mm;
		margin: 0 auto;
	}
	.urkunde {
		--m: calc(100cqw / 1123);
		position: relative;
		box-sizing: border-box;
		width: 100%;
		aspect-ratio: 297 / 210;
		overflow: hidden;
		border-radius: 4px;
		box-shadow: 0 10px 30px -14px rgb(0 0 0 / 0.45);
		color: #15282a;
		color-scheme: light;
		font-family: var(--schrift-text);
		text-align: center;
	}
	.urkunde p,
	h1 {
		margin: 0;
	}
	.inhalt {
		position: absolute;
		inset-inline: calc(120 * var(--m));
	}
	.zeichen {
		display: block;
		width: calc(50 * var(--m));
		height: calc(52 * var(--m));
		margin: 0 auto;
		object-fit: contain;
	}
	h1 {
		margin-top: calc(4 * var(--m));
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: calc(var(--titel) * var(--m));
		line-height: 1.05;
		white-space: nowrap;
	}
	.ueberzeile {
		margin-top: calc(12 * var(--m)) !important;
		font-size: calc(20 * var(--m));
		font-weight: 700;
	}
	.unterzeile {
		margin-top: calc(8 * var(--m)) !important;
		font-size: calc(20 * var(--m));
	}
	.text {
		max-width: calc(700 * var(--m));
		margin-inline: auto !important;
		font-size: calc(19 * var(--m));
		line-height: 1.5;
		text-wrap: balance;
	}
	.zahl b {
		display: block;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		line-height: 1;
	}
	.zahl {
		font-size: calc(19 * var(--m));
		font-weight: 700;
	}
	.linien {
		position: absolute;
		inset-inline: calc(150 * var(--m));
		bottom: calc(70 * var(--m));
		display: flex;
		gap: calc(90 * var(--m));
	}
	.linien p {
		flex: 1;
		padding-top: calc(7 * var(--m));
		border-top: max(1px, calc(1.5 * var(--m))) solid #15282a;
		font-size: calc(14 * var(--m));
		text-align: left;
	}

	/* Feierlich */
	.stil-feierlich {
		background: #fffaf0;
	}
	.linie-aussen,
	.linie-innen {
		position: absolute;
		inset: calc(26 * var(--m));
		border: max(1px, calc(2 * var(--m))) solid #a17d49;
	}
	.linie-innen {
		inset: calc(34 * var(--m));
		border-width: max(0.5px, calc(1 * var(--m)));
	}
	.stil-feierlich .inhalt {
		top: calc(70 * var(--m));
	}
	.stil-feierlich .ueberzeile {
		color: #6e5226;
	}
	.stil-feierlich .linien p {
		border-color: #a17d49;
	}
	.kranz {
		position: relative;
		display: grid;
		place-items: center;
		width: calc(260 * var(--m));
		height: calc(260 * var(--m));
		margin: calc(-22 * var(--m)) auto 0;
	}
	.kranz svg,
	.stempel svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.kranz .zahl,
	.siegel {
		position: relative;
	}
	.kranz .zahl b {
		font-size: calc(82 * var(--m));
		color: #0b4a50;
	}
	.kranz .siegel {
		width: calc(104 * var(--m));
		height: auto;
	}

	/* Fröhlich */
	.stil-froehlich {
		background: #e8f5f6;
	}
	.fest {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.stil-froehlich .inhalt {
		inset-inline: calc(215 * var(--m));
		top: calc(212 * var(--m));
	}
	.stil-froehlich .ueberzeile {
		font-size: calc(24 * var(--m));
		color: #0b4a50;
	}
	.stil-froehlich h1 {
		color: #007883;
	}
	.mitte {
		display: grid;
		grid-template-columns: calc(210 * var(--m)) minmax(0, 1fr);
		align-items: center;
		gap: calc(30 * var(--m));
		margin-top: calc(26 * var(--m));
		text-align: left;
	}
	.stil-froehlich .text {
		font-size: calc(21 * var(--m));
		text-wrap: pretty;
	}
	.stil-froehlich .unterzeile {
		font-weight: 700;
	}
	.stempel {
		position: relative;
		display: grid;
		place-items: center;
		width: calc(200 * var(--m));
		height: calc(200 * var(--m));
		rotate: -7deg;
		text-align: center;
		color: #fff;
	}
	.stempel .zahl {
		position: relative;
	}
	.stempel .zahl b {
		font-size: calc(62 * var(--m));
	}
	.stempel .siegel {
		width: calc(86 * var(--m));
		height: auto;
	}
	.zeichen.ecke {
		position: absolute;
		right: calc(52 * var(--m));
		bottom: calc(58 * var(--m));
		width: calc(42 * var(--m));
		height: calc(44 * var(--m));
	}

	/* Mit Bild */
	.stil-bild {
		background: #e6f4f5;
	}
	.szene {
		position: absolute;
		left: 0;
		bottom: calc(74 * var(--m));
		width: 100%;
		height: calc(360 * var(--m));
		object-fit: cover;
		mask-image: linear-gradient(transparent, #000 17%);
	}
	.papier {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
		height: calc(120 * var(--m));
	}
	.stil-bild .inhalt {
		top: calc(48 * var(--m));
	}
	.stil-bild .ueberzeile {
		color: #0b4a50;
	}
	.stil-bild .unterzeile {
		font-weight: 700;
	}
	.stil-bild .text {
		margin-top: calc(12 * var(--m)) !important;
	}
	.stil-bild .linien {
		inset-inline: calc(110 * var(--m));
		bottom: calc(24 * var(--m));
	}

	@media print {
		@page urkunde {
			size: A4 landscape;
			margin: 0;
		}
		/* Nur das Blatt: alles ausblenden, was es nicht enthält. */
		:global(body:has(.urkunde) *:not(:has(.urkunde)):not(.urkunde):not(.urkunde *)) {
			display: none !important;
		}
		:global(body:has(.urkunde) *:has(.urkunde):not(.rahmen)) {
			display: block !important;
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			max-width: none !important;
			width: auto !important;
			min-height: 0 !important;
			background: none !important;
			box-shadow: none !important;
			overflow: visible !important;
		}
		.rahmen {
			page: urkunde;
			width: 297mm;
			max-width: none;
			margin: 0;
		}
		.urkunde {
			height: 209.8mm;
			aspect-ratio: auto;
			border-radius: 0;
			box-shadow: none;
			print-color-adjust: exact;
			-webkit-print-color-adjust: exact;
		}
	}
	/*
	 * Aufbau am Bildschirm (User 28.11.): beim Öffnen und bei jedem Stilwechsel
	 * einmal. Wimpel klappen nacheinander herunter, Konfetti rieselt, der Kranz
	 * wächst, die Szene blendet ein, Zeichen und Stempel setzen sich wie ein
	 * Siegel. Nie im Druck, nie ohne Bewegung.
	 */
	@media screen and (prefers-reduced-motion: no-preference) {
		.fahne {
			transform-box: fill-box;
			transform-origin: 50% 0;
			animation: fahne 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) calc(0.15s + var(--i) * 45ms) backwards;
		}
		@keyframes fahne {
			from {
				opacity: 0;
				scale: 1 0;
			}
		}
		.schnipsel {
			animation: rieseln 0.7s ease-out calc(0.4s + var(--i) * 15ms) backwards;
		}
		@keyframes rieseln {
			from {
				opacity: 0;
				translate: 0 -30px;
			}
		}
		.blatt {
			animation: einblenden 0.3s ease-out calc(0.1s + var(--i) * 40ms) backwards;
		}
		.szene {
			animation: einblenden 0.7s ease-out backwards;
		}
		@keyframes einblenden {
			from {
				opacity: 0;
			}
		}
		.zeichen,
		.siegel,
		.stempel {
			animation: siegel 0.45s cubic-bezier(0.3, 1.5, 0.5, 1) 0.35s backwards;
		}
		@keyframes siegel {
			from {
				opacity: 0;
				scale: 1.5;
			}
		}
	}
</style>
