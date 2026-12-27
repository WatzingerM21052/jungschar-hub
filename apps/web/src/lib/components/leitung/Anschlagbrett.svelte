<script lang="ts">
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import { resolve } from '$app/paths';
	import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import { albumBild, bildSrc } from '#lib/bilder.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { meineNeuigkeiten } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { alben } from '#lib/galerie.svelte.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { sichtbareInfos } from '#lib/post/meine.svelte.ts';
	import { relativeZeit } from '#lib/meldungen.ts';
	import type { Neuigkeit } from '#lib/neuigkeiten.ts';

	/*
	 * Anschlagbrett im Leitungsraum (Paket 4, 30.11.): Der Leitungsraum ist ein
	 * Raum im Pfarrheim, und dort hängt ein Brett. Die drei neuesten
	 * Neuigkeiten hängen als echte Dinge daran: eine Info als Zettel mit
	 * Reißnagel in der Gruppenfarbe, eine Aktion als kleines Plakat mit
	 * Klebestreifen, ein Album als Sofortbild, ein Elternbrief als Briefbogen. „Alles am Brett“ führt zur
	 * ganzen Liste (`/neuigkeiten`), wo die Leitung auch die Infos an ihre
	 * Gruppen samt Archiv findet. Die Zettel sind leicht schräg aufgehängt;
	 * beim Hover ändert sich nur der Schatten, nichts springt.
	 */
	let { heute }: { heute: string } = $props();

	const jetzt = demoJetzt();
	const zettel = $derived(meineNeuigkeiten(heute).slice(0, 3));
	const DREHUNG = ['-2.2deg', '1.6deg', '-0.9deg'];

	const idOhneArt = (n: Neuigkeit) => n.id.slice(n.id.indexOf(':') + 1);
	const infoVon = (n: Neuigkeit) => sichtbareInfos().find((i) => i.id === idOhneArt(n));
	const albumVon = (n: Neuigkeit) => alben()?.find((a) => a.id === idOhneArt(n));
	const zielVon = (n: Neuigkeit) =>
		n.art === 'info' ? `/neuigkeiten?filter=infos#${idOhneArt(n)}` : n.pfad;
</script>

