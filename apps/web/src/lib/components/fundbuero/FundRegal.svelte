<script lang="ts">
	import { bildSrc, fundBild } from '#lib/bilder.ts';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { liegtSeit, type Fundstueck } from '#lib/demo/fundbuero.ts';

	/*
	 * Fundbüro „Fundregal“ (Design-Runde 13.12., Entwurf A): ein Holzregal im
	 * Pfarrheim. Rückwand aus Brettern, seitlich die Wangen, jedes Fach ein
	 * Boden mit heller Vorderkante. Die Dinge stehen auf dem Boden und werfen
	 * einen Schatten, vorne am Boden steckt ein Etikett in einem Metallrahmen.
	 * Ordentlich und dicht: gut auch bei vielen Fundstücken.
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

<div class="regal">
	<div class="krone" aria-hidden="true"></div>
	<ul class="fund-liste faecher">
		{#each stuecke as f (f.id)}
			<li class="fach">
				<button type="button" class="oeffnen" onclick={() => onoeffnen(f)}>
					<span class="name">{f.was}</span>
					<span class="platz" aria-hidden="true">
						<img
							class={{ 'eigenes-foto': istEigenesBild(f.bild) }}
							src={bildSrc(fundBild(f.bild))}
							alt=""
							width="200"
							height="200"
						/>
					</span>
					<span class="etikett">
						<span class="seit">{liegtSeit(f.gefunden, heute)}</span>
						{#if f.wo}<span class="wo">{f.wo}</span>{/if}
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
	<div class="sockel" aria-hidden="true"></div>
</div>

<style>
	.regal {
		--holz: #b9874f;
		--holz-hell: #d8ac74;
		--holz-dunkel: #6f4b26;
		--rueckwand: #8e6438;
		--etikett: #fffdf6;
		position: relative;
		margin-top: var(--abstand-4);
		padding: 0 18px;
		/* Wangen links und rechts: Massivholz mit Kante. */
		background:
			linear-gradient(90deg, var(--holz-dunkel), var(--holz) 30%, var(--holz-hell) 60%, var(--holz))
				0 0 / 18px 100% no-repeat,
			linear-gradient(
					270deg,
					var(--holz-dunkel),
					var(--holz) 30%,
					var(--holz-hell) 60%,
					var(--holz)
				)
				100% 0 / 18px 100% no-repeat,
			var(--rueckwand);
		border-radius: 6px 6px 3px 3px;
		box-shadow:
			0 2px 4px rgb(40 22 6 / 0.2),
			0 20px 30px -20px rgb(40 22 6 / 0.6);
	}
	:global(:root[data-modus='dunkel']) .regal {
		--holz: #5e4227;
		--holz-hell: #735332;
		--holz-dunkel: #2f1f0e;
		--rueckwand: #3b2915;
		--etikett: var(--papier);
	}
	.krone {
		height: 20px;
		margin: 0 -24px;
		border-radius: 5px 5px 0 0;
		background: linear-gradient(var(--holz-hell), var(--holz) 60%, var(--holz-dunkel));
		box-shadow: 0 4px 6px rgb(30 15 0 / 0.35);
	}
	.sockel {
		height: 26px;
		margin: 0 -18px;
		background:
			linear-gradient(var(--holz-dunkel), transparent 4px),
			linear-gradient(var(--holz), var(--holz-dunkel));
		border-radius: 0 0 3px 3px;
	}
	/* Rückwand aus senkrechten Brettern, oben im Schatten des Bodens darüber. */
	/*
	 * Rückwand aus senkrechten Brettern; je Reihe ein Fachboden über die ganze
	 * Breite (auch hinter leeren Fächern), darunter sein Schatten auf der
	 * nächsten Reihe. Die Reihen sind gleich hoch, damit die Böden passen.
	 */
	.faecher {
		--reihe: 250px;
		--brett: 178px;
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr));
		grid-auto-rows: var(--reihe);
		background:
			repeating-linear-gradient(
				to bottom,
				rgb(20 10 0 / 0.45) 0,
				transparent 26px,
				transparent calc(var(--brett) - 6px),
				rgb(20 10 0 / 0.18) var(--brett),
				rgb(255 240 210 / 0.55) var(--brett),
				var(--holz-hell) calc(var(--brett) + 2px),
				var(--holz) calc(var(--brett) + 11px),
				var(--holz-dunkel) calc(var(--brett) + 16px),
				rgb(20 10 0 / 0.35) calc(var(--brett) + 16px),
				transparent calc(var(--brett) + 24px),
				transparent var(--reihe)
			),
			repeating-linear-gradient(
				90deg,
				rgb(0 0 0 / 0.18) 0 2px,
				rgb(255 255 255 / 0.04) 2px 3px,
				transparent 3px 64px
			),
			repeating-linear-gradient(178deg, rgb(0 0 0 / 0.04) 0 1px, transparent 1px 13px),
			var(--rueckwand);
	}
	.fach {
		position: relative;
		min-width: 0;
	}
	.oeffnen {
		all: unset;
		box-sizing: border-box;
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		height: 100%;
		padding-top: 30px;
		cursor: pointer;
	}
	.oeffnen:focus-visible {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: -4px;
	}
	/* Name als Schild oben im Fach, wie mit Kreide auf ein Brettchen. */
	.name {
		position: absolute;
		top: 6px;
		left: 50%;
		translate: -50% 0;
		max-width: calc(100% - 16px);
		padding: 1px 10px 2px;
		border-radius: 3px;
		background: #2d3a36;
		color: #f4f1e6;
		font-family: var(--schrift-anzeige);
		font-size: 1rem;
		line-height: 1.25;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		box-shadow:
			inset 0 0 0 2px #8a6236,
			0 2px 3px rgb(0 0 0 / 0.35);
	}
	.platz {
		position: relative;
		display: grid;
		place-items: end center;
		width: 100%;
		height: 148px;
	}
	/* Weicher Bodenschatten unter dem Ding. */
	.platz::after {
		content: '';
		position: absolute;
		bottom: -3px;
		left: 25%;
		right: 25%;
		height: 10px;
		border-radius: 50%;
		background: radial-gradient(rgb(20 10 0 / 0.5), transparent 70%);
	}
	.platz img {
		position: relative;
		z-index: 1;
		display: block;
		width: auto;
		height: 132px;
		max-width: 90%;
		object-fit: contain;
		object-position: bottom;
		filter: drop-shadow(4px 4px 4px rgb(20 10 0 / 0.3));
	}
	/* Etikett im Metallrahmen, vorne an der Bodenkante. */
	.etikett {
		position: relative;
		z-index: 1;
		display: grid;
		justify-items: center;
		gap: 1px;
		min-width: 70%;
		max-width: calc(100% - 20px);
		margin: 6px 0 0;
		padding: 4px 10px 5px;
		border: 2px solid #b9bfc2;
		border-radius: 2px;
		background: var(--etikett);
		color: var(--papier-text);
		box-shadow:
			inset 0 1px 0 rgb(0 0 0 / 0.08),
			0 1px 0 #7d8487,
			0 3px 4px rgb(20 10 0 / 0.35);
	}
	.oeffnen:hover .etikett {
		border-color: var(--farbe-gelb);
	}
	.seit {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--farbe-wappen-rot);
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
		top: 40px;
		right: 8px;
		z-index: 2;
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 2px 8px;
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
	}
	@media (max-width: 639px) {
		.regal {
			margin-inline: calc(-1 * var(--inhalt-rand, 16px));
			padding: 0 10px;
			background:
				linear-gradient(90deg, var(--holz-dunkel), var(--holz) 40%, var(--holz)) 0 0 / 10px 100%
					no-repeat,
				linear-gradient(270deg, var(--holz-dunkel), var(--holz) 40%, var(--holz)) 100% 0 / 10px 100%
					no-repeat,
				var(--rueckwand);
			border-radius: 0;
		}
		.krone {
			margin: 0 -10px;
			border-radius: 0;
		}
		.sockel {
			margin: 0 -10px;
		}
		.faecher {
			--reihe: 214px;
			--brett: 142px;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.platz {
			height: 112px;
		}
		.platz img {
			height: 98px;
		}
		.name {
			font-size: 0.9rem;
		}
	}
</style>
