<script lang="ts">
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import AblaufBearbeiten from '#lib/components/lager/AblaufBearbeiten.svelte';
	import DruckStil from '#lib/components/DruckStil.svelte';
	import BlockBearbeiten from '#lib/components/lager/BlockBearbeiten.svelte';
	import LagerDruck from '#lib/components/lager/LagerDruck.svelte';
	import LagerMaterial from '#lib/components/lager/LagerMaterial.svelte';
	import LagerRaster from '#lib/components/lager/LagerRaster.svelte';
	import {
		HINWEIS_ICON,
		herkunft,
		lagerMaterial,
		lagerPruefen,
		planStand,
		type BlockId
	} from '#lib/demo/lagerplan.ts';
	import {
		darfLagerPlanen,
		darfLagerSehen,
		lagerRahmen,
		lagerSammlung
	} from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Lagerprogramm (Block E1, 19.12.2026): Tage × Programmblöcke nach einem
	 * frei gestalteten Tagesablauf für ein Lager, nur für die Jungschar-Leitung. Familien sehen das
	 * Programm nicht (wie beim Wochenplan: Überraschungen bleiben geheim).
	 */
	let { data }: PageProps = $props();
	const aktion = $derived(data.aktion);
	const uid = $props.id();

	const sehen = $derived(darfLagerSehen());
	const planen = $derived(darfLagerPlanen());
	const plan = $derived(demo.lagerplaene[aktion.id]);
	const sammlung = $derived(lagerSammlung());
	const hinweise = $derived(plan ? lagerPruefen(plan, lagerRahmen(aktion.id), sammlung) : []);
	const material = $derived(plan ? lagerMaterial(plan, sammlung) : []);
	const stand = $derived(plan ? planStand(plan) : { belegt: 0, alle: 0 });

	let regentag = $state(false);
	let tag = $state(0);
	let blockOffen = $state(false);
	let gewaehlt = $state<{ tag: number; block: BlockId }>({ tag: 0, block: 'vormittag' });
	let zeitenOffen = $state(false);
	let zeitenTag = $state(0);

	function blockOeffnen(t: number, b: BlockId) {
		if (!planen) return;
		gewaehlt = { tag: t, block: b };
		tag = t;
		blockOffen = true;
	}
	function tagOeffnen(t: number) {
		zeitenTag = t;
		zeitenOffen = true;
	}

	let druck = $state<'woche' | 'tage' | 'material'>('woche');
	async function druckStarten(was: typeof druck) {
		druck = was;
		await tick();
		window.print();
	}
</script>

<svelte:head><title>Lagerprogramm · {aktion.titel} · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve('/aktionen/[id]', { id: aktion.id })}
	text={aktion.titel}
	bezeichnung="Zurück zu {aktion.titel}"
/>

