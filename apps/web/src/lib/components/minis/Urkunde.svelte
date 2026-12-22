<script lang="ts">
	import { asset } from '$app/paths';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { szeneBild } from '#lib/bilder.ts';
	import { urkundeText, type UrkundeDaten, type UrkundeStil } from '#lib/minis/urkunde.ts';

	/*
	 * Urkunde als A4-Blatt (Entscheidung 28.11., Issue #146), Nachfolger des
	 * Dankesblatts (P9f2b §3.4). Drei Stile (Wunsch 28.11.: nicht so weiß):
	 * - feierlich: Papierton mit warmem Rand, doppelter Rahmen in Ocker mit
	 *   Eckzier, blasser Blätterkranz hinter der Mitte, Serifenschrift –
	 *   für Pfarrfest und Altarraum.
	 * - fröhlich: Punktraster, Wimpelkette oben, Konfetti an den Rändern,
	 *   Banner und runder Stempel für die Zahl – für die Gruppenstunde.
	 * - Mit Bild: Kirchweg-Szene aus der eigenen Bildwelt oben, die ins Papier
	 *   übergeht, Wiese unten; Texte wie feierlich.
	 * Das Blatt ist Papier: feste Farben, kein Dunkelmodus. Am Handy volle
	 * Breite ohne A4-Höhe; gedruckt nur das Blatt (wie PlanDruck).
	 */
	let { daten, stil }: { daten: UrkundeDaten; stil: UrkundeStil } = $props();
	const t = $derived(urkundeText(daten, stil));

	// Konfetti für „fröhlich“: feste Punkte, damit Bildschirm und Druck gleich aussehen.
	const KONFETTI: readonly [number, number, number, string, 'k' | 'r' | 'd'][] = [
		[6, 5, 9, '--u-gelb', 'k'],
		[14, 11, 7, '--u-petrol', 'r'],
		[4, 17, 6, '--u-rot', 'd'],
		[21, 4, 6, '--u-lila', 'k'],
		[10, 24, 5, '--u-gruen', 'r'],
		[93, 6, 8, '--u-rot', 'k'],
		[86, 12, 7, '--u-gelb', 'd'],
		[96, 19, 6, '--u-petrol', 'r'],
		[79, 4, 5, '--u-gruen', 'k'],
		[90, 27, 5, '--u-lila', 'd'],
		[4, 97, 7, '--u-petrol', 'k'],
		[13, 98.6, 5, '--u-gelb', 'r'],
		[24, 97.6, 4, '--u-rot', 'd'],
		[95, 96.8, 7, '--u-lila', 'k'],
		[86, 98.6, 5, '--u-gruen', 'r'],
		[76, 97.4, 4, '--u-gelb', 'd'],
		// Ränder, außerhalb der Textspalte
		[3, 38, 6, '--u-gelb', 'r'],
		[6, 52, 5, '--u-rot', 'k'],
		[3, 66, 6, '--u-gruen', 'd'],
		[7, 80, 5, '--u-petrol', 'r'],
		[97, 42, 6, '--u-petrol', 'd'],
		[94, 56, 5, '--u-gelb', 'k'],
		[97, 70, 6, '--u-lila', 'r'],
		[93, 84, 5, '--u-rot', 'k']
	];

	// Blätterkranz hinter der Mitte („feierlich“): alle 10° ein Blatt.
	const BLAETTER = Array.from({ length: 36 }, (_, i) => i * 10);

	// Wimpelkette oben: Wimpel entlang einer durchhängenden Schnur (quadratische Kurve).
	const WIMPEL_FARBEN = ['--u-rot', '--u-gelb', '--u-petrol', '--u-gruen', '--u-lila'] as const;
	const schnur = (t: number) => ({
		x: 4 + 92 * t,
		y: 1.6 * (1 - t) ** 2 + 2 * t * (1 - t) * 11 + 1.6 * t ** 2
	});
	const WIMPEL = Array.from({ length: 13 }, (_, i) => {
		const t = (i + 0.5) / 13;
		const a = schnur(t - 0.025);
		const b = schnur(t + 0.025);
		const m = schnur(t);
		return {
			d: `M${a.x.toFixed(2)} ${a.y.toFixed(2)} L${b.x.toFixed(2)} ${b.y.toFixed(2)} L${m.x.toFixed(2)} ${(m.y + 4.2).toFixed(2)} Z`,
			farbe: WIMPEL_FARBEN[i % WIMPEL_FARBEN.length]
		};
	});
