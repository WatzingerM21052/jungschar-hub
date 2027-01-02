<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import KindMarke from './KindMarke.svelte';
	import {
		kalenderKinder,
		istElternKonto,
		kinderFuerAnzeige,
		kinderImDienst
	} from '#lib/demo/familie.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { istAbgesagt } from '#lib/demo/termineJetzt.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { mehrtaegig } from '#lib/kalender.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';

	/*
	 * Eine Terminzeile für Kalender, Planen, Leitungsraum und die Info-Seite
	 * (Brief §8, Rework P8): kompakt, aber vollständig. Zeit, Titel, Ort und
	 * Hinweis, dazu die Marke, die sagt, um welches Kind und welche Gruppe es
	 * geht. Schmal steht die Marke hinter dem Ort in derselben Zeile, ab 640 px
	 * rechts außen. Der Farbrand ist die Gruppenfarbe. Optional rechts eine
	 * Spalte `aktionen`, z. B. das „⋯“-Menü in Planen (Rework P12b).
	 */
	// nurGruppe: in der Leitungsansicht die Gruppe statt der Kinder der Familie zeigen.
	let {
		termin,
		nurGruppe = false,
		aktionen,
		onoeffnen,
		jetzt
	}: {
		termin: KalenderTermin;
		nurGruppe?: boolean;
		aktionen?: Snippet;
		/** User 30.11.: Klick auf den Termin öffnet die Detailansicht (Kalender). */
		onoeffnen?: (termin: KalenderTermin) => void;
		/**
		 * Kalender-Liste (Wunschliste 30.11., Punkt 7): Mit `jetzt` wird ein
		 * Termin, der schon vorbei ist, ausgegraut und als „Vorbei“ markiert.
		 * Ohne Ende gilt eine Stunde ab Beginn.
		 */
		jetzt?: Date;
	} = $props();

	const abgesagt = $derived(istAbgesagt(termin.id));
	const vorbei = $derived.by(() => {
		if (!jetzt || abgesagt) return false;
		const schluss = termin.ende
			? new Date(termin.ende).getTime()
			: new Date(termin.start).getTime() + 60 * 60_000;
		return schluss <= jetzt.getTime();
	});
	// Welche eigenen Kinder betrifft der Termin? Die Leitung sieht nur die Gruppe.
	// P9a (E-P9a-5): bei Gottesdiensten nur Kinder, die in dieser Woche dienen.
	const kinder = $derived(nurGruppe ? [] : kinderFuerAnzeige(termin, kalenderKinder()));
	const dienst = $derived(
		nurGruppe ? { kinder: [], alle: false } : kinderImDienst(termin, kalenderKinder())
	);
	// Pille für die eigene Dienstwoche: Eltern mit Namen, Jugendliche und Mitglieder ohne.
	const dienstPille = $derived(
		dienst.kinder.length === 0
			? ''
			: dienst.alle
				? 'Woche für alle Minis'
				: istElternKonto()
					? `Dienstwoche von ${dienst.kinder.map((k) => k.vorname).join(', ')}`
					: 'Deine Dienstwoche'
	);
	// „Jonas · Minis“ bzw. „Lena, Jonas · Gruppe Füchse“
	const markenText = $derived(
		(kinder.length ? `${kinder.map((k) => k.vorname).join(', ')} · ` : '') +
			gruppenMarke(termin.gruppe)
	);
	const ortZeile = $derived(
		[mehrtaegig(termin) && `bis ${formatTag(termin.ende!)}`, termin.ort, termin.hinweis]
			.filter(Boolean)
			.join(' · ')
	);
</script>

<!-- Klasse gruppe-<id> nur als Kennung (Tests), die Farbe kommt aus gruppenFarbe(). -->
<li
	class="zeile theme-karte gruppe-{termin.gruppe}"
	class:abgesagt
	class:vorbei
	class:mit-aktionen={!!aktionen}
	class:klickbar={!!onoeffnen && !termin.aktionId}
	style="--gruppenfarbe: {gruppenFarbe(termin.gruppe)}"
