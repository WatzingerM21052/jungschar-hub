<script lang="ts">
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import type { IconName } from '#lib/icons.ts';
	import { wochenEnde } from '#lib/minis/dienstwochen.ts';
	import {
		schuljahre,
		VERLAUF_ARTEN,
		verlaufFiltern,
		verlaufSummeText,
		type VerlaufArt,
		type VerlaufEintrag,
		type VerlaufSumme
	} from '#lib/minis/verlauf.ts';
	import MinisStatus from './MinisStatus.svelte';

	/*
	 * Verlauf je Mini (Rework P9f2b, Spez. §4.2): Zusammenfassung, Filter nach
	 * Art (Chips), Schuljahr (Auswahl) und Suche (Titel/Ort), darunter kompakte
	 * Zeilen je Schuljahr mit Datumsmarke, Art-Icon, Titel, Ort und Status
	 * (Farbe + Icon + Wort). Zeilen sind nicht klickbar. Drucken über die
	 * Druckansicht des Browsers: nur das Blatt, ohne Filter und Knöpfe, dafür
	 * mit der Auswahl und dem Druckdatum.
	 */
	let {
		name,
		eintraege,
		summe,
		ehemalig,
		heute
	}: {
		name: string;
		eintraege: readonly VerlaufEintrag[];
		summe: VerlaufSumme;
		ehemalig: boolean;
		/** Für den Druckkopf (ISO-Tag). */
		heute?: string;
	} = $props();

	const TRENNER = ' · ';
	const ICON: Record<VerlaufArt, IconName> = {
		dienstwoche: 'calendar-days',
		vertretung: 'arrow-left-right',
		extra: 'star',
		probe: 'users',
		ferien: 'calendar-x',
		meilenstein: 'sparkles'
	};
	const ART_WORT: Record<VerlaufArt, string> = {
		dienstwoche: 'Dienstwoche',
		vertretung: 'Vertretung',
		extra: 'Extra-Dienst',
		probe: 'Probe',
		ferien: 'Ferien',
		meilenstein: 'Meilenstein'
	};

	let art = $state<'alle' | VerlaufArt>('alle');
	let schuljahr = $state('');
	let suche = $state('');
	const uid = $props.id();

	const optionen = [
		{ id: 'alle' as const, label: 'Alle' },
		...VERLAUF_ARTEN.map((a) => ({ id: a.id, label: a.wort }))
	];
	const jahre = $derived(schuljahre(eintraege));
	const sichtbar = $derived(
		verlaufFiltern(eintraege, {
			arten: art === 'alle' ? [] : [art],
			schuljahr: schuljahr || null,
			suche
		})
	);
	/*
	 * Aufeinanderfolgende Einträge je Schuljahr (die Liste ist schon nach Datum
	 * sortiert); Künftiges steht davor unter „Demnächst“ (Review N1).
	 */
	const gruppen = $derived(
		sichtbar.reduce<{ titel: string; eintraege: VerlaufEintrag[] }[]>((g, e) => {
			const titel = e.demnaechst ? 'Demnächst' : `Schuljahr ${e.schuljahr}`;
			const letzte = g.at(-1);
			if (letzte?.titel === titel) letzte.eintraege.push(e);
			else g.push({ titel, eintraege: [e] });
			return g;
		}, [])
	);
	const gefiltert = $derived(art !== 'alle' || !!schuljahr || !!suche.trim());
	const auswahlText = $derived(
		[
			art === 'alle' ? 'alle Arten' : VERLAUF_ARTEN.find((a) => a.id === art)!.wort,
			schuljahr || 'alle Schuljahre',
			suche.trim() ? `„${suche.trim()}“` : ''
		]
			.filter(Boolean)
			.join(TRENNER)
	);
	const anzahlText = $derived(
		gefiltert
			? `${sichtbar.length} von ${eintraege.length} Einträgen`
			: eintraege.length === 1
				? '1 Eintrag'
				: `${eintraege.length} Einträge`
	);
	const druckTag = $derived(
		heute ? `${Number(heute.slice(8, 10))}.${Number(heute.slice(5, 7))}.${heute.slice(0, 4)}` : ''
	);

	function zuruecksetzen() {
		art = 'alle';
		schuljahr = '';
		suche = '';
	}
</script>