</script>

<article class="urkunde stil-{stil}" aria-label={t.titel}>
	{#if stil === 'froehlich'}
		<svg class="wimpel" viewBox="0 0 100 12" aria-hidden="true">
			<path d="M4 1.6 Q50 20.4 96 1.6" fill="none" stroke="var(--u-leise)" stroke-width="0.3" />
			{#each WIMPEL as w, i (i)}
				<path class="fahne" d={w.d} style:fill="var({w.farbe})" style:--i={i} />
			{/each}
		</svg>
		<svg
			class="konfetti"
			viewBox="0 0 100 141.4"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
		>
			{#each KONFETTI as [x, yProzent, g, farbe, form], i (i)}
				{@const y = yProzent * 1.414}
				{#if form === 'k'}
					<circle
						class="schnipsel"
						cx={x}
						cy={y}
						r={g / 5}
						style:fill="var({farbe})"
						style:--i={i}
					/>
				{:else if form === 'r'}
					<rect
						x={x - g / 6}
						y={y - g / 12}
						width={g / 3}
						height={g / 6}
						rx="0.3"
						transform="rotate({i * 37} {x} {y})"
						class="schnipsel"
						style:fill="var({farbe})"
						style:--i={i}
					/>
				{:else}
					<path
						class="schnipsel"
						d="M{x} {y - g / 5} L{x + g / 5} {y + g / 6} L{x - g / 5} {y + g / 6} Z"
						style:fill="var({farbe})"
						style:--i={i}
					/>
				{/if}
			{/each}
		</svg>
	{:else if stil === 'bild'}
		<img class="szene" src={asset(szeneBild('kirchweg'))} alt="" width="1312" height="300" />
		<span class="szene-platz" aria-hidden="true"></span>
		<svg class="wiese" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
			<path d="M0 12 C18 4 34 6 52 11 S84 15 100 7 V30 H0 Z" fill="#e3edd6" />
			<path d="M0 20 C22 13 40 15 60 19 S88 21 100 16 V30 H0 Z" fill="#d3e3c4" />
			<g fill="#fdc638" opacity="0.7">
				<circle cx="9" cy="22" r="0.5" />
				<circle cx="23" cy="19.5" r="0.4" />
				<circle cx="71" cy="21.5" r="0.45" />
				<circle cx="88" cy="19" r="0.5" />
			</g>
		</svg>
	{:else}
		<svg class="kranz" viewBox="0 0 100 100" aria-hidden="true">
			<circle cx="50" cy="50" r="47" fill="none" stroke="var(--u-ocker)" stroke-width="0.5" />
			<circle cx="50" cy="50" r="38" fill="none" stroke="var(--u-ocker)" stroke-width="0.3" />
			{#each BLAETTER as w, i (w)}
				<ellipse
					class="blatt"
					style:--i={i}
					cx="50"
					cy="7.5"
					rx="1.3"
					ry="3.2"
					fill="var(--u-ocker)"
					transform="rotate({w} 50 50) rotate(28 50 7.5)"
				/>
			{/each}
		</svg>
		<span class="ecke oben-links" aria-hidden="true"></span>
		<span class="ecke oben-rechts" aria-hidden="true"></span>
		<span class="ecke unten-links" aria-hidden="true"></span>
		<span class="ecke unten-rechts" aria-hidden="true"></span>
	{/if}

	<img class="zeichen" src={zeichen} alt="Jungschar-Zeichen" width="88" height="88" />
	<p class="ueberzeile">{t.ueberzeile}</p>
	<h1>{t.titel}</h1>
	{#if stil !== 'froehlich'}<span class="zier" aria-hidden="true"></span>{/if}
	{#if t.unterzeile}<p class="unterzeile">{t.unterzeile}</p>{/if}
	{#if t.zahl}<p class="zahl">{t.zahl}</p>{/if}
	<p class="text">{t.text}</p>
	<div class="linien">
		<p class="linie">Ort, Datum</p>
		<p class="linie">Unterschrift</p>
	</div>
</article>

<style>
	.urkunde {
		/* Papierfarben, unabhängig vom Farbschema. */
		--u-papier: #fffdf7;
		--u-tinte: #15282a;
		--u-leise: #4e6567;
		--u-ocker: #a17d49;
		--u-ocker-dunkel: #6e5226;
		--u-petrol: #007883;
		--u-gelb: #fdc638;
		--u-rot: #b8312f;
		--u-lila: #6a3d9a;
		--u-gruen: #3b7a3f;
		position: relative;
		box-sizing: border-box;
		width: 100%;
		max-width: 210mm;
		min-height: 297mm;
		margin: 0 auto;
		padding: 22mm 20mm 18mm;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		color: var(--u-tinte);
		font-family: var(--schrift-text);
		overflow: hidden;
		color-scheme: light;
	}
	.zeichen {
		position: relative;
		/* Mit den Linien (margin-top: auto) steht der Inhalt mittig auf dem Blatt. */
		margin-top: auto;
		width: 88px;
		height: 88px;
		object-fit: contain;
		margin-bottom: var(--abstand-5);
		flex-shrink: 0;
	}
	.ueberzeile,
	h1,
	.unterzeile,
	.zahl,
	.text,
	.linien {
		position: relative;
	}
	.ueberzeile {
		margin: 0 0 var(--abstand-3);
	}
	h1 {
		margin: 0;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.unterzeile {
		margin: var(--abstand-3) 0 0;
		font-size: 18px;
		color: var(--u-leise);
	}
	.zahl {
		margin: var(--abstand-6) 0;
		font-weight: 700;
	}
	.text {
		margin: var(--abstand-5) 0 0;
		max-width: 32em;
		font-size: 18px;
		line-height: 1.6;
	}
	.linien {
		margin-top: auto;
		padding-top: 28mm;
		width: 100%;
		display: flex;
		gap: 16mm;
	}
	.linie {
		flex: 1;
		margin: 0;
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--u-tinte);
		font-size: var(--text-mittel);
		color: var(--u-leise);
		text-align: left;
	}

	/* Feierlich-klassisch */
	.stil-feierlich {
		background: radial-gradient(ellipse at 50% 45%, var(--u-papier) 55%, #f4e9d0 100%);
		border: 3px double var(--u-ocker);
		outline: 1px solid var(--u-ocker);
		outline-offset: -10px;
	}
	/* Blasser Blätterkranz hinter der Mitte, damit das Blatt nicht leer wirkt. */
	.kranz {
		position: absolute;
		left: 50%;
		top: 47%;
		width: 82%;
		max-width: 150mm;
		height: auto;
		aspect-ratio: 1;
		translate: -50% -50%;
		opacity: 0.22;
	}
	.stil-feierlich .ueberzeile,
	.stil-bild .ueberzeile {
		font-size: var(--text-lesen);
		font-weight: 700;
		letter-spacing: 0.28em;
		text-transform: uppercase;
		color: var(--u-ocker-dunkel);
	}
	.stil-feierlich h1,
	.stil-bild h1 {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 46px;
	}
	.zier {
		position: relative;
		display: block;
		width: 160px;
		height: 12px;
		margin-top: var(--abstand-3);
		background:
			linear-gradient(var(--u-ocker), var(--u-ocker)) left center / 64px 1px no-repeat,
			linear-gradient(var(--u-ocker), var(--u-ocker)) right center / 64px 1px no-repeat;
	}
	.zier::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: 9px;
		height: 9px;
		margin: -4.5px 0 0 -4.5px;
		background: var(--u-ocker);
		rotate: 45deg;
	}
	.stil-feierlich .zahl,
	.stil-bild .zahl {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 40px;
		color: var(--u-ocker-dunkel);
	}
	.stil-feierlich .text,
	.stil-bild .text {
		font-style: italic;
	}
	.ecke {
		position: absolute;
		width: 26px;
		height: 26px;
		border: 2px solid var(--u-ocker);
	}
	.oben-links {
		top: 18px;
		left: 18px;
		border-right: 0;
		border-bottom: 0;
	}
	.oben-rechts {
		top: 18px;
		right: 18px;
		border-left: 0;
		border-bottom: 0;
	}
	.unten-links {
		bottom: 18px;
		left: 18px;
		border-right: 0;
		border-top: 0;
	}
	.unten-rechts {
		bottom: 18px;
		right: 18px;
		border-left: 0;
		border-top: 0;
	}

	/* Fröhlich-jugendlich */
	.stil-froehlich {
		background:
			radial-gradient(circle, #e3f1f2 1.3px, transparent 1.6px) 0 0 / 18px 18px,
			#fff;
		border: 4px solid var(--u-petrol);
		border-radius: 28px;
	}
	.wimpel {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: auto;
	}
	.konfetti {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.stil-froehlich .ueberzeile {
		padding: 6px 22px;
		border-radius: 999px;
		background: var(--u-gelb);
		color: var(--u-tinte);
		font-size: 20px;
		font-weight: 700;
	}
	.stil-froehlich h1 {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 52px;
		color: var(--u-petrol);
	}
	.stil-froehlich .zahl {
		display: grid;
		place-items: center;
		width: 150px;
		height: 150px;
		padding: var(--abstand-3);
		box-sizing: border-box;
		border: 5px dotted var(--u-rot);
		border-radius: 50%;
		font-size: 26px;
		line-height: 1.15;
		color: var(--u-rot);
	}

	/* Mit Bild: Szene oben geht ins Papier über, unten eine Wiese. */
	.stil-bild {
		--u-wiese: #e4efd9;
		background: linear-gradient(to bottom, var(--u-papier) 55%, var(--u-wiese) 100%);
		border: 3px double var(--u-petrol);
	}
	.szene {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: auto;
		aspect-ratio: 2.2;
		object-fit: cover;
		mask-image: linear-gradient(to bottom, #000 62%, transparent);
	}
	.wiese {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
		height: 24%;
	}
	/* Hält den Inhalt unter der Szene; das Zeichen sitzt im Übergang. */
	.szene-platz {
		display: block;
		width: 100%;
		aspect-ratio: 3.4;
		flex-shrink: 0;
	}
	.stil-bild .zeichen {
		margin-top: 0;
		padding: 10px;
		box-sizing: content-box;
		border-radius: 50%;
		background: var(--u-papier);
		box-shadow: 0 0 0 2px var(--u-petrol);
	}
	.stil-bild .ueberzeile {
		color: var(--u-petrol);
	}
	.stil-bild .zier {
		background:
			linear-gradient(var(--u-petrol), var(--u-petrol)) left center / 64px 1px no-repeat,
			linear-gradient(var(--u-petrol), var(--u-petrol)) right center / 64px 1px no-repeat;
	}
	.stil-bild .zier::after {
		background: var(--u-petrol);
	}
	.stil-bild .zahl {
		color: var(--u-petrol);
	}

	@media (max-width: 600px) {
		.urkunde {
			min-height: 0;
			padding: 40px var(--abstand-4);
		}
		.stil-feierlich h1 {
			font-size: 36px;
		}
		.stil-froehlich h1 {
			font-size: 40px;
		}
		.linien {
			padding-top: 48px;
			gap: var(--abstand-5);
		}
	}
	@media print {
		@page {
			size: A4;
			margin: 12mm;
		}
		/* Nur das Blatt: alles ausblenden, was es nicht enthält (wie PlanDruck). */
		:global(body:has(.urkunde) *:not(:has(.urkunde)):not(.urkunde):not(.urkunde *)) {
			display: none !important;
		}
		:global(body:has(.urkunde) *:has(.urkunde)) {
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
		:global(html:has(.urkunde)),
		:global(body:has(.urkunde)) {
			background: #fff !important;
		}
		.urkunde {
			max-width: none;
			min-height: 271mm;
			print-color-adjust: exact;
			-webkit-print-color-adjust: exact;
		}
	}
	/*
	 * Aufbau am Bildschirm (User 28.11.): beim Öffnen und bei jedem Stilwechsel
	 * einmal. Wimpel klappen nacheinander herunter, Konfetti rieselt, der Kranz
	 * wächst rundherum, die Szene blendet ein, das Zeichen setzt sich wie ein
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
			animation: rieseln 0.7s ease-out calc(0.4s + var(--i) * 18ms) backwards;
		}
		@keyframes rieseln {
			from {
				opacity: 0;
				translate: 0 -4px;
			}
		}
		.blatt {
			animation: wachsen 0.3s ease-out calc(0.1s + var(--i) * 22ms) backwards;
		}
		@keyframes wachsen {
			from {
				opacity: 0;
			}
		}
		.szene,
		.wiese {
			animation: einblenden 0.7s ease-out backwards;
		}
		.wiese {
			animation-delay: 0.15s;
		}
		@keyframes einblenden {
			from {
				opacity: 0;
				translate: 0 8px;
			}
		}
		.zeichen {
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
