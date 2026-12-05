<script lang="ts">
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import type { PlanGottesdienst } from '#lib/demo/minis.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { dienstPlaetze } from '#lib/minis/plaetze.ts';
	import {
		gottesdiensteDerWoche,
		hinweisText,
		wochenEnde,
		type Dienstwoche,
		type Vertretung,
		type WochenHinweis
	} from '#lib/minis/dienstwochen.ts';
	import { zeitDerWoche, zeitenDerWoche, zeitFarbe } from '#lib/minis/kirchenjahr.ts';
	import { idsSortiert } from '#lib/minis/sortierung.ts';
	import { farbStil } from './farben.ts';
	import { zeitenText, type WocheAbhaken } from './text.ts';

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
	 *
	 * D4 (Spez. §3): Vorne steht die Datumsmarke als Zeitraum im Ton der Zeit
	 * statt des Datumstexts; sie trägt das Datum auch für Vorleser. Der Strich
	 * links bleibt nur bei geteilten Wochen (zwei Zeiten): Bei einer Zeit sagt
	 * die Marke schon dasselbe. Der Zeitname steht als Text neben der Marke
	 * (in Kompakt nur für Vorleser, dort zeigt der geteilte Strich den Wechsel).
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
		domId,
		abhaken = [],
		onabhaken,
		gesucht,
		ferien = false,
		geaendert = false,
		aktionen = [],
		zeitleiste = false,
		vertretungen = []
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
		/** P9f1, nur Leitung: vergangene Gottesdienste zum Abhaken bzw. Korrigieren. */
		abhaken?: readonly WocheAbhaken[];
		onabhaken?: (gottesdienstId: string) => void;
		/** P9f1, nur Leitung: Name aus „Wann ist … dran?“, wenn er in dieser Woche dient. */
		gesucht?: string;
		/** P9f2b §2.1, nur Leitung: Ferienwoche (Marke „Ferien“). */
		ferien?: boolean;
		/** P9f2c: nach dem Veröffentlichen geändert (Marke „geändert“, alle Seiten). */
		geaendert?: boolean;
		/** P9f2c, nur Leitung: ⋯ der Woche (z. B. „Woche ändern …“). Leer: kein ⋯. */
		aktionen?: { text: string; aktion: () => void; gefahr?: boolean }[];
		/**
		 * Minis-Plan Entwurf B „Zeitleiste mit Plätzen“ (User 5.12.): jede Woche als
		 * Punkt auf der Zeitleiste, darunter jeder Gottesdienst mit seinen Plätzen.
		 * Aus: die bisherige Wochenzeile (Entwurf A, später wählbar).
		 */
		zeitleiste?: boolean;
		/** Für die Plätze: offene und bestätigte Vertretungen. */
		vertretungen?: readonly Vertretung[];
	} = $props();
	const WOCHE_AB = 'Woche ab ';

	// Von Sonntag bis Samstag, oben beginnend; meist nur eine Zeit mit 7 Tagen.
	const zeiten = $derived(zeitenDerWoche(woche.beginn));
	const zeitText = $derived(zeitenText(zeiten));
	const geteilt = $derived(zeiten.length > 1);
	const feiertage = $derived(
		gottesdiensteDerWoche(gottesdienste, woche.beginn).filter((g) => g.feiertag)
	);
	const eigene = $derived(woche.minis.some((id) => eigeneMinis.includes(id)));
	// P9f2c: Obermini → Minis → Neulinge, je alphabetisch (`idsSortiert`).
	const info = (id: string) => ({
		id,
		name: name(id),
		obermini: oberminis.has(id),
		inVorbereitung: inVorbereitung.has(id)
	});
	const sortiert = $derived(idsSortiert(woche.minis, woche.minis.map(info)));
	const fix = $derived(sortiert.filter((id) => !inVorbereitung.has(id)));
	const neu = $derived(sortiert.filter((id) => inVorbereitung.has(id)));
	// Svelte kürzt Leerraum am Anfang und Ende von Elementen und Blöcken;
	// Texte mit Leerzeichen am Rand darum als Ausdruck.
	const JETZT = 'jetzt';
	// Geschütztes Leerzeichen (U+00A0): „+“ bleibt beim Namen.
	const PLUS = ' +' + String.fromCharCode(0xa0);
	const KOMMA = ', ';
	const OBERMINI = ' (Obermini)';
	const name = (id: string) => namen.get(id) ?? 'Unbekannt';

	// Zeitleiste: Gottesdienste der Woche mit ihren Plätzen und „Wer war da?“.
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const kurzTag = (iso: string) =>
		`${wochentag.format(new Date(iso)).replace('.', '')} ${Number(iso.slice(8, 10))}.`;
	const dienste = $derived(
		zeitleiste
			? gottesdiensteDerWoche(gottesdienste, woche.beginn).map((g) => ({
					g,
					p: platzOrdnung(dienstPlaetze(woche, g.id, vertretungen)),
					ab: abhaken.find((a) => a.gottesdienstId === g.id)
				}))
			: []
	);
	const STAND_ICON = {
		gut: 'check',
		fehlt: 'circle-alert',
		gesucht: 'triangle-alert',
		alle: 'users',
		wartet: 'clock',
		abgesagt: 'circle-x'
	} as const;
	// Plätze in derselben Reihenfolge wie die Namen: Obermini, Minis, Neulinge; Einspringer hinten.
	const platzOrdnung = (d: ReturnType<typeof dienstPlaetze>) => {
		const rang = (id: string) => {
			const i = sortiert.indexOf(id);
			return i < 0 ? sortiert.length : i;
		};
		return { ...d, plaetze: [...d.plaetze].sort((a, b) => rang(a.id) - rang(b.id)) };
	};
	const initiale = (id: string) => name(id).charAt(0).toUpperCase();
