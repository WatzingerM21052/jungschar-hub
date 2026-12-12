<script lang="ts">
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import {
		filterMoeglich,
		istGefiltert,
		jahrText,
		MONATE_JAHR,
		OHNE_FILTER,
		suchEintraege,
		ZEITEN_JAHR,
		type PassAbzeichen,
		type PassBlatt,
		type PassFilter
	} from '#lib/pass/blaetter.ts';
	import { JZ_NAME, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Wegweiser für alle Pass-Ansichten (User 12.12.): immer da, sobald es
	 * Abzeichen gibt, aber schlank und Teil der Szene, kein weißer Kasten.
	 * Eine Glasleiste über dem Hintergrund der Ansicht (`ton`):
	 * Suche · Jahreszeit als vier Symbole · Jungscharjahr · Monat · Seite.
	 * Was nichts ergäbe, ist gesperrt. Am Handy klappen die Filter hinter einem
	 * Symbol auf. Ohne Gesamtzahl (kein Zähler, Brief §11.4).
	 */
	let {
		abzeichen,
		filter,
		blaetter = [],
		index = 0,
		wessen,
		wort = 'Seite',
		ton = 'hell',
		onfilter,
		ongehe,
		onfinden
	}: {
		/** Alle Abzeichen (ungefiltert), für Suche und Filterwahl. */
		abzeichen: readonly PassAbzeichen[];
		filter: PassFilter;
		/** Blätter der Ansicht; leer, wenn sie keine Seiten hat. */
		blaetter?: PassBlatt[];
		index?: number;
		/** „Lenas“ für die Beschriftung. */
		wessen: string;
		/** Wie ein Blatt heißt: „Blatt“, „Tuch“, „Seite“. */
		wort?: string;
		/** Grund, auf dem die Leiste liegt: helles Papier, Holz oder Nachthimmel. */
		ton?: 'hell' | 'holz' | 'dunkel';
		onfilter: (f: PassFilter) => void;
		ongehe?: (index: number) => void;
		onfinden: (id: string) => void;
	} = $props();

	const uid = $props.id();
	const blatt = $derived(blaetter[index]);
	const moeglich = $derived(filterMoeglich(abzeichen, filter));
	const gefiltert = $derived(istGefiltert(filter));
	const eintraege = $derived(suchEintraege(abzeichen));
	let suchText = $state('');
	let offen = $state(false);

	function finden(wert: string) {
		const id = eintraege.find((e) => e.wert === wert)?.id;
		if (id) onfinden(id);
		suchText = '';
	}
	const setzen = (teil: Partial<PassFilter>) => onfilter({ ...filter, ...teil });

	/* Gesperrtes erklärt sich beim Antippen, statt still nichts zu tun (User 12.12.). */
	let hinweis = $state('');
	let hinweisUhr: ReturnType<typeof setTimeout> | undefined;
	function erklaeren(text: string) {
		hinweis = text;
		clearTimeout(hinweisUhr);
		hinweisUhr = setTimeout(() => (hinweis = ''), 4000);
	}
	const leer = $derived(abzeichen.length === 0);
	const LEER_TEXT = 'Sobald das erste Abzeichen da ist, kannst du hier suchen und filtern.';
	function zeitGrund(z: Jahreszeit) {
		if (leer) return LEER_TEXT;
		const wann = filter.jahr !== null ? ` im Jungscharjahr ${jahrText(filter.jahr)}` : '';
		return `Im ${JZ_NAME[z]}${wann} gibt es noch kein Abenteuer.`;
	}

	/* Seite zum Eintippen: Nummer im Jahr, Enter oder Verlassen springt. */
	// Überschreibbar beim Tippen, springt mit dem Blatt zurück auf dessen Nummer.
	let seiteText = $derived(blatt ? String(blatt.nr + 1) : '');
	function seiteSpringen() {
		if (!blatt || !ongehe) return;
		const n = Math.round(Number(seiteText));
		if (!Number.isFinite(n) || n < 1) {
			seiteText = String(blatt.nr + 1);
			return;
		}
		const nr = Math.min(n, blatt.imJahr) - 1;
		seiteText = String(nr + 1);
		if (nr !== blatt.nr) ongehe(index - blatt.nr + nr);
	}

	const MONAT = [
		'Jänner',
		'Februar',
		'März',
		'April',
		'Mai',
		'Juni',
		'Juli',
		'August',
		'September',
		'Oktober',
		'November',
		'Dezember'
	];
	// Satt genug für 3:1 auf hellem Grund (Symbole), auch ausgewählt mit weißem Symbol.
	const ZEIT_FARBE: Record<Jahreszeit, string> = {
		herbst: '#b8571a',
		winter: '#2f6d99',
		fruehling: '#3c8541',
		sommer: '#9a6c06'
	};
</script>

{#snippet zeitBild(z: Jahreszeit)}
	<svg viewBox="0 0 24 24" aria-hidden="true">
		{#if z === 'herbst'}
			<path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15z" />
			<path d="M5 19l8-8" />
		{:else if z === 'winter'}
			<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
			<path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5" />
		{:else if z === 'fruehling'}
			<circle cx="12" cy="9" r="2.2" />
			<path
				d="M12 6.8c0-3 3.5-3.5 3.5-.8 0 1.6-1.6 2.6-3.5 3 1.9.4 3.5 1.4 3.5 3 0 2.7-3.5 2.2-3.5-.8 0 3-3.5 3.5-3.5.8 0-1.6 1.6-2.6 3.5-3-1.9-.4-3.5-1.4-3.5-3 0-2.7 3.5-2.2 3.5.8z"
			/>
			<path d="M12 14v8M12 19c-2 0-3.5-1-4-3M12 18c2 0 3.5-1 4-3" />
		{:else}
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
			/>
		{/if}
	</svg>
{/snippet}

<nav class={['wege', 'hell-bleiben', ton, { offen }]} aria-label="Im Pass von {wessen} blättern">
	<div class="finden">
		<Auswahlfeld
			typ="search"
			icon="search"
			bind:wert={suchText}
			vorschlaege={eintraege}
			placeholder={leer ? 'Noch keine Abenteuer' : 'Abenteuer suchen'}
			aria-label="Abzeichen suchen (Name oder Datum)"
			listeName="Abzeichen"
			listeMinBreite={320}
			onwahl={finden}
		/>
	</div>

	<button
		type="button"
		class="rund filterknopf"
		aria-expanded={offen}
		aria-controls="filter-{uid}"
		aria-label="Filter"
		title="Filter"
		onclick={() => (offen = !offen)}
	>
		<Icon name="sliders-horizontal" groesse={18} />
		{#if gefiltert}<span class="punkt"></span>{/if}
	</button>

	<div class="filter" id="filter-{uid}">
		<div class="zeiten" role="group" aria-label="Jahreszeit">
			{#each ZEITEN_JAHR as z (z)}
				<button
					type="button"
					class="rund zeit"
					style:--zeit={ZEIT_FARBE[z]}
					aria-pressed={filter.zeit === z}
					aria-label={JZ_NAME[z]}
					title={JZ_NAME[z]}
					aria-disabled={leer || (filter.zeit !== z && !moeglich.zeiten.has(z))}
					onclick={() =>
						leer || (filter.zeit !== z && !moeglich.zeiten.has(z))
							? erklaeren(zeitGrund(z))
							: setzen({ zeit: filter.zeit === z ? null : z, monat: null })}
				>
					{@render zeitBild(z)}
				</button>
			{/each}
		</div>

		<label
			class="wahl"
			class:an={filter.jahr !== null}
			class:aus={leer}
			onpointerdown={() => leer && erklaeren(LEER_TEXT)}
		>
			<Icon name="calendar" groesse={16} />
			<select
				aria-label="Jungscharjahr"
				disabled={leer}
				value={filter.jahr ?? ''}
				onchange={(e) => {
					const v = e.currentTarget.value;
					setzen({ jahr: v === '' ? null : Number(v) });
				}}
			>
				<option value="">Alle Jahre</option>
				{#each moeglich.jahre as j (j)}<option value={j}>{jahrText(j)}</option>{/each}
			</select>
		</label>

		<label
			class="wahl"
			class:an={filter.monat !== null}
			class:aus={leer}
			onpointerdown={() => leer && erklaeren(LEER_TEXT)}
		>
			<Icon name="calendar-days" groesse={16} />
			<select
				aria-label="Monat"
				disabled={leer}
				value={filter.monat ?? ''}
				onchange={(e) => {
					const v = e.currentTarget.value;
					setzen({ monat: v === '' ? null : Number(v) });
				}}
			>
				<option value="">Alle Monate</option>
				{#each MONATE_JAHR as m (m)}
					<option value={m} disabled={filter.monat !== m && !moeglich.monate.has(m)}
						>{MONAT[m]}{filter.monat !== m && !moeglich.monate.has(m)
							? ' · noch nichts'
							: ''}</option
					>
				{/each}
			</select>
		</label>

		{#if gefiltert}
			<button
				type="button"
				class="rund loeschen"
				title="Filter löschen"
				onclick={() => onfilter(OHNE_FILTER)}
			>
				<Icon name="x" groesse={16} /><span class="unsichtbar">Filter löschen</span>
			</button>
		{/if}
	</div>

	{#if blatt && ongehe}
		<label class="seite-feld" title="{wort} im Jungscharjahr {jahrText(blatt.jahr)}">
			<Icon name="book-open" groesse={16} />
			<input
				type="text"
				inputmode="numeric"
				pattern="[0-9]*"
				size="2"
				bind:value={seiteText}
				aria-label="{wort} im Jungscharjahr {jahrText(blatt.jahr)}, 1 bis {blatt.imJahr}"
				disabled={blatt.imJahr < 2}
				onkeydown={(e) => {
					if (e.key === 'Enter') {
						e.preventDefault();
						seiteSpringen();
					}
				}}
				onblur={seiteSpringen}
				onfocus={(e) => e.currentTarget.select()}
			/>
			<span aria-hidden="true">/ {blatt.imJahr}</span>
		</label>
	{/if}
	<p class="hinweis" role="status">
		{#if hinweis}<Icon name="circle-info" groesse={16} />{hinweis}{/if}
	</p>
</nav>

<style>
	/*
	 * Feste Farben je Grund, im Dunkelmodus gleich (hell-bleiben): die Leiste
	 * gehört zur Szene der Ansicht, nicht zur App-Oberfläche.
	 */
	.wege {
		container: wege / inline-size;
		--glas: rgb(255 255 255 / 0.72);
		--feld: rgb(255 255 255 / 0.85);
		--tinte: #15282a;
		--leise: #4e6567;
		--rand: rgb(11 74 80 / 0.14);
		--an: #0b4a50;
		--an-text: #fff;
		position: relative;
		z-index: 3;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		padding: 6px;
		border-radius: var(--radius-pille);
		background: var(--glas);
		color: var(--tinte);
		box-shadow:
			inset 0 0 0 1px var(--rand),
			0 8px 24px -12px rgb(0 0 0 / 0.35);
		backdrop-filter: blur(10px) saturate(1.2);
	}
	/* Auf dem Holztisch: eine helle Karteikarte, gut lesbar auf jedem Holzton. */
	.wege.holz {
		--glas: rgb(252 246 232 / 0.96);
		--feld: rgb(110 82 38 / 0.08);
		--tinte: #2a1d0e;
		--leise: #6b5230;
		--rand: rgb(110 82 38 / 0.22);
		--an: #0b4a50;
		--an-text: #fff;
		box-shadow:
			inset 0 0 0 1px var(--rand),
			inset 0 1px 0 #fff,
			0 10px 22px -10px rgb(20 10 0 / 0.65),
			0 2px 4px rgb(20 10 0 / 0.25);
	}
	.wege.dunkel {
		--glas: rgb(8 24 34 / 0.55);
		--feld: rgb(255 255 255 / 0.1);
		--tinte: #eef4f3;
		--leise: #b8cacd;
		--rand: rgb(255 255 255 / 0.14);
		--an: #f2d48a;
		--an-text: #1b1608;
	}
	button,
	select,
	input {
		font: inherit;
		color: inherit;
	}
	.finden {
		flex: 1 1 220px;
		max-width: 380px;
		min-width: 0;
	}
	.finden :global(input) {
		min-height: 40px;
		border-radius: var(--radius-pille);
		background: var(--feld);
		border-color: transparent;
		color: var(--tinte);
	}
	.finden :global(input::placeholder) {
		color: var(--leise);
		opacity: 1;
	}
	.finden :global(svg) {
		color: var(--leise);
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.zeiten {
		display: flex;
		gap: 4px;
		padding: 2px;
		border-radius: var(--radius-pille);
		background: var(--feld);
	}
	.rund {
		position: relative;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.zeit svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: var(--zeit);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.zeit:hover:not([aria-disabled='true']) {
		background: color-mix(in srgb, var(--zeit) 18%, transparent);
	}
	.zeit[aria-pressed='true'] {
		background: var(--zeit);
		box-shadow: 0 2px 8px -2px var(--zeit);
	}
	.zeit[aria-pressed='true'] svg {
		stroke: #fff;
	}
	/* Gesperrt: grau und gestrichelt, bleibt aber antippbar und erklärt sich. */
	.zeit[aria-disabled='true'] {
		cursor: help;
		box-shadow: inset 0 0 0 1.5px var(--rand);
	}
	.zeit[aria-disabled='true'] svg {
		stroke: var(--leise);
		opacity: 0.55;
	}
	.wahl.aus {
		opacity: 0.6;
		cursor: help;
	}
	.wahl select:disabled {
		cursor: help;
		pointer-events: none;
	}
	.hinweis {
		flex: 1 1 100%;
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 0 12px;
		font-size: 13.5px;
		font-weight: 600;
		color: var(--tinte);
	}
	.hinweis:empty {
		display: none;
	}
	.hinweis :global(svg) {
		flex: none;
		color: var(--an);
	}
	.wahl {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		min-height: 40px;
		padding-left: 12px;
		border-radius: var(--radius-pille);
		background: var(--feld);
		color: var(--leise);
	}
	.wahl.an {
		background: var(--an);
		color: var(--an-text);
	}
	.wahl select {
		appearance: none;
		min-height: 40px;
		padding: 0 30px 0 6px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23888' stroke-width='1.8'/%3E%3C/svg%3E")
			no-repeat right 12px center;
		color: var(--tinte);
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.wahl.an select {
		color: var(--an-text);
	}
	.wahl option {
		background: #fff;
		color: #15282a;
	}
	.loeschen {
		background: var(--feld);
		color: var(--tinte);
	}
	.loeschen:hover {
		background: var(--an);
		color: var(--an-text);
	}
	.filterknopf {
		display: none;
		background: var(--feld);
		color: var(--tinte);
	}
	.filterknopf[aria-expanded='true'] {
		background: var(--an);
		color: var(--an-text);
	}
	.punkt {
		position: absolute;
		top: 7px;
		right: 7px;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #e0a92a;
		box-shadow: 0 0 0 2px var(--glas);
	}
	.seite-feld {
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px 0 12px;
		border-radius: var(--radius-pille);
		background: var(--feld);
		color: var(--leise);
		font-size: 14px;
		font-weight: 700;
	}
	.seite-feld input {
		width: 2.6em;
		min-height: 30px;
		border: 0;
		border-radius: 8px;
		background: color-mix(in srgb, var(--tinte) 10%, transparent);
		color: var(--tinte);
		text-align: center;
		font-weight: 700;
	}
	.seite-feld input:disabled {
		background: transparent;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	:is(button, select, input):focus-visible {
		outline: 3px solid var(--an);
		outline-offset: 2px;
	}
	.hell :is(button, select, input):focus-visible {
		outline-color: var(--farbe-petrol-500);
	}

	/* Schmal: Suche, Filter-Symbol und Seite; die Filter klappen darunter auf. */
	@container wege (max-width: 719px) {
		.wege {
			border-radius: 24px;
		}
		.filterknopf {
			display: grid;
		}
		.filter {
			display: none;
			order: 5;
			flex: 1 1 100%;
			justify-content: center;
			padding: 4px 0 2px;
		}
		.offen .filter {
			display: flex;
		}
		.finden {
			flex: 1 1 0;
			min-width: 140px;
			max-width: none;
		}
		.seite-feld {
			margin-left: 0;
		}
	}
</style>
