<script lang="ts">
	import type { Snippet } from 'svelte';
	import Fusszeile from './Fusszeile.svelte';
	import Kopfleiste from './Kopfleiste.svelte';
	import Meldungen from './Meldungen.svelte';
	import Seitenhimmel from './Seitenhimmel.svelte';
	import Seitenleiste from './Seitenleiste.svelte';
	import UntereNavigation from './UntereNavigation.svelte';
	import { breiteGeaendert, leiste, leisteLaden } from '#lib/shell/leiste.svelte.ts';

	/**
	 * `wiese`: Die Fußzeile trägt die Szene der Familienseiten (`Wiesenkulisse`).
	 * `himmel`: Seitenhimmel über die ganze Höhe (Entwurf „Tageszeit überall“, 12.12.).
	 */
	let {
		children,
		wiese = false,
		himmel = false
	}: { children: Snippet; wiese?: boolean; himmel?: boolean } = $props();

	/*
	 * Leistenzustand laden, bevor die Seitenleiste rendert (Rework P3): Sonst
	 * blitzte kurz der Standard auf, und ihr Effekt „Kategorie betreten“ liefe
	 * vor dem Laden und würde danach überschrieben. Die App rendert nur im
	 * Browser (`ssr = false`). Ohne eigene Wahl folgt der Modus der Breite,
	 * auch wenn sich das Fenster ändert.
	 *
	 * Unter 960 px gibt es keine Seitenleiste (Spez. §3.1): Sie wird dann gar
	 * nicht gerendert, statt nur per CSS ausgeblendet, damit am Handy keine
	 * unsichtbaren Links mit `aria-label` im Dokument stehen.
	 */
	let pc = $state(true);
	if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
		const breit = window.matchMedia('(min-width: 1200px)');
		const seitenleiste = window.matchMedia('(min-width: 960px)');
		leisteLaden(breit.matches);
		pc = seitenleiste.matches;
		$effect(() => {
			// Nur den Standard nachführen, nicht neu aus dem Speicher laden (Fix-Runde 1, M1).
			const folgen = (e: MediaQueryListEvent) => breiteGeaendert(e.matches);
			const umbrechen = (e: MediaQueryListEvent) => (pc = e.matches);
			breit.addEventListener('change', folgen);
			seitenleiste.addEventListener('change', umbrechen);
			return () => {
				breit.removeEventListener('change', folgen);
				seitenleiste.removeEventListener('change', umbrechen);
			};
		});
	}
</script>

<a class="zum-inhalt" href="#inhalt">Zum Inhalt springen</a>
<!-- Direkt im Fluss, nicht in einem gleich hohen Wrapper: Nur so klebt sie (sticky). -->
<Kopfleiste />
<!--
	Reihenfolge im DOM = Tab-Reihenfolge (Fix-Runde 1, M5): Kopfleiste, Seitenleiste,
	Inhalt. Optisch steht die Kopfleiste rechts neben der Leiste (Grid-Platzierung).
