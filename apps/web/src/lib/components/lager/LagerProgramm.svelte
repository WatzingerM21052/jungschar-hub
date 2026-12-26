<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import { onMount, tick } from 'svelte';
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
	import LagerAnlegen from '#lib/components/lager/LagerAnlegen.svelte';
	import LagerDruck from '#lib/components/lager/LagerDruck.svelte';
	import LagerMaterial from '#lib/components/lager/LagerMaterial.svelte';
	import LagerRaster from '#lib/components/lager/LagerRaster.svelte';
	import OrgaKarte from '#lib/components/lager/orga/OrgaKarte.svelte';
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
	import { lagerTeamLaden } from '#lib/echt/lager.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';

	/*
	 * Lagerprogramm (Block E1, 19.12.2026): Tage × Programmblöcke nach einem
	 * frei gestalteten Tagesablauf für ein Lager, nur für die Jungschar-Leitung. Familien sehen das
	 * Programm nicht (wie beim Wochenplan: Überraschungen bleiben geheim).
	 */
	let { aktion }: { aktion: AktionDetail } = $props();
	const uid = $props.id();

	const aktionsId = $derived(aktion.id);
	const sehen = $derived(darfLagerSehen());
	const planen = $derived(darfLagerPlanen());
	const plan = $derived(demo.lagerplaene[aktion.id]);
	const sammlung = $derived(lagerSammlung());
	const hinweise = $derived(plan ? lagerPruefen(plan, lagerRahmen(aktion.id), sammlung) : []);
	const material = $derived(plan ? lagerMaterial(plan, sammlung) : []);
	const stand = $derived(plan ? planStand(plan) : { belegt: 0, alle: 0 });
	// Im Überblick heißt der Knopf-Slot `aktion`; darum hier eigene Namen.
	const zeitraum = $derived(zeitraumText(aktion));
	const orgaLink = $derived(
		demo.lagerorga[aktion.id] ? resolve('/aktionen/[id]/organisation', { id: aktion.id }) : null
	);

	onMount(() => {
		if (!geraet.echt) return;
		void lagerTeamLaden();
	});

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

<SeitenKopf ueber={zeitraumText(aktion)} titel="Lagerprogramm" untertitel={aktion.titel}>
	{#snippet aktionen()}
		{#if sehen && plan}
			<MehrMenue
				bezeichnung="Drucken"
				text="Drucken"
				icon="printer"
				symbolSchmal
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
	<Leer titel="Noch kein Lagerprogramm" text="Für dieses Lager gibt es noch keinen Plan.">
		{#snippet aktion()}{#if planen}<LagerAnlegen aktionId={aktionsId} />{/if}{/snippet}
	</Leer>
{:else}
	<div class="ueberblick">
		<OrgaKarte titel="Überblick" icon="calendar-check">
			{#snippet aktion()}
				{#if orgaLink}
					<a class="knopf-klein" href={orgaLink}>
						<Icon name="clipboard-list" groesse={16} /> Organisation
					</a>
				{/if}
			{/snippet}
			<div class="kennzahlen">
				<div class="kennzahl">
					<svg class="ring" viewBox="0 0 36 36" aria-hidden="true">
						<circle cx="18" cy="18" r="15.5" class="ring-grund" />
						<circle
							cx="18"
							cy="18"
							r="15.5"
							class={['ring-wert', { fertig: stand.belegt === stand.alle }]}
							pathLength="100"
							stroke-dasharray="{stand.alle ? (stand.belegt / stand.alle) * 100 : 0} 100"
						/>
					</svg>
					<span>
						<span class="k-titel">Geplant</span>
						<b class="k-wert">{stand.belegt} von {stand.alle}</b>
						<span class="k-leise">Blöcken</span>
					</span>
				</div>
				<div class={['kennzahl', { warn: hinweise.length > 0 }]}>
					<span class="k-symbol" aria-hidden="true"
						><Icon name={hinweise.length ? 'triangle-alert' : 'circle-check'} groesse={20} /></span
					>
					<span>
						<span class="k-titel">Hinweise</span>
						<b class="k-wert">{hinweise.length}</b>
						<span class="k-leise">{hinweise.length ? 'bitte ansehen' : 'alles stimmig'}</span>
					</span>
				</div>
				<div class="kennzahl">
					<span class="k-symbol" aria-hidden="true"><Icon name="backpack" groesse={20} /></span>
					<span>
						<span class="k-titel">Material</span>
						<b class="k-wert">{material.length}</b>
						<span class="k-leise">{material.length === 1 ? 'Ding' : 'Dinge'} fürs Lager</span>
					</span>
				</div>
				<div class="kennzahl">
					<span class="k-symbol" aria-hidden="true"><Icon name="calendar-days" groesse={20} /></span
					>
					<span>
						<span class="k-titel">Lagertage</span>
						<b class="k-wert">{plan.tage.length}</b>
						<span class="k-leise">{zeitraum}</span>
					</span>
				</div>
			</div>
			<div class="regen">
				<div class="regen-innen">
					<Schalter
						id="{uid}-regen"
						label="Regentag"
						beschreibung="Zeigt den Plan B, wo es einen gibt."
						bind:an={regentag}
					/>
				</div>
			</div>
		</OrgaKarte>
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
	.ueberblick {
		margin-bottom: var(--abstand-4);
	}
	.kennzahlen {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: var(--abstand-3);
		margin: var(--abstand-2) 0 var(--abstand-3);
	}
	.kennzahl {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}
	.kennzahl > span:last-child {
		display: grid;
		min-width: 0;
	}
	.k-titel {
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.k-wert {
		font-size: 1.35rem;
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
	}
	.k-leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
		hyphens: auto;
	}
	.k-symbol {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--akzent) 12%, var(--flaeche));
		color: var(--akzent);
	}
	.kennzahl.warn .k-symbol {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.kennzahl.warn .k-wert {
		color: var(--warnung-dunkel);
	}
	.ring {
		flex: none;
		width: 44px;
		height: 44px;
		transform: rotate(-90deg);
	}
	.ring circle {
		fill: none;
		stroke-width: 4;
	}
	.ring-grund {
		stroke: color-mix(in srgb, var(--text) 10%, transparent);
	}
	.ring-wert {
		stroke: var(--akzent);
		stroke-linecap: round;
		transition: stroke-dasharray 0.4s ease;
	}
	.ring-wert.fertig {
		stroke: var(--erfolg);
	}
	.regen-innen {
		max-width: 420px;
	}
	.regen {
		margin-bottom: var(--abstand-1);
		padding-top: var(--abstand-2);
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
	}
	.nur-lesen {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		margin: 0 0 var(--abstand-3);
		font-size: var(--text-mittel);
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
		font-size: var(--text-mittel);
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
</style>