<section class="verlauf-blatt" aria-labelledby="verlauf-{uid}">
	<header class="kopf">
		<div class="worte">
			<h1 id="verlauf-{uid}">Verlauf von {name}</h1>
			<p class="summe">{verlaufSummeText(summe)}</p>
			{#if ehemalig}<p class="marke"><MinisStatus ton="gut" text="Ehemalige*r Mini" /></p>{/if}
			<p class="nur-druck">
				Auswahl: {auswahlText}{#if druckTag}{TRENNER}gedruckt am {druckTag}{/if}
			</p>
		</div>
		<span class="nur-bildschirm">
			<Knopf variante="neben" onclick={() => window.print()}
				><Icon name="printer" groesse={18} />Drucken / als PDF speichern</Knopf
			>
		</span>
	</header>

	{#if eintraege.length}
		<div class="filter nur-bildschirm">
			<FilterChips {optionen} bind:wert={art} bezeichnung="Art" />
			<div class="felder">
				<label class="feld">
					<span>Schuljahr</span>
					<select bind:value={schuljahr}>
						<option value="">Alle Schuljahre</option>
						{#each jahre as j (j)}<option value={j}>{j}</option>{/each}
					</select>
				</label>
				<label class="feld suche">
					<span>Suchen (Titel oder Ort)</span>
					<input type="search" bind:value={suche} autocomplete="off" />
				</label>
			</div>
		</div>
		<p class="anzahl nur-bildschirm" aria-live="polite">{anzahlText}</p>

		{#if sichtbar.length}
			{#each gruppen as gr (gr.titel)}
				<h2 class="schuljahr">{gr.titel}</h2>
				<ul class="liste" aria-label={gr.titel}>
					{#each gr.eintraege as e (e.id)}
						<li class="zeile" data-art={e.art}>
							{#if e.art === 'dienstwoche'}
								<Datumsmarke von={e.am.slice(0, 10)} bis={wochenEnde(e.am.slice(0, 10))} />
							{:else}
								<!-- Review N3: im Verlauf (und Druck) Monat und Tag statt Wochentag. -->
								<Datumsmarke datum={e.am.slice(0, 10)} monat />
							{/if}
							<div class="inhalt">
								<p class="titel">
									<span class="art" aria-hidden="true"
										><Icon name={ICON[e.art]} groesse={16} /></span
									><span class="nur-sr">{ART_WORT[e.art]}:</span>
									<span class="text">{e.titel}</span>
								</p>
								{#if e.ort}<p class="ort">{e.ort}</p>{/if}
								{#if e.teile?.length}
									<ul class="teile">
										{#each e.teile as t, i (i)}
											<li>
												<span class="teil-titel">{t.titel}</span>
												<MinisStatus ton={t.ton} text={t.status} />
											</li>
										{/each}
									</ul>
								{/if}
							</div>
							<span class="status"><MinisStatus ton={e.ton} text={e.status} /></span>
						</li>
					{/each}
				</ul>
			{/each}
		{:else}
			<Leer titel="Keine Einträge für diese Auswahl." bild="wegweiser">
				{#snippet aktion()}
					<Knopf variante="neben" onclick={zuruecksetzen}>Filter zurücksetzen</Knopf>
				{/snippet}
			</Leer>
		{/if}
	{:else}
		<Leer
			titel="Noch nichts im Verlauf."
			text="Hier stehen Dienste, Vertretungen, Extra-Dienste, Proben und Meilensteine, sobald es welche gibt."
			bild="lichtung"
		/>
	{/if}
</section>

<style>
	.verlauf-blatt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
		max-width: 880px;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-3);
	}
	.worte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(28px, 4.5vw, 38px);
		overflow-wrap: anywhere;
	}
	.summe,
	.marke,
	.anzahl,
	.nur-druck {
		margin: 0;
	}
	.summe {
		color: var(--text-leise);
		font-weight: 600;
	}
	.nur-druck {
		display: none;
	}
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.felder {
		display: grid;
		grid-template-columns: minmax(0, 12rem) minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	@media (max-width: 480px) {
		.felder {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.feld span {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	.feld select,
	.feld input {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.anzahl {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.schuljahr {
		margin: var(--abstand-2) 0 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
	}
	.zeile {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: start;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile:first-child {
		border-top: none;
	}
	.inhalt {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.titel {
		margin: 0;
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		font-weight: 700;
	}
	.titel .text {
		overflow-wrap: anywhere;
	}
	.art {
		display: inline-flex;
		flex: none;
		padding-top: 3px;
		color: var(--akzent);
	}
	.ort {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.teile {
		list-style: none;
		margin: var(--abstand-1) 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-size: var(--text-klein);
	}
	.teile li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.teil-titel {
		overflow-wrap: anywhere;
	}
	.status {
		display: inline-flex;
	}
	/* Am Handy steht der Status unter dem Text. */
	@media (max-width: 520px) {
		.zeile {
			grid-template-columns: auto minmax(0, 1fr);
		}
		.status {
			grid-column: 2;
		}
	}
	.nur-sr {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}

	@media print {
		@page {
			size: A4;
			margin: 15mm;
		}
		/* Nur das Blatt (wie Dankesblatt und PlanDruck). */
		:global(
			body:has(.verlauf-blatt) *:not(:has(.verlauf-blatt)):not(.verlauf-blatt):not(.verlauf-blatt *)
		) {
			display: none !important;
		}
		:global(body:has(.verlauf-blatt) *:has(.verlauf-blatt)) {
			display: block !important;
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			max-width: none !important;
			width: auto !important;
			min-height: 0 !important;
			height: auto !important;
			background: none !important;
			box-shadow: none !important;
			overflow: visible !important;
		}
		:global(html:has(.verlauf-blatt)),
		:global(body:has(.verlauf-blatt)) {
			background: #fff !important;
		}
		.verlauf-blatt {
			max-width: none;
			color: #000;
		}
		.nur-bildschirm {
			display: none !important;
		}
		.nur-druck {
			display: block;
		}
		.liste {
			border-color: #999;
			background: #fff;
		}
		.zeile {
			break-inside: avoid;
			border-top-color: #ccc;
		}
	}
</style>
