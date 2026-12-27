<script lang="ts">
	import { bildSrc, fundBild } from '#lib/bilder.ts';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { liegtSeit, type Fundstueck } from '#lib/demo/fundbuero.ts';

	/*
	 * Fundbüro „Fundzettel“ (Design-Runde 13.12., Entwurf C, Standard): eine
	 * Korkwand im Holzrahmen. Je Fundstück ein Zettel mit Reißnagel oder
	 * Klebestreifen, darauf das Bild wie ein Foto, Name, wie lange es liegt und
	 * wo es gefunden wurde. Unten Abreißstreifen „Gehört uns!“: Hat eine Familie
	 * sich gemeldet, fehlt einer davon und ein grüner Haken steht daneben. Oben
	 * erklärt ein Kopfzettel, was man tun kann. Antippen öffnet die Details.
	 */
	let {
		stuecke,
		heute,
		leitung,
		gemeldet,
		onoeffnen
	}: {
		stuecke: readonly Fundstueck[];
		heute: string;
		leitung: boolean;
		gemeldet: (f: Fundstueck) => boolean;
		onoeffnen: (f: Fundstueck) => void;
	} = $props();

	// Feste, leicht unterschiedliche Lage je Zettel (keine Zufallszahl: bleibt beim Neuladen gleich).
	const NEIGUNG = [-2.2, 1.6, -0.8, 2.4, -1.6, 0.9, -2.6, 1.2];
	const NADEL = ['rot', 'blau', 'gelb', 'gruen'] as const;
	const halt = (i: number) => (i % 5 === 3 ? 'klebe' : 'nadel');
</script>

