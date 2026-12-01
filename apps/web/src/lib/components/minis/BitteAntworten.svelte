<script lang="ts">
	import type { Snippet } from 'svelte';
	import ErledigenZeile from '#lib/components/minis/ErledigenZeile.svelte';
	import { formatTag } from '#lib/format.ts';
	import { offeneAntworten, type AntwortSache } from '#lib/minis/antworten.ts';
	import { artWortNoetig, PROBE_WORT } from '#lib/minis/extras.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { tagPunkt } from '#lib/minis/ferien.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';

	/*
	 * „Bitte antworten · n“ der Familie (Rework P9f2b §0b.3): eine Karte, je
	 * Sache eine kompakte Zeile wie „Bitte erledigen“ der Leitung (Datumsmarke,
	 * Titel – bei `mitNamen` mit dem Namen –, darunter Tag, Uhrzeit und Ort).
	 * Die Knöpfe gibt die Seite je Sache über `zeile` herein. Nach drei Sachen
	 * „+ n weitere“ zum Aufklappen. Leer: nichts.
	 *
	 * Review W2: Die Überschrift ist fokussierbar (`kopf`), damit die Seite den
	 * Fokus nach einer Antwort dorthin setzen kann. Review S4: Heißt eine Probe
	 * nicht schon „Probe“ bzw. „Mini-Stunde“, sagt ein Chip die Art.
	 */
	let {
		sachen,
		name,
		mitNamen,
		zeile,
		kopf = $bindable(),
		ziel
	}: {
		sachen: readonly AntwortSache[];
		name: (id: string) => string;
		mitNamen: boolean;
		/** Die Knöpfe einer Sache („Kommt“/„Kommt nicht“, „Passt“/„Geht nicht“). */
		zeile: Snippet<[AntwortSache]>;
		kopf?: HTMLElement;
		/**
		 * P9f2b S8: ID der Sache, zu der die Glocke springt. Liegt sie hinter
		 * den ersten drei, klappt die Liste auf. Jede Zeile hat die ID
		 * `antwort-<Sache>`.
		 */
		ziel?: string;
	} = $props();
	const status = (s: AntwortSache) =>
		s.art === 'ferien'
			? s.beantwortet
				? { ton: 'gut' as const, text: 'beantwortet' }
				: { ton: 'wartet' as const, text: 'Ferien' }
			: s.art === 'einteilung'
				? { ton: 'gut' as const, text: 'eingeteilt' }
				: artWortNoetig(s.titel, s.probeArt)
					? { ton: 'alle' as const, text: PROBE_WORT[s.probeArt] }
					: undefined;

	const KURZ = 3;
	// Vorgelesen „Bitte antworten · 2“, sichtbar die Zahl als Pille.
	const TRENNER = ' · ';
	const uid = $props.id();
	let alle = $state(false);
	$effect.pre(() => {
		if (ziel && sachen.findIndex((s) => s.id === ziel) >= KURZ) alle = true;
	});
	const sichtbar = $derived(alle ? sachen : sachen.slice(0, KURZ));
	// Review W1: Die beantwortete Ferien-Abfrage steht zum Ändern da, zählt aber nicht.
	const offen = $derived(offeneAntworten(sachen));
	// P9f2b §2.2: Die Ferien-Abfrage gilt für die ganze Familie; ihr Datum ist die Frist.
	const titel = (s: AntwortSache) =>
		s.art === 'ferien'
			? 'Ferienwochen angeben'
			: mitNamen
				? `${s.titel} · ${name(s.miniId)}`
				: s.titel;
	const meta = (s: AntwortSache) =>
		s.art === 'ferien'
			? `bis ${tagPunkt(s.start)}${s.beantwortet ? ' änderbar' : ''}`
			: `${formatTag(s.start)} · ${uhrzeit(s.start)} · ${s.ort}`;
</script>

{#if sachen.length}
	<section class="teil" aria-labelledby="antworten-{uid}">
		<h2 class="ueberzeile" id="antworten-{uid}" tabindex="-1" bind:this={kopf}>
			Bitte antworten{#if offen}<span class="unsichtbar">{TRENNER}</span><span class="zahl"
					>{offen}</span
				>{/if}
		</h2>
		<div class="karte">
			<ul class="sachen" aria-label="Sachen zum Antworten">
				{#each sichtbar as s (s.id)}
					{@const tag = s.start.slice(0, 10)}
					<ErledigenZeile
						id="antwort-{s.id}"
						datum={tag}
						ton={zeitFarbe[zeitAm(tag)]}
						titel={titel(s)}
						meta={meta(s)}
						status={status(s)}
					>
						{#snippet knoepfe()}{@render zeile(s)}{/snippet}
					</ErledigenZeile>
				{/each}
			</ul>
			{#if sachen.length > KURZ}
				<button type="button" class="weitere" aria-expanded={alle} onclick={() => (alle = !alle)}>
					{alle ? 'Weniger zeigen' : `+ ${sachen.length - KURZ} weitere`}
				</button>
			{/if}
		</div>
	</section>
{/if}

<style>
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
		min-height: 24px;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	/* Die Zahl als Pille im Hinweis-Ton (Entwurf: gelb). */
	.zahl {
		display: inline-grid;
		place-items: center;
		min-width: 22px;
		padding: 0 7px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		letter-spacing: 0;
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		overflow: hidden;
		min-width: 0;
	}
	.sachen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.weitere {
		display: block;
		width: 100%;
		min-height: 44px;
		border: 0;
		border-top: 1px solid var(--farbe-linie);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.weitere:is(:hover, :focus-visible) {
		background: var(--hintergrund);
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
