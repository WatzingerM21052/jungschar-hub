<script lang="ts">
	import {
		dienstSchluessel,
		euro,
		istDaheimKategorie,
		kassaName,
		kassaStand,
		packGruppen,
		kinderdienstPlan,
		type Lagerorga
	} from '#lib/demo/lagerorga.ts';
	import {
		einkaufGruppen,
		einkaufPosten,
		mengenBekannt
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import type { Lagerplan } from '#lib/demo/lagerplan.ts';
	import { formatTag } from '#lib/format.ts';

	/*
	 * Druckvorlagen der Lager-Organisation (Block E2), am Bildschirm
	 * unsichtbar: Einkaufsliste zum Abhaken, Packliste für die Familien,
	 * Dienste-Aushang (A4 quer, groß) und Kassabuch mit laufendem Stand.
	 */
	let {
		was,
		titel,
		aktionId,
		orga,
		plan
	}: {
		was: 'einkauf' | 'packliste' | 'dienste' | 'kassa';
		titel: string;
		aktionId: string;
		orga: Lagerorga;
		plan: Lagerplan | null;
	} = $props();

	const tagText = (datum: string) => formatTag(`${datum}T12:00`);
	const tage = $derived(plan?.tage ?? []);
	const gruppeName = (id: string) => orga.kleingruppen.find((g) => g.id === id)?.name ?? '';
	const kassa = $derived(
		orga.buchungen.map((b, i) => ({ ...b, stand: kassaStand(orga.buchungen.slice(0, i + 1)) }))
	);
</script>

{#if was === 'einkauf'}
	<div class="druck bogen" data-was="einkauf">
		<h1>{titel}: Einkaufsliste</h1>
		{#if !mengenBekannt(aktionId)}
			<p>
				<b>Unvollständig:</b> Die Zutaten aus dem Essensplan fehlen, weil die Anmeldungen nicht geladen
				sind.
			</p>
		{/if}
		{#each einkaufGruppen(einkaufPosten(aktionId, orga, plan)) as g (g.a)}
			<h2>{g.a}</h2>
			<ul class="haken">
				{#each g.zeilen as z (z.schluessel)}
					<li><b>{z.menge ?? ''}</b> {z.name}</li>
				{/each}
			</ul>
		{/each}
	</div>
{:else if was === 'packliste'}
	<div class="druck bogen" data-was="packliste">
		<h1>{titel}: Was kommt mit?</h1>
		{#each packGruppen(orga.packKinder, orga.packKategorien.kinder) as g (g.k)}
			<h2>{g.k}</h2>
			<ul class={istDaheimKategorie(g.k) ? 'punkte' : 'haken'}>
				{#each g.p as x (x.id)}<li>{x.text}</li>{/each}
			</ul>
		{/each}
	</div>
{:else if was === 'dienste'}
	{@const kp = kinderdienstPlan(orga, tage.length)}
	<div class="druck bogen quer" data-was="dienste">
		<h1>{titel}: Dienste</h1>
		<table>
			<thead>
				<tr>
					<th scope="col">Tag</th>
					{#each orga.kinderdienste as d (d.id)}<th scope="col">{d.name}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each tage as t, ti (t.datum)}
					<tr>
						<th scope="row">{tagText(t.datum)}</th>
						{#each orga.kinderdienste as d (d.id)}
							<td>{gruppeName(kp[dienstSchluessel(ti, d.id)])}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<div class="druck bogen" data-was="kassa">
		<h1>{titel}: Kassabuch</h1>
		<table class="klein">
			<thead>
				<tr>
					<th scope="col">Beleg</th>
					<th scope="col">Datum</th>
					<th scope="col">Text</th>
					<th scope="col">Kategorie</th>
					<th scope="col" class="zahl">Betrag</th>
					<th scope="col" class="zahl">Stand</th>
				</tr>
			</thead>
			<tbody>
				{#each kassa as b (b.nr)}
					<tr>
						<td>{b.nr}</td>
						<td>{tagText(b.datum)}</td>
						<td>{b.text}{b.storniertDurch ? ` (storniert durch ${b.storniertDurch})` : ''}</td>
						<td>{kassaName(orga.kassaKategorien, b.kategorie)}</td>
						<td class="zahl">{euro(b.cent)}</td>
						<td class="zahl">{euro(b.stand)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="unterschrift">Geprüft am ____________ &nbsp; Unterschrift ______________________</p>
	</div>
{/if}

<style>
	.bogen {
		display: none;
	}
	@media print {
		@page quer {
			size: A4 landscape;
			margin: 12mm;
		}
		.bogen {
			display: block !important;
			font-size: 11pt;
		}
		.quer {
			page: quer;
			font-size: 14pt;
		}
		h1 {
			font-size: 16pt;
			margin: 0 0 4mm;
		}
		h2 {
			font-size: 12pt;
			margin: 4mm 0 1mm;
			break-after: avoid;
		}
		ul {
			margin: 0;
			padding: 0;
			list-style: none;
			columns: 2;
			column-gap: 8mm;
		}
		li {
			display: list-item !important;
			break-inside: avoid;
			padding: 0.6mm 0;
		}
		.haken li::before {
			content: '';
			display: inline-block;
			width: 3mm;
			height: 3mm;
			margin-right: 2mm;
			border: 1px solid #000;
			vertical-align: -0.3mm;
		}
		.punkte {
			list-style: disc;
			padding-left: 5mm;
		}
		table {
			width: 100%;
			border-collapse: collapse;
			display: table !important;
		}
		thead {
			display: table-header-group !important;
		}
		tbody {
			display: table-row-group !important;
		}
		tr {
			display: table-row !important;
			break-inside: avoid;
		}
		th,
		td {
			display: table-cell !important;
			border: 1px solid #000;
			padding: 2mm;
			text-align: left;
			vertical-align: top;
		}
		.klein th,
		.klein td {
			padding: 1mm 1.5mm;
			font-size: 9.5pt;
		}
		.zahl {
			text-align: right;
			white-space: nowrap;
		}
		.unterschrift {
			margin-top: 10mm;
		}
	}
</style>