</script>

{#snippet person(id: string)}
	<span class:ich={eigeneMinis.includes(id)}
		>{name(id)}{#if oberminis.has(id)}<span class="obermini" aria-hidden="true"
				><Icon name="shield-check" groesse="0.85em" /></span
			><span class="vorlesen">{OBERMINI}</span>{/if}</span
	>
{/snippet}

<li
	class="woche"
	class:zeitleiste
	class:eigene
	class:kompakt
	class:jetzt
	class:geteilt
	class:gesucht={!!gesucht}
	class:mit-aktionen={aktionen.length > 0}
	id={domId}
>
	{#if aktionen.length}
		<span class="aktionen"
			><MehrMenue
				bezeichnung={WOCHE_AB + formatTag(`${woche.beginn}T12:00`)}
				eintraege={aktionen}
			/></span
		>
	{/if}
	{#if zeitleiste}
		<span class="punkt" aria-hidden="true"
			>{#each zeiten as z (z.zeit)}<span
					class="teil"
					style="{farbStil(z.zeit)} flex-grow: {z.tage};"
				></span>{/each}</span
		>
	{/if}
	{#if geteilt && !zeitleiste}
		<span class="strich" title={zeitText} aria-hidden="true"
			>{#each zeiten as z (z.zeit)}<span
					class="teil"
					style="{farbStil(z.zeit)} flex-grow: {z.tage};"
				></span>{/each}</span
		>
	{/if}
	<span class="marke"
		><Datumsmarke
			von={woche.beginn}
			bis={wochenEnde(woche.beginn)}
			ton={zeitFarbe[zeitDerWoche(woche.beginn)]}
		/></span
	>
	<div class="kopf">
		<span class="zeit"><span class="vorlesen">{KOMMA}</span>{zeitText}</span>
		{#if jetzt}<span class="jetzt-marke"><span class="vorlesen">{KOMMA}</span>{JETZT}</span>{/if}
		{#if eigene}<span class="vorlesen">{` (${eigeneText})`}</span>{/if}
		{#if ferien}<span class="ferien-marke"
				><span class="vorlesen">{KOMMA}</span><Icon
					name="calendar-days"
					groesse="0.9em"
				/>Ferien</span
			>{/if}
		{#if geaendert}<span class="geaendert-marke"
				><span class="vorlesen">{KOMMA}</span><Icon name="pencil" groesse="0.9em" />geändert</span
			>{/if}
		{#if gesucht}<span class="gesucht-marke"
				><span class="vorlesen">{KOMMA}</span><Icon
					name="user-check"
					groesse="0.95em"
				/>{gesucht}</span
			>{/if}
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
		{#if zeitleiste && dienste.length}
			<ul class="dienste" aria-label="Gottesdienste">
				{#each dienste as { g, p, ab } (g.id)}
					<li class="dienst ton-{p.ton}" class:luecke={p.ton === 'fehlt' || p.ton === 'gesucht'}>
						<span class="wann"><b>{kurzTag(g.start)}</b>{formatUhrzeit(g.start)}</span>
						<span class="was">
							<span class="titel" class:feiertag={g.feiertag}
								>{#if g.feiertag}<span aria-hidden="true">✦ </span><span class="vorlesen"
										>Feiertag:
									</span>{/if}{g.titel}</span
							>
							<span class="stand"><Icon name={STAND_ICON[p.ton]} groesse="0.95em" />{p.stand}</span>
						</span>
						{#if p.plaetze.length}
							<span class="plaetze">
								{#each p.plaetze as pl (pl.id)}
									{#if pl.art === 'besetzt'}
										<span
											class="platz"
											class:obermini-platz={oberminis.has(pl.id)}
											class:neu-platz={inVorbereitung.has(pl.id)}
											class:ich={eigeneMinis.includes(pl.id)}
											title={name(pl.id)}
											><span aria-hidden="true">{initiale(pl.id)}</span><span class="vorlesen"
												>{name(pl.id)}</span
											></span
										>
									{:else}
										<span
											class="platz offen"
											title="{name(pl.id)} kann nicht{pl.vorschlag
												? `, ${name(pl.vorschlag)} würde übernehmen`
												: ''}"
											><span aria-hidden="true">?</span><span class="vorlesen"
												>Vertretung für {name(pl.id)} offen{pl.vorschlag
													? `, ${name(pl.vorschlag)} würde übernehmen`
													: ''}</span
											></span
										>
									{/if}
								{/each}
							</span>
						{/if}
						{#if onabhaken && ab}
							<button
								type="button"
								class="anwesend"
								class:erfasst={!!ab.erfasst}
								aria-label={ab.erfasst
									? `${formatTag(ab.start)}: ${ab.erfasst.da} von ${ab.erfasst.gesamt} da, korrigieren`
									: `Wer war da am ${formatTag(ab.start)}?`}
								onclick={() => onabhaken(ab.gottesdienstId)}
								>{#if ab.erfasst}<Icon name="check" groesse="0.9em" />{ab.erfasst.da} von {ab
										.erfasst.gesamt} da{:else}<Icon name="user-check" groesse="0.9em" />Wer war da?{/if}</button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
		{#each zeitleiste ? [] : feiertage as g (g.id)}
			<span class="feiertag"
				><span aria-hidden="true">✦</span><span class="vorlesen">Feiertag:</span>
				{g.titel} · {formatTag(g.start)}</span
			>
		{/each}
		{#if onabhaken && abhaken.length && !zeitleiste}
			<span class="abhaken">
				{#each abhaken as a (a.gottesdienstId)}
					<button
						type="button"
						class="anwesend"
						class:erfasst={!!a.erfasst}
						aria-label={a.erfasst
							? `${formatTag(a.start)}: ${a.erfasst.da} von ${a.erfasst.gesamt} da, korrigieren`
							: `Wer war da am ${formatTag(a.start)}?`}
						onclick={() => onabhaken(a.gottesdienstId)}
						>{#if a.erfasst}<Icon name="check" groesse="0.9em" />{formatTag(a.start)}: {a.erfasst
								.da} von {a.erfasst.gesamt} da{:else}<Icon name="user-check" groesse="0.9em" />Wer
							war da? {formatTag(a.start)}{/if}</button
					>
				{/each}
			</span>
		{/if}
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
	/*
	 * Abstände nach Designbild §2: 8 px in der Zeile, 16 px zur Karte
	 * (AusgabeHeft bzw. AusgabeBand), Wochen durch feine Linien getrennt.
	 */
	.woche {
		position: relative;
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr);
		grid-template-areas:
			'marke kopf'
			'marke inhalt';
		align-items: start;
		gap: 2px var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
		scroll-margin-block: 96px;
	}
	.woche:first-child {
		border-top: none;
	}
	/* P9f1: Wochen aus „Wann ist … dran?“ mit Rand, Icon und Name. */
	.woche.gesucht {
		box-shadow: inset 0 0 0 2px var(--akzent);
		border-radius: var(--radius-klein);
	}
	.gesucht-marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--farbe-petrol-50);
		color: var(--akzent-dunkel);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.woche.eigene {
		background: var(--hinweis-flaeche);
		border-radius: var(--radius-klein);
	}
	.marke {
		grid-area: marke;
		display: inline-flex;
	}
	/*
	 * Geteilte Woche (E-P9c2-1): feiner Strich links, je Zeit ein Teil nach
	 * Tagen; Gold immer mit dunklerem Rand (je Teil, darum Teile statt eines
	 * Verlaufs). Bei einer Zeit entfällt er, die Marke trägt den Ton (D4).
	 */
	.strich {
		position: absolute;
		left: var(--abstand-1);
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
	/* Zeitname (E-P9c2-2) und „jetzt“ in einer Zeile neben der Marke. */
	.kopf {
		grid-area: kopf;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--abstand-2);
		min-width: 0;
	}
	.zeit {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.jetzt-marke {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 0 var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
	}
	.inhalt {
		grid-area: inhalt;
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
	/* P9f2b: Marke „Ferien“ (wie im Entwurf). */
	.mit-aktionen {
		padding-right: 48px;
	}
	.aktionen {
		position: absolute;
		top: 2px;
		right: 2px;
	}
	.geaendert-marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--text);
	}
	.ferien-marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--navigation) 12%, var(--flaeche));
		color: var(--navigation);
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
	/* P9f1: vergangene Gottesdienste, offen mit Umriss, erfasst grün mit Haken. */
	.abhaken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.anwesend {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent-dunkel);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.anwesend:hover {
		border-color: var(--akzent);
	}
	.anwesend.erfasst {
		background: var(--erfolg-flaeche);
		border-color: var(--erfolg-rand);
		color: var(--erfolg);
	}
	/*
	 * Kompakt: Marke und Namen in einer Reihe, mittig. Der Zeitname bleibt für
	 * Vorleser da, sichtbar tragen ihn Marke und (bei geteilten Wochen) Strich.
	 */
	.kompakt {
		grid-template-columns: 48px minmax(0, 1fr) auto;
		grid-template-areas: 'marke inhalt kopf';
		align-items: center;
		padding-block: var(--abstand-1);
	}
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
			grid-template-columns: 48px 10rem minmax(0, 1fr);
			grid-template-areas: 'marke kopf inhalt';
			align-items: center;
			gap: var(--abstand-3);
		}
		.kompakt {
			grid-template-columns: 48px minmax(0, 1fr) auto;
			grid-template-areas: 'marke inhalt kopf';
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

	/*
	 * Zeitleiste (Minis-Plan Entwurf B, User 5.12.): Die Liste zieht links eine
	 * feine Linie (MinisKatalog), jede Woche sitzt mit einem Punkt in der
	 * Farbe des Kirchenjahrs darauf. Darunter die Gottesdienste als ruhige
	 * Zeilen mit ihren Plätzen: Kreis mit Initiale = besetzt, gestrichelt mit
	 * „?“ = Vertretung offen. Stand immer als Icon + Wort.
	 */
	.woche.zeitleiste {
		border-top: none;
		padding: var(--abstand-3) var(--abstand-2) var(--abstand-3) 0;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-areas:
			'marke kopf'
			'inhalt inhalt';
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.woche.zeitleiste.mit-aktionen {
		padding-right: var(--abstand-2);
	}
	.zeitleiste .kopf {
		padding-right: 48px;
	}
	.punkt {
		position: absolute;
		left: -27px;
		top: calc(var(--abstand-3) + 12px);
		width: 16px;
		height: 16px;
		display: flex;
		border-radius: 50%;
		overflow: hidden;
		box-shadow:
			0 0 0 3px var(--flaeche),
			0 0 0 4px var(--farbe-linie);
	}
	.punkt .teil {
		flex-basis: 0;
		min-height: 0;
		border-radius: 0;
		box-shadow: none;
		background: var(--l-strich);
	}
	.zeitleiste.jetzt .punkt {
		box-shadow:
			0 0 0 3px var(--flaeche),
			0 0 0 5px var(--akzent);
	}
	.zeitleiste .inhalt {
		gap: var(--abstand-2);
	}
	.dienste {
		list-style: none;
		margin: var(--abstand-1) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.dienst {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) auto auto;
		grid-template-areas: 'wann was plaetze knopf';
		align-items: center;
		gap: 2px var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	.dienst.luecke {
		border-color: color-mix(in srgb, var(--warnung) 40%, var(--farbe-linie));
	}
	.wann {
		grid-area: wann;
		display: flex;
		flex-direction: column;
		line-height: 1.15;
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	.wann b {
		white-space: nowrap;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 19px;
		color: var(--text);
	}
	.was {
		grid-area: was;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.titel {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.titel.feiertag {
		color: var(--warnung);
	}
	.stand {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	.ton-gut .stand {
		color: var(--erfolg);
	}
	.ton-fehlt .stand {
		color: var(--hinweis-text);
	}
	.ton-gesucht .stand {
		color: var(--warnung);
	}
	.plaetze {
		grid-area: plaetze;
		justify-self: end;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px;
	}
	.platz {
		width: 28px;
		height: 28px;
		display: inline-grid;
		place-items: center;
		border-radius: 50%;
		background: var(--navigation);
		color: #fff;
		font-size: 12px;
		font-weight: 700;
	}
	.platz.obermini-platz {
		background: var(--farbe-ocker);
	}
	.platz.neu-platz {
		background: var(--flaeche);
		color: var(--navigation);
		box-shadow: inset 0 0 0 2px var(--navigation);
	}
	.platz.ich {
		box-shadow:
			0 0 0 2px var(--flaeche),
			0 0 0 4px var(--farbe-gelb);
	}
	.platz.offen {
		background: transparent;
		color: var(--hinweis-text);
		border: 2px dashed var(--hinweis-text);
	}
	.dienst .anwesend {
		grid-area: knopf;
		justify-self: end;
	}
	@media (max-width: 899px) {
		.dienst {
			grid-template-columns: 64px minmax(0, 1fr) auto;
			grid-template-areas: 'wann was plaetze' 'wann was knopf';
		}
	}
	@media (max-width: 559px) {
		.dienst {
			grid-template-columns: 52px minmax(0, 1fr);
			grid-template-areas: 'wann was' 'wann plaetze' 'wann knopf';
		}
		.plaetze {
			justify-self: start;
			justify-content: flex-start;
		}
		.dienst .anwesend {
			justify-self: start;
		}
	}
</style>
