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
		type Lagerorga
	} from '#lib/demo/lagerorga.ts';
	import { resolve } from '$app/paths';
	import RezeptBearbeiten from '#lib/components/rezepte/RezeptBearbeiten.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import {
		essenSetzen,
		kinderZahl,
		kuecheZahlen,
		leitungSetzen
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import type { Lagerplan } from '#lib/demo/lagerplan.ts';
	import { formatDatumLang } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import OrgaKarte from './OrgaKarte.svelte';
	import ZahlenFehlen from './ZahlenFehlen.svelte';

	/*
	 * Essensplan (Block E2): die Mahlzeiten kommen aus dem Tagesablauf des
	 * Lagerprogramms. Je Mahlzeit ein Gericht und bei Bedarf eine Alternative
	 * (vegetarisch, ohne Allergen). Die Küche sieht nur Zahlen, keine Namen.
	 * Seit E2b kommen die Gerichte aus der Rezeptsammlung (`demo.rezepte`).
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
	const personen = $derived(kinder === null ? null : kinder + orga.leitung);
	const liste = $derived(plan ? mahlzeiten(plan) : []);
	const hinweise = $derived(plan && kueche ? essensHinweise(orga, demo.rezepte, plan, kueche) : []);
	const jeGericht = $derived(essensHinweiseJeGericht(demo.rezepte, hinweise));
	const verwaist = $derived(plan ? verwaistesEssen(orga, plan) : []);
	const tage = $derived(
		(plan?.tage ?? []).map((t, i) => ({ t, i, essen: liste.filter((m) => m.tag === i) }))
	);
	const geplant = $derived(liste.filter((m) => !!orga.essen[m.schluessel]?.gericht).length);
	const allergieChips = $derived(
		Object.entries(kueche?.allergene ?? {})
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
	// Archivierte Rezepte nur, wenn sie hier schon gewählt sind (geplant bleibt geplant).
	const gerichtOptionen = $derived([
		{ wert: '', text: 'Noch offen' },
		...demo.rezepte
			.filter((r) => !r.archiviert || r.id === wahl.gericht || r.id === wahl.alternative)
			.sort((a, b) => a.name.localeCompare(b.name, 'de'))
			.map((g) => ({
				wert: g.id,
				text: `${g.name}${g.vegan ? ' (vegan)' : g.vegetarisch ? ' (vegetarisch)' : ''}`
			}))
	]);
	const wahlHaupt = $derived(gerichtVon(demo.rezepte, wahl.gericht));
	const wahlBedarf = $derived(
		wahlHaupt && kueche && personen !== null ? alternativBedarf(wahlHaupt, kueche, personen) : 0
	);

	// Neues Rezept direkt von hier; danach gleich in der Wahl, wenn der Dialog offen ist.
	let neuOffen = $state(false);
	const aktiv = $derived(demo.rezepte.filter((r) => !r.archiviert).length);
</script>

<OrgaKarte titel="Wer isst mit" icon="users">
	<div class="personen">
		{#if personen === null}
			<ZahlenFehlen
				{aktionId}
				was="Darum gibt es hier keine Portionen und keine Warnung vor Allergien. Bis dahin gelten die Notfallkarten der Kinder."
			/>
		{:else}
			<p class="summe"><b>{personen}</b> Portionen je Mahlzeit</p>
			<p class="leise">{kinder} Kinder aus den Anmeldungen (ohne Warteliste) und die Leitung:</p>
		{/if}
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
		{#if kueche}<div class="kueche" aria-label="Küche: nur Zahlen, keine Namen">
				<span class="chip akzent">{kueche.vegetarisch} vegetarisch</span>
				<span class="chip akzent">{kueche.vegan} vegan</span>
				{#each allergieChips as c (c)}<span class="chip">{c}</span>{/each}
				{#if kueche.ohneAngabe}<span class="chip">{kueche.ohneAngabe} ohne Angaben, nachfragen</span
					>{:else if kinder && allergieChips.length === 0}<span class="chip gut"
						>keine Allergie angekreuzt</span
					>{/if}
				{#if kueche.offen}<span class="chip">{kueche.offen} ohne Angabe zur Ernährung</span>{/if}
				{#if kueche.hinweise}<span class="chip"
						>{kueche.hinweise} mit Hinweis auf der Notfallkarte, nachfragen</span
					>{/if}
			</div>{/if}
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
				{@const g = gerichtVon(demo.rezepte, e?.gericht)}
				{@const alt = gerichtVon(demo.rezepte, e?.alternative)}
				{@const warnt = hinweise.some((h) => h.schluessel === m.schluessel)}
				<li class="mahlzeit">
					<button
						type="button"
						class={['mahl-knopf', { leer: !g, warnt }]}
						disabled={!darf}
						aria-label="{m.zeit} {m.text}: {g ? g.name : 'Noch offen'}{alt
							? `, Alternative: ${alt.name}`
							: ''}{warnt ? ', Hinweis' : ''}, {i + 1}. Tag"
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
									>{#if darf}<Icon name="plus" groesse={16} />{/if} Noch offen</span
								>
							{/if}
						</span>
						{#if warnt}<span class="chip warn"
								><Icon name="triangle-alert" groesse={14} /> Hinweis</span
							>{/if}
					</button>
					{#if g}
						<a
							class="icon-knopf rezept-link"
							href={resolve('/leitung/rezepte/[id]', { id: g.id })}
							aria-label="Rezept öffnen: {g.name}"
							title="Rezept öffnen"><Icon name="chef-hat" groesse={18} /></a
						>
					{/if}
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
				{@const g = gerichtVon(demo.rezepte, orga.essen[k].gericht)}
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
	titel="Rezepte"
	icon="chef-hat"
	info="Die Gerichte kommen aus der Rezeptsammlung, die für alle Lager und Feste gilt."
>
	{#snippet aktion()}
		{#if darf}
			<button type="button" class="knopf-klein" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={16} /> Neues Rezept</button
			>
		{/if}
	{/snippet}
	<p class="rezepte-link">
		<span><b>{aktiv}</b> {aktiv === 1 ? 'Rezept' : 'Rezepte'} in der Sammlung</span>
		<a class="knopf-klein" href={resolve('/leitung/rezepte')}
			><Icon name="notebook-pen" groesse={16} /> Rezepte verwalten</a
		>
	</p>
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

	<RezeptBearbeiten bind:offen={neuOffen} rezept={null} />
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
		font-size: var(--text-mittel);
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
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.tag .datum {
		color: var(--akzent);
	}
	.mahlzeit {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.mahl-knopf {
		flex: 1;
		min-width: 0;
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
		transition: background-color 0.18s ease;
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
		overflow-wrap: break-word;
		hyphens: auto;
	}
	/* Am Handy steht der Hinweis unter dem Gericht, damit der Name Platz hat. */
	@media (max-width: 639px) {
		.mahl-knopf {
			grid-template-columns: 44px minmax(0, 1fr);
			row-gap: 4px;
			column-gap: var(--abstand-2);
		}
		.mahl-knopf .chip.warn {
			grid-column: 2;
			justify-self: start;
		}
	}
	.mahl-name {
		font-size: var(--text-etikett);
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
	.rezepte-link {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		margin: 0;
	}
	.rezepte-link a {
		text-decoration: none;
	}
	.verwaist {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 52px;
		padding: 4px 4px 4px 10px;
	}
	.verwaist > span:first-child {
		flex: 1;
		min-width: 0;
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
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.etikett {
		font-size: var(--text-mittel);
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
