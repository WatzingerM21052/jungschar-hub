<script lang="ts">
	import { asset } from '$app/paths';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { abzeichenBild } from '#lib/bilder.ts';
	import PassAbzeichenDialog from '#lib/components/pass/PassAbzeichenDialog.svelte';
	import PassUmblaettern from '#lib/components/pass/PassUmblaettern.svelte';
	import PassWege from '#lib/components/pass/PassWege.svelte';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
	import {
		jahrText,
		neigung,
		stempelDatum,
		wessenVon,
		type PassAbzeichen,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { blattwahl } from '#lib/pass/blattwahl.svelte.ts';
	import { monatJahr } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Lager-Rucksack (Entwurf B, umgesetzt 12.12.): ein
	 * Rucksack steht auf der Wiese der Startseite, mit Stoffklappe, zwei
	 * Lederriemen mit Schnallen, Namensschild, Seitentaschen und einer
	 * Isomatte darunter. Die Aufnäher sind auf die Vorderseite genäht, unter
	 * jedem ein gewebtes Namensband. Je Jungscharjahr eigene Vorderseiten zu
	 * acht Plätzen, die Größe bleibt für jedes Kind gleich. Antippen öffnet
	 * denselben Dialog wie die anderen Stile. Ohne Zähler (Brief §11.4).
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
	const titelId = `rucksack-${uid}`;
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
	// Gewebte Namensbänder in wechselnden Farben.
	const BAND = [
		{ grund: '#f4ead2', tinte: '#7a2a20' },
		{ grund: '#e3eef0', tinte: '#0b4a50' },
		{ grund: '#f6e2b8', tinte: '#5a3a10' },
		{ grund: '#e9efdc', tinte: '#2f5a2a' }
	];
	/* Nachts dieselben Bänder dunkel gewebt mit heller Schrift (13.12.). */
	const BAND_NACHT = [
		{ grund: '#3a3026', tinte: '#f0b8ae' },
		{ grund: '#24373a', tinte: '#9fdadd' },
		{ grund: '#3b3221', tinte: '#ecd29a' },
		{ grund: '#2b3826', tinte: '#b9dca8' }
	];
</script>

<section class="rucksack-szene" aria-labelledby={titelId}>
	<div class="lager">
		<div class="brett">
			<div class="leiste">
				<PassWege
					blaetter={w.blaetter}
					index={w.index}
					{abzeichen}
					filter={w.filter}
					{wessen}
					wort="Seite"
					ton="holz"
					onfilter={w.filterSetzen}
					ongehe={w.gehe}
					onfinden={w.finden}
				/>
			</div>

			<div class="rucksack">
				<!-- Tragegriff und Schulterriemen hinten -->
				<span class="griff" aria-hidden="true"></span>
				<span class="traeger links" aria-hidden="true"></span>
				<span class="traeger rechts" aria-hidden="true"></span>
				<!-- Seitentaschen -->
				<span class="tasche links" aria-hidden="true"></span>
				<span class="tasche rechts" aria-hidden="true"><span class="flasche"></span></span>

				<div class="koerper">
					<svg class="falten" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
						<path
							class="dunkel"
							d="M18 60C40 150 30 260 52 380M384 50C362 150 372 270 346 384M70 392C140 372 250 398 338 376M96 20C120 50 180 46 210 24M250 380C262 350 300 340 330 352M60 330C90 320 100 344 130 340"
						/>
						<path
							class="hell"
							d="M32 70C52 160 44 260 66 370M368 66C350 160 358 260 334 366M84 380C150 362 250 386 326 364M104 34C126 60 184 56 218 34"
						/>
					</svg>
					<div class="klappe">
						<svg class="falten" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
							<path
								class="dunkel"
								d="M18 60C40 150 30 260 52 380M384 50C362 150 372 270 346 384M70 392C140 372 250 398 338 376M96 20C120 50 180 46 210 24M250 380C262 350 300 340 330 352M60 330C90 320 100 344 130 340"
							/>
							<path
								class="hell"
								d="M32 70C52 160 44 260 66 370M368 66C350 160 358 260 334 366M84 380C150 362 250 386 326 364M104 34C126 60 184 56 218 34"
							/>
						</svg>
						<span class="schild">
							<h2 id={titelId}>{wessen} Rucksack</h2>
							<span class="unter">{unterzeile}</span>
						</span>
						<span class="riemen links" aria-hidden="true"><span class="schnalle"></span></span>
						<span class="riemen rechts" aria-hidden="true"><span class="schnalle"></span></span>
					</div>

					<div class="front">
						<p class="jahr">
							<span class="anhaenger">Jungscharjahr {jahrText(w.blatt.jahr)}</span>
							{#if w.blatt.imJahr > 1}<span class="seitennr"
									>Seite {w.blatt.nr + 1} von {w.blatt.imJahr}</span
								>{/if}
						</p>
						{#key w.index}
							<ul class="flecken">
								{#each w.blatt.abzeichen as a, i (a.id)}
									{@const b = (dunkel() ? BAND_NACHT : BAND)[i % BAND.length]}
									<li>
										<button type="button" class="fleck" onclick={() => w.waehle(a.id)}>
											<span class="bild" style:--neigung="{neigung(i)}deg" style:--i={i}>
												<img
													src={asset(abzeichenBild(a.motiv ?? a.id))}
													alt=""
													width="88"
													height="88"
												/>
											</span>
											<span class="band" style:--grund={b.grund} style:--tinte={b.tinte}>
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
									<li class="frei">
										<span class="platz" aria-hidden="true">
											<svg viewBox="0 0 24 24"
												><path
													d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"
												/></svg
											>
										</span>
										<span class="band leer"><strong>noch frei</strong><span>bald</span></span>
									</li>
								{/if}
							</ul>
						{/key}
						{#if !w.blatt.abzeichen.length}
							<p class="hinweis">Hier ist noch Platz für den ersten Aufnäher.</p>
						{/if}
					</div>
				</div>

				<!-- Isomatte unter dem Rucksack, mit zwei Bändern festgeschnallt -->
				<span class="matte" aria-hidden="true"><span></span><span></span></span>
			</div>

			<div class="fuss" hidden={w.blaetter.length < 2}>
				<PassUmblaettern
					blaetter={w.blaetter}
					index={w.index}
					was="Durch die Rucksack-Seiten blättern"
					ton="hell"
					wort="Seite"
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
	.rucksack-szene {
		container: rucksack / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
		--stoff: #5e7a4a;
		--stoff-dunkel: #44593a;
		--klappe: #3f5634;
		--leder: #8a5a2e;
		--leder-dunkel: #5e3a18;
		--garn: #e9dcb4;
		--metall: #c9ccd0;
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

	/* --- Rucksack --- */
	.rucksack {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 880px);
		padding: 34px 64px 54px;
		margin-top: 10px;
	}
	.griff {
		position: absolute;
		top: 0;
		left: 50%;
		width: 110px;
		height: 60px;
		translate: -50% 0;
		border: 12px solid var(--stoff-dunkel);
		border-bottom: 0;
		border-radius: 60px 60px 0 0;
		box-sizing: border-box;
	}
	.traeger {
		position: absolute;
		top: 30px;
		width: 46px;
		height: 120px;
		border-radius: 20px 20px 6px 6px;
		background: linear-gradient(90deg, #33452a, #4a6238 50%, #33452a);
		z-index: 0;
	}
	.traeger.links {
		left: calc(64px + 16%);
		rotate: -8deg;
	}
	.traeger.rechts {
		right: calc(64px + 16%);
		rotate: 8deg;
	}
	.tasche {
		position: absolute;
		bottom: 70px;
		width: 74px;
		height: 230px;
		border-radius: 18px 18px 40px 40px / 14px 14px 70px 70px;
		background:
			linear-gradient(#0000 22px, rgb(233 220 180 / 0.3) 22px 23px, #0000 23px),
			linear-gradient(
				90deg,
				rgb(0 0 0 / 0.3),
				transparent 35%,
				rgb(255 255 255 / 0.07) 60%,
				rgb(0 0 0 / 0.25)
			),
			repeating-linear-gradient(0deg, rgb(0 0 0 / 0.05) 0 2px, transparent 2px 4px),
			var(--stoff-dunkel);
		box-shadow: inset 0 10px 0 rgb(0 0 0 / 0.15);
		z-index: 0;
	}
	.tasche.links {
		left: 8px;
	}
	.tasche.rechts {
		right: 8px;
	}
	/* Trinkflasche in der rechten Seitentasche */
	.flasche {
		position: absolute;
		left: 50%;
		top: -56px;
		width: 34px;
		height: 90px;
		translate: -50% 0;
		border-radius: 10px 10px 6px 6px;
		background: linear-gradient(
			90deg,
			#4c8299,
			#a9d3e0 22%,
			#dff1f6 32%,
			#86bccf 46%,
			#5b95ab 78%,
			#3f7388
		);
		z-index: -1;
	}
	.flasche::before {
		content: '';
		position: absolute;
		left: 50%;
		top: -12px;
		width: 18px;
		height: 14px;
		translate: -50% 0;
		border-radius: 4px 4px 0 0;
		background: #2f3a40;
	}

	.koerper {
		position: relative;
		z-index: 1;
		border-radius: 78px 78px 96px 96px / 64px 64px 120px 120px;
		background:
			/* Leinwandstruktur */
			repeating-linear-gradient(0deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 3px),
			repeating-linear-gradient(90deg, rgb(0 0 0 / 0.05) 0 1px, transparent 1px 3px),
			radial-gradient(ellipse 70% 50% at 30% 20%, rgb(255 255 255 / 0.12), transparent 70%),
			var(--stoff);
		box-shadow:
			0 40px 40px -24px rgb(0 0 0 / 0.55),
			inset 0 -24px 30px -20px rgb(0 0 0 / 0.35),
			inset 14px 0 18px -14px rgb(0 0 0 / 0.3),
			inset -14px 0 18px -14px rgb(0 0 0 / 0.3);
	}
	/* Naht am Rand des Körpers */
	.koerper::before {
		content: '';
		position: absolute;
		inset: 10px;
		border: 2px dashed rgb(233 220 180 / 0.35);
		border-radius: 70px 70px 88px 88px / 56px 56px 112px 112px;
		pointer-events: none;
	}

	/* Weiche Stofffalten, damit der Rucksack nach Stoff und nicht nach Schachtel aussieht. */
	.falten {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		pointer-events: none;
	}
	.falten path {
		fill: none;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.falten .dunkel {
		stroke: rgb(10 20 6 / 0.24);
		stroke-width: 15px;
		filter: blur(5px);
	}
	.falten .hell {
		stroke: rgb(240 250 214 / 0.09);
		stroke-width: 8px;
		filter: blur(4px);
	}
	/* Stoffklappe oben */
	.klappe {
		position: relative;
		display: grid;
		place-items: center;
		min-height: 150px;
		padding: 38px 24% 34px;
		margin: 0 -10px;
		border-radius: 84px 84px 60px 60px / 72px 72px 34px 34px;
		background:
			repeating-linear-gradient(0deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 3px),
			radial-gradient(ellipse 60% 60% at 40% 30%, rgb(255 255 255 / 0.1), transparent 70%),
			var(--klappe);
		box-shadow:
			0 10px 14px -6px rgb(0 0 0 / 0.45),
			inset 0 -4px 0 rgb(0 0 0 / 0.15);
	}
	.klappe::after {
		content: '';
		position: absolute;
		inset: 8px 8px 9px;
		border: 2px dashed rgb(233 220 180 / 0.45);
		border-radius: 76px 76px 54px 54px / 64px 64px 28px 28px;
		pointer-events: none;
	}
	/* Aufgenähtes Namensschild */
	.schild {
		position: relative;
		z-index: 1;
		display: grid;
		justify-items: center;
		gap: 2px;
		padding: 10px 26px 12px;
		border-radius: 8px;
		background: #f4ead2;
		color: #3d2c12;
		text-align: center;
		box-shadow:
			0 2px 0 rgb(0 0 0 / 0.15),
			0 6px 10px -4px rgb(0 0 0 / 0.4);
		outline: 2px dashed rgb(122 42 32 / 0.45);
		outline-offset: -6px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(24px, 3cqi, 34px);
		line-height: 1.1;
		color: #7a2a20;
	}
	.unter {
		font-size: var(--text-klein);
		color: #6e5226;
	}
	/* Lederriemen mit Metallschnalle über der Klappe */
	.riemen {
		position: absolute;
		top: 44px;
		bottom: -40px;
		width: 30px;
		border-radius: 4px 4px 10px 10px;
		background:
			linear-gradient(90deg, rgb(0 0 0 / 0.2), transparent 20%, transparent 80%, rgb(0 0 0 / 0.2)),
			var(--leder);
		box-shadow: 0 4px 6px rgb(0 0 0 / 0.35);
		z-index: 2;
	}
	/* Lochreihe unter der Schnalle */
	.riemen::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 6px;
		width: 4px;
		height: 4px;
		translate: -50% 0;
		border-radius: 50%;
		background: #2b1708;
		box-shadow:
			0 -52px 0 #2b1708,
			0 -66px 0 #2b1708,
			0 -80px 0 #2b1708;
	}
	.riemen::before {
		content: '';
		position: absolute;
		inset: 3px 4px;
		border-left: 1.5px dashed rgb(233 220 180 / 0.55);
		border-right: 1.5px dashed rgb(233 220 180 / 0.55);
	}
	.riemen.links {
		left: 13%;
	}
	.riemen.rechts {
		right: 13%;
	}
	.schnalle {
		position: absolute;
		left: 50%;
		bottom: 22px;
		width: 42px;
		height: 30px;
		translate: -50% 0;
		border: 5px solid var(--metall);
		border-radius: 6px;
		box-sizing: border-box;
		box-shadow:
			0 2px 3px rgb(0 0 0 / 0.4),
			inset 0 1px 1px rgb(255 255 255 / 0.6);
	}
	.schnalle::after {
		content: '';
		position: absolute;
		left: 50%;
		top: -5px;
		bottom: -5px;
		width: 4px;
		translate: -50% 0;
		background: var(--metall);
	}

	/* Vorderseite mit den Aufnähern */
	.front {
		position: relative;
		box-sizing: border-box;
		/* Feste Größe für jedes Kind (zwei Reihen à vier Aufnäher). */
		min-height: 470px;
		padding: 46px clamp(18px, 4cqi, 48px) 40px;
	}
	.jahr {
		display: flex;
		justify-content: center;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px;
		margin: 0 0 22px;
	}
	/* Lederanhänger mit dem Jahr */
	.anhaenger {
		position: relative;
		padding: 5px 16px 5px 24px;
		border-radius: 4px 12px 12px 4px;
		background: var(--leder);
		color: #fbefd8;
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.05em;
		box-shadow: 0 3px 5px rgb(0 0 0 / 0.35);
		white-space: nowrap;
	}
	.anhaenger::before {
		content: '';
		position: absolute;
		left: 8px;
		top: 50%;
		width: 8px;
		height: 8px;
		margin-top: -4px;
		border-radius: 50%;
		background: var(--metall);
		box-shadow: inset 0 1px 1px rgb(0 0 0 / 0.4);
	}
	.seitennr {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--garn);
		white-space: nowrap;
	}
	.flecken {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 22px 14px;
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
		gap: 10px;
		width: 100%;
		min-height: 44px;
		padding: 6px 4px 8px;
		border: 0;
		border-radius: 14px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.fleck:hover {
		background: rgb(255 255 255 / 0.08);
	}
	.fleck:focus-visible {
		outline: 3px solid #fdc638;
		outline-offset: 2px;
	}
	.bild {
		position: relative;
		display: block;
		width: 88px;
		height: 88px;
		rotate: var(--neigung, 0deg);
		animation: aufnaehen 0.55s cubic-bezier(0.3, 1.45, 0.5, 1) calc(0.1s + var(--i, 0) * 0.07s)
			backwards;
	}
	.bild img {
		display: block;
		width: 88px;
		height: 88px;
		filter: drop-shadow(0 3px 2px rgb(0 0 0 / 0.45));
	}
	/* Stiche rundherum */
	.bild::after {
		content: '';
		position: absolute;
		inset: -5px;
		border-radius: 50%;
		border: 2px dashed rgb(233 220 180 / 0.65);
		pointer-events: none;
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.5;
			rotate: calc(var(--neigung, 0deg) - 30deg);
		}
	}
	/* Gewebtes Namensband, an den Enden umgeschlagen */
	.band {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 150px);
		padding: 5px 10px 6px;
		background:
			repeating-linear-gradient(90deg, rgb(0 0 0 / 0.04) 0 1px, transparent 1px 3px),
			var(--grund, #f4ead2);
		color: var(--tinte, #7a2a20);
		text-align: center;
		box-shadow:
			0 2px 3px rgb(0 0 0 / 0.3),
			inset 3px 0 0 rgb(0 0 0 / 0.08),
			inset -3px 0 0 rgb(0 0 0 / 0.08);
	}
	.band strong {
		display: block;
		font-size: var(--text-klein);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.band > span {
		display: block;
		margin-top: 1px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		opacity: 0.8;
	}
	.neu-marke {
		position: absolute;
		top: 0;
		right: 8%;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: #15282a;
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.3);
	}
	.frei {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 6px 4px 8px;
	}
	.platz {
		display: grid;
		place-items: center;
		width: 88px;
		height: 88px;
		border-radius: 50%;
		border: 2px dashed rgb(233 220 180 / 0.55);
		background: rgb(0 0 0 / 0.08);
	}
	.platz svg {
		width: 30px;
		height: 30px;
		fill: none;
		stroke: rgb(233 220 180 / 0.7);
		stroke-width: 1.4;
		stroke-linejoin: round;
	}
	.band.leer {
		background: transparent;
		color: var(--garn);
		box-shadow: inset 0 0 0 1px rgb(233 220 180 / 0.5);
	}
	.hinweis {
		margin: 18px 0 0;
		text-align: center;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-size: 20px;
		color: var(--garn);
	}

	/* Isomatte, quer unter dem Rucksack */
	.matte {
		position: absolute;
		left: 50%;
		bottom: 8px;
		z-index: 2;
		width: min(78%, 620px);
		height: 52px;
		translate: -50% 0;
		border-radius: 26px;
		background:
			radial-gradient(
				ellipse 14px 26px at 12px 50%,
				#c75a2a 0 60%,
				#a24420 61% 70%,
				transparent 71%
			),
			repeating-linear-gradient(90deg, rgb(0 0 0 / 0.06) 0 2px, transparent 2px 14px),
			linear-gradient(#e2803f, #c8632b 60%, #a9501f);
		box-shadow: 0 10px 14px -6px rgb(0 0 0 / 0.45);
	}
	.matte span {
		position: absolute;
		top: -3px;
		bottom: -3px;
		width: 18px;
		background: #2e3a28;
		border-radius: 3px;
	}
	.matte span:first-child {
		left: 22%;
	}
	.matte span:last-child {
		right: 22%;
	}

	.fuss {
		box-sizing: border-box;
		width: min(100%, 560px);
		margin-top: 8px;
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

	@container rucksack (max-width: 899px) {
		.flecken {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.front {
			min-height: 0;
		}
		.klappe {
			padding-inline: 18%;
		}
	}
	@container rucksack (max-width: 599px) {
		.rucksack {
			padding: 30px 18px 46px;
		}
		.tasche {
			width: 30px;
			left: 0;
		}
		.tasche.rechts {
			left: auto;
			right: 0;
		}
		.flasche {
			display: none;
		}
		.traeger {
			width: 30px;
		}
		.koerper {
			border-radius: 70px 70px 24px 24px;
		}
		.koerper::before {
			border-radius: 62px 62px 18px 18px;
		}
		.klappe {
			min-height: 0;
			padding: 32px 52px 28px;
			border-radius: 70px 70px 30px 30px;
		}
		.klappe::after {
			border-radius: 62px 62px 24px 24px;
		}
		.riemen {
			width: 22px;
		}
		.riemen.links {
			left: 12px;
		}
		.riemen.rechts {
			right: 12px;
		}
		.schnalle {
			width: 30px;
			height: 24px;
			border-width: 4px;
		}
		.front {
			padding: 40px 12px 30px;
		}
		.flecken {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 18px 8px;
		}
		.bild,
		.bild img,
		.platz {
			width: 72px;
			height: 72px;
		}
		.lager {
			padding-bottom: 200px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flecken,
		.bild {
			animation: none;
		}
	}

	/* Nachtfassung (13.12.): Stoff und Leder im Mondlicht, Schild dunkel mit heller Schrift. */
	:global(:root[data-modus='dunkel']) .rucksack-szene {
		--stoff: #3d5233;
		--stoff-dunkel: #2e3e27;
		--klappe: #2a3a23;
		--leder: #6a4524;
		--leder-dunkel: #47290f;
		--garn: #c9bd98;
		--metall: #8f9399;
	}
	:global(:root[data-modus='dunkel']) .traeger {
		background: linear-gradient(90deg, #212d1b, #304026 50%, #212d1b);
	}
	:global(:root[data-modus='dunkel']) .flasche {
		background: linear-gradient(90deg, #3f6474, #5f8796 40%, #355866);
	}
	:global(:root[data-modus='dunkel']) .schild {
		background: #2a3229;
		color: #efe3c6;
		outline-color: rgb(232 160 150 / 0.4);
	}
	:global(:root[data-modus='dunkel']) h2 {
		color: #e8a39a;
	}
	:global(:root[data-modus='dunkel']) .unter {
		color: #d6b985;
	}
	:global(:root[data-modus='dunkel']) .anhaenger {
		color: #fbefd8;
	}
	:global(:root[data-modus='dunkel']) .matte {
		background:
			radial-gradient(
				ellipse 14px 26px at 12px 50%,
				#7d3c1f 0 60%,
				#632c15 61% 70%,
				transparent 71%
			),
			repeating-linear-gradient(90deg, rgb(0 0 0 / 0.08) 0 2px, transparent 2px 14px),
			linear-gradient(#8a5030, #7a3f20 60%, #683518);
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
