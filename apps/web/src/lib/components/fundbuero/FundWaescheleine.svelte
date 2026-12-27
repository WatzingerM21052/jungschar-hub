<script lang="ts">
	import { bildSrc, fundBild } from '#lib/bilder.ts';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { liegtSeit, type Fundstueck } from '#lib/demo/fundbuero.ts';

	/*
	 * Fundbüro „Wäscheleine“ (v3, User 30.11.): eine echte Holzwand mit
	 * Wäscheleine, je Fundstück eine Holzklammer vorne, die Seil und Gegenstand
	 * zugleich hält. Seit 13.12. eine von vier Ansichten.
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
</script>

<ul class="fund-liste wand">
	{#each stuecke as f, i (f.id)}
		<li class="karte" style:--neigung="{[-3, 2.5, -1.5, 3, -2][i % 5]}deg">
			<!-- Eine Klammer vorne: hält Seil und Gegenstand zugleich. -->
			<svg class="klammer" viewBox="0 0 22 58" width="27" height="71" aria-hidden="true">
				<defs>
					<linearGradient id="holz-{f.id}" x1="0" x2="1">
						<stop offset="0" stop-color="#e9cd9b" />
						<stop offset="0.55" stop-color="#d7b07a" />
						<stop offset="1" stop-color="#b98c55" />
					</linearGradient>
				</defs>
				<path
					d="M4 3 Q11 0 18 3 L18 13 Q15.5 16 18 19 L18 54 Q11 58.5 4 54 L4 19 Q6.5 16 4 13 Z"
					fill="url(#holz-{f.id})"
					stroke="#9a7040"
					stroke-width="0.8"
				/>
				<path
					d="M8 6 V12 M14 7 V12 M8 34 V50 M13 37 V52"
					stroke="#a87c48"
					stroke-width="0.7"
					opacity="0.6"
				/>
				<path d="M11 3 V27" stroke="#8a6234" stroke-width="1" opacity="0.55" />
				<rect x="2.5" y="25" width="17" height="5" rx="1.5" fill="#9aa1a4" />
				<rect x="2.5" y="25" width="17" height="1.6" rx="0.8" fill="#dfe3e4" />
				<circle cx="19" cy="27.5" r="3" fill="none" stroke="#7e8588" stroke-width="1.6" />
			</svg>
			<!-- Vorlage oder eigenes Foto (Brief §13.3: nie Personen). -->
			<!-- Die ganze Karte ist ein Knopf: Antippen öffnet die Detailansicht. -->
			<button type="button" class="oeffnen" onclick={() => onoeffnen(f)}>
				<img
					class={['bild', { 'eigenes-foto': istEigenesBild(f.bild) }]}
					src={bildSrc(fundBild(f.bild))}
					alt=""
					width="200"
					height="200"
				/>
				<span class="anhaenger hell-bleiben">
					<strong class="name">{f.was}</strong>
					<span class="seit">{liegtSeit(f.gefunden, heute)}</span>
					<span class="wo">{f.wo}</span>
					{#if gemeldet(f)}
						<span class="gemeldet">
							<Icon name="check" groesse={14} />
							{leitung ? 'Familie hat sich gemeldet' : 'Gemeldet'}
						</span>
					{/if}
				</span>
			</button>
		</li>
	{/each}
</ul>

<style>
	/*
	 * Holzwand: senkrechte Bretter mit Maserung, Ästen und Nägeln
	 * (static/bilder/fundstuecke/holzwand.svg, nahtlose Kachel). Jede Reihe hat
	 * ihr Seil; es entsteht aus den Seilstücken der einzelnen Fundstücke.
	 */
	.wand {
		--luecke: var(--abstand-4);
		--bild: 180px;
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: var(--abstand-2) var(--abstand-5) var(--abstand-6);
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
		gap: var(--abstand-5) var(--luecke);
		border-radius: var(--radius-gross);
		background:
			linear-gradient(to bottom, rgb(255 244 220 / 0.25), transparent 30%, rgb(40 22 6 / 0.12)),
			url('/bilder/fundstuecke/holzwand.svg') 0 0 / 720px 960px repeat,
			#cfa772;
		box-shadow:
			inset 0 0 0 1px rgb(80 50 20 / 0.35),
			inset 0 12px 24px -12px rgb(40 22 6 / 0.35),
			0 2px 6px rgb(40 22 6 / 0.12);
		overflow: hidden;
	}
	.karte {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		/* Bildoberkante so, dass der Gegenstand (Griffpunkt 7 % unter oben) in der Klammer sitzt. */
		padding-top: calc(58px - var(--bild) * 0.07);
	}
	/* Gedrehtes Seil mit Durchhang, tiefster Punkt in der Mitte bei 24 px. */
	.karte::before {
		content: '';
		position: absolute;
		top: 0;
		left: calc(var(--luecke) / -2 - 1px);
		right: calc(var(--luecke) / -2 - 1px);
		height: 34px;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 34' preserveAspectRatio='none'%3E%3Cpath d='M0 9 Q50 39 100 9' fill='none' stroke='%23000' stroke-opacity='.18' stroke-width='4' transform='translate(0 3)' vector-effect='non-scaling-stroke'/%3E%3Cpath d='M0 8 Q50 40 100 8' fill='none' stroke='%23866235' stroke-width='4' vector-effect='non-scaling-stroke'/%3E%3Cpath d='M0 8 Q50 40 100 8' fill='none' stroke='%23e0c48f' stroke-width='2' stroke-dasharray='2.5 3' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E")
			no-repeat 0 0 / 100% 100%;
		pointer-events: none;
	}
	.klammer {
		position: absolute;
		top: 1px;
		left: 50%;
		margin-left: -13.5px;
		z-index: 2;
		filter: drop-shadow(1.5px 3px 1.5px rgb(40 22 6 / 0.4));
		pointer-events: none;
	}
	/* Der Gegenstand hängt leicht schief an der Klammer. */
	.bild {
		display: block;
		width: var(--bild);
		height: auto;
		aspect-ratio: 1;
		margin-bottom: -18px;
		rotate: var(--neigung);
		transform-origin: 50% 7%;
		filter: drop-shadow(2px 10px 8px rgb(40 22 6 / 0.3));
		pointer-events: none;
	}
	/*
	 * Kofferanhänger aus Karton mit Öse und Schnur. Die ganze Karte ist
	 * anklickbar (der Knopf im Titel spannt sich über sie).
	 */
	.anhaenger {
		position: relative;
		align-self: stretch;
		margin-top: var(--abstand-4);
		padding: 28px var(--abstand-3) var(--abstand-3);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		border-radius: 18px 18px var(--radius-mittel) var(--radius-mittel);
		background: linear-gradient(to bottom, rgb(0 0 0 / 0.03), transparent 30px), var(--papier);
		box-shadow:
			0 0 0 1px rgb(150 120 60 / 0.25),
			0 6px 14px rgb(40 22 6 / 0.22);
	}
	.anhaenger::before {
		content: '';
		position: absolute;
		top: 9px;
		left: 50%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: #b98c55;
		box-shadow:
			0 0 0 3px #e2cfa4,
			inset 0 1px 2px rgb(40 22 6 / 0.45);
	}
	.anhaenger::after {
		content: '';
		position: absolute;
		top: calc(-1 * var(--abstand-4) - 6px);
		left: 50%;
		width: 1.5px;
		height: calc(var(--abstand-4) + 21px);
		margin-left: -0.75px;
		background: #6e5028;
	}
	.oeffnen {
		all: unset;
		box-sizing: border-box;
		align-self: stretch;
		display: flex;
		flex-direction: column;
		align-items: center;
		cursor: pointer;
		color: var(--text);
	}
	.karte:hover .anhaenger {
		background: var(--flaeche-zart);
		box-shadow:
			0 0 0 2px var(--akzent),
			0 6px 14px rgb(40 22 6 / 0.22);
	}
	.oeffnen:focus-visible .anhaenger {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 3px;
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.3rem;
		line-height: 1.15;
	}
	.seit {
		align-self: flex-start;
		padding: 1px var(--abstand-2);
		border: 1.5px solid var(--farbe-wappen-rot);
		border-radius: 4px;
		color: var(--farbe-wappen-rot);
		font-size: var(--text-etikett);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		rotate: -2deg;
	}
	.wo {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.gemeldet {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		align-self: flex-start;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	:global([data-modus='dunkel']) .wand {
		background:
			linear-gradient(rgb(10 18 38 / 0.58), rgb(10 18 38 / 0.5)),
			url('/bilder/fundstuecke/holzwand.svg') 0 0 / 720px 960px repeat,
			#cfa772;
	}
	@media (max-width: 639px) {
		.wand {
			--luecke: var(--abstand-3);
			--bild: 118px;
			grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
			padding: var(--abstand-1) var(--abstand-3) var(--abstand-4);
			row-gap: var(--abstand-4);
			margin-inline: calc(-1 * var(--inhalt-rand, 16px));
			border-radius: 0;
		}
		.karte {
			padding-top: calc(48px - var(--bild) * 0.07);
		}
		.klammer {
			scale: 0.82;
			transform-origin: 50% 0;
		}
		.bild {
			margin-bottom: -12px;
		}
		.name {
			font-size: 1.08rem;
		}
		.anhaenger {
			padding: 26px var(--abstand-2) var(--abstand-2);
		}
	}
</style>
