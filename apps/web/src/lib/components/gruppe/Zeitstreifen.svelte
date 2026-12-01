<script lang="ts">
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { formatUhrzeit } from '#lib/format.ts';
	import type { StreifenTag } from '#lib/gruppe/ueberblick.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';

	/*
	 * Zeitstreifen der nächsten Tage (User 30.11.: „kleiner kompakter
	 * Zeitstreifen ganz oben“, keine Pillen). Eine Leiste mit Tagesspalten:
	 * Wochentag und Zahl, darunter ein Strich in der Gruppenfarbe und der
	 * Titel. Heute ist hervorgehoben, Wochenenden sind leicht getönt,
	 * Feiertage stehen rot. Tage mit Termin öffnen die Details. Am Handy
	 * wischt man seitlich, die Seite selbst scrollt nie quer.
	 */
	let {
		tage,
		heute,
		gruppeId,
		kurz = (titel: string) => titel,
		onoeffnen
	}: {
		tage: StreifenTag[];
		heute: string;
		gruppeId: string;
		/** Kürzt den Titel für die schmale Spalte (z. B. ohne Gruppennamen). */
		kurz?: (titel: string) => string;
		onoeffnen: (t: KalenderTermin) => void;
	} = $props();

	const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
	const monat = new Intl.DateTimeFormat('de-AT', { month: 'short' });
	const lang = new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' });
	const datum = (tag: string) => new Date(`${tag}T12:00`);
	const wochenende = (tag: string) => [0, 6].includes(datum(tag).getDay());
</script>

<div class="streifen" style="--gruppenfarbe: {gruppenFarbe(gruppeId)}">
	<ol class="tage" aria-label="Die nächsten {tage.length} Tage">
		{#each tage as t (t.tag)}
			{@const erster = t.termine[0]}
			<li
				class="tag"
				class:heute={t.tag === heute}
				class:wochenende={wochenende(t.tag)}
				class:mit={!!erster}
				class:feiertag={!!t.feiertag}
				aria-current={t.tag === heute ? 'date' : undefined}
			>
				<span class="monat" aria-hidden="true"
					>{t.monatsbeginn ? monat.format(datum(t.tag)) : ''}</span
				>
				<span class="kopf" aria-hidden="true">
					<span class="wt">{WOCHENTAGE[datum(t.tag).getDay()]}</span>
					<span class="zahl">{Number(t.tag.slice(8, 10))}</span>
				</span>
				<span class="unsichtbar">{t.tag === heute ? 'Heute, ' : ''}{lang.format(datum(t.tag))}</span
				>
				{#if erster}
					<button
						type="button"
						class="termin"
						aria-haspopup="dialog"
						onclick={() => onoeffnen(erster)}
					>
						<span class="strich" aria-hidden="true"></span>
						<span class="titel" lang="de">{kurz(erster.titel)}</span>
						<span class="zeit">{formatUhrzeit(erster.start)}</span>
						{#if t.termine.length > 1}<span class="mehr">+{t.termine.length - 1}</span>{/if}
					</button>
				{:else if t.feiertag}
					<span class="fei">{t.feiertag}</span>
				{:else}
					<span class="leer"><span class="unsichtbar">nichts geplant</span></span>
				{/if}
			</li>
		{/each}
	</ol>
</div>

<style>
	.streifen {
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		overflow-x: auto;
		scroll-snap-type: x proximity;
		scrollbar-width: thin;
		overscroll-behavior-x: contain;
	}
	.tage {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(76px, 1fr);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tag {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-height: 108px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-3);
		scroll-snap-align: start;
		border-left: 1px solid var(--farbe-linie);
	}
	.tag:first-child {
		border-left: none;
	}
	.wochenende {
		background: color-mix(in srgb, var(--farbe-grund) 70%, transparent);
	}
	.monat {
		min-height: 1em;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--akzent);
		line-height: 1;
	}
	.kopf {
		display: flex;
		align-items: baseline;
		gap: 6px;
	}
	.wt {
		font-size: var(--text-klein);
		color: var(--text-leise);
		font-weight: 700;
	}
	.zahl {
		font-family: var(--schrift-anzeige);
		font-size: 1.5rem;
		line-height: 1;
		color: var(--text);
	}
	.heute {
		background: var(--akzent);
	}
	.heute .wt,
	.heute .zahl,
	.heute .monat,
	.heute .titel,
	.heute .zeit,
	.heute .mehr {
		color: var(--akzent-text);
	}
	.heute .strich {
		background: var(--akzent-text);
	}
	.feiertag .zahl,
	.fei {
		color: var(--farbe-wappen-rot);
	}
	.fei {
		font-size: var(--text-klein);
		line-height: 1.2;
	}
	.termin {
		all: unset;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 2px 4px;
		min-height: 44px;
		margin: 0 calc(-1 * var(--abstand-1));
		padding: 4px var(--abstand-1);
		border-radius: var(--radius-klein);
		cursor: pointer;
	}
	.termin:hover {
		background: var(--farbe-petrol-50);
	}
	.heute .termin:hover {
		background: var(--akzent-dunkel);
	}
	.termin:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.heute .termin:focus-visible {
		outline-color: var(--akzent-text);
	}
	.strich {
		grid-column: 1 / -1;
		height: 3px;
		border-radius: 2px;
		background: var(--gruppenfarbe);
	}
	.titel {
		grid-column: 1 / -1;
		font-size: var(--text-klein);
		font-weight: 700;
		line-height: 1.2;
		color: var(--text);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		hyphens: auto;
		overflow-wrap: break-word;
	}
	.zeit,
	.mehr {
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.mehr {
		font-weight: 700;
	}
	.leer {
		flex: 1;
		margin-top: 6px;
		border-top: 1px dashed var(--farbe-linie);
	}
	.heute .leer {
		border-top-color: color-mix(in srgb, var(--akzent-text) 50%, transparent);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
</style>
