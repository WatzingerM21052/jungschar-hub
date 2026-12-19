<script lang="ts">
	import type { ListenPunkt } from '#lib/demo/gruppenstunden.ts';
	import {
		BLOECKE,
		GERUEST,
		punktInfo,
		zeitenAm,
		zeitfenster,
		type LagerHinweis,
		type Lagerplan,
		type Sammlung
	} from '#lib/demo/lagerplan.ts';
	import { werName } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { formatTag } from '#lib/format.ts';

	/*
	 * Druckvorlagen des Lagerprogramms (Block E1), am Bildschirm unsichtbar:
	 * Wochenübersicht (A4 quer), Tagespläne fürs Team (je Tag eine Seite mit
	 * Zeiten, wer, Material und Plan B) und die Materialliste zum Abhaken.
	 */
	let {
		was,
		titel,
		plan,
		sammlung,
		material,
		hinweise
	}: {
		was: 'woche' | 'tage' | 'material';
		titel: string;
		plan: Lagerplan;
		sammlung: Sammlung;
		material: ListenPunkt[];
		hinweise: LagerHinweis[];
	} = $props();

	const tagText = (datum: string) => formatTag(`${datum}T12:00`);
	const ZEILEN = [
		{ zeit: 'wecken' },
		{ zeit: 'fruehstueck' },
		{ block: 'vormittag' },
		{ zeit: 'mittag' },
		{ block: 'nachmittag' },
		{ zeit: 'abendessen' },
		{ block: 'abend' },
		{ zeit: 'nachtruhe' }
	] as const;
	const zeitText = (id: string) => GERUEST.find((g) => g.id === id)!.text;
	const blockText = (id: string) => BLOECKE.find((b) => b.id === id)!.text;
</script>

{#if was === 'woche'}
	<div class="druck bogen woche" data-was="woche">
		<h1>{titel}: Wochenübersicht</h1>
		<table>
			<thead>
				<tr>
					<th scope="col"></th>
					{#each plan.tage as t (t.datum)}
						<th scope="col">{tagText(t.datum)}<br /><small>{t.titel ?? ''}</small></th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each ZEILEN as z, n (n)}
					<tr class={'zeit' in z ? 'fix' : 'block'}>
						<th scope="row">{'zeit' in z ? zeitText(z.zeit) : blockText(z.block)}</th>
						{#each plan.tage as t (t.datum)}
							{@const zt = zeitenAm(plan, t)}
							<td>
								{#if 'zeit' in z}
									{zt[z.zeit]}
								{:else}
									{@const b = t.bloecke[z.block]}
									{#if b.punkt}
										<b>{punktInfo(b.punkt, sammlung).titel}</b>
										{#if b.planB}<br /><small>Regen: {punktInfo(b.planB, sammlung).titel}</small
											>{/if}
										{#if b.wer.length}<br /><small>{b.wer.map(werName).join(', ')}</small>{/if}
									{:else}
										<span class="offen">offen</span>
									{/if}
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else if was === 'tage'}
	<div class="druck bogen tage" data-was="tage">
		{#each plan.tage as t, i (t.datum)}
			{@const zt = zeitenAm(plan, t)}
			<section class="tagesplan">
				<h1>{tagText(t.datum)}{t.titel ? `: ${t.titel}` : ''}</h1>
				<p class="leise">{titel}, Tagesplan für das Team</p>
				<ol>
					{#each ZEILEN as z, n (n)}
						{#if 'zeit' in z}
							<li class="fix"><span class="uhr">{zt[z.zeit]}</span> {zeitText(z.zeit)}</li>
						{:else}
							{@const b = t.bloecke[z.block]}
							{@const f = zeitfenster(zt, z.block)}
							<li class="block">
								<span class="uhr">{f.von}</span>
								<div>
									<strong>{blockText(z.block)}:</strong>
									{#if b.punkt}
										{@const info = punktInfo(b.punkt, sammlung)}
										{info.titel} ({info.minuten} Min)
										{#if info.text}<p>{info.text}</p>{/if}
										<p>
											<b>Wer:</b>
											{b.wer.length ? b.wer.map(werName).join(', ') : 'noch offen'}
										</p>
										{#if info.material.length}
											<p><b>Material:</b> {info.material.map((m) => m.text).join(', ')}</p>
										{/if}
										{#if b.planB}
											{@const ib = punktInfo(b.planB, sammlung)}
											<p>
												<b>Bei Regen:</b>
												{ib.titel} ({ib.minuten} Min){#if ib.material.length}, Material: {ib.material
														.map((m) => m.text)
														.join(', ')}{/if}
											</p>
										{/if}
										{#each hinweise.filter((h) => h.tag === i && h.block === z.block) as h, k (k)}
											<p class="hinweis">Achtung: {h.text}</p>
										{/each}
									{:else}
										noch offen
									{/if}
								</div>
							</li>
						{/if}
					{/each}
				</ol>
			</section>
		{/each}
	</div>
{:else}
	<div class="druck bogen" data-was="material">
		<h1>{titel}: Material</h1>
		<ul class="liste">
			{#each material as m (m.text)}
				<li><span class="kaestchen"></span> {m.text} <small>({m.spiele.join(', ')})</small></li>
			{/each}
		</ul>
	</div>
{/if}

<style>
	.bogen {
		display: none;
	}
	@media print {
		@page woche {
			size: A4 landscape;
			margin: 10mm;
		}
		.bogen {
			display: block !important;
			font-size: 10pt;
		}
		.woche {
			page: woche;
		}
		h1 {
			font-size: 15pt;
			margin: 0 0 4mm;
		}
		table {
			width: 100%;
			border-collapse: collapse;
			table-layout: fixed;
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
		}
		th,
		td {
			display: table-cell !important;
			border: 1px solid #000;
			padding: 1.5mm;
			vertical-align: top;
			text-align: left;
			font-size: 8.5pt;
			overflow-wrap: anywhere;
		}
		tr.fix td,
		tr.fix th {
			font-size: 8pt;
			padding: 0.8mm 1.5mm;
		}
		thead th:first-child,
		tbody th {
			width: 22mm;
		}
		.offen {
			color: #777;
		}
		small {
			font-size: 7.5pt;
		}
		.tagesplan {
			break-after: page;
		}
		.tagesplan:last-child {
			break-after: auto;
		}
		ol {
			list-style: none;
			padding: 0;
			margin: 0;
		}
		li {
			display: flex !important;
			gap: 4mm;
			padding: 1.5mm 0;
			border-bottom: 1px solid #ccc;
		}
		li.block {
			padding: 3mm 0;
		}
		.uhr {
			min-width: 14mm;
			font-weight: 700;
		}
		p {
			margin: 1mm 0 0;
		}
		.leise {
			color: #555;
			margin: 0 0 4mm;
		}
		.hinweis {
			font-style: italic;
		}
		.liste {
			list-style: none;
			padding: 0;
			columns: 2;
		}
		.liste li {
			border: 0;
			break-inside: avoid;
		}
		.kaestchen {
			display: inline-block !important;
			flex: none;
			width: 3.5mm;
			height: 3.5mm;
			border: 1px solid #000;
		}
	}
</style>
