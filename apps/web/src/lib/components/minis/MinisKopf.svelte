<script lang="ts" module>
	export type Fakt = { zahl: number | string; wort: string; zusatz?: string };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { asset } from '$app/paths';
	import { szeneBild } from '#lib/bilder.ts';

	/*
	 * Gemeinsamer Kopf der Minis-Seiten (Rework P9f2b §0b.1), auf allen
	 * Reitern gleich: ein schmales Band (90–110 px) mit der Szene Kirchweg
	 * rechts unten, links Titel (Serif), ein Satz und kleine Fakten-Chips
	 * (Liste „Zahlen“, nie über den Figuren), rechts Aktionen (z. B. „Plan drucken“).
	 * Ein Schleier aus der Flächenfarbe hält den Text lesbar (≥ 4,5:1), das
	 * Bild bleibt Dekoration (`alt=""`). Am Handy läuft das Bild
	 * nach oben weich aus.
	 */
	let {
		titel,
		ueberzeile,
		glas = false,
		untertitel,
		fakten = [],
		info,
		aktionen
	}: {
		titel: string;
		/** Kleine Zeile über dem Titel, z. B. „Sonntag, 9:40 · Gottesdienst läuft“ (P9f2c Teil B). */
		ueberzeile?: string | null;
		/**
		 * Vor dem Tageshimmel (P9f2c Teil B): helles Glas statt Band mit Szene,
		 * der Himmel dahinter ist das Bild.
		 */
		glas?: boolean;
		untertitel?: string;
		fakten?: Fakt[];
		/** ⓘ direkt hinter dem Titel, außerhalb der Überschrift. */
		info?: Snippet;
		aktionen?: Snippet;
	} = $props();
	// Svelte kürzt Leerraum an Blockrändern: das Leerzeichen als Ausdruck.
	const LEER = ' ';
</script>

<header class="minis-kopf" class:glas>
	{#if !glas}
		<img class="band" src={asset(szeneBild('kirchweg'))} alt="" width="1312" height="300" />
		<span class="schleier" aria-hidden="true"></span>
	{/if}
	<div class="text">
		{#if ueberzeile}<p class="ueberzeile">{ueberzeile}</p>{/if}
		<div class="titelzeile">
			<h1>{titel}</h1>
			{#if info}{@render info()}{/if}
		</div>
		{#if untertitel}<p>{untertitel}</p>{/if}
		{#if fakten.length}
			<ul class="fakten" aria-label="Zahlen">
				{#each fakten as f (f.wort)}
					<li>
						<b>{f.zahl}</b>{LEER}<span class="wort">{f.wort}</span>{#if f.zusatz}{LEER}<span
								class="zusatz">{f.zusatz}</span
							>{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
	{#if aktionen}
		<div class="aktionen">{@render aktionen()}</div>
	{/if}
</header>

<style>
	.minis-kopf {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--abstand-2) var(--abstand-4);
		box-sizing: border-box;
		min-height: clamp(90px, 12vw, 110px);
		margin-bottom: var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche-zart);
	}
	/* Glas vor dem Tageshimmel: fast deckend, Kontrast geprüft in tageszeit.spec.ts. */
	.minis-kopf.glas {
		border-color: var(--glas-rand);
		background: var(--glas);
		box-shadow: 0 14px 30px -24px rgba(11, 74, 80, 0.55);
	}
	.ueberzeile {
		margin: 0 0 2px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.band {
		position: absolute;
		z-index: -2;
		right: 0;
		bottom: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: right bottom;
	}
	/* Dunkel: Das Bild ist taghell, darum gedämpft wie die Aktionsbilder. */
	:global(:root[data-modus='dunkel']) .band {
		filter: brightness(0.6) saturate(1.1);
	}
	/* Links deckend, nach rechts frei: Text immer auf (fast) reiner Fläche. */
	.schleier {
		position: absolute;
		z-index: -1;
		inset: 0;
		background: linear-gradient(
			90deg,
			var(--flaeche-zart) 0%,
			color-mix(in srgb, var(--flaeche-zart) 92%, transparent) 38%,
			color-mix(in srgb, var(--flaeche-zart) 30%, transparent) 75%,
			transparent 100%
		);
	}
	.text {
		flex: 1 1 16rem;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(24px, 3vw, 30px);
		line-height: 1.05;
		color: var(--text);
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* Am Handy bleibt der Text links auf der Fläche, rechts steht das Bild frei (H-FAD-14). */
	@media (max-width: 639px) {
		.text {
			flex-basis: 0;
		}
		/* Der Satz bricht vor den Figuren um. */
		.minis-kopf:not(.glas) .text > p {
			max-width: 13.5rem;
		}
		.schleier {
			background: linear-gradient(
				90deg,
				var(--flaeche-zart) 50%,
				color-mix(in srgb, var(--flaeche-zart) 25%, transparent) 80%,
				transparent 100%
			);
		}
		/* Bild unten, nach oben weich auslaufend statt mit harter Kante. */
		.band {
			height: 90px;
			mask-image: linear-gradient(to bottom, transparent, #000 45%);
		}
	}
	.fakten {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 6px 0 0;
		padding: 0;
		list-style: none;
	}
	.fakten li {
		padding: 3px 10px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 500;
		white-space: nowrap;
	}
	.fakten b {
		font-weight: 700;
	}
	.zusatz {
		color: var(--akzent);
		font-weight: 700;
	}
	.aktionen {
		display: flex;
		gap: var(--abstand-2);
	}
	/* Icon-Knöpfe (z. B. „Plan drucken“, Knopf mit class="nur-icon"): 44 × 44 px, rund. */
	.aktionen :global(.knopf.nur-icon) {
		width: 44px;
		padding: 0;
		border-radius: var(--radius-pille);
	}
</style>
