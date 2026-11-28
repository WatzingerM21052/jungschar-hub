<script lang="ts">
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { urkundeText, type UrkundeDaten, type UrkundeStil } from '#lib/minis/urkunde.ts';

	/*
	 * Urkunde als A4-Blatt (Entscheidung 28.11., Issue #146), Nachfolger des
	 * Dankesblatts (P9f2b §3.4). Zwei Stile:
	 * - feierlich: Papierton, doppelter Rahmen in Ocker mit Eckzier,
	 *   Serifenschrift, ruhige Mitte – für Pfarrfest und Altarraum.
	 * - fröhlich: weiß, Konfetti in den Ecken, Banner und runder Stempel für
	 *   die Zahl – für die Gruppenstunde.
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
		[76, 97.4, 4, '--u-gelb', 'd']
	];
</script>

<article class="urkunde stil-{stil}" aria-label={t.titel}>
	{#if stil === 'froehlich'}
		<svg
			class="konfetti"
			viewBox="0 0 100 141.4"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
		>
			{#each KONFETTI as [x, yProzent, g, farbe, form], i (i)}
				{@const y = yProzent * 1.414}
				{#if form === 'k'}
					<circle cx={x} cy={y} r={g / 5} style:fill="var({farbe})" />
				{:else if form === 'r'}
					<rect
						x={x - g / 6}
						y={y - g / 12}
						width={g / 3}
						height={g / 6}
						rx="0.3"
						transform="rotate({i * 37} {x} {y})"
						style:fill="var({farbe})"
					/>
				{:else}
					<path
						d="M{x} {y - g / 5} L{x + g / 5} {y + g / 6} L{x - g / 5} {y + g / 6} Z"
						style:fill="var({farbe})"
					/>
				{/if}
			{/each}
		</svg>
	{:else}
		<span class="ecke oben-links" aria-hidden="true"></span>
		<span class="ecke oben-rechts" aria-hidden="true"></span>
		<span class="ecke unten-links" aria-hidden="true"></span>
		<span class="ecke unten-rechts" aria-hidden="true"></span>
	{/if}

	<img class="zeichen" src={zeichen} alt="Jungschar-Zeichen" width="88" height="88" />
	<p class="ueberzeile">{t.ueberzeile}</p>
	<h1>{t.titel}</h1>
	{#if stil === 'feierlich'}<span class="zier" aria-hidden="true"></span>{/if}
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
		font-size: 14px;
		color: var(--u-leise);
		text-align: left;
	}

	/* Feierlich-klassisch */
	.stil-feierlich {
		background: var(--u-papier);
		border: 3px double var(--u-ocker);
		outline: 1px solid var(--u-ocker);
		outline-offset: -10px;
	}
	.stil-feierlich .ueberzeile {
		font-size: 15px;
		font-weight: 600;
		letter-spacing: 0.28em;
		text-transform: uppercase;
		color: var(--u-ocker-dunkel);
	}
	.stil-feierlich h1 {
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
	.stil-feierlich .zahl {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 40px;
		color: var(--u-ocker-dunkel);
	}
	.stil-feierlich .text {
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
		background: #fff;
		border: 4px solid var(--u-petrol);
		border-radius: 28px;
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
		font-weight: 800;
	}
	.stil-froehlich h1 {
		font-family: var(--schrift-anzeige);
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

	@media (max-width: 600px) {
		.urkunde {
			min-height: 0;
			padding: var(--abstand-7, 40px) var(--abstand-4);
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
</style>
