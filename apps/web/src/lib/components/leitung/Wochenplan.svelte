<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { naechsteTermine, programmVon } from '#lib/demo/wochenplan.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';

	/*
	 * Wochenplan im Leitungsraum (Block C, 14.12.): die nächsten Gruppenstunden
	 * der eigenen Gruppen mit Status als Icon und Farbe: grün = Programm steht,
	 * gelb = noch offen. Klick öffnet das Termin-Detail (dort Last-Minute oder
	 * Abnehmen). Ohne planbare Termine erscheint die Karte gar nicht.
	 */
	let { onoeffnen }: { onoeffnen: (t: KalenderTermin) => void } = $props();
	const uid = $props.id();
	const termine = $derived(naechsteTermine(4).slice(0, 4));
	const offen = $derived(termine.filter((t) => !t.programm).length);
</script>

{#if termine.length}
	<section class="plan" aria-labelledby="{uid}-titel">
		<div class="kopf">
			<h2 id="{uid}-titel">Nächste Gruppenstunden</h2>
			<span class={['stand', { ok: offen === 0 }]}>
				{offen === 0 ? 'Alles geplant' : `${offen} offen`}
			</span>
		</div>
		<ul>
			{#each termine as t (t.id)}
				{@const p = programmVon(t)}
				<li>
					<button type="button" class={['zeile', { geplant: !!p }]} onclick={() => onoeffnen(t)}>
						<span class="symbol" aria-hidden="true">
							<Icon name={p ? 'circle-check' : 'circle-alert'} groesse={20} />
						</span>
						<span class="text">
							<span class="wann">{formatTag(t.start)} · {formatUhrzeit(t.start)}</span>
							<strong>{p ? (p.titel ?? 'Idee nicht mehr da') : 'Noch offen'}</strong>
						</span>
						<span class="unsichtbar">{p ? 'geplant' : 'noch ohne Programm'}, {t.titel}</span>
						<Icon name="chevron-right" groesse={18} />
					</button>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0 0 var(--abstand-2);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.stand {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--hinweis-text);
	}
	.stand.ok {
		color: var(--erfolg);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.zeile {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-left: 4px solid var(--hinweis);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.zeile:hover {
		background: var(--flaeche-zart);
	}
	.zeile:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.zeile.geplant {
		border-left-color: var(--erfolg);
	}
	.symbol {
		display: grid;
		color: var(--hinweis-text);
	}
	.geplant .symbol {
		color: var(--erfolg);
	}
	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.wann {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	strong {
		overflow-wrap: anywhere;
	}
	.zeile > :global(svg) {
		color: var(--akzent);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