<div class="rahmen">
	<div class="kork">
		<div class="kopfzettel" aria-hidden="true">
			<span class="kopf-nadel links"></span><span class="kopf-nadel rechts"></span>
			<strong>Wem gehört das?</strong>
			<span
				>{leitung
					? 'Antippen für Details, Austragen und Bearbeiten.'
					: 'Erkennst du etwas? Zettel antippen und melden.'}</span
			>
		</div>
		<ul class="fund-liste zettelwand">
			{#each stuecke as f, i (f.id)}
				<li
					class="zettel"
					class:ist-gemeldet={gemeldet(f)}
					style:--neigung="{NEIGUNG[i % NEIGUNG.length]}deg"
				>
					{#if halt(i) === 'klebe'}
						<span class="klebe" aria-hidden="true"></span>
					{:else}
						<span class="nadel nadel-{NADEL[i % NADEL.length]}" aria-hidden="true"></span>
					{/if}
					<button type="button" class="oeffnen" onclick={() => onoeffnen(f)}>
						<strong class="name">{f.was}</strong>
						<span class="foto" aria-hidden="true">
							<img
								class={{ 'eigenes-foto': istEigenesBild(f.bild) }}
								src={bildSrc(fundBild(f.bild))}
								alt=""
								width="200"
								height="200"
							/>
						</span>
						<span class="meta">
							<span class="seit"
								><Icon name="clock" groesse={14} />{liegtSeit(f.gefunden, heute)}</span
							>
							{#if f.wo}<span class="wo"><Icon name="map-pin" groesse={14} />{f.wo}</span>{/if}
						</span>
						{#if gemeldet(f)}
							<span class="gemeldet">
								<Icon name="check" groesse={14} />
								{leitung ? 'Familie hat sich gemeldet' : 'Gemeldet'}
							</span>
						{/if}
						<span class="streifen" aria-hidden="true">
							{#each [0, 1, 2, 3, 4] as s (s)}
								<span class:weg={gemeldet(f) && s === 1}>Gehört uns!</span>
							{/each}
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
</div>

<style>
	/*
	 * Holzrahmen mit Gehrung und Kante, darin Kork: körnige Struktur aus
	 * feTurbulence plus kleine helle und dunkle Körner, zur Mitte etwas heller
	 * (Licht von oben).
	 */
	.rahmen {
		--kork: #c49663;
		--kork-licht: rgb(255 240 210 / 0.22);
		--papier-glanz: rgb(255 255 255 / 0.5);
		--rahmen-hell: #c99a62;
		--rahmen-dunkel: #8a6236;
		margin-top: var(--abstand-4);
		padding: 14px;
		border-radius: 10px;
		background:
			repeating-linear-gradient(
				90deg,
				rgb(0 0 0 / 0.05) 0 1px,
				transparent 1px 7px,
				rgb(255 255 255 / 0.06) 7px 8px,
				transparent 8px 19px
			),
			linear-gradient(var(--rahmen-hell), var(--rahmen-dunkel));
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.35),
			inset 0 -2px 0 rgb(0 0 0 / 0.2),
			0 2px 4px rgb(40 22 6 / 0.15),
			0 16px 30px -18px rgb(40 22 6 / 0.55);
	}
	:global(:root[data-modus='dunkel']) .rahmen {
		--kork: #6e5232;
		--kork-licht: rgb(160 190 230 / 0.06);
		--papier-glanz: rgb(255 255 255 / 0.07);
		--rahmen-hell: #5d4327;
		--rahmen-dunkel: #3a2914;
	}
	.kork {
		position: relative;
		padding: var(--abstand-5) var(--abstand-5) var(--abstand-6);
		border-radius: 3px;
		background:
			radial-gradient(ellipse at 50% 0%, var(--kork-licht), transparent 70%),
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='k'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .22 0 0 0 0 .13 0 0 0 0 .04 0 0 0 1.6 -.55'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23k)'/%3E%3C/svg%3E"),
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='h'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.5' numOctaves='2' seed='11'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 .92 0 0 0 0 .78 0 0 0 1.2 -.62'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23h)'/%3E%3C/svg%3E"),
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012' numOctaves='2' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 .3 0 0 0 0 .18 0 0 0 0 .06 0 0 0 .5 -.1'/%3E%3C/filter%3E%3Crect width='400' height='400' filter='url(%23f)'/%3E%3C/svg%3E"),
			var(--kork);
		box-shadow:
			inset 0 3px 8px rgb(40 22 6 / 0.45),
			inset 0 0 0 1px rgb(40 22 6 / 0.35);
	}

	/* Kopfzettel: Querformat, mit zwei Nadeln, sagt was man tun kann. */
	.kopfzettel {
		position: relative;
		display: grid;
		gap: 2px;
		justify-items: center;
		width: fit-content;
		max-width: 100%;
		margin: 0 auto var(--abstand-5);
		padding: var(--abstand-3) var(--abstand-6) var(--abstand-2);
		background: linear-gradient(to bottom, rgb(0 0 0 / 0.03), transparent 40%), var(--papier);
		color: var(--papier-text);
		text-align: center;
		box-shadow:
			0 1px 1px rgb(40 22 6 / 0.2),
			0 8px 14px -6px rgb(40 22 6 / 0.45);
		rotate: -0.6deg;
	}
	.kopfzettel strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.7rem;
		line-height: 1.1;
	}
	.kopfzettel span:last-child {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.kopf-nadel {
		position: absolute;
		top: 8px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #fff 0 12%, #d33f37 18%, #8c1e19 75%);
		box-shadow: 2px 3px 2px rgb(40 22 6 / 0.45);
	}
	.kopf-nadel.links {
		left: 14px;
	}
	.kopf-nadel.rechts {
		right: 14px;
		background: radial-gradient(circle at 35% 30%, #fff 0 12%, #3a78c9 18%, #1d4a85 75%);
	}

	.zettelwand {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr));
		gap: var(--abstand-6) var(--abstand-5);
	}
	.zettel {
		--streifen-h: 72px;
		position: relative;
		rotate: var(--neigung);
	}
	/*
	 * Papier: ganz leicht gewellt (Verlauf), Schatten unten stärker als oben,
	 * als läge der Zettel nur an der Nadel an.
	 */
	.oeffnen {
		all: unset;
		box-sizing: border-box;
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		width: 100%;
		padding: var(--abstand-4) var(--abstand-3) 0;
		background:
			linear-gradient(170deg, var(--papier-glanz), transparent 30%),
			linear-gradient(to bottom, transparent 70%, rgb(0 0 0 / 0.035)), var(--papier);
		color: var(--papier-text);
		cursor: pointer;
		box-shadow:
			0 1px 1px rgb(40 22 6 / 0.18),
			0 10px 16px -8px rgb(40 22 6 / 0.5),
			0 22px 24px -20px rgb(40 22 6 / 0.45);
		transition: box-shadow 0.2s;
	}
	.oeffnen:hover {
		box-shadow:
			0 0 0 2px var(--akzent),
			0 1px 1px rgb(40 22 6 / 0.18),
			0 14px 22px -8px rgb(40 22 6 / 0.55);
	}
	.oeffnen:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 4px;
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.35rem;
		line-height: 1.12;
		text-align: center;
		overflow-wrap: anywhere;
	}
	/* Das Bild sitzt wie ein aufgeklebtes Foto auf dem Zettel. */
	.foto {
		display: block;
		padding: 6px;
		background:
			radial-gradient(ellipse at 50% 85%, rgb(40 22 6 / 0.12), transparent 60%),
			linear-gradient(#f4f1ea, #e6e0d2);
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.06);
	}
	:global(:root[data-modus='dunkel']) .foto {
		background:
			radial-gradient(ellipse at 50% 85%, rgb(0 0 0 / 0.25), transparent 60%),
			linear-gradient(#2b4a4e, #223d40);
	}
	.foto img {
		display: block;
		width: 100%;
		max-width: 150px;
		height: auto;
		margin: 0 auto;
		filter: drop-shadow(0 6px 5px rgb(40 22 6 / 0.25));
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px var(--abstand-2);
		justify-content: center;
	}
	.seit,
	.wo {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-klein);
	}
	.seit {
		color: var(--farbe-wappen-rot);
		font-weight: 700;
	}
	.wo {
		color: var(--text-leise);
	}
	.gemeldet {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		align-self: center;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	/* Abreißstreifen: gestrichelt getrennt, senkrecht beschriftet; ein abgerissener fehlt. */
	.streifen {
		display: flex;
		margin: var(--abstand-1) calc(-1 * var(--abstand-3)) 0;
		border-top: 1.5px dashed color-mix(in srgb, var(--papier-text) 30%, transparent);
	}
	.streifen span {
		flex: 1;
		height: var(--streifen-h);
		padding: 6px 0;
		border-left: 1.5px dashed color-mix(in srgb, var(--papier-text) 22%, transparent);
		writing-mode: vertical-rl;
		rotate: 180deg;
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.02em;
		color: var(--text-leise);
		text-align: center;
		white-space: nowrap;
		overflow: hidden;
	}
	.streifen span:last-child {
		border-left: 0;
	}
	.streifen span.weg {
		visibility: hidden;
	}
	/* Abgerissener Streifen: dort scheint der Kork durch. */
	.ist-gemeldet .oeffnen {
		background:
			linear-gradient(170deg, var(--papier-glanz), transparent 30%),
			linear-gradient(var(--papier), var(--papier)) 0 0 / 100% calc(100% - var(--streifen-h))
				no-repeat,
			linear-gradient(to right, var(--papier) 20%, transparent 20% 40%, var(--papier) 40%) 0 100% /
				100% var(--streifen-h) no-repeat;
	}

	/* Reißnägel: Kopf mit Glanzpunkt, Schatten nach rechts unten. */
	.nadel {
		position: absolute;
		z-index: 2;
		top: -7px;
		left: 50%;
		width: 18px;
		height: 18px;
		margin-left: -9px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #fff 0 10%, var(--n1) 18%, var(--n2) 78%);
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.15),
			3px 4px 3px rgb(40 22 6 / 0.45);
	}
	.nadel-rot {
		--n1: #e0524a;
		--n2: #8c1e19;
	}
	.nadel-blau {
		--n1: #4a8be0;
		--n2: #1d4a85;
	}
	.nadel-gelb {
		--n1: #f6cf4a;
		--n2: #a67c0c;
	}
	.nadel-gruen {
		--n1: #5fb169;
		--n2: #22612b;
	}
	/* Klebestreifen: halbdurchsichtig, an den Enden gezackt. */
	.klebe {
		position: absolute;
		z-index: 2;
		top: -10px;
		left: 50%;
		width: 76px;
		height: 22px;
		margin-left: -38px;
		background: rgb(246 238 214 / 0.78);
		rotate: -4deg;
		clip-path: polygon(
			0 10%,
			4% 0,
			8% 12%,
			92% 0,
			96% 14%,
			100% 4%,
			100% 92%,
			96% 100%,
			92% 88%,
			8% 100%,
			4% 86%,
			0 96%
		);
		box-shadow: 0 1px 2px rgb(40 22 6 / 0.2);
	}
	:global(:root[data-modus='dunkel']) .klebe {
		background: rgb(200 205 190 / 0.35);
	}
	@media (max-width: 639px) {
		.rahmen {
			margin-inline: calc(-1 * var(--inhalt-rand, 16px));
			padding: 8px;
			border-radius: 0;
		}
		.kork {
			padding: var(--abstand-4) var(--abstand-3) var(--abstand-5);
		}
		.zettelwand {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--abstand-5) var(--abstand-3);
		}
		.kopfzettel {
			padding: var(--abstand-2) var(--abstand-5);
		}
		.kopfzettel strong {
			font-size: 1.35rem;
		}
		.oeffnen {
			padding: var(--abstand-3) var(--abstand-2) 0;
		}
		.name {
			font-size: 1.1rem;
		}
		.streifen {
			margin-inline: calc(-1 * var(--abstand-2));
		}
		.zettel {
			--streifen-h: 66px;
		}
		.streifen span {
			font-size: 9px;
		}
	}
</style>