>
	<span class="zeit">
		{formatUhrzeit(termin.start)}{#if termin.ende && !mehrtaegig(termin)}<span class="bis"
				>–{formatUhrzeit(termin.ende)}</span
			>{/if}
	</span>
	<span class="kopf">
		<span class="titel">
			{#if termin.aktionId}
				<a href={resolve('/aktionen/[id]', { id: termin.aktionId })}>{termin.titel}</a>
			{:else if onoeffnen}
				<button
					type="button"
					class="oeffnen"
					aria-haspopup="dialog"
					onclick={() => onoeffnen(termin)}>{termin.titel}</button
				>
			{:else}
				{termin.titel}
			{/if}
		</span>
		{#if abgesagt}<span class="abgesagt-hinweis">Abgesagt</span>{/if}
		{#if vorbei}<span class="vorbei-hinweis">Vorbei</span>{/if}
		{#if dienstPille && !abgesagt}<span class="dienst-pille">{dienstPille}</span>{/if}
	</span>
	<!-- Schmal eine gemeinsame Zeile, ab 640 px löst sie sich in Ort (Mitte) und Marke (rechts) auf. -->
	<span class="meta">
		{#if ortZeile}<span class="ort">{ortZeile}</span>{/if}
		<span class="marke">
			{#each kinder as kind (kind.id)}<KindMarke {kind} groesse={18} />{/each}
			<span>{markenText}</span>
		</span>
	</span>
	{#if aktionen}<span class="aktionen">{@render aktionen()}</span>{/if}
</li>

<style>
	.zeile {
		display: grid;
		/* Schmal: Ort und Marke teilen sich die zweite Zeile, bündig mit dem Titel. */
		grid-template-columns: 52px minmax(0, 1fr);
		grid-template-areas: 'zeit kopf' 'zeit meta';
		gap: 2px var(--abstand-3);
		align-items: start;
		padding: var(--abstand-2) var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		/* Gruppenfarbe aus `gruppenFarbe()` (B1 §1), gleich wie der Kalender-Punkt. */
		border-left: 5px solid var(--gruppenfarbe);
	}
	/* Mit Aktionen: eine schmale Spalte rechts, über beide Zeilen mittig. */
	.mit-aktionen {
		grid-template-columns: 52px minmax(0, 1fr) auto;
		grid-template-areas: 'zeit kopf aktionen' 'zeit meta aktionen';
		padding-right: var(--abstand-1);
	}
	.aktionen {
		grid-area: aktionen;
		align-self: center;
		display: flex;
		align-items: center;
	}
	.abgesagt .titel,
	.abgesagt .zeit {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.dienst-pille {
		flex-shrink: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	/* Schon vorbei: zurückgenommen, bleibt anklickbar zum Nachschauen. */
	.vorbei {
		background: color-mix(in srgb, var(--flaeche) 70%, var(--hintergrund));
		border-left-color: color-mix(in srgb, var(--gruppenfarbe) 40%, var(--flaeche));
	}
	.vorbei .zeit,
	.vorbei .titel,
	.vorbei .meta {
		color: var(--text-leise);
	}
	.vorbei .marke {
		filter: grayscale(1);
	}
	.vorbei-hinweis {
		flex-shrink: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text-leise) 14%, transparent);
		color: var(--text-leise);
	}
	.abgesagt-hinweis {
		flex-shrink: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.zeit {
		grid-area: zeit;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		display: flex;
		flex-direction: column;
		line-height: 1.3;
	}
	.bis {
		font-weight: 400;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.kopf {
		grid-area: kopf;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.titel {
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	/* Ganze Zeile klickbar (gestreckter Knopf), Fokusring auf der Zeile. */
	.klickbar {
		position: relative;
		cursor: pointer;
	}
	.klickbar:hover {
		background: var(--flaeche-zart);
	}
	.klickbar:has(.oeffnen:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.oeffnen {
		all: unset;
		cursor: pointer;
	}
	.oeffnen::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	.klickbar .aktionen {
		position: relative;
		z-index: 1;
	}
	.meta {
		grid-area: meta;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.ort {
		min-width: 0;
		max-width: 100%;
		font-size: var(--text-mittel);
		line-height: 1.35;
		color: var(--text-leise);
		/* Lange Hinweise brechen um, auch ohne Leerzeichen; eigene Zeilenumbrüche bleiben. */
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		max-width: 100%;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		color: var(--text-leise);
	}
	@media (min-width: 640px) {
		.zeile {
			grid-template-columns: 64px minmax(0, 1fr) auto;
			grid-template-areas: 'zeit kopf marke' 'zeit ort marke';
			column-gap: var(--abstand-3);
			padding: var(--abstand-2) var(--abstand-4);
		}
		/*
		 * Mit Aktionen bleibt die Marke hinter dem Ort wie am Handy: So behält der
		 * Titel auch in der schmalen Planen-Spalte (ab 960 px) seine Breite.
		 */
		.mit-aktionen {
			grid-template-columns: 64px minmax(0, 1fr) auto;
			grid-template-areas: 'zeit kopf aktionen' 'zeit meta aktionen';
			padding-right: var(--abstand-2);
		}
		.mit-aktionen .meta {
			display: flex;
		}
		.mit-aktionen .ort,
		.mit-aktionen .marke {
			grid-area: auto;
		}
		.meta {
			display: contents;
		}
		.ort {
			grid-area: ort;
		}
		.marke {
			grid-area: marke;
			align-self: center;
			white-space: nowrap;
		}
	}
</style>
