<script lang="ts">
	import { idsSortiert } from '#lib/minis/sortierung.ts';
	import { MINI_GELOESCHT, MINI_GELOESCHT_NAME } from '#lib/demo/minisLoeschen.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { PlanGottesdienst } from '#lib/demo/minis.ts';
	import { wochenZeitraum } from '#lib/demo/minis.ts';
	import { formatTag } from '#lib/format.ts';
	import { gottesdiensteDerWoche, wochenEnde, type Dienstwoche } from '#lib/minis/dienstwochen.ts';

	/*
	 * Druckansicht des Minis-Plans für den Schaukasten (Rework P9b, Spez. §5):
	 * Am Bildschirm unsichtbar, beim Drucken das Einzige auf dem Blatt (A4
	 * hochformatig). P9c: Gedruckt wird die im Katalog gewählte Ausgabe, mit
	 * ihrem Titel und Gruß oben (die Gestaltung kommt mit P9d).
	 */
	let {
		titel,
		gruss,
		wochen,
		gottesdienste,
		namen,
		inVorbereitung,
		oberminis
	}: {
		/** Titel der Ausgabe (eigener oder aus dem Kirchenjahr). */
		titel: string;
		gruss?: string;
		/** Die Wochen der gewählten Ausgabe; hier geordnet. */
		wochen: readonly Dienstwoche[];
		gottesdienste: readonly PlanGottesdienst[];
		namen: ReadonlyMap<string, string>;
		inVorbereitung: ReadonlySet<string>;
		oberminis: ReadonlySet<string>;
	} = $props();

	const gedruckt = $derived([...wochen].sort((a, b) => a.beginn.localeCompare(b.beginn)));
	const name = (id: string) =>
		id === MINI_GELOESCHT ? MINI_GELOESCHT_NAME : (namen.get(id) ?? 'Unbekannt');
	const datum = (tag: string) =>
		`${Number(tag.slice(8, 10))}.${Number(tag.slice(5, 7))}.${tag.slice(0, 4)}`;
	const zeitraum = $derived(
		gedruckt.length
			? `Minis-Plan ${datum(gedruckt[0].beginn)}–${datum(wochenEnde(gedruckt.at(-1)!.beginn))}`
			: 'Minis-Plan'
	);
	// P9f2c: Obermini → Minis → Neulinge, je alphabetisch.
	const sortiert = (ids: readonly string[]) =>
		idsSortiert(
			ids,
			ids.map((id) => ({
				id,
				name: name(id),
				obermini: oberminis.has(id),
				inVorbereitung: inVorbereitung.has(id)
			}))
		);
	const vorbereitung = $derived(
		[...inVorbereitung].map(name).sort((a, b) => a.localeCompare(b, 'de'))
	);
</script>

<section class="minis-druck">
	<h1>{titel}</h1>
	<p class="zeitraum">{zeitraum}</p>
	{#if gruss}<p class="gruss">{gruss}</p>{/if}
	<table>
		<thead>
			<tr><th>Woche</th><th>Minis</th></tr>
		</thead>
		<tbody>
			{#each gedruckt as w (w.id)}
				{@const feiertage = gottesdiensteDerWoche(gottesdienste, w.beginn).filter(
					(g) => g.feiertag
				)}
				<tr>
					<th>{wochenZeitraum(w.beginn)}</th>
					<td>
						{#if w.alle}
							<strong>Wir bitten ALLE Minis zu ministrieren.</strong>
						{:else}
							{#each sortiert(w.minis).filter((id) => !inVorbereitung.has(id)) as id, i (id)}{i
									? ', '
									: ''}{name(id)}{#if oberminis.has(id)}<span class="obermini"
										><Icon name="shield-check" groesse="0.85em" /></span
									>{/if}{/each}
							{#each sortiert(w.minis).filter((id) => inVorbereitung.has(id)) as id (id)}
								+ {name(id)}{/each}
						{/if}
						{#each feiertage as g (g.id)}
							<span class="feiertag">{g.titel} · {formatTag(g.start)}</span>
						{/each}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
	{#if vorbereitung.length}
		<p><strong>Minis in Vorbereitung:</strong> {vorbereitung.join(', ')}</p>
	{/if}
	<p class="legende">
		„+“ steht vor Minis in Vorbereitung, sie laufen zusätzlich mit.
		{#if oberminis.size}<span class="obermini"><Icon name="shield-check" groesse="0.95em" /></span>
			Obermini.{/if}
		Feiertage stehen rot dabei.
	</p>
</section>

<style>
	.minis-druck {
		display: none;
	}
	@media print {
		@page {
			size: A4 portrait;
			margin: 14mm 12mm;
		}
		/* Nur der Plan: alles ausblenden, was ihn nicht enthält (Navigation, Kopf, Fuß, Knöpfe). */
		:global(
			body:has(.minis-druck) *:not(:has(.minis-druck)):not(.minis-druck):not(.minis-druck *)
		) {
			display: none !important;
		}
		:global(body:has(.minis-druck) *:has(.minis-druck)) {
			display: block !important;
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			max-width: none !important;
			width: auto !important;
			min-height: 0 !important;
			background: none !important;
			box-shadow: none !important;
			overflow: visible !important;
		}
		:global(html:has(.minis-druck)),
		:global(body:has(.minis-druck)) {
			background: #fff !important;
		}
		.minis-druck {
			display: block;
			color: #000;
			font-size: 11pt;
			line-height: 1.35;
		}
		h1 {
			margin: 0 0 2mm;
			font-family: var(--schrift-anzeige);
			font-weight: 400;
			font-size: 20pt;
		}
		.zeitraum {
			margin: 0 0 3mm;
			font-weight: 600;
		}
		.gruss {
			margin: 0 0 5mm;
			font-style: italic;
		}
		table {
			width: 100%;
			border-collapse: collapse;
		}
		th,
		td {
			text-align: left;
			vertical-align: top;
			padding: 2mm 3mm;
			border: 0.3mm solid #999;
		}
		thead th {
			background: #eee;
		}
		tbody th {
			white-space: nowrap;
			width: 1%;
		}
		tr {
			break-inside: avoid;
		}
		.feiertag {
			display: block;
			color: #b3001b;
			font-weight: 600;
			font-size: 10pt;
		}
		.obermini {
			display: inline-flex;
			margin-left: 1px;
			vertical-align: -0.1em;
		}
		p {
			margin: 4mm 0 0;
		}
		.legende {
			font-size: 9.5pt;
			color: #333;
		}
	}
</style>
