<script lang="ts">
	import { asset } from '$app/paths';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { abzeichenBild } from '#lib/bilder.ts';
	import { PFARRE } from '#lib/ort.ts';
	import type { PassAbzeichen } from '#lib/pass/blaetter.ts';
	import { ALLE_JAHRE, erlebnisse, passSeiten, passTag, type PassUmfang } from '#lib/pass/druck.ts';
	import DruckBlatt from './DruckBlatt.svelte';

	/*
	 * Abenteuer-Pass auf Papier (H8 Runde 2): quer, als Weg von Erlebnis zu
	 * Erlebnis; bei vielen eine Übersicht nach Jahren oder alles auf einem
	 * Blatt. Wie viel wohin kommt, rechnet `pass/druck.ts`.
	 */
	let {
		vorname,
		unter,
		abzeichen,
		zeitraum,
		umfang,
		bunt
	}: {
		vorname: string;
		unter: string;
		/** Schon auf den Zeitraum beschränkt. */
		abzeichen: PassAbzeichen[];
		zeitraum: string;
		umfang: PassUmfang;
		bunt: boolean;
	} = $props();

	const seiten = $derived(passSeiten(abzeichen, umfang));
	const motive = $derived([...new Set(abzeichen.map((a) => abzeichenBild(a.motiv ?? a.id)))]);
	const titel = $derived(
		/[sßxz]$/i.test(vorname) ? `Abenteuer-Pass von ${vorname}` : `${vorname}s Abenteuer-Pass`
	);
	// Stationen im Wechsel hoch und tief, mittig, wenn es weniger als drei sind.
	const PLATZ = [[1], [0.42, 1.58], [0, 1, 2]];
	const HOCH = [250, 350, 240];
</script>

