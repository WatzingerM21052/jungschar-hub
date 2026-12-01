<script lang="ts">
	import { asset } from '$app/paths';
	import { ebenen, wieseAb, type EbenenBild } from '#lib/landschaft.ts';

	/*
	 * Landschaft der Startseite (Rework P6, Spez. §4, Brief §4.1): liegt hinter
	 * dem Inhalt über die ganze Höhe der Seite. Himmel und Wiese sind Verläufe,
	 * darüber die Ebenen aus `lib/landschaft.ts` als Hintergrundbilder. Rein
	 * dekorativ (`aria-hidden`), fängt keine Klicks.
	 *
	 * Bewegung nur hier, nie auf Klickzielen: Beim Scrollen verschieben sich die
	 * Ebenen leicht gegeneinander (CSS Scroll-Timeline, kein JavaScript), die
	 * Wolken treiben langsam. Bei `prefers-reduced-motion: reduce` und in
	 * Browsern ohne Scroll-Timeline steht die Landschaft still.
	 *
	 * Der Elternblock braucht `position: relative` und `isolation: isolate`.
	 */
	const bild = (datei: EbenenBild) => `url("${asset(`landschaft/${datei}`)}")`;
</script>

<div
	class="landschaft"
	aria-hidden="true"
	style="--wiese-ab: {wieseAb(ebenen, false)}px; --wiese-ab-handy: {wieseAb(ebenen, true)}px"
>
	<div class="wiese"></div>
	{#each ebenen as e (e.id)}
		<div
			class={['ebene', e.id, e.anker]}
			class:kachel={e.kachel}
			style="--versatz: {e.versatz}px; --hoehe: {e.hoehe}px; --versatz-handy: {e.handy?.versatz ??
				e.versatz}px; --hoehe-handy: {e.handy?.hoehe ?? e.hoehe}px; --tiefe: {e.tiefe}px"
		>
			<div class="bild" style:background-image={bild(e.bild)}></div>
		</div>
	{/each}
	<!-- Paket 2: Ton der Tageszeit über Himmel und Hügeln (Theme-Ebene in tokens.css). -->
	<div class="ton"></div>
</div>

<style>
	.landschaft {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		pointer-events: none;
		/* Himmel: Petrol-Hauch oben, zum Horizont hin wärmer (Art Direction §3). */
		background:
			radial-gradient(120% 340px at 0% 0%, rgba(251, 243, 224, 0.9), rgba(251, 243, 224, 0) 70%),
			linear-gradient(#e6f4f5 0, #f3f7f6 200px, #fbf3e0 320px);
	}
	/* Wiese ab der Unterkante des Waldrands bis zum Boden, mit zwei Lichtflecken. */
	.wiese {
		position: absolute;
		inset: calc(var(--wiese-ab-handy) - 2px) 0 0;
		background:
			radial-gradient(70% 220px at 12% 22%, rgba(217, 228, 176, 0.7), rgba(217, 228, 176, 0) 70%),
			radial-gradient(60% 260px at 92% 62%, rgba(217, 228, 176, 0.55), rgba(217, 228, 176, 0) 70%),
			linear-gradient(#b9d6a8 0, #aed09d 55%, #a6cb96 100%);
	}
	.ton {
		position: absolute;
		inset: 0;
		z-index: 5;
		background: color-mix(in oklab, var(--szene-ton) var(--szene-anteil), transparent);
		mix-blend-mode: multiply;
	}
	.ebene {
		position: absolute;
		left: 0;
		right: 0;
		height: var(--hoehe-handy);
	}
	.ebene.oben {
		top: var(--versatz-handy);
	}
	.ebene.unten {
		bottom: var(--versatz-handy);
	}
	.bild {
		position: absolute;
		inset: 0;
		background-repeat: no-repeat;
		background-position: center bottom;
		background-size: auto 100%;
	}
	.kachel .bild {
		background-repeat: repeat-x;
	}
	/* Die Wolken sind breiter als der Ausschnitt, damit beim Treiben kein Rand sichtbar wird. */
	.wolken .bild {
		inset: 0 -60px;
	}
	@media (min-width: 960px) {
		.wiese {
			inset: calc(var(--wiese-ab) - 2px) 0 0;
		}
		.ebene {
			height: var(--hoehe);
		}
		.ebene.oben {
			top: var(--versatz);
		}
		.ebene.unten {
			bottom: var(--versatz);
		}
	}

	/*
	 * Parallax über die Scroll-Timeline des Dokuments: ferne Ebenen bleiben
	 * länger im Bild (sinken mit), der Lagerplatz kommt am Ende ein Stück herauf.
	 * `translate` nur auf den Ebenen, nie auf Inhalt oder Klickzielen.
	 */
	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: scroll()) {
			.ebene.oben {
				animation: sinken linear both;
				animation-timeline: scroll(root block);
			}
			.ebene.unten {
				animation: steigen linear both;
				animation-timeline: scroll(root block);
			}
		}
		.wolken .bild {
			animation: treiben 90s ease-in-out infinite alternate;
		}
	}
	@keyframes sinken {
		to {
			translate: 0 var(--tiefe);
		}
	}
	@keyframes steigen {
		from {
			translate: 0 var(--tiefe);
		}
	}
	@keyframes treiben {
		from {
			translate: -40px 0;
		}
		to {
			translate: 40px 0;
		}
	}
</style>
