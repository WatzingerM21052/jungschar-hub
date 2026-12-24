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
		stempelDatum,
		wessenVon,
		type PassAbzeichen,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { blattwahl } from '#lib/pass/blattwahl.svelte.ts';
	import { monatJahr } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Reisepass (Entwurf G, umgesetzt 12.12.): ein
	 * aufgeschlagener Pass liegt in der Landschaft der Startseite. Links die
	 * Personalseite mit Guilloche-Muster, Bild, Angaben und der
	 * maschinenlesbaren Zeile; rechts die Visaseite des Jungscharjahrs mit
	 * Stempeln in Tinte statt Aufnähern, jeder in eigener Form und Farbe, leicht
	 * schief, das Motiv als Tintendruck. Antippen öffnet denselben Dialog wie die
	 * anderen Stile. Je Jungscharjahr eigene Seiten zu acht Stempeln, die Größe
	 * bleibt für jedes Kind gleich. Ohne Zähler (Brief §11.4).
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
	const titelId = `reisepass-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));
	const w = blattwahl(() => abzeichen, PRO_BLATT);

	const zeilen = $derived(
		[
			angaben.jungschar && { was: 'Jungschar seit', wert: monatJahr(angaben.jungschar) },
			angaben.minis && { was: 'Minis seit', wert: monatJahr(angaben.minis) },
			!angaben.jungschar && !angaben.minis && { was: 'Dabei seit', wert: monatJahr(seit) },
			kind.gruppen && { was: 'Gruppe', wert: kind.gruppen }
		].filter((z): z is { was: string; wert: string } => !!z)
	);
	// Maschinenlesbare Zeile, nur zur Zierde (keine echten Daten außer dem Vornamen).
	const mrz = $derived.by(() => {
		const name = kind.vorname
			.toLocaleUpperCase('de')
			.replace(/Ä/g, 'AE')
			.replace(/Ö/g, 'OE')
			.replace(/Ü/g, 'UE')
			.replace(/ß/g, 'SS')
			.replace(/[^A-Z]/g, '');
		const eins = `P<JUNGSCHAR<<${name}`.padEnd(36, '<').slice(0, 36);
		const zwei = `ABENTEUER<PASS<<<${seit.replaceAll('-', '')}`.padEnd(36, '<').slice(0, 36);
		return [eins, zwei];
	});

	/* Stempel: Form, Tinte und Lage hängen fest am Abzeichen (gleiche Seite, gleiches Bild). */
	const TINTEN = ['#1f4e9c', '#b0302b', '#2f6b3a', '#5b3a8e', '#0b6a72'];
	/* Nachts dieselben Tinten hell auf dunklem Papier (gleiche Reihenfolge). */
	const TINTEN_NACHT = ['#9db8f0', '#ee9590', '#8fc79a', '#bba3e6', '#79ccd3'];
	const FORMEN = ['rund', 'eckig', 'oval', 'achteck'] as const;
	function zahl(text: string) {
		let h = 2166136261;
		for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
		return h >>> 0;
	}
	function stempel(a: PassAbzeichen, i: number) {
		const h = zahl(a.id + a.datum);
		return {
			tinte: (dunkel() ? TINTEN_NACHT : TINTEN)[h % TINTEN.length],
			form: FORMEN[(h >>> 3) % FORMEN.length],
			drehung: ((h >>> 6) % 23) - 11,
			x: ((h >>> 11) % 17) - 8,
			y: ((h >>> 16) % 13) - 6,
			i
		};
	}
</script>

<section class="reisepass" aria-labelledby={titelId}>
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

			<div class="pass">
				<!-- Personalseite -->
				<div class="seite person">
					<p class="land">Abenteuer-Pass · Jungschar</p>
					<h2 id={titelId}>{wessen} Reisepass</h2>
					<div class="daten">
						<div class="bild" style:--kind={kind.farbe} aria-hidden="true">
							<span>{kind.vorname[0]}</span>
						</div>
						<dl>
							<div>
								<dt>Vorname</dt>
								<dd class="name">{kind.vorname}</dd>
							</div>
							{#each zeilen as z (z.was)}
								<div>
									<dt>{z.was}</dt>
									<dd>{z.wert}</dd>
								</div>
							{/each}
						</dl>
					</div>
					<p class="unterschrift" aria-hidden="true">{kind.vorname}</p>
					<p class="mrz" aria-hidden="true">{mrz[0]}<br />{mrz[1]}</p>
				</div>

				<!-- Visaseite des Jahrs -->
				<div class="seite visa">
					<header>
						<p class="titel">Visa · Jungscharjahr {jahrText(w.blatt.jahr)}</p>
						{#if w.blatt.imJahr > 1}<p class="nr">
								Seite {w.blatt.nr + 1} von {w.blatt.imJahr}
							</p>{/if}
					</header>
					{#key w.index}
						<ul class="stempel">
							{#each w.blatt.abzeichen as a, i (a.id)}
								{@const s = stempel(a, i)}
								{@const bild = asset(abzeichenBild(a.motiv ?? a.id))}
								<li style:--x="{s.x}px" style:--y="{s.y}px">
									<button
										type="button"
										class={['abdruck', s.form]}
										style:--tinte={s.tinte}
										style:--drehung="{s.drehung}deg"
										style:--i={s.i}
										onclick={() => w.waehle(a.id)}
									>
										{#if s.form === 'achteck'}
											<svg class="rand-achteck" viewBox="0 0 100 100" aria-hidden="true">
												<polygon points="30,2 70,2 98,30 98,70 70,98 30,98 2,70 2,30" />
												<polygon points="32,8 68,8 92,32 92,68 68,92 32,92 8,68 8,32" />
											</svg>
										{:else}
											<span class="rand" aria-hidden="true"></span>
										{/if}
										<span class="motiv" style:--bild="url({bild})" aria-hidden="true">
											<img src={bild} alt="" width="46" height="46" />
										</span>
										<strong
											>{a.titel}{#if w.istNeu(a)}<span class="unsichtbar">, neu</span>{/if}</strong
										>
										<span class="tag">{stempelDatum(a.datum)}</span>
									</button>
									{#if w.istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
								</li>
							{/each}
							{#if w.blatt.frei}
								<li class="frei">
									<span class="platz">
										<strong>noch frei</strong>
										<span>für den {abzeichen.length ? 'nächsten' : 'ersten'} Stempel</span>
									</span>
								</li>
							{/if}
						</ul>
					{/key}
				</div>
			</div>

			<div class="fuss" hidden={w.blaetter.length < 2}>
				<PassUmblaettern
					blaetter={w.blaetter}
					index={w.index}
					was="Im Reisepass blättern"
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
	.reisepass {
		container: reisepass / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
		--tinte-text: #1d2a3a;
		--leise: #5a6472;
		--papier: #f3efe3;
		--deckel: #6e1f2a;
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

	/* --- Aufgeschlagener Pass: Deckel als schmaler Rand, zwei Seiten, Bund in der Mitte --- */
	.pass {
		position: relative;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
		width: min(100%, 1080px);
		min-height: 600px;
		padding: 10px;
		border-radius: 16px;
		background:
			repeating-linear-gradient(45deg, rgb(255 255 255 / 0.03) 0 2px, transparent 2px 5px),
			var(--deckel);
		box-shadow:
			0 40px 50px -26px rgb(0 0 0 / 0.6),
			0 4px 10px rgb(0 0 0 / 0.25);
	}
	.seite {
		position: relative;
		box-sizing: border-box;
		padding: 30px clamp(18px, 3cqi, 40px) 26px;
		color: var(--tinte-text);
		background-color: var(--papier);
	}
	/* Guilloche: feine Wellenlinien wie auf echten Ausweisen. */
	.seite::before {
		content: '';
		position: absolute;
		inset: 0;
		background:
			repeating-radial-gradient(
				circle at 0% 100%,
				transparent 0 9px,
				rgb(11 106 114 / 0.07) 9px 10px
			),
			repeating-radial-gradient(
				circle at 100% 0%,
				transparent 0 13px,
				rgb(176 48 43 / 0.05) 13px 14px
			);
		pointer-events: none;
	}
	.person {
		border-radius: 8px 2px 2px 8px;
		box-shadow: inset -18px 0 22px -18px rgb(0 0 0 / 0.35);
		display: flex;
		flex-direction: column;
	}
	.visa {
		display: flex;
		flex-direction: column;
		border-radius: 2px 8px 8px 2px;
		box-shadow: inset 18px 0 22px -18px rgb(0 0 0 / 0.35);
	}
	.land {
		position: relative;
		margin: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: #0b6a72;
	}
	h2 {
		position: relative;
		margin: 6px 0 22px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(28px, 3cqi, 38px);
		line-height: 1.1;
		color: var(--deckel);
	}
	.daten {
		position: relative;
		display: grid;
		grid-template-columns: 112px 1fr;
		gap: 18px;
		align-items: start;
	}
	.bild {
		display: grid;
		place-items: end center;
		aspect-ratio: 4 / 5;
		border-radius: 4px;
		overflow: hidden;
		background:
			radial-gradient(
				circle at 50% 36%,
				color-mix(in srgb, var(--kind) 30%, #fff) 0 20%,
				transparent 21%
			),
			linear-gradient(#e9edf0, #d5dde2);
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.12);
	}
	.bild span {
		display: grid;
		place-items: center;
		width: 78%;
		aspect-ratio: 1;
		margin-bottom: -18%;
		border-radius: 50%;
		background: var(--kind);
		color: #fff;
		font-family: var(--schrift-anzeige);
		font-size: 40px;
		padding-bottom: 14%;
		box-sizing: border-box;
	}
	dl {
		margin: 0;
		display: grid;
		gap: 10px;
	}
	dt {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--leise);
	}
	dd {
		margin: 1px 0 0;
		font-size: var(--text-lesen);
		font-weight: 700;
	}
	dd.name {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.unterschrift {
		position: relative;
		margin: auto 0 10px;
		padding-top: 18px;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-size: 26px;
		color: #1f4e9c;
		rotate: -3deg;
		border-bottom: 1px solid rgb(29 42 58 / 0.3);
		width: fit-content;
		min-width: 50%;
	}
	.mrz {
		position: relative;
		margin: 0;
		font-family: ui-monospace, 'Consolas', monospace;
		font-size: clamp(9px, 1.15cqi, 13px);
		letter-spacing: 0.08em;
		line-height: 1.5;
		color: #3a4452;
		overflow: hidden;
		white-space: nowrap;
	}

	/* --- Visaseite --- */
	header {
		position: relative;
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 10px;
		margin-bottom: 18px;
		padding-bottom: 8px;
		border-bottom: 1px solid rgb(29 42 58 / 0.15);
	}
	header p {
		margin: 0;
	}
	.titel {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--leise);
	}
	.nr {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--leise);
		white-space: nowrap;
	}
	.stempel {
		position: relative;
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		flex: 1;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		grid-template-rows: repeat(2, minmax(150px, 1fr));
		align-items: center;
		gap: 22px 12px;
	}
	.stempel li {
		position: relative;
		display: grid;
		place-items: center;
		translate: var(--x, 0) var(--y, 0);
	}
	/* Ein Stempelabdruck: Tinte auf Papier (multiply), leicht schief und abgenutzt. */
	.abdruck {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		width: 128px;
		max-width: 100%;
		aspect-ratio: 1;
		padding: 14px 10px;
		box-sizing: border-box;
		border: 0;
		background: transparent;
		color: var(--tinte);
		font: inherit;
		text-align: center;
		cursor: pointer;
		rotate: var(--drehung, 0deg);
		mix-blend-mode: multiply;
		/* Abgenutzte Tinte: feines Rauschen nimmt stellenweise Farbe weg. */
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.75'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E");
		mask-size: 140px 140px;
	}
	.rand {
		position: absolute;
		inset: 0;
		border: 3px solid var(--tinte);
		box-shadow:
			inset 0 0 0 3px transparent,
			inset 0 0 0 4.5px var(--tinte);
		opacity: 0.9;
	}
	.rund .rand {
		border-radius: 50%;
	}
	.eckig .rand {
		border-radius: 8px;
		inset: 8% 0;
	}
	.oval .rand {
		border-radius: 50%;
		inset: 12% 0;
	}
	.rand-achteck {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: var(--tinte);
		opacity: 0.9;
	}
	.rand-achteck polygon:first-child {
		stroke-width: 3;
	}
	.rand-achteck polygon:last-child {
		stroke-width: 1.2;
	}
	/* Im Oval ist weniger Höhe: Motiv kleiner, Zeilen enger. */
	.oval {
		gap: 1px;
		padding-inline: 14px;
	}
	.oval .motiv,
	.oval .motiv img {
		width: 34px;
		height: 34px;
	}
	.oval strong {
		font-size: var(--text-etikett);
	}
	/* Motiv als Tintendruck: grau gerechnet, dunkle Stellen in der Tinte. */
	.motiv {
		position: relative;
		isolation: isolate;
		width: 46px;
		height: 46px;
	}
	.motiv img {
		display: block;
		width: 46px;
		height: 46px;
		filter: grayscale(1) contrast(1.7) brightness(1.15);
	}
	.motiv::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--tinte);
		mix-blend-mode: lighten;
		mask: var(--bild) center / contain no-repeat;
	}
	.abdruck strong {
		position: relative;
		max-width: 100%;
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		hyphens: manual;
		overflow-wrap: anywhere;
	}
	.abdruck .tag {
		position: relative;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
	}
	.abdruck:hover {
		filter: saturate(1.4) brightness(0.9);
	}
	.abdruck:focus-visible {
		outline: 3px solid #fdc638;
		outline-offset: 4px;
		mask-image: none;
	}
	.neu-marke {
		position: absolute;
		top: -6px;
		right: 4%;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: #15282a;
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.25);
	}
	.platz {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		width: 128px;
		max-width: 100%;
		aspect-ratio: 1;
		box-sizing: border-box;
		padding: 10px;
		border: 2px dashed rgb(29 42 58 / 0.25);
		border-radius: 50%;
		color: var(--leise);
		text-align: center;
		font-size: var(--text-etikett);
	}
	.platz strong {
		font-size: var(--text-etikett);
		text-transform: uppercase;
		letter-spacing: 0.08em;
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
		.abdruck {
			animation: stempeln 0.4s cubic-bezier(0.2, 1.3, 0.4, 1) calc(0.08s + var(--i, 0) * 0.06s)
				backwards;
		}
	}
	@keyframes stempeln {
		from {
			opacity: 0;
			scale: 1.35;
		}
	}

	@container reisepass (max-width: 899px) {
		.pass {
			grid-template-columns: 1fr;
			min-height: 0;
		}
		.person {
			border-radius: 8px 8px 2px 2px;
			box-shadow: inset 0 -18px 22px -18px rgb(0 0 0 / 0.35);
		}
		.visa {
			border-radius: 2px 2px 8px 8px;
			box-shadow: inset 0 18px 22px -18px rgb(0 0 0 / 0.35);
		}
		.unterschrift {
			margin-top: 18px;
		}
		.stempel {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			grid-template-rows: none;
		}
	}
	@container reisepass (max-width: 599px) {
		.pass {
			padding: 6px;
		}
		.seite {
			padding: 22px 14px 18px;
		}
		.daten {
			grid-template-columns: 80px 1fr;
			gap: 12px;
		}
		.bild span {
			font-size: 30px;
		}
		.stempel {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.lager {
			padding-bottom: 200px;
		}
	}

	/* Nachtfassung (13.12.): dunkles Papier, helle Schrift; Deckel bleibt weinrot. */
	:global(:root[data-modus='dunkel']) .reisepass {
		--tinte-text: #e4e9ef;
		--leise: #a7b1bd;
		--papier: #1f2833;
	}
	:global(:root[data-modus='dunkel']) h2 {
		color: #e8a3ab;
	}
	:global(:root[data-modus='dunkel']) .land {
		color: #79ccd3;
	}
	:global(:root[data-modus='dunkel']) .bild {
		background:
			radial-gradient(
				circle at 50% 36%,
				color-mix(in srgb, var(--kind) 35%, #1f2833) 0 20%,
				transparent 21%
			),
			linear-gradient(#2b3642, #232c37);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08);
	}
	:global(:root[data-modus='dunkel']) .unterschrift {
		color: #9db8f0;
		border-bottom-color: rgb(228 233 239 / 0.25);
	}
	:global(:root[data-modus='dunkel']) .mrz {
		color: #b9c2cd;
	}
	:global(:root[data-modus='dunkel']) header {
		border-bottom-color: rgb(228 233 239 / 0.14);
	}
	:global(:root[data-modus='dunkel']) .platz {
		border-color: rgb(228 233 239 / 0.25);
	}
	:global(:root[data-modus='dunkel']) .fuss {
		background: rgb(8 24 34 / 0.72);
		color: #eef4f3;
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.12),
			0 8px 24px -12px rgb(0 0 0 / 0.5);
	}
</style>
