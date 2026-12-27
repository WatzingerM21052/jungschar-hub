<script lang="ts">
	import { bildSrc, fundBild } from '#lib/bilder.ts';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { liegtSeit, type Fundstueck } from '#lib/demo/fundbuero.ts';

	/*
	 * Fundbüro „Schaufenster“ (Design-Runde 13.12., Entwurf B): ein kleiner
	 * Laden. Oben das Ladenschild und eine gestreifte Markise mit Bogenkante,
	 * darunter ein Fenster mit Glas und Spiegelung. Die Dinge stehen auf
	 * Filzpodesten, ein Anhänger am Bindfaden sagt, wie lange sie schon da
	 * sind; davor steht ein Tischkärtchen mit Name und Fundort.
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

	const NEIGUNG = [6, -5, 8, -7, 5];
</script>

<div class="laden">
	<div class="schild" aria-hidden="true">
		<span class="schild-schrift">Fundbüro</span>
		<span class="schild-klein">der Jungschar</span>
	</div>
	<div class="markise" aria-hidden="true"></div>
	<div class="fenster">
		<ul class="fund-liste auslage">
			{#each stuecke as f, i (f.id)}
				<li class="stueck">
					<button type="button" class="oeffnen" onclick={() => onoeffnen(f)}>
						<span class="karte">
							<strong class="name">{f.was}</strong>
							{#if f.wo}<span class="wo">{f.wo}</span>{/if}
						</span>
						<span class="ding">
							<img
								class={{ 'eigenes-foto': istEigenesBild(f.bild) }}
								src={bildSrc(fundBild(f.bild))}
								alt=""
								width="200"
								height="200"
							/>
							<span class="podest"></span>
							<span class="anhaenger" style:--neigung="{NEIGUNG[i % NEIGUNG.length]}deg">
								{liegtSeit(f.gefunden, heute)}
							</span>
						</span>
						{#if gemeldet(f)}
							<span class="gemeldet">
								<Icon name="check" groesse={14} />
								{leitung ? 'Familie gemeldet' : 'Gemeldet'}
							</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
		<span class="spiegel" aria-hidden="true"></span>
	</div>
	<div class="sims" aria-hidden="true"></div>
</div>

<style>
	.laden {
		--rahmen: #0f5459;
		--rahmen-hell: #1d7177;
		--markise-a: #b8312f;
		--markise-b: #fbf6ea;
		--glas: #dcebee;
		--filz: #4d7a66;
		--gold: #e2c27a;
		margin-top: var(--abstand-4);
		display: grid;
		justify-items: stretch;
	}
	:global(:root[data-modus='dunkel']) .laden {
		--rahmen: #0a3134;
		--rahmen-hell: #134347;
		--markise-a: #7e2422;
		--markise-b: #b9b3a3;
		--glas: #1a3236;
		--filz: #1e3b31;
		--gold: #cdb06e;
	}
	/* Ladenschild: lackiertes Brett, Goldschrift mit Schatten. */
	.schild {
		justify-self: center;
		display: grid;
		justify-items: center;
		padding: 8px 40px 6px;
		margin-bottom: -2px;
		border-radius: 8px 8px 0 0;
		background: linear-gradient(rgb(255 255 255 / 0.12), transparent 40%), var(--rahmen);
		box-shadow:
			inset 0 0 0 3px var(--rahmen-hell),
			inset 0 0 0 4px rgb(0 0 0 / 0.25);
	}
	.schild-schrift {
		font-family: var(--schrift-anzeige);
		font-size: 1.9rem;
		line-height: 1;
		color: var(--gold);
		text-shadow:
			0 1px 0 rgb(0 0 0 / 0.5),
			0 0 10px rgb(226 194 122 / 0.25);
		letter-spacing: 0.02em;
	}
	.schild-klein {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.24em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--gold) 80%, #fff);
	}
	/* Markise: Streifen, unten Bogenkante, Schatten aufs Fenster. */
	.markise {
		position: relative;
		z-index: 2;
		height: 46px;
		background:
			linear-gradient(
				rgb(0 0 0 / 0.15),
				transparent 30%,
				rgb(255 255 255 / 0.12) 70%,
				rgb(0 0 0 / 0.12)
			),
			repeating-linear-gradient(90deg, var(--markise-a) 0 36px, var(--markise-b) 36px 72px);
		border-radius: 4px 4px 0 0;
		-webkit-mask:
			linear-gradient(#000, #000) 0 0 / 100% 34px no-repeat,
			radial-gradient(circle 18px at 18px 28px, #000 99%, transparent) 0 0 / 36px 46px repeat-x;
		mask:
			linear-gradient(#000, #000) 0 0 / 100% 34px no-repeat,
			radial-gradient(circle 18px at 18px 28px, #000 99%, transparent) 0 0 / 36px 46px repeat-x;
		filter: drop-shadow(0 6px 5px rgb(0 0 0 / 0.25));
	}
	/* Fenster: dicker Rahmen, Glas mit Tiefe, Spiegelung schräg. */
	.fenster {
		position: relative;
		margin-top: -10px;
		padding: var(--abstand-6) var(--abstand-4) var(--abstand-3);
		border: 14px solid var(--rahmen);
		border-top-width: 10px;
		background:
			radial-gradient(ellipse at 50% 0%, rgb(255 250 230 / 0.5), transparent 60%),
			linear-gradient(var(--glas), color-mix(in srgb, var(--glas) 85%, #000));
		box-shadow:
			inset 0 0 0 2px var(--rahmen-hell),
			inset 0 10px 18px rgb(0 0 0 / 0.18),
			0 0 0 1px rgb(0 0 0 / 0.2);
		overflow: hidden;
	}
	.spiegel {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			112deg,
			transparent 18%,
			rgb(255 255 255 / 0.28) 19%,
			rgb(255 255 255 / 0.1) 24%,
			transparent 25%,
			transparent 31%,
			rgb(255 255 255 / 0.16) 32%,
			transparent 35%
		);
		pointer-events: none;
	}
	:global(:root[data-modus='dunkel']) .spiegel {
		opacity: 0.35;
	}
	/* Auslage in Reihen; jede Reihe hat ein Brett (Hintergrund je Zeile). */
	.auslage {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr));
		gap: var(--abstand-6) var(--abstand-4);
	}
	.stueck {
		position: relative;
		min-width: 0;
	}
	.oeffnen {
		all: unset;
		box-sizing: border-box;
		position: relative;
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
		width: 100%;
		cursor: pointer;
	}
	.oeffnen:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 4px;
		border-radius: 8px;
	}
	.ding {
		position: relative;
		display: grid;
		justify-items: center;
		width: 100%;
	}
	.ding img {
		position: relative;
		z-index: 1;
		display: block;
		height: 128px;
		width: auto;
		max-width: 92%;
		margin-bottom: -12px;
		filter: drop-shadow(0 8px 6px rgb(0 0 0 / 0.28));
	}
	/* Filzpodest: Oberseite als Ellipse, Vorderseite mit Licht von oben. */
	.podest {
		display: block;
		width: 78%;
		height: 30px;
		border-radius: 50% / 10px;
		background:
			radial-gradient(
					ellipse at 50% 18%,
					color-mix(in srgb, var(--filz) 70%, #fff) 0 30%,
					transparent 32%
				)
				0 0 / 100% 20px no-repeat,
			linear-gradient(
				color-mix(in srgb, var(--filz) 85%, #fff),
				var(--filz) 30%,
				color-mix(in srgb, var(--filz) 70%, #000)
			);
		box-shadow: 0 8px 10px -4px rgb(0 0 0 / 0.35);
	}
	/* Anhänger am Podest, damit er das Ding nie verdeckt (24.12.). */
	.anhaenger {
		position: absolute;
		z-index: 2;
		bottom: 12px;
		right: 0;
		padding: 3px 9px 3px 14px;
		border-radius: 2px 8px 8px 2px;
		background: #fffaf0;
		color: #6e1c1a;
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
		rotate: var(--neigung);
		box-shadow:
			0 0 0 1px #c9a46a,
			0 3px 4px rgb(0 0 0 / 0.25);
	}
	.anhaenger::before {
		content: '';
		position: absolute;
		left: 4px;
		top: 50%;
		width: 5px;
		height: 5px;
		margin-top: -2.5px;
		border-radius: 50%;
		background: #c9a46a;
	}
	.anhaenger::after {
		content: '';
		position: absolute;
		left: 6px;
		bottom: 100%;
		width: 1px;
		height: 9px;
		background: #8a6a3c;
		rotate: -30deg;
		transform-origin: bottom;
	}
	/* Tischkärtchen vor dem Podest: gefaltete Karte mit Name und Fundort. */
	.karte {
		position: relative;
		z-index: 2;
		display: grid;
		justify-items: center;
		gap: 1px;
		width: 88%;
		min-height: 56px;
		align-content: center;
		margin-top: 0;
		padding: 6px 14px 7px;
		border-radius: 3px;
		background: linear-gradient(rgb(0 0 0 / 0.06), transparent 6px), var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 -3px 0 color-mix(in srgb, var(--papier) 82%, #000),
			0 4px 6px rgb(0 0 0 / 0.25);
	}
	.oeffnen:hover .karte {
		box-shadow:
			0 0 0 2px var(--akzent),
			0 -3px 0 color-mix(in srgb, var(--papier) 82%, #000),
			0 4px 6px rgb(0 0 0 / 0.25);
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.15rem;
		line-height: 1.15;
		text-align: center;
		overflow-wrap: anywhere;
	}
	.wo {
		max-width: 100%;
		font-size: var(--text-klein);
		color: var(--text-leise);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.gemeldet {
		position: absolute;
		z-index: 3;
		top: 0;
		left: 4%;
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 2px 8px;
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
	}
	/* Fenstersims aus Stein unter dem Fenster. */
	.sims {
		height: 18px;
		margin: 0 -8px;
		border-radius: 0 0 4px 4px;
		background:
			linear-gradient(rgb(255 255 255 / 0.4), transparent 3px), linear-gradient(#d9d4c7, #a8a294);
		box-shadow: 0 6px 10px -4px rgb(0 0 0 / 0.35);
	}
	:global(:root[data-modus='dunkel']) .sims {
		background:
			linear-gradient(rgb(255 255 255 / 0.12), transparent 3px), linear-gradient(#4d5250, #33383a);
	}
	@media (max-width: 639px) {
		.laden {
			margin-inline: calc(-1 * var(--inhalt-rand, 16px));
		}
		.fenster {
			border-width: 8px;
			padding: var(--abstand-5) var(--abstand-2) var(--abstand-3);
		}
		.auslage {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--abstand-5) var(--abstand-2);
		}
		.ding img {
			height: 96px;
		}
		.name {
			font-size: 1rem;
		}
		.schild {
			padding: 6px 24px 4px;
		}
		.schild-schrift {
			font-size: 1.5rem;
		}
		.sims {
			margin: 0;
		}
	}
	:global(:root[data-modus='dunkel']) .anhaenger {
		background: var(--papier);
		color: var(--farbe-wappen-rot);
	}
</style>
