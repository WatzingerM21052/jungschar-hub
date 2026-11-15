<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import type { PlanGottesdienst } from '#lib/demo/minis.ts';
	import { wochenZeitraum } from '#lib/demo/minis.ts';
	import { formatTag } from '#lib/format.ts';
	import {
		gottesdiensteDerWoche,
		hinweisText,
		type Dienstwoche,
		type WochenHinweis
	} from '#lib/minis/dienstwochen.ts';

	/*
	 * Der Minis-Plan wie am bisherigen Papierplan (Rework P9a, Spez. §4/§5):
	 * Zeitraum links, Namen rechts, Minis in Vorbereitung mit „+“, Feiertage
	 * der Woche rot, die Woche für alle mit Hinweistext. Am Handy wird die
	 * Tabelle per CSS zur Liste. Nur lesend; dieselbe Tabelle auf /minis und
	 * im Leitungsraum (dort mit Hinweisen je Woche).
	 */
	let {
		wochen,
		gottesdienste,
		namen,
		inVorbereitung,
		oberminis = new Set<string>(),
		eigene = [],
		eigeneText = '(eure Dienstwoche)',
		hinweise = {}
	}: {
		/** Nur veröffentlichte Wochen übergeben; sie werden hier geordnet. */
		wochen: readonly Dienstwoche[];
		gottesdienste: readonly PlanGottesdienst[];
		/** Kind-ID → Anzeigename (gleiche Vornamen mit Initial). */
		namen: ReadonlyMap<string, string>;
		inVorbereitung: ReadonlySet<string>;
		/** Oberminis: dezent mit Symbol gekennzeichnet, Legende unter der Tabelle. */
		oberminis?: ReadonlySet<string>;
		/** Vorlese-Text für die eigenen Wochen, z. B. „(deine Dienstwoche)“. */
		eigeneText?: string;
		/** Eigene Minis: ihre Wochen und Namen sind hervorgehoben. */
		eigene?: readonly string[];
		/** Hinweise je Wochen-ID (Leitung), als Pillen. */
		hinweise?: Record<string, readonly WochenHinweis[]>;
	} = $props();

	const geordnet = $derived([...wochen].sort((a, b) => a.beginn.localeCompare(b.beginn)));
	const name = (id: string) => namen.get(id) ?? 'Unbekannt';
</script>

{#snippet person(id: string)}
	<span class:ich={eigene.includes(id)}
		>{name(id)}{#if oberminis.has(id)}<span class="obermini" aria-hidden="true"
				><Icon name="shield-check" groesse="0.85em" /></span
			><span class="vorlesen"> (Obermini)</span>{/if}</span
	>
{/snippet}

{#if geordnet.length === 0}
	<Leer titel="Noch kein Plan" text="Sobald der Plan veröffentlicht ist, steht er hier." />
{:else}
	<!-- Feste Rollen: Am Handy wird die Tabelle per CSS zur Liste (display: block),
	     dabei verwerfen Browser die Tabellen-Semantik. Die Rollen sind darum gewollt. -->
	<!-- svelte-ignore a11y_no_redundant_roles -->
	<table class="plan" role="table">
		<caption class="vorlesen">Minis-Plan nach Dienstwochen</caption>
		<!-- svelte-ignore a11y_no_redundant_roles -->
		<thead role="rowgroup">
			<!-- svelte-ignore a11y_no_redundant_roles -->
			<tr role="row"
				><th scope="col" role="columnheader">Woche</th><th scope="col" role="columnheader">Minis</th
				></tr
			>
		</thead>
		<!-- svelte-ignore a11y_no_redundant_roles -->
		<tbody role="rowgroup">
			{#each geordnet as w (w.id)}
				{@const feiertage = gottesdiensteDerWoche(gottesdienste, w.beginn).filter(
					(g) => g.feiertag
				)}
				{@const istEigene = w.minis.some((id) => eigene.includes(id))}
				<!-- svelte-ignore a11y_no_redundant_roles -->
				<tr role="row" class:eigene={istEigene}>
					<th scope="row" role="rowheader"
						>{wochenZeitraum(w.beginn)}{#if istEigene}<span class="vorlesen">
								{eigeneText}</span
							>{/if}</th
					>
					<td role="cell">
						<div class="zelle">
							{#if w.alle}
								<span class="alle">Wir bitten alle Minis zu ministrieren.</span>
							{:else}
								<span class="namen">
									{#each w.minis.filter((id) => !inVorbereitung.has(id)) as id, i (id)}{i
											? ', '
											: ''}{@render person(id)}{/each}
									{#each w.minis.filter((id) => inVorbereitung.has(id)) as id (id)}
										+ {@render person(id)}{/each}
								</span>
							{/if}
							{#each feiertage as g (g.id)}
								<span class="feiertag-zeile">{g.titel} · {formatTag(g.start)}</span>
							{/each}
							{#if hinweise[w.id]?.length}
								<span class="pillen">
									{#each hinweise[w.id] as h (h)}<span class="pille">{hinweisText[h]}</span>{/each}
								</span>
							{/if}
						</div>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="legende">
		„+“ steht vor Minis in Vorbereitung, sie laufen zusätzlich mit.
		{#if oberminis.size}<span class="legende-obermini"
				><span aria-hidden="true"><Icon name="shield-check" groesse="0.95em" /></span> Obermini</span
			>{/if}
	</p>
{/if}

<style>
	.plan {
		width: 100%;
		max-width: 960px;
		border-collapse: collapse;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		overflow: hidden;
	}
	.plan th,
	.plan td {
		text-align: left;
		vertical-align: top;
		padding: var(--abstand-2) var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.plan thead th {
		border-top: none;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.plan tbody th {
		white-space: nowrap;
		font-weight: 700;
	}
	.zelle {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.plan tr.eigene {
		background: var(--akzent-hell);
	}
	.namen {
		overflow-wrap: anywhere;
	}
	.ich {
		font-weight: 700;
		color: var(--navigation);
	}
	.alle {
		font-style: italic;
	}
	.feiertag-zeile {
		color: var(--farbe-wappen-rot);
		font-weight: 600;
		font-size: 14px;
	}
	.pillen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.pille {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.obermini {
		display: inline-flex;
		margin-left: 2px;
		vertical-align: -0.1em;
		color: var(--akzent);
	}
	.legende-obermini {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		margin-left: var(--abstand-2);
	}
	.legende-obermini span {
		display: inline-flex;
		color: var(--akzent);
	}
	.legende {
		margin: var(--abstand-2) 0 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	@media (max-width: 759px) {
		.plan,
		.plan tbody,
		.plan tr,
		.plan th,
		.plan td {
			display: block;
		}
		.plan thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		.plan tr {
			border-top: 1px solid var(--farbe-linie);
			padding: var(--abstand-2) var(--abstand-3);
		}
		.plan tbody tr:first-child {
			border-top: none;
		}
		.plan th,
		.plan td {
			border-top: none;
			padding: 0;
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
