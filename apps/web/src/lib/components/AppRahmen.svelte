<script lang="ts">
	import type { Snippet } from 'svelte';
	import Kopfleiste from './Kopfleiste.svelte';
	import Meldungen from './Meldungen.svelte';
	import Seitenleiste from './Seitenleiste.svelte';
	import UntereNavigation from './UntereNavigation.svelte';
	import { leiste, leisteLaden } from '#lib/shell/leiste.svelte.ts';

	let { children }: { children: Snippet } = $props();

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
			const folgen = (e: MediaQueryListEvent) => leisteLaden(e.matches);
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
<div class="rahmen" class:kompakt={leiste.modus === 'kompakt'} class:aus={leiste.modus === 'aus'}>
	{#if pc && leiste.modus !== 'aus'}
		<div class="nur-pc"><Seitenleiste /></div>
	{/if}
	<div class="spalte">
		<Kopfleiste pc />
		<main class="inhalt" id="inhalt" tabindex="-1">
			{@render children()}
		</main>
	</div>
	<div class="nur-handy"><UntereNavigation /></div>
</div>
<Meldungen />

<style>
	.rahmen {
		min-height: 100vh;
	}
	.inhalt {
		/* Platz für die untere Leiste (ca. 64 px + sichere Zone). */
		padding: 16px 16px calc(96px + env(safe-area-inset-bottom, 0px));
		max-width: 1180px;
		outline: none;
	}
	.zum-inhalt {
		position: absolute;
		left: 12px;
		top: -60px;
		z-index: 20;
		background: var(--navigation);
		color: var(--akzent-text);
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
			min-width: 0;
		}
		/* Feste Spalte: Ohne Leiste (aus) rutschte der Inhalt sonst in die 0-px-Spalte. */
		.spalte {
			grid-column: 2;
			min-width: 0;
		}
		.nur-handy {
			display: none;
		}
		.inhalt {
			/* Die Kopfleiste darüber gibt schon Luft nach oben. */
			padding: var(--abstand-5) 40px 48px;
		}
	}
	@media (min-width: 960px) and (prefers-reduced-motion: reduce) {
		.rahmen {
			transition: none;
		}
	}
</style>
