<script lang="ts">
	import { PFARRE } from '#lib/ort.ts';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import { gruppenText } from '#lib/demo/familie.svelte.ts';
	import type { ProfilDaten } from '#lib/profil.ts';
	import ProfilKinder from './ProfilKinder.svelte';

	/*
	 * Profil „Ausweis“ (Design-Runde 13.12., Standard): das Konto als Karte im
	 * Scheckkartenformat. Sicherheitsmuster aus feinen Wellen, Fotofeld mit
	 * Initialen, Kopfband in Petrol, ein Streifen mit Schimmer. Daneben das
	 * Beiblatt „Familie“ mit je einem Kärtchen pro Kind (Link zum Stammblatt).
	 */
	let { daten }: { daten: ProfilDaten } = $props();
</script>

<div class="ausweis-raster" class:mit-familie={daten.familienName}>
	<section class="ausweis" aria-labelledby="profil-person">
		<svg class="muster" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 240">
			{#each Array.from({ length: 18 }, (_, i) => i) as i (i)}
				<path
					d="M0 {20 + i * 12} C 60 {8 + i * 12}, 120 {32 + i * 12}, 200 {20 + i * 12} S 340 {8 +
						i * 12}, 400 {20 + i * 12}"
				/>
			{/each}
		</svg>
		<header class="band">
			<span class="logo" aria-hidden="true"><Icon name="church" groesse={16} /></span>
			<span class="band-text">
				<span class="hub">Jungschar-Hub</span>
				<span class="art">Ausweis · Konto</span>
			</span>
			<span class="chip" aria-hidden="true"></span>
		</header>
		<div class="koerper">
			<span class="foto" style:--farbe={daten.farbe} aria-hidden="true">
				<span class="initialen">{daten.initialen}</span>
			</span>
			<div class="angaben">
				<h2 id="profil-person">{daten.name}</h2>
				<dl>
					{#each daten.zeilen as z (z.titel)}
						<div class:breit={z.titel === 'E-Mail' || z.liste}>
							<dt>{z.titel}</dt>
							<dd>
								{#if z.liste}<span class="marken"
										>{#if z.wert.startsWith('alle:')}<span class="vor">alle:</span
											>{/if}{#each z.liste as g, i (g)}{#if i}<span class="trenn"
													>,
												</span>{/if}<span class="marke">{g}</span>{/each}</span
									>{:else}{#each z.wert.split('@') as teil, i (i)}{#if i}@<wbr
											/>{/if}{teil}{/each}{/if}
							</dd>
						</div>
					{/each}
				</dl>
			</div>
		</div>
		<footer class="fuss" aria-hidden="true">
			<span>{PFARRE}</span>
			<span class="jungschar">Jungschar &amp; Minis</span>
		</footer>
		<span class="schimmer" aria-hidden="true"></span>
	</section>

	{#if daten.familienName}
		<section class="beiblatt" aria-labelledby="profil-familie">
			<header class="beiblatt-kopf">
				<span class="lasche" aria-hidden="true"><Icon name="users-round" groesse={18} /></span>
				<span>
					<h2 id="profil-familie">Familie</h2>
					<p><strong>{daten.familienName}</strong></p>
				</span>
			</header>
			<ProfilKinder kinder={daten.kinder} klasse="kaertchen">
				{#snippet eintrag(kind)}
					<a href={resolve('/mehr/kinder/[kind]', { kind: kind.id })} style:--kind={kind.farbe}>
						<KindMarke {kind} groesse={36} />
						<span class="kind-text">{kind.vorname} · {gruppenText(kind)}</span>
						<Icon name="chevron-right" groesse={18} />
					</a>
				{/snippet}
			</ProfilKinder>
		</section>
	{/if}
</div>

<style>
	.ausweis-raster {
		display: grid;
		gap: var(--abstand-5);
		align-items: start;
		margin-top: var(--abstand-2);
	}
	@media (min-width: 1024px) {
		.ausweis-raster.mit-familie {
			grid-template-columns: minmax(0, 33rem) minmax(0, 1fr);
		}
	}

	/* Die Karte: Scheckkartenformat, abgerundet, mit leichtem Relief. */
	.ausweis {
		--karte: #f4f1e8;
		--karte-text: #12302f;
		--band: #0d4a50;
		--linie-muster: rgb(13 74 80 / 0.1);
		position: relative;
		max-width: 33rem;
		aspect-ratio: 85.6 / 54;
		min-height: 15rem;
		display: grid;
		grid-template-rows: auto 1fr auto;
		border-radius: 18px;
		overflow: hidden;
		background:
			radial-gradient(ellipse at 85% 110%, rgb(13 74 80 / 0.12), transparent 60%),
			radial-gradient(ellipse at 10% -10%, rgb(255 255 255 / 0.9), transparent 55%), var(--karte);
		color: var(--karte-text);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.6),
			0 1px 2px rgb(0 0 0 / 0.15),
			0 18px 34px -18px rgb(0 0 0 / 0.45);
	}
	:global(:root[data-modus='dunkel']) .ausweis {
		--karte: #1f3433;
		--karte-text: #e8efe9;
		--band: #0a3a3f;
		--linie-muster: rgb(180 220 210 / 0.08);
		background:
			radial-gradient(ellipse at 85% 110%, rgb(120 200 190 / 0.1), transparent 60%), var(--karte);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.08),
			0 18px 34px -18px rgb(0 0 0 / 0.7);
	}
	.muster {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: var(--linie-muster);
		stroke-width: 1;
		pointer-events: none;
	}
	.band {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 18px;
		background:
			repeating-linear-gradient(135deg, rgb(255 255 255 / 0.04) 0 2px, transparent 2px 6px),
			var(--band);
		color: #f4f1e8;
	}
	.logo {
		width: 30px;
		height: 30px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: #f4f1e8;
		color: var(--band);
	}
	.band-text {
		display: grid;
		line-height: 1.15;
	}
	.hub {
		font-family: var(--schrift-anzeige);
		font-size: 1.1rem;
	}
	.art {
		font-size: var(--text-etikett);
		letter-spacing: 0.16em;
		text-transform: uppercase;
		opacity: 0.85;
	}
	/* Kontaktchip wie auf einer Karte, rein gezeichnet. */
	.chip {
		margin-left: auto;
		width: 38px;
		height: 28px;
		border-radius: 6px;
		background:
			linear-gradient(
				90deg,
				transparent 32%,
				rgb(90 60 10 / 0.35) 32% 34%,
				transparent 34% 66%,
				rgb(90 60 10 / 0.35) 66% 68%,
				transparent 68%
			),
			linear-gradient(transparent 46%, rgb(90 60 10 / 0.35) 46% 54%, transparent 54%),
			linear-gradient(135deg, #f3dc9a, #c99d48 55%, #e9cd84);
		box-shadow: inset 0 0 0 1px rgb(90 60 10 / 0.35);
	}
	.koerper {
		position: relative;
		display: grid;
		grid-template-columns: 7.5rem minmax(0, 1fr);
		gap: 18px;
		align-items: start;
		padding: 18px;
	}
	.foto {
		position: relative;
		aspect-ratio: 3 / 4;
		display: grid;
		place-items: center;
		border-radius: 8px;
		background:
			radial-gradient(circle at 50% 38%, rgb(255 255 255 / 0.18) 0 28%, transparent 29%),
			radial-gradient(ellipse at 50% 105%, rgb(255 255 255 / 0.16) 0 46%, transparent 47%),
			var(--farbe);
		box-shadow:
			inset 0 0 0 3px rgb(255 255 255 / 0.85),
			0 1px 3px rgb(0 0 0 / 0.25);
	}
	.initialen {
		color: #fff;
		font-size: 1.6rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-shadow: 0 1px 2px rgb(0 0 0 / 0.3);
	}
	.angaben {
		display: grid;
		gap: 10px;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.55rem;
		line-height: 1.15;
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px 16px;
	}
	dl > div {
		min-width: 0;
	}
	dl > .breit {
		grid-column: 1 / -1;
	}
	dt {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		opacity: 0.65;
	}
	dd {
		margin: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-top: 2px;
	}
	.vor {
		font-size: var(--text-klein);
		opacity: 0.75;
	}
	.trenn {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.marke {
		padding: 1px 9px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--band) 12%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--band) 30%, transparent);
		font-size: var(--text-klein);
	}
	:global(:root[data-modus='dunkel']) .marke {
		background: rgb(255 255 255 / 0.08);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.2);
	}
	.fuss {
		position: relative;
		display: flex;
		justify-content: space-between;
		gap: 10px;
		padding: 9px 18px;
		border-top: 1px solid color-mix(in srgb, var(--band) 18%, transparent);
		font-size: var(--text-etikett);
		letter-spacing: 0.06em;
		opacity: 0.75;
	}
	.jungschar {
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.12em;
	}
	/* Schimmerstreifen rechts, wie ein Sicherheitsmerkmal. */
	.schimmer {
		position: absolute;
		top: 0;
		bottom: 0;
		right: 9%;
		width: 22px;
		background: linear-gradient(
			180deg,
			rgb(120 200 220 / 0.18),
			rgb(220 180 240 / 0.16),
			rgb(250 220 140 / 0.16),
			rgb(140 220 170 / 0.16)
		);
		mix-blend-mode: multiply;
		pointer-events: none;
	}
	:global(:root[data-modus='dunkel']) .schimmer {
		mix-blend-mode: screen;
		opacity: 0.5;
	}

	/* Beiblatt Familie: Papier, Lasche links oben, Kärtchen je Kind. */
	.beiblatt {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 12px 24px -18px rgb(0 0 0 / 0.35);
	}
	.beiblatt-kopf {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.lasche {
		width: 40px;
		height: 40px;
		display: grid;
		place-items: center;
		border-radius: 12px;
		background: color-mix(in srgb, var(--akzent) 14%, var(--flaeche));
		color: var(--akzent);
	}
	.beiblatt h2 {
		font-family: inherit;
		font-weight: 700;
		font-size: 1.15rem;
	}
	.beiblatt p {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.beiblatt :global(.kaertchen) {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
		gap: var(--abstand-2);
	}
	.beiblatt :global(.kaertchen a) {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 10px 12px;
		border-radius: var(--radius-mittel);
		background: linear-gradient(90deg, var(--kind) 0 4px, transparent 4px), var(--flaeche);
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
		color: var(--text);
		text-decoration: none;
	}
	.beiblatt :global(.kaertchen a:hover) {
		box-shadow: inset 0 0 0 2px var(--kind);
	}
	.beiblatt :global(.kaertchen a:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.kind-text {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.beiblatt :global(.kaertchen a > svg:last-child) {
		color: var(--text-leise);
	}
	@media (max-width: 559px) {
		.ausweis {
			aspect-ratio: auto;
			border-radius: 14px;
		}
		.koerper {
			grid-template-columns: 4.6rem minmax(0, 1fr);
			gap: 14px;
			padding: 14px;
		}
		h2 {
			font-size: 1.3rem;
		}
		dl {
			grid-template-columns: minmax(0, 1fr);
		}
		.band {
			padding: 10px 14px;
		}
		.jungschar {
			display: none;
		}
	}
</style>
