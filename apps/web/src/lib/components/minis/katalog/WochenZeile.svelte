<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { wochenZeitraum, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import { formatTag } from '#lib/format.ts';
	import {
		gottesdiensteDerWoche,
		hinweisText,
		type Dienstwoche,
		type WochenHinweis
	} from '#lib/minis/dienstwochen.ts';
	import { zeitenDerWoche } from '#lib/minis/kirchenjahr.ts';
	import { farbStil } from './farben.ts';
	import { zeitenText } from './text.ts';

	/*
	 * Eine Dienstwoche im Katalog (Rework P9c, Spez. §5), ausführlich oder
	 * kompakt: feiner Farbstrich der Zeit (der Zeitname steht als Text dabei,
	 * Farbe ist nie die einzige Information), Zeitraum, Namen mit
	 * Obermini-Schild und „+“ wie im bisherigen Plan, Feiertage mit ✦, die
	 * Woche für alle als „Wir bitten ALLE Minis“, die laufende Woche „· jetzt“,
	 * Wochen mit eigenen Kindern gelb hinterlegt und ihre Namen fett.
	 * P9c2 (E-P9c2-1/2): Wechselt die Zeit in der Woche, teilt sich der Strich
	 * nach Tagen (z. B. 4 Tage Advent, 3 Weihnachtszeit) und der Zeitname heißt
	 * „Advent → Weihnachtszeit“. Der Zeitname steht immer klein unter dem Datum.
	 */
	let {
		woche,
		gottesdienste,
		namen,
		inVorbereitung,
		oberminis,
		eigeneMinis = [],
		eigeneText = 'eure Woche',
		jetzt = false,
		hinweise = [],
		kompakt = false,
		domId
	}: {
		woche: Dienstwoche;
		gottesdienste: readonly PlanGottesdienst[];
		namen: ReadonlyMap<string, string>;
		inVorbereitung: ReadonlySet<string>;
		oberminis: ReadonlySet<string>;
		eigeneMinis?: readonly string[];
		eigeneText?: string;
		jetzt?: boolean;
		hinweise?: readonly WochenHinweis[];
		kompakt?: boolean;
		domId?: string;
	} = $props();

	// Von Sonntag bis Samstag, oben beginnend; meist nur eine Zeit mit 7 Tagen.
	const zeiten = $derived(zeitenDerWoche(woche.beginn));
	const zeitText = $derived(zeitenText(zeiten));
	const feiertage = $derived(
		gottesdiensteDerWoche(gottesdienste, woche.beginn).filter((g) => g.feiertag)
	);
	const eigene = $derived(woche.minis.some((id) => eigeneMinis.includes(id)));
	const fix = $derived(woche.minis.filter((id) => !inVorbereitung.has(id)));
	const neu = $derived(woche.minis.filter((id) => inVorbereitung.has(id)));
	// Svelte kürzt Leerraum am Anfang und Ende von Elementen und Blöcken;
	// Texte mit Leerzeichen am Rand darum als Ausdruck.
	const JETZT = ' · jetzt';
	// Geschütztes Leerzeichen (U+00A0): „+“ bleibt beim Namen.
	const PLUS = ' +' + String.fromCharCode(0xa0);
	const KOMMA = ', ';
	const OBERMINI = ' (Obermini)';
	const name = (id: string) => namen.get(id) ?? 'Unbekannt';
</script>

{#snippet person(id: string)}
	<span class:ich={eigeneMinis.includes(id)}
		>{name(id)}{#if oberminis.has(id)}<span class="obermini" aria-hidden="true"
				><Icon name="shield-check" groesse="0.85em" /></span
			><span class="vorlesen">{OBERMINI}</span>{/if}</span
	>
{/snippet}

<li class="woche" class:eigene class:kompakt class:jetzt id={domId}>
	<span class="strich" title={zeitText} aria-hidden="true"
		>{#each zeiten as z (z.zeit)}<span class="teil" style="{farbStil(z.zeit)} flex-grow: {z.tage};"
			></span>{/each}</span
	>
	<div class="kopf">
		<span class="zeitraum"
			>{wochenZeitraum(woche.beginn)}{#if jetzt}<span class="jetzt-marke">{JETZT}</span>{/if}</span
		>
		<span class="zeit"><span class="vorlesen">{KOMMA}</span>{zeitText}</span>
		{#if eigene}<span class="vorlesen">{` (${eigeneText})`}</span>{/if}
	</div>
	<div class="inhalt">
		{#if woche.alle}
			<span class="alle">Wir bitten ALLE Minis zu ministrieren.</span>
		{:else if woche.minis.length}
			<span class="namen"
				>{#each fix as id, i (id)}{i ? ', ' : ''}{@render person(
						id
					)}{/each}{#each neu as id (id)}{PLUS}{@render person(id)}{/each}</span
			>
		{:else}
			<span class="leise">Niemand eingeteilt.</span>
		{/if}
		{#each feiertage as g (g.id)}
			<span class="feiertag"
				><span aria-hidden="true">✦</span><span class="vorlesen">Feiertag:</span>
				{g.titel} · {formatTag(g.start)}</span
			>
		{/each}
		{#if hinweise.length}
			<span class="pillen">
				{#each hinweise as h (h)}<span class="pille"
						><Icon name="triangle-alert" groesse="0.9em" /> {hinweisText[h]}</span
					>{/each}
			</span>
		{/if}
	</div>
</li>

<style>
	.woche {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2px;
		padding: var(--abstand-2) var(--abstand-3) var(--abstand-2) calc(var(--abstand-3) + 10px);
		border-top: 1px solid var(--farbe-linie);
		scroll-margin-block: 96px;
	}
	.woche:first-child {
		border-top: none;
	}
	.woche.eigene {
		background: var(--hinweis-flaeche);
	}
	/*
	 * Feiner Farbstrich der Zeit, je Zeit ein Teil nach Tagen; Gold immer mit
	 * dunklerem Rand (je Teil, darum Teile statt eines Verlaufs).
	 */
	.strich {
		position: absolute;
		left: var(--abstand-2);
		top: var(--abstand-2);
		bottom: var(--abstand-2);
		width: 5px;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}
	.teil {
		flex-basis: 0;
		min-height: 2px;
		background: var(--l-strich);
		box-shadow: 0 0 0 1px var(--l-rand);
	}
	.teil:first-child {
		border-radius: 3px 3px 0 0;
	}
	.teil:last-child {
		border-radius: 0 0 3px 3px;
	}
	.teil:only-child {
		border-radius: 3px;
	}
	/* Datum, darunter immer klein der Zeitname (E-P9c2-2). */
	.kopf {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0;
		min-width: 0;
	}
	.zeitraum {
		font-weight: 700;
		white-space: nowrap;
	}
	.jetzt-marke {
		color: var(--akzent);
	}
	.zeit {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.namen {
		overflow-wrap: anywhere;
	}
	.ich {
		font-weight: 700;
		color: var(--navigation);
	}
	.alle {
		font-weight: 700;
	}
	.leise {
		color: var(--text-leise);
	}
	.feiertag {
		color: var(--farbe-wappen-rot);
		font-weight: 600;
		font-size: 14px;
	}
	.obermini {
		display: inline-flex;
		margin-left: 2px;
		vertical-align: -0.1em;
		color: var(--akzent);
	}
	.pillen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.pille {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	/* Kompakt: eine Zeile je Woche, ab 760 px Zeitraum links und Namen rechts. */
	.kompakt {
		padding-block: var(--abstand-1);
	}
	/* Kompakt: der Zeitname bleibt für Vorlesen da, sichtbar trägt ihn der Strich. */
	.kompakt .zeit {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.kompakt .inhalt {
		flex-direction: row;
		flex-wrap: wrap;
		gap: 0 var(--abstand-2);
	}
	@media (min-width: 760px) {
		.woche {
			grid-template-columns: 13rem minmax(0, 1fr);
			gap: var(--abstand-3);
		}
		.kompakt {
			grid-template-columns: 9rem minmax(0, 1fr);
		}
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