<SeitenKopf ueber={aktion.zeitraum} titel="Lagerprogramm" untertitel={aktion.titel}>
	{#snippet aktionen()}
		{#if sehen && plan}
			<MehrMenue
				bezeichnung="Drucken"
				text="Drucken"
				icon="printer"
				eintraege={[
					{ text: 'Wochenübersicht (A4 quer)', aktion: () => druckStarten('woche') },
					{ text: 'Tagespläne fürs Team', aktion: () => druckStarten('tage') },
					{ text: 'Materialliste', aktion: () => druckStarten('material') }
				]}
			/>
		{/if}
	{/snippet}
</SeitenKopf>

{#if !sehen}
	<Leer
		titel="Nur für die Leitung"
		text="Das Lagerprogramm plant die Jungschar-Leitung. Was die Kinder erwartet, steht auf der Seite der Aktion."
	/>
{:else if !plan}
	<Leer titel="Noch kein Lagerprogramm" text="Für dieses Lager gibt es noch keinen Plan." />
{:else}
	<div class="kopfzeile">
		<p class={['stand', { fertig: stand.belegt === stand.alle && hinweise.length === 0 }]}>
			<Icon name={stand.belegt === stand.alle ? 'circle-check' : 'circle-alert'} groesse={18} />
			{stand.belegt} von {stand.alle} Blöcken geplant
		</p>
		<div class="regen">
			<Schalter
				id="{uid}-regen"
				label="Regentag"
				beschreibung="Zeigt den Plan B, wo es einen gibt."
				bind:an={regentag}
			/>
		</div>
		{#if demo.lagerorga[aktion.id]}
			<a class="querverweis" href={resolve('/aktionen/[id]/organisation', { id: aktion.id })}>
				<Icon name="clipboard-list" groesse={16} /> Organisation
			</a>
		{/if}
	</div>

	{#if !planen}
		<p class="nur-lesen">
			<Icon name="lock" groesse={16} /> Dir fehlt das Recht „planen“: Du siehst das Programm, ändern kann
			es die übrige Leitung.
		</p>
	{/if}

	{#if hinweise.length}
		<details class="hinweise">
			<summary>
				<Icon name="triangle-alert" groesse={18} />
				{hinweise.length}
				{hinweise.length === 1 ? 'Hinweis' : 'Hinweise'} zum Plan
				<Icon name="chevron-down" groesse={16} />
			</summary>
			<ul>
				{#each hinweise as h, i (i)}
					{@const t = plan.tage[h.tag]}
					<li>
						<button type="button" disabled={!planen} onclick={() => blockOeffnen(h.tag, h.block)}>
							<Icon name={HINWEIS_ICON[h.art]} groesse={16} />
							<span>
								<b>{herkunft(plan, t, h.block, h.planB)}</b>
								{h.text}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		</details>
	{/if}

	<LagerRaster
		{plan}
		{sammlung}
		{hinweise}
		{regentag}
		bind:tag
		bearbeitbar={planen}
		onblock={blockOeffnen}
		ontag={tagOeffnen}
	/>

	<section class="material-abschnitt" aria-labelledby="{uid}-material">
		<h2 id="{uid}-material">Material fürs ganze Lager</h2>
		<LagerMaterial liste={material} tage={plan.tage} />
	</section>

	{#if planen}
		<BlockBearbeiten
			bind:offen={blockOffen}
			aktionId={aktion.id}
			tag={gewaehlt.tag}
			block={gewaehlt.block}
		/>
		<AblaufBearbeiten bind:offen={zeitenOffen} aktionId={aktion.id} tag={zeitenTag} />
	{/if}

	<!-- Immer da (am Bildschirm unsichtbar), wie bei den Spielgeschichten: nur `was` wechselt. -->
	<DruckStil />
	<LagerDruck was={druck} titel={aktion.titel} {plan} {sammlung} {material} {hinweise} />
{/if}

<style>
	.kopfzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-3);
	}
	.stand {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-weight: 700;
		color: var(--warnung-dunkel);
	}
	.stand.fertig {
		color: var(--erfolg);
	}
	.regen {
		min-width: 0;
		flex: 0 1 320px;
	}
	.nur-lesen {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		margin: 0 0 var(--abstand-3);
		font-size: 14px;
		color: var(--text-leise);
	}
	.hinweise {
		margin-bottom: var(--abstand-4);
		border: 1.5px solid var(--warnung-rand);
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
	}
	.hinweise summary {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
		padding: 0 var(--abstand-3);
		font-weight: 700;
		color: var(--warnung-dunkel);
		cursor: pointer;
		list-style: none;
	}
	.hinweise summary::-webkit-details-marker {
		display: none;
	}
	.hinweise summary :global(svg:last-child) {
		margin-left: auto;
		transition: transform 0.15s;
	}
	.hinweise[open] summary :global(svg:last-child) {
		transform: rotate(180deg);
	}
	.hinweise ul {
		list-style: none;
		margin: 0;
		padding: 0 var(--abstand-2) var(--abstand-2);
		display: grid;
		gap: 2px;
	}
	.hinweise button {
		width: 100%;
		display: flex;
		align-items: flex-start;
		gap: 8px;
		min-height: 44px;
		padding: 8px;
		border: 0;
		border-radius: 8px;
		background: none;
		color: var(--text);
		text-align: left;
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
	.hinweise button:not(:disabled):hover {
		background: color-mix(in srgb, var(--flaeche) 70%, transparent);
	}
	.hinweise button:disabled {
		cursor: default;
	}
	.hinweise button :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--warnung-dunkel);
	}
	.hinweise b {
		display: block;
	}
	.material-abschnitt {
		margin-top: var(--abstand-5);
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross, 16px);
		background: var(--flaeche);
	}
	h2 {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.querverweis {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font-size: 14px;
		font-weight: 700;
		text-decoration: none;
	}
	.querverweis:hover {
		border-color: var(--akzent);
	}
</style>