-->
<div class="rahmen" class:kompakt={leiste.modus === 'kompakt'} class:aus={leiste.modus === 'aus'}>
	{#if himmel}<Seitenhimmel />{/if}
	<Kopfleiste pc />
	{#if pc && leiste.modus !== 'aus'}
		<div class="nur-pc"><Seitenleiste /></div>
	{/if}
	<main class="inhalt" id="inhalt" tabindex="-1">
		{@render children()}
	</main>
	<!-- Footer am Ende des Inhalts (Rework P4, Spez. §6), am Handy über der unteren Leiste. -->
	<Fusszeile szene={wiese} />
	<div class="nur-handy"><UntereNavigation /></div>
</div>
<Meldungen />

<style>
	/*
	 * Handy: Spalte über die Fensterhöhe unter der Kopfleiste (56 px + sichere
	 * Zone), damit der Footer auch auf kurzen Seiten unten sitzt (`margin-top:
	 * auto`). Den Platz für die feste untere Leiste (ca. 60 px + sichere Zone)
	 * trägt seit P4 der Footer, nicht mehr `main`.
	 */
	.rahmen {
		--inhalt-breite: 1440px;
		/* Eigene Ebene: Eine Kulisse mit `z-index: -1` liegt so über dem Seitengrund, aber unter dem Inhalt. */
		isolation: isolate;
		display: flex;
		flex-direction: column;
		min-height: calc(100vh - 56px);
		min-height: calc(100dvh - 56px - env(safe-area-inset-top, 0px));
	}
	/*
	 * Inhalt bis 1440 px breit und in der freien Fläche mittig (Feinschliff
	 * 13.11.): Auf großen Bildschirmen bleibt rechts kein leeres Drittel mehr.
	 */
	.inhalt {
		box-sizing: border-box;
		width: 100%;
		max-width: var(--inhalt-breite);
		margin: 0 auto;
		padding: 16px var(--inhalt-rand) var(--abstand-5);
		outline: none;
		--inhalt-rand: 16px;
	}
	/*
	 * Seiten mit randlosem Bild oben (Spiel-Detailseite, User 30.11.: „immersiv“):
	 * kein Abstand nach oben, das Bild bricht per `--inhalt-rand` seitlich aus.
	 */
	.inhalt:has(:global(.randlos-oben)) {
		padding-top: 0;
		max-width: none;
	}
	/* Seiten mit einer Fläche über die ganze Breite (Abenteuer-Pass als Wanderkarte). */
	.inhalt:has(:global(.volle-breite)) {
		max-width: none;
	}
	/*
	 * Startseite mit Landschaft (Rework P6): Die Welt reicht bis an die Ränder
	 * des Inhaltsbereichs und setzt ihre Abstände selbst. Der Inhalt streckt
	 * sich, damit die Landschaft auch auf kurzen Seiten bis zum Footer geht.
	 */
	.inhalt:has(:global(.welt)) {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: 0;
		max-width: none;
	}
	.inhalt:has(:global(.welt)) > :global(.welt) {
		flex: 1;
	}
	/* Die Marke „Speichert noch nicht“ hält Abstand, auch wo die Seite bis an den Rand geht. */
	.inhalt:has(:global(.welt)) > :global(.speichert-nicht) {
		margin: 16px var(--inhalt-rand) 12px;
		max-width: calc(100% - 2 * var(--inhalt-rand));
		box-sizing: border-box;
	}
	.inhalt:has(:global(.randlos-oben)) > :global(.speichert-nicht) {
		margin-top: 16px;
	}
	.rahmen > :global(.fusszeile) {
		--fuss-rand: 16px;
		--fuss-unten: calc(64px + env(safe-area-inset-bottom, 0px));
	}
	/* Seiten mit schmalem Inhalt (`SeitenKopf schmal`) stehen als Ganzes mittig. */
	.inhalt:has(:global(.seitenkopf[data-breite='schmal'])) {
		max-width: 840px;
	}
	/*
	 * Startseite: Die Hügelkante der Fußzeile liegt über dem Boden der Landschaft,
	 * damit zwischen beiden kein Streifen Seitengrund steht.
	 */
	.rahmen:has(:global(.welt)) > :global(.fusszeile) {
		position: relative;
		margin-top: -40px;
	}
	.zum-inhalt {
		position: absolute;
		left: 12px;
		top: -60px;
		z-index: 20;
		display: flex;
		align-items: center;
		min-height: 44px;
		background: var(--navigation);
		color: var(--auf-navigation);
		padding: var(--abstand-2) var(--abstand-4);
		border-radius: var(--radius-knopf);
		font-weight: 700;
	}
	.zum-inhalt:focus {
		top: 12px;
	}
	.nur-pc {
		display: none;
	}

	/* Ab Tablet quer / PC: Seitenleiste statt unterer Leiste (Rework P3: drei Zustände). */
	@media (min-width: 960px) {
		.rahmen {
			--leiste-breite: 272px;
			display: grid;
			grid-template-columns: var(--leiste-breite) minmax(0, 1fr);
			/* Kopfleiste, Inhalt, Footer (Rework P4): Der Inhalt füllt, der Footer sitzt unten. */
			grid-template-rows: auto 1fr auto;
			min-height: 100vh;
			min-height: 100dvh;
			transition: grid-template-columns 160ms ease;
		}
		.rahmen.kompakt {
			--leiste-breite: 72px;
		}
		.rahmen.aus {
			--leiste-breite: 0px;
		}
		.nur-pc {
			display: block;
			grid-column: 1;
			/* Über alle Reihen, sonst endete die klebende Leiste über dem Footer. */
			grid-row: 1 / -1;
			min-width: 0;
		}
		/*
		 * Feste Zellen: Ohne Leiste (aus) rutschte der Inhalt sonst in die 0-px-Spalte.
		 * Die Kopfleiste klebt weiter, denn ihr Bezugsrahmen ist das ganze Raster.
		 */
		.rahmen > :global(.kopfleiste.pc) {
			grid-column: 2;
			grid-row: 1;
		}
		.inhalt {
			grid-column: 2;
			grid-row: 2;
			min-width: 0;
		}
		.rahmen > :global(.fusszeile) {
			grid-column: 2;
			grid-row: 3;
			min-width: 0;
			--fuss-rand: 40px;
			--fuss-unten: 0px;
		}
		.nur-handy {
			display: none;
		}
		.inhalt {
			/* Die Kopfleiste darüber gibt schon Luft nach oben. */
			--inhalt-rand: 40px;
			padding: var(--abstand-5) var(--inhalt-rand) var(--abstand-6);
		}
		.inhalt:has(:global(.randlos-oben)) {
			padding-top: 0;
		}
		.inhalt:has(:global(.welt)) {
			padding: 0;
		}
	}
	@media (min-width: 960px) and (prefers-reduced-motion: reduce) {
		.rahmen {
			transition: none;
		}
	}

	/*
	 * Zentrale Druckregel (Design-Audit, H-DRU-02), das Netz für jede Seite:
	 * Rahmen, Himmel und Kulissen kommen nie aufs Papier, Zugeklapptes schon.
	 * Seiten mit eigenem Druckblatt (`.druck`, Urkunde, Plan …) regeln den Rest selbst.
	 */
	@media print {
		.zum-inhalt,
		.nur-pc,
		.nur-handy,
		:global(:is(.kopfleiste, .fusszeile, .meldungen, .seitenhimmel)),
		:global(:is(.kulisse, .landschaft, .tageshimmel)) {
			display: none !important;
		}
		.rahmen {
			display: block !important;
			min-height: 0 !important;
		}
		.inhalt {
			max-width: none;
			padding: 0;
			--inhalt-rand: 0px;
			/* Farbflächen mitdrucken: Weiße Schrift darauf wäre sonst unsichtbar. */
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
		}
		:global(html),
		:global(body) {
			background: #fff !important;
		}
		.inhalt :global(details::details-content) {
			content-visibility: visible;
			block-size: auto;
		}
		.inhalt :global(:is(h1, h2, h3)) {
			break-after: avoid;
		}
		/* Einträge nicht zerschneiden; Chrome hängt sonst auch leere Seiten an. */
		.inhalt :global(:is(li, tr, figure, summary)) {
			break-inside: avoid;
		}
	}
</style>