{#if routeOffen('/neuigkeiten')}
	<section class="brett-abschnitt" aria-labelledby="brett-titel">
		<div class="kopf">
			<h2 id="brett-titel">Am Anschlagbrett</h2>
			<a class="alles" href={resolve('/neuigkeiten')}>Alles am Brett</a>
		</div>

		<div class="rahmen">
			<div class="kork hell-bleiben">
				{#if zettel.length === 0}
					<p class="leer">Gerade hängt nichts Neues am Brett.</p>
				{:else}
					<ul class="zettel-liste">
						{#each zettel as n, i (n.id)}
							{@const info = n.art === 'info' ? infoVon(n) : undefined}
							{@const album = n.art === 'album' ? albumVon(n) : undefined}
							<li style:--dreh={DREHUNG[i % DREHUNG.length]}>
								<a class="zettel {n.art}" href={resolve(zielVon(n) as '/')}>
									{#if n.art === 'info'}
										<span
											class="reissnagel"
											aria-hidden="true"
											style:--nagel="var(--gruppe-{info?.gruppe ?? 'sonst'}, var(--gruppe-sonst))"
										></span>
										<span class="etikett">Info · {info ? gruppenName(info.gruppe) : 'Gruppe'}</span>
										<strong class="titel">{n.titel}</strong>
										<span class="fuss"
											>{info ? `von ${info.von} · ` : ''}{relativeZeit(n.zeit, jetzt)}</span
										>
									{:else if n.art === 'brief'}
										<span class="reissnagel" aria-hidden="true" style:--nagel="#2d6f9e"></span>
										<span class="etikett">Brief</span>
										<strong class="titel">{n.titel}</strong>
										<span class="fuss">{n.unter.replace(/^Elternbrief /, '')}</span>
									{:else if n.art === 'aktion'}
										<span class="streifen links" aria-hidden="true"></span>
										<span class="streifen rechts" aria-hidden="true"></span>
										<span class="plakat-bild"
											><AktionsBild motiv={aktionVon(idOhneArt(n))?.motiv} form="klein" /></span
										>
										<strong class="titel">{n.titel}</strong>
										<span class="fuss">{n.unter}</span>
									{:else}
										<span class="reissnagel" aria-hidden="true" style:--nagel="#c23b3b"></span>
										<span class="foto">
											{#if album}
												<img
													src={bildSrc(albumBild(album))}
													alt=""
													width="160"
													height="160"
													loading="lazy"
													decoding="async"
												/>
											{/if}
										</span>
										<strong class="titel">{album?.titel ?? n.titel}</strong>
										<span class="fuss">{n.unter}</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	</section>
{/if}

<style>
	.brett-abschnitt {
		container-type: inline-size;
	}
	.kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-2);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.alles {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: var(--text-mittel);
		font-weight: 700;
		/* Steht direkt auf Himmel und Bergen: Textfarbe statt Akzent. */
		color: var(--text);
		text-underline-offset: 3px;
	}
	/* Holzrahmen um die Korkfläche. */
	.rahmen {
		padding: 9px;
		border-radius: 14px;
		background:
			linear-gradient(
				100deg,
				rgb(255 240 210 / 0.18),
				transparent 40%,
				rgb(40 20 5 / 0.12) 70%,
				transparent
			),
			repeating-linear-gradient(
				90deg,
				#8a5f33 0 3px,
				#94683a 3px 9px,
				#80572e 9px 11px,
				#9a6e3f 11px 19px
			);
		box-shadow:
			0 10px 22px -14px rgb(40 22 6 / 0.55),
			0 1px 0 rgb(255 255 255 / 0.35) inset;
	}
	/* Kork: warme Grundfarbe mit feinen, unregelmäßigen Körnern. */
	.kork {
		position: relative;
		border-radius: 7px;
		padding: var(--abstand-4) var(--abstand-3) var(--abstand-5);
		/* Zwei Rauschschichten (SVG-Turbulenz): dunkle Körner und helle Flecken, kein Raster. */
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='k'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .18 0 0 0 0 .06 0 0 0 1.6 -.55'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23k)'/%3E%3C/svg%3E"),
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='h'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.35' numOctaves='2' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 .92 0 0 0 0 .75 0 0 0 1.4 -.7'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23h)'/%3E%3C/svg%3E"),
			radial-gradient(ellipse at 30% 20%, rgb(255 235 195 / 0.3), transparent 65%), #c08f5b;
		box-shadow:
			inset 0 2px 6px rgb(40 20 5 / 0.45),
			inset 0 0 0 1px rgb(60 30 10 / 0.25);
	}
	/* Nacht (12.12.): Kork im Mondlicht, die Zettel sind Nachtpapier. */
	:global([data-modus='dunkel']) .kork {
		background-color: #4a3826;
		background-image:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='k'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .1 0 0 0 0 .06 0 0 0 0 .02 0 0 0 1.6 -.55'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23k)'/%3E%3C/svg%3E"),
			linear-gradient(rgb(10 18 38 / 0.35), rgb(10 18 38 / 0.35));
	}
	:global([data-modus='dunkel']) .leer {
		color: var(--text);
	}
	.leer {
		margin: 0;
		padding: var(--abstand-4);
		text-align: center;
		font-weight: 700;
		color: #4a2f12;
	}
	.zettel-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(124px, 1fr));
		gap: var(--abstand-4) var(--abstand-3);
		align-items: start;
	}
	.zettel-liste li {
		display: flex;
		justify-content: center;
	}
	.zettel {
		--schatten: 0 1px 1px rgb(40 20 5 / 0.25), 0 8px 14px -8px rgb(40 20 5 / 0.6);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		max-width: 180px;
		padding: 18px 12px 12px;
		color: var(--papier-text);
		text-decoration: none;
		transform: rotate(var(--dreh));
		box-shadow: var(--schatten);
		transition: box-shadow 0.2s ease;
	}
	.zettel:hover {
		--schatten: 0 2px 2px rgb(40 20 5 / 0.25), 0 16px 22px -10px rgb(40 20 5 / 0.65);
	}
	.zettel:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 4px;
	}
	.titel {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3);
		line-height: 1.15;
		overflow-wrap: break-word;
		hyphens: auto;
	}
	.etikett {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--goldbraun);
	}
	.fuss {
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	/* Info: Notizzettel mit leicht vergilbtem Papier und feinen Linien. */
	.zettel.info {
		background:
			repeating-linear-gradient(to bottom, transparent 0 21px, rgb(80 120 140 / 0.12) 21px 22px) 0
				30px / 100% calc(100% - 30px) no-repeat,
			linear-gradient(
				to bottom,
				var(--papier),
				color-mix(in srgb, var(--hinweis) 10%, var(--papier))
			);
	}
	/* Elternbrief: Briefpapier mit farbigem Streifen oben. */
	.zettel.brief {
		background: linear-gradient(var(--farbe-petrol-500) 0 5px, transparent 5px), var(--papier);
	}
	/* Reißnagel: Kopf in der Gruppenfarbe mit Glanzpunkt und Schatten auf dem Papier. */
	.reissnagel {
		position: absolute;
		top: 4px;
		left: 50%;
		width: 14px;
		height: 14px;
		margin-left: -7px;
		border-radius: 50%;
		background:
			radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.8) 0 1.5px, transparent 3px),
			radial-gradient(
				circle at 50% 50%,
				var(--nagel) 55%,
				color-mix(in srgb, var(--nagel) 70%, #000)
			);
		box-shadow:
			1px 3px 3px rgb(40 20 5 / 0.45),
			inset 0 -1px 1px rgb(0 0 0 / 0.25);
	}
	/* Aktion: Plakat mit Bild oben, an zwei Ecken angeklebt. */
	.zettel.aktion {
		padding: 8px 8px 10px;
		background: var(--papier);
	}
	.plakat-bild {
		display: block;
		overflow: hidden;
		aspect-ratio: 3 / 2;
		margin-bottom: 4px;
		background: var(--zweit-flaeche);
	}
	.plakat-bild :global(img) {
		border-radius: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.streifen {
		position: absolute;
		top: -7px;
		width: 38px;
		height: 14px;
		background: rgb(246 236 205 / 0.82);
		box-shadow: 0 1px 1px rgb(40 20 5 / 0.18);
		z-index: 1;
	}
	.streifen.links {
		left: -10px;
		transform: rotate(-32deg);
	}
	.streifen.rechts {
		right: -10px;
		transform: rotate(32deg);
	}
	/* Album: Sofortbild mit breitem Rand unten. */
	.zettel.album {
		padding: 9px 9px 12px;
		background: var(--papier);
	}
	.foto {
		display: block;
		aspect-ratio: 1;
		overflow: hidden;
		margin-bottom: 6px;
		background: var(--papier-tief);
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.06);
	}
	.foto img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: saturate(1.05) contrast(1.02);
	}
	.zettel.album .reissnagel {
		top: -4px;
	}
	/*
	 * Schmales Brett (Handy): alle drei Zettel in einer Reihe statt zwei
	 * Spalten mit Loch rechts unten; kleinere Schrift, Fußzeile nur bei der Info.
	 */
	/* Breit (Tablet): Die drei Zettel verteilen sich, statt links zu kleben. */
	@container (min-width: 560px) {
		.zettel-liste {
			grid-template-columns: repeat(3, minmax(0, 200px));
			justify-content: space-evenly;
		}
	}
	@container (max-width: 440px) {
		.zettel-liste {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--abstand-3) var(--abstand-2);
		}
		.zettel {
			padding: 16px 7px 8px;
		}
		.zettel.aktion,
		.zettel.album {
			padding: 5px 5px 8px;
		}
		.titel {
			font-size: var(--text-klein);
			letter-spacing: -0.01em;
		}
		.etikett {
			font-size: var(--text-etikett);
		}
		.fuss {
			font-size: var(--text-etikett);
		}
		.zettel.aktion .fuss,
		.zettel.album .fuss {
			display: none;
		}
		.streifen {
			width: 28px;
			height: 11px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.zettel {
			transition: none;
		}
	}
</style>
