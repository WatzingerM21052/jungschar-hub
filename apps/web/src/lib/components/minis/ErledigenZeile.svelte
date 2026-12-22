<script lang="ts">
	import type { StatusTon } from '#lib/minis/status.ts';
	import type { Snippet } from 'svelte';
	import Datumsmarke, { type DatumsmarkeTon } from '#lib/components/Datumsmarke.svelte';
	import MinisStatus from './MinisStatus.svelte';

	/*
	 * Eine Sache in „Bitte erledigen“ (Rework P9f2b §0b.2), ein <li>: links
	 * die Datumsmarke (40 px, für Screenreader verborgen, das Datum steht in
	 * `meta`), daneben Titel (h3) mit Status-Chip in einer Zeile, darunter
	 * eine Zeile Meta und optional `zusatz`, rechts die Knöpfe. Ist die
	 * Zeile schmal (Handy, unter 520 px), stehen die Knöpfe unter dem Text.
	 * `feiertag` zeigt wie am Papierplan ein rotes ✦ (mit Wort für
	 * Screenreader) vor der Meta.
	 */
	let {
		datum,
		ton = 'neutral',
		titel,
		meta,
		status,
		gedaempft = false,
		feiertag = false,
		knoepfe,
		zusatz,
		id
	}: {
		datum: string;
		ton?: DatumsmarkeTon;
		titel: string;
		meta: string;
		status?: { ton: StatusTon; text: string };
		gedaempft?: boolean;
		feiertag?: boolean;
		knoepfe: Snippet;
		zusatz?: Snippet;
		/** P9f2b S8: Sprungziel (Glocke), dann auch per Skript fokussierbar. */
		id?: string;
	} = $props();
	// Svelte kürzt Leerraum an Blockrändern: das Leerzeichen als Ausdruck.
	const LEER = ' ';
</script>

<!-- Mit `id` ein Sprungziel: nur per Skript fokussierbar (tabindex -1). -->
<li class="erledigen-zeile" class:gedaempft class:feiertag {...id ? { id, tabindex: -1 } : {}}>
	<div class="raster">
		<span class="marke" aria-hidden="true"><Datumsmarke {datum} {ton} /></span>
		<div class="worte">
			<div class="kopfzeile">
				<h3 class="titel">{titel}</h3>
				{#if status}<span class="chip"><MinisStatus ton={status.ton} text={status.text} /></span
					>{/if}
			</div>
			<p class="meta">
				{#if feiertag}<span class="stern" aria-hidden="true">✦</span><span class="unsichtbar"
						>Feiertag:</span
					>{LEER}{/if}{meta}
			</p>
			{#if zusatz}<div class="zusatz">{@render zusatz()}</div>{/if}
		</div>
		<div class="knoepfe">{@render knoepfe()}</div>
	</div>
</li>

<style>
	/* Bedingter Zusatz (z. B. Sakristei-Vorschlag): leer = kein Abstand. */
	.zusatz:empty {
		display: none;
	}
	.erledigen-zeile {
		container-type: inline-size;
		list-style: none;
		border-top: 1px solid var(--farbe-linie);
	}
	.erledigen-zeile:first-child {
		border-top: 0;
	}
	.raster {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
	}
	.marke {
		display: flex;
		align-self: start;
	}
	.marke :global(.datumsmarke) {
		flex-basis: 40px;
		width: 40px;
		height: 40px;
		border-radius: 10px;
	}
	.marke :global(.datumsmarke .unten) {
		font-size: var(--text-h3);
	}
	.marke :global(.datumsmarke .oben) {
		font-size: var(--text-etikett);
	}
	.worte {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.kopfzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.titel {
		margin: 0;
		font-size: var(--text-lesen);
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.chip {
		display: inline-flex;
	}
	.chip :global(.status) {
		font-size: var(--text-etikett);
		padding-block: 1px;
	}
	.meta {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.zusatz {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.zusatz :global(p) {
		margin: 0;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		justify-content: flex-end;
	}
	.gedaempft .titel,
	.gedaempft .meta {
		color: var(--text-leise);
	}
	.feiertag .stern {
		color: var(--farbe-wappen-rot);
		margin-right: 2px;
	}
	/* Schmal (Handy): Knöpfe unter dem Text, in der Spalte des Textes. */
	@container (max-width: 519px) {
		.raster {
			grid-template-columns: 40px minmax(0, 1fr);
		}
		.knoepfe {
			grid-column: 2;
			justify-content: flex-start;
			padding-top: var(--abstand-1);
		}
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