<svelte:head>
	{#each motive as m (m)}<link rel="preload" as="image" href={asset(m)} />{/each}
</svelte:head>

<DruckBlatt art="Abenteuer-Pass" {bunt} seite="quer">
	{#each seiten as s, n (n)}
		<section class="passblatt" class:zweiton={bunt}>
			<svg class="grund" viewBox="0 0 1123 794" aria-hidden="true">
				{#if bunt}
					<path d="M0 640Q180 590 400 640T800 630T1123 610V794H0z" fill="#e3edd6" />
					<path d="M0 716Q260 680 520 718T1123 694V794H0z" fill="#cfe0be" />
					{#if s.art !== 'raster'}<path
							d="M58 610l20 36h-9l16 26H31l16-26h-9zM1058 566l22 40h-10l18 28h-60l18-28h-10z"
							fill="#3f6f63"
						/>{/if}
				{/if}
				{#if s.art !== 'raster'}<path
						d="M-10 400C70 420 120 330 240 329S420 420 560 429S740 330 880 319S1040 400 1133 350"
						fill="none"
						stroke={bunt ? '#c9a25f' : '#15282a'}
						stroke-width={bunt ? 7 : 3}
						stroke-linecap="round"
						stroke-dasharray="2 17"
					/>{/if}
			</svg>
			<div class="kopf">
				<img src={zeichen} alt="" />
				<div>
					<h1>{titel}</h1>
					<p>{unter}</p>
				</div>
				<p class="stand">
					<b>{erlebnisse(abzeichen.length)}</b>
					{zeitraum === ALLE_JAHRE ? 'Alle Jahre' : `Jungscharjahr ${zeitraum}`}
				</p>
			</div>
			{#if s.art === 'leer'}
				<p class="leer">Hier ist Platz für das nächste Erlebnis.</p>
			{:else if s.art === 'weg'}
				{#each s.stationen as a, i (a.id)}
					{@const platz = PLATZ[s.stationen.length - 1][i]}
					<div
						class="station"
						style:left="{((120 + platz * 320) / 1123) * 297}mm"
						style:top="{(HOCH[Math.round(platz)] / 794) * 210}mm"
					>
						<img src={asset(abzeichenBild(a.motiv ?? a.id))} alt="" />
						<h2>{a.titel}</h2>
						<p class="datum">{passTag(a.datum)}</p>
						<p>{a.wofuer}</p>
					</div>
				{/each}
			{:else}
				<div
					class={['raster', `zeilen-${s.zeilen}`]}
					style:--spalten={s.spalten}
					style:--hoch="{154 / s.zeilen}mm"
				>
					{#each s.bloecke as block, b (b)}
						<ul>
							{#each block as z, i (i)}
								{#if z.art === 'jahr'}<li class="jahr">{z.text}</li>{:else}<li>
										<img src={asset(abzeichenBild(z.motiv))} alt="" />
										<p><b>{z.titel}</b><span>{z.zeile}</span></p>
									</li>{/if}
							{/each}
							{#if s.rest && b === s.bloecke.length - 1}<li class="rest">{s.rest}</li>{/if}
						</ul>
					{/each}
				</div>
			{/if}
			<div class="fuss">
				<p>Katholische Jungschar · {PFARRE}</p>
				<p>{seiten.length > 1 ? `Seite ${n + 1} von ${seiten.length}` : 'Der Weg geht weiter.'}</p>
			</div>
		</section>
	{/each}
</DruckBlatt>

<style>
	.passblatt {
		position: relative;
		width: 297mm;
		height: 209.8mm;
		overflow: hidden;
		break-inside: avoid;
	}
	.passblatt + .passblatt {
		break-before: page;
	}
	.zweiton {
		background: #fdf6e4;
	}
	/* Die Abzeichen bleiben auch grau gut zu erkennen. */
	.passblatt:not(.zweiton) :is(.station, .raster) img {
		filter: grayscale(1) !important;
	}
	.grund {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.kopf {
		position: absolute;
		inset: 11mm 15mm auto;
		display: flex;
		align-items: center;
		gap: 4.5mm;
	}
	.kopf img {
		width: 14mm;
		height: 14.5mm;
	}
	.kopf div {
		flex: 1;
	}
	.kopf h1 {
		font-size: 34pt !important;
	}
	.kopf p {
		font-size: 13pt;
	}
	.stand {
		text-align: right;
	}
	.stand b {
		display: block;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21pt;
		line-height: 1.2;
		color: var(--ton);
	}
	.leer {
		position: absolute;
		inset: 128mm 0 auto;
		font-family: var(--schrift-anzeige);
		font-size: 22pt;
		text-align: center;
	}
	.station {
		position: absolute;
		width: 64mm;
		text-align: center;
	}
	.station img {
		display: block;
		width: 42mm;
		height: 42mm;
		margin: 0 auto;
	}
	.station h2 {
		margin-top: 2.5mm !important;
		font-size: 19pt;
		color: var(--tinte);
	}
	.station p {
		font-size: 11pt;
		line-height: 1.38;
	}
	.datum {
		font-weight: 700;
		color: var(--ton);
	}
	.raster {
		position: absolute;
		inset: 38mm 15mm auto;
		display: grid;
		grid-template-columns: repeat(var(--spalten), minmax(0, 1fr));
		align-items: start;
		column-gap: 6mm;
	}
	.raster li {
		--bild: min(34mm, calc(var(--hoch) - 1.4mm));
		box-sizing: border-box;
		height: var(--hoch);
		display: flex;
		align-items: center;
		gap: 2.5mm;
		min-width: 0;
		border-top: 0.2mm solid var(--haarlinie);
		font-size: 11pt;
		line-height: 1.15;
	}
	.raster img {
		flex: none;
		width: var(--bild);
		height: var(--bild);
	}
	.raster p {
		min-width: 0;
	}
	.raster b,
	.raster span {
		display: block;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.raster span {
		font-size: 0.86em;
	}
	.raster .jahr {
		align-items: end;
		padding-bottom: 1.5mm;
		font-family: var(--schrift-anzeige);
		font-size: 14pt;
		color: var(--ton);
	}
	.raster .rest {
		font-weight: 700;
	}
	.zeilen-3 li {
		gap: 4mm;
		font-size: 16pt;
	}
	.zeilen-3 :is(b, span) {
		white-space: normal;
	}
	.zeilen-3 span {
		font-size: 12pt;
	}
	.zeilen-8 li {
		font-size: 13pt;
	}
	.zeilen-15 li {
		font-size: 10pt;
	}
	.zeilen-20 li {
		gap: 1.8mm;
		font-size: 8.5pt;
	}
	.zeilen-25 li {
		gap: 1.5mm;
		font-size: 7pt;
	}
	.fuss {
		position: absolute;
		inset: auto 15mm 7mm;
		display: flex;
		justify-content: space-between;
		font-size: 10pt;
	}
</style>
