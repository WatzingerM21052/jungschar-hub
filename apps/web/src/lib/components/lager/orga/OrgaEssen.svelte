<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import {
		allergenText,
		alternativBedarf,
		essensHinweise,
		essensHinweiseJeGericht,
		gerichtVon,
		mahlzeiten,
		verwaistesEssen,
		type Gericht,
		type Lagerorga
	} from '#lib/demo/lagerorga.ts';
	import {
		essenSetzen,
		gerichtLoeschen,
		gerichtVerwendet,
		kinderZahl,
		kuecheZahlen,
		leitungSetzen
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import type { Lagerplan } from '#lib/demo/lagerplan.ts';
	import { formatDatumLang } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import GerichtBearbeiten from './GerichtBearbeiten.svelte';
	import OrgaKarte from './OrgaKarte.svelte';

	/*
	 * Essensplan (Block E2): die Mahlzeiten kommen aus dem Tagesablauf des
	 * Lagerprogramms. Je Mahlzeit ein Gericht und bei Bedarf eine Alternative
	 * (vegetarisch, ohne Allergen). Die Küche sieht nur Zahlen, keine Namen.
	 */
	let {
		aktionId,
		orga,
		plan,
		darf
	}: { aktionId: string; orga: Lagerorga; plan: Lagerplan | null; darf: boolean } = $props();
	const uid = $props.id();

	const kueche = $derived(kuecheZahlen(aktionId));
	const kinder = $derived(kinderZahl(aktionId));
	const personen = $derived(kinder + orga.leitung);
	const liste = $derived(plan ? mahlzeiten(plan) : []);
	const hinweise = $derived(plan ? essensHinweise(orga, plan, kueche) : []);
	const jeGericht = $derived(essensHinweiseJeGericht(orga, hinweise));
	const verwaist = $derived(plan ? verwaistesEssen(orga, plan) : []);
	const tage = $derived(
		(plan?.tage ?? []).map((t, i) => ({ t, i, essen: liste.filter((m) => m.tag === i) }))
	);
	const geplant = $derived(liste.filter((m) => !!orga.essen[m.schluessel]?.gericht).length);
	const allergieChips = $derived(
		Object.entries(kueche.allergene)
			.filter(([, n]) => (n ?? 0) > 0)
			.map(([a, n]) => `${allergenText(a as never)} ${n}`)
	);

	// Mahlzeit wählen
	let wahlOffen = $state(false);
	let wahl = $state({ schluessel: '', titel: '', gericht: '', alternative: '' });
	function waehlen(schluessel: string, titel: string) {
		if (!darf) return;
		const e = orga.essen[schluessel];
		wahl = { schluessel, titel, gericht: e?.gericht ?? '', alternative: e?.alternative ?? '' };
		wahlOffen = true;
	}
	function wahlSpeichern() {
		const u = essenSetzen(aktionId, wahl.schluessel, {
			gericht: wahl.gericht || undefined,
			alternative: wahl.alternative || undefined
		});
		if (u) melden(wahl.gericht ? 'Essen geplant.' : 'Mahlzeit wieder offen.', { rueckgaengig: u });
	}
	const gerichtOptionen = $derived([
		{ wert: '', text: 'Noch offen' },
		...[...orga.gerichte]
			.sort((a, b) => a.name.localeCompare(b.name, 'de'))
			.map((g) => ({
				wert: g.id,
				text: `${g.name}${g.vegan ? ' (vegan)' : g.vegetarisch ? ' (vegetarisch)' : ''}`
			}))
	]);
	const wahlHaupt = $derived(gerichtVon(orga, wahl.gericht));
	const wahlBedarf = $derived(wahlHaupt ? alternativBedarf(wahlHaupt, kueche, personen) : 0);

	// Gerichte
	let bearbeitenOffen = $state(false);
	let bearbeiten = $state<Gericht | null>(null);
	function neuesGericht() {
		bearbeiten = null;
		bearbeitenOffen = true;
	}
	let loeschenOffen = $state(false);
	let loeschen = $state<Gericht | null>(null);
	function loeschenFragen(g: Gericht) {
		loeschen = g;
		loeschenOffen = true;
	}
	function loeschenJa() {
		if (!loeschen) return;
		const u = gerichtLoeschen(aktionId, loeschen.id);
		if (u) melden(`„${loeschen.name}“ gelöscht.`, { rueckgaengig: u });
	}
	const sortiert = $derived([...orga.gerichte].sort((a, b) => a.name.localeCompare(b.name, 'de')));

	const vegText = (g: Gericht) => (g.vegan ? 'vegan' : g.vegetarisch ? 'vegetarisch' : '');
</script>

<OrgaKarte titel="Wer isst mit" icon="users">
	<div class="personen">
		<p class="summe"><b>{personen}</b> Portionen je Mahlzeit</p>
		<p class="leise">{kinder} Kinder aus den Anmeldungen (ohne Warteliste) und die Leitung:</p>
		<div class="leitung">
			<label for="{uid}-leitung">Leitung</label>
			<Stepper
				id="{uid}-leitung"
				bezeichnung="Leitung, die mitisst"
				min={0}
				max={99}
				bind:wert={
					() => orga.leitung,
					(v) => {
						// Leicht zu ändern, darum ohne Meldung (wie ein Zähler).
						if (darf) leitungSetzen(aktionId, v ?? 0);
					}
				}
			/>
		</div>
		<div class="kueche" aria-label="Küche: nur Zahlen, keine Namen">
			<span class="chip akzent">{kueche.vegetarisch} vegetarisch</span>
			<span class="chip akzent">{kueche.vegan} vegan</span>
			{#each allergieChips as c (c)}<span class="chip warn">{c}</span>{/each}
			{#if allergieChips.length === 0}<span class="chip gut">keine Allergien gemeldet</span>{/if}
		</div>
	</div>
</OrgaKarte>

<OrgaKarte
	titel="Essensplan"
	icon="utensils"
	info={plan
		? `${geplant} von ${liste.length} Mahlzeiten geplant, aus dem Tagesablauf des Lagerprogramms.`
		: 'Zuerst im Lagerprogramm den Tagesablauf anlegen: Daraus kommen die Mahlzeiten.'}
>
	{#if hinweise.length}
		<details class="essen-hinweise">
			<summary>
				<Icon name="triangle-alert" groesse={18} />
				{jeGericht.length}
				{jeGericht.length === 1 ? 'Gericht braucht' : 'Gerichte brauchen'} eine Alternative
				<Icon name="chevron-down" groesse={16} />
			</summary>
			<ul class="hinweise" aria-label="Hinweise zum Essen">
				{#each jeGericht as h, i (i)}
					<li>
						<Icon name="triangle-alert" groesse={16} />
						<span><b>{h.name}</b>{h.mal > 1 ? ` (${h.mal}-mal)` : ''}: {h.bedarf.join(', ')}</span>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
	{#each tage as { t, i, essen } (t.datum)}
		<h3 class="tag">
			<span class="datum">{formatDatumLang(new Date(`${t.datum}T12:00`))}</span>
			{#if t.titel}<span class="leise">· {t.titel}</span>{/if}
		</h3>
		{#if essen.length === 0}
			<p class="leise">An diesem Tag steht keine Mahlzeit im Tagesablauf.</p>
		{/if}
		<ul class="liste">
			{#each essen as m (m.schluessel)}
				{@const e = orga.essen[m.schluessel]}
				{@const g = gerichtVon(orga, e?.gericht)}
				{@const alt = gerichtVon(orga, e?.alternative)}
				{@const warnt = hinweise.some((h) => h.schluessel === m.schluessel)}
				<li class="mahlzeit">
					<button
						type="button"
						class={['mahl-knopf', { leer: !g, warnt }]}
						disabled={!darf}
						aria-label="{i + 1}. Tag, {m.text}: {g ? g.name : 'noch offen'}{alt
							? `, Alternative ${alt.name}`
							: ''}"
						onclick={() =>
							waehlen(m.schluessel, `${formatDatumLang(new Date(`${t.datum}T12:00`))} · ${m.text}`)}
					>
						<span class="uhr">{m.zeit}</span>
						<span class="was">
							<span class="mahl-name">{m.text}</span>
							{#if g}
								<b>{g.name}</b>
								{#if alt}<span class="leise">Alternative: {alt.name}</span>{/if}
							{:else}
								<span class="offen"
									>{#if darf}<Icon name="plus" groesse={15} />{/if} Noch offen</span
								>
							{/if}
						</span>
						{#if warnt}<span class="chip warn"
								><Icon name="triangle-alert" groesse={13} /> Hinweis</span
							>{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/each}
	{#if verwaist.length}
		<h3 class="gruppenkopf warn">
			Nicht mehr im Tagesablauf <span class="zahl">{verwaist.length}</span>
		</h3>
		<ul class="liste">
			{#each verwaist as k (k)}
				{@const g = gerichtVon(orga, orga.essen[k].gericht)}
				<li class="verwaist">
					<span>{g?.name} <span class="leise">({k.split('|')[0]})</span></span>
					{#if darf}
						<button
							type="button"
							class="icon-knopf"
							aria-label="Aus dem Plan nehmen: {g?.name}"
							onclick={() => {
								const u = essenSetzen(aktionId, k, {});
								if (u) melden('Aus dem Essensplan genommen.', { rueckgaengig: u });
							}}><Icon name="x" groesse={16} /></button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</OrgaKarte>

<OrgaKarte
	titel="Gerichte"
	icon="chef-hat"
	info="Zutaten je Kinderportion; die Einkaufsliste rechnet hoch."
>
	{#snippet aktion()}
		{#if darf}
			<button type="button" class="knopf-klein" onclick={neuesGericht}
				><Icon name="plus" groesse={16} /> Neues Gericht</button
			>
		{/if}
	{/snippet}
	<ul class="liste">
		{#each sortiert as g (g.id)}
			{@const n = gerichtVerwendet(aktionId, g.id)}
			<li class="gericht">
				<span class="g-name">
					<b>{g.name}</b>
					<span class="marken">
						{#if vegText(g)}<span class="chip gut">{vegText(g)}</span>{/if}
						{#if g.allergene.length}<span class="chip" title="Allergene"
								>{g.allergene.join(' ')}</span
							>{/if}
						<span class="chip">{n}-mal geplant</span>
						<span class="leise">{g.zutaten.length} Zutaten</span>
					</span>
				</span>
				{#if darf}
					<button
						type="button"
						class="icon-knopf"
						aria-label="Bearbeiten: {g.name}"
						onclick={() => {
							bearbeiten = g;
							bearbeitenOffen = true;
						}}><Icon name="pencil" groesse={16} /></button
					>
					<button
						type="button"
						class="icon-knopf"
						aria-label="Löschen: {g.name}"
						onclick={() => loeschenFragen(g)}><Icon name="trash" groesse={16} /></button
					>
				{/if}
			</li>
		{/each}
	</ul>
</OrgaKarte>

{#if darf}
	<Bestaetigung
		bind:offen={wahlOffen}
		groesse="mittel"
		icon="utensils"
		titel={wahl.titel}
		bestaetigenText="Speichern"
		rueckmeldung="speichern"
		onbestaetigen={wahlSpeichern}
	>
		<div class="wahl">
			<div class="feld">
				<span class="etikett" id="{uid}-haupt">Gericht</span>
				<Klappwahl
					art="feld"
					aria-label="Gericht"
					wert={wahl.gericht}
					optionen={gerichtOptionen}
					onwahl={(w) => {
						wahl.gericht = w;
						if (!w || w === wahl.alternative) wahl.alternative = '';
					}}
				/>
			</div>
			{#if wahl.gericht}
				<div class="feld">
					<span class="etikett">Alternative</span>
					<Klappwahl
						art="feld"
						aria-label="Alternative"
						wert={wahl.alternative}
						optionen={[
							{ wert: '', text: 'Keine' },
							...gerichtOptionen.filter((o) => o.wert && o.wert !== wahl.gericht)
						]}
						onwahl={(w) => (wahl.alternative = w)}
					/>
					<p class="leise">
						{wahlBedarf
							? `Gebraucht für ${wahlBedarf} ${wahlBedarf === 1 ? 'Portion' : 'Portionen'} (vegetarisch, vegan oder Allergie laut Küchenübersicht).`
							: 'Laut Küchenübersicht braucht niemand eine Alternative.'}
					</p>
				</div>
			{/if}
		</div>
	</Bestaetigung>

	<GerichtBearbeiten bind:offen={bearbeitenOffen} {aktionId} gericht={bearbeiten} />

	<Bestaetigung
		bind:offen={loeschenOffen}
		titel="Gericht löschen?"
		gefaehrlich
		bestaetigenText="Löschen"
		onbestaetigen={loeschenJa}
	>
		{#if loeschen}
			{@const n = gerichtVerwendet(aktionId, loeschen.id)}
			<p>
				„{loeschen.name}“ verschwindet aus der Sammlung.{n
					? ` Es ist ${n}-mal geplant; diese Mahlzeiten sind danach wieder offen.`
					: ''}
			</p>
		{/if}
	</Bestaetigung>
{/if}

<style>
	.personen {
		display: grid;
		gap: 6px;
	}
	.summe {
		margin: 0;
		font-size: 18px;
	}
	.summe b {
		font-size: 26px;
		color: var(--akzent);
	}
	.personen .leise {
		margin: 0;
	}
	.leitung {
		display: flex;
		align-items: center;
		gap: 12px;
		font-weight: 700;
		font-size: 14px;
	}
	.kueche {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 4px;
	}
	.tag {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: var(--abstand-3) 0 2px;
		font-size: 14px;
		font-weight: 700;
	}
	.tag .datum {
		color: var(--akzent);
	}
	.mahl-knopf {
		width: 100%;
		display: grid;
		grid-template-columns: 52px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		padding: 8px 10px;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text);
		text-align: left;
		font: inherit;
		cursor: pointer;
	}
	.mahl-knopf:not(:disabled):hover {
		background: color-mix(in srgb, var(--akzent) 7%, transparent);
	}
	.mahl-knopf:disabled {
		cursor: default;
	}
	.uhr {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--text-leise);
	}
	.was {
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.mahl-name {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.offen {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--text-leise);
	}
	.verwaist,
	.gericht {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 52px;
		padding: 4px 4px 4px 10px;
	}
	.verwaist > span:first-child,
	.g-name {
		flex: 1;
		min-width: 0;
	}
	.g-name {
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
	}
	.wahl {
		display: grid;
		gap: var(--abstand-3);
	}
	.feld {
		display: grid;
		gap: 6px;
	}
	.feld .leise {
		margin: 0;
		font-size: 13px;
		color: var(--text-leise);
	}
	.etikett {
		font-size: 14px;
		font-weight: 700;
	}
	.essen-hinweise {
		margin-bottom: var(--abstand-3);
		border: 1.5px solid var(--warnung-rand);
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
	}
	.essen-hinweise summary {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		color: var(--warnung-dunkel);
		font-weight: 700;
		cursor: pointer;
		list-style: none;
	}
	.essen-hinweise summary::-webkit-details-marker {
		display: none;
	}
	.essen-hinweise[open] summary :global(svg:last-child) {
		rotate: 180deg;
	}
	.essen-hinweise :global(.hinweise) {
		margin: 0;
		border: 0;
		border-top: 1px solid var(--warnung-rand);
		border-radius: 0 0 var(--radius-mittel) var(--radius-mittel);
	}
</style>
