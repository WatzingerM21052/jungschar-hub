<script lang="ts">
	import { PFARRE_KURZ } from '#lib/ort.ts';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Wiesenkulisse from './Wiesenkulisse.svelte';
	import WeltKulisse from './WeltKulisse.svelte';
	import { theme } from '#lib/darstellung/themes.svelte.ts';
	import { footerLinks, istAktiv, ohneBasis } from '#lib/navigation.ts';

	/*
	 * Footer unter jeder Seite (Rework P4, Spez. §6; Brief §5.4), seit dem
	 * Feinschliff vom 13.11. gestaltet statt nur eine Linie: Zwei sanfte Hügel
	 * aus der Bildwelt schließen die Seite ab, darauf stehen die Wortmarke und
	 * genau die fünf Links, kein Kontakt. Er klebt nicht, sondern steht am Ende
	 * des Inhalts; auf kurzen Seiten schiebt ihn der Rahmen nach unten
	 * (`margin-top: auto`).
	 *
	 * Der umgebende Rahmen setzt nur zwei Größen: `--fuss-rand` (Seitenrand wie
	 * der Inhalt) und `--fuss-unten` (Platz für die untere Leiste am Handy).
	 * Die Fläche selbst reicht immer von Rand zu Rand.
	 */
	/**
	 * `szene`: der Lagerplatz auf der Hügelkante, auf den Familienseiten. Im Wald
	 * die gezeichnete `Wiesenkulisse`, in den übrigen Themes ein Ausschnitt ihrer
	 * Startseiten-Welt (`WeltKulisse`, 6.12.).
	 */
	let { szene = false }: { szene?: boolean } = $props();

	const pfad = $derived(ohneBasis(page.url.pathname, resolve('/')));
</script>

<footer class="fusszeile">
	{#if szene}
		{#if theme() === 'wald' || theme() === 'sternenlager'}<Wiesenkulisse />{:else}<WeltKulisse
				welt={theme()}
			/>{/if}
	{/if}
	<!--
		Teil C (#145): drei Hügel mit Dunst nach hinten und Lichtkanten wie in den
		übrigen Landschaften. Gestreckt statt beschnitten, deshalb keine Bäume
		(würden verzerren) und Striche mit fester Breite.
	-->
	<svg class="huegel" viewBox="0 0 1440 56" preserveAspectRatio="none" aria-hidden="true">
		<path class="fern" d="M0 26C140 14 300 10 440 18s300 12 470 2 360-14 530 0v40H0Z" />
		<path class="hinten" d="M0 34C180 6 360 2 560 22s380 26 560 8 240-22 320-14v40H0Z" />
		<path class="kante" d="M0 34C180 6 360 2 560 22s380 26 560 8 240-22 320-14" />
		<path class="vorne" d="M0 44c200-22 420-26 660-10s480 18 780-8v30H0Z" />
		<path class="kante vorn" d="M0 44c200-22 420-26 660-10s480 18 780-8" />
	</svg>
	<div class="band">
		<div class="innen">
			<p class="marke">
				<span class="name">Jungschar-Hub</span>
				<span class="ort">{PFARRE_KURZ}</span>
			</p>
			<nav aria-label="Rechtliches und Hilfe">
				<ul>
					{#each footerLinks as l (l.id)}
						<li>
							<a
								href={resolve(l.pfad as '/')}
								aria-current={istAktiv(l.pfad, pfad) ? 'page' : undefined}>{l.label}</a
							>
						</li>
					{/each}
				</ul>
			</nav>
		</div>
	</div>
</footer>

<style>
	.fusszeile {
		--fuss-flaeche: var(--akzent-hell);
		margin-top: auto;
		box-sizing: border-box;
		width: 100%;
	}
	/* Hügelkante: hinten heller, vorne in der Farbe der Fläche darunter. */
	.huegel {
		display: block;
		width: 100%;
		height: 40px;
		/* Kein Haarriss zwischen Hügel und Fläche. */
		margin-bottom: -1px;
	}
	.fern {
		fill: color-mix(in srgb, var(--fuss-flaeche) 28%, var(--hintergrund));
	}
	.hinten {
		fill: color-mix(in srgb, var(--fuss-flaeche) 55%, var(--hintergrund));
	}
	/* Lichtkante auf dem Kamm, gleich breit egal wie weit gestreckt. */
	.kante {
		fill: none;
		stroke: color-mix(in srgb, var(--fuss-flaeche) 45%, white);
		stroke-width: 1.5px;
		vector-effect: non-scaling-stroke;
		opacity: 0.7;
	}
	.kante.vorn {
		opacity: 0.9;
	}
	.vorne {
		fill: var(--fuss-flaeche);
	}
	.band {
		background: var(--fuss-flaeche);
	}
	.innen {
		box-sizing: border-box;
		max-width: var(--inhalt-breite, 1440px);
		margin: 0 auto;
		padding: var(--abstand-1) var(--fuss-rand, var(--abstand-4))
			calc(var(--abstand-2) + var(--fuss-unten, 0px) + var(--leiste-unten, 0px));
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--abstand-5);
	}
	.marke {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--abstand-2);
		padding: var(--abstand-2) 0;
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-size: 18px;
		color: var(--akzent-dunkel);
	}
	.ort {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/*
	 * Als Text gesetzt, nicht als Flex-Reihe: So gleicht `text-wrap: balance` die
	 * Zeilen aus (am Handy drei und zwei Links statt vier und einem allein).
	 */
	ul {
		list-style: none;
		margin: 0 calc(-1 * var(--abstand-2));
		padding: 0;
		text-wrap: balance;
	}
	li {
		display: inline-block;
	}
	/* Sichtbar kompakt, die Trefferfläche ist trotzdem 44 px hoch (Padding statt Schrift). */
	a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		/* Kurze Wörter wie „Hilfe“ bleiben mindestens 44 px breit antippbar. */
		min-width: 44px;
		padding: 0 var(--abstand-2);
		border-radius: var(--radius-knopf);
		color: var(--akzent-dunkel);
		font-size: var(--text-klein);
		font-weight: 500;
		text-decoration: none;
		transition: background-color 0.15s;
	}
	/* Am Handy dichter (Design-Audit F12): 34 px je Zeile, seitlich bleibt Abstand. */
	@media (max-width: 639px) {
		.marke {
			padding: 0;
		}
		a {
			min-height: 34px;
		}
	}
	a:hover {
		background: color-mix(in srgb, var(--akzent) 12%, transparent);
	}
	a:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 0;
	}
	a[aria-current='page'] {
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-thickness: 2px;
	}
</style>
