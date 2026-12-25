<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		centAus,
		euro,
		kassaBenutzt,
		kassaJeKategorie,
		kategorieId,
		kassaKategorienFehler,
		kassaName,
		kassaStand,
		kassaWaehlbar,
		type Buchung,
		type KassaArt,
		type Lagerorga
	} from '#lib/demo/lagerorga.ts';
	import {
		budgetSetzen,
		buchen,
		kassaKategorienSetzen,
		kinderZahl,
		stornieren
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import KategorienDialog, { type KategorieEintrag } from './KategorienDialog.svelte';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { formatTag } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import OrgaKarte from './OrgaKarte.svelte';

	/*
	 * Lagerkassa (Block E2): Kassabuch mit fortlaufender Belegnummer, Beträge
	 * in Cent. Nichts wird gelöscht: ein Fehler wird storniert (Gegenbuchung),
	 * damit die Kassaprüfung alles nachvollziehen kann. Beiträge der Familien
	 * nur als Sammelbuchung, nie je Kind.
	 */
	let { aktionId, orga, darf }: { aktionId: string; orga: Lagerorga; darf: boolean } = $props();
	const uid = $props.id();
	const heute = demoStichtag(tagSchluessel(new Date()));

	const stand = $derived(kassaStand(orga.buchungen));
	const je = $derived(kassaJeKategorie(orga.buchungen, orga.kassaKategorien));
	const benutzt = $derived(kassaBenutzt(orga.buchungen));
	const name = (id: string) => kassaName(orga.kassaKategorien, id);
	/** Alle Ausgabe-Kategorien (auch ausgeblendete zählen bei den Ausgaben mit). */
	const ausgabeKats = $derived(orga.kassaKategorien.filter((k) => k.art === 'ausgabe'));
	const budgetKats = $derived(ausgabeKats.filter((k) => !k.aus));
	const einnahmen = $derived(orga.buchungen.reduce((s, b) => s + Math.max(0, b.cent), 0));
	const ausgaben = $derived(ausgabeKats.reduce((s, k) => s + Math.max(0, -(je[k.id] ?? 0)), 0));
	const kinder = $derived(kinderZahl(aktionId));
	const budgetSumme = $derived(budgetKats.reduce((s, k) => s + (orga.budget[k.id] ?? 0), 0));

	// Kassabuch
	let suche = $state('');
	let filter = $state('alle');
	let alle = $state(false);
	const MAX_ZEIGEN = 60;
	const gefiltert = $derived(
		[...orga.buchungen]
			.reverse()
			.filter((b) => filter === 'alle' || b.kategorie === filter)
			.filter(
				(b) =>
					!suche.trim() || `${b.nr} ${b.text}`.toLowerCase().includes(suche.trim().toLowerCase())
			)
	);
	const sichtbar = $derived(alle ? gefiltert : gefiltert.slice(0, MAX_ZEIGEN));
	/** Kassastand nach jedem Beleg (wie auf dem Kontoauszug). */
	const standNach = $derived.by(() => {
		let summe = 0;
		const m: Record<number, number> = {};
		for (const b of orga.buchungen) m[b.nr] = summe += b.cent;
		return m;
	});

	// Neue Buchung
	let buchenOffen = $state(false);
	let art = $state<'aus' | 'ein'>('aus');
	const kassaArt = (a: 'aus' | 'ein'): KassaArt => (a === 'aus' ? 'ausgabe' : 'einnahme');
	/** Vorschlag: die erste Kategorie dieser Art (Einnahme: zuerst echte Einnahme-Kategorien). */
	const vorschlag = (a: 'aus' | 'ein') =>
		(
			orga.kassaKategorien.find((k) => !k.aus && k.art === kassaArt(a)) ??
			kassaWaehlbar(orga.kassaKategorien, kassaArt(a))[0]
		)?.id ?? '';
	let entwurf = $state({ datum: heute, text: '', betrag: '', kategorie: '' });
	let fehler = $state<{ text?: string; betrag?: string; datum?: string }>({});
	function neu() {
		art = 'aus';
		entwurf = { datum: heute, text: '', betrag: '', kategorie: vorschlag('aus') };
		fehler = {};
		buchenOffen = true;
	}
	const kategorien = $derived(
		kassaWaehlbar(orga.kassaKategorien, kassaArt(art)).map((k) => ({ wert: k.id, text: k.name }))
	);
	function pruefen() {
		fehler = {
			text: entwurf.text.trim() ? undefined : 'Wofür war es?',
			betrag: centAus(entwurf.betrag) ? undefined : 'Bitte einen Betrag wie 12,50 eingeben.',
			datum: /^\d{4}-\d{2}-\d{2}$/.test(entwurf.datum) ? undefined : 'Bitte ein Datum wählen.'
		};
		return !fehler.text && !fehler.betrag && !fehler.datum;
	}
	function speichern() {
		const r = buchen(aktionId, {
			datum: entwurf.datum,
			text: entwurf.text,
			cent: centAus(entwurf.betrag) ?? 0,
			einnahme: art === 'ein',
			kategorie: entwurf.kategorie
		});
		if (r) melden(`Beleg ${r.nr} gebucht.`, { rueckgaengig: r.umkehr });
	}

	// Kategorien (20.12.): je Lager selbst einstellen
	let kategorienOffen = $state(false);
	const ARTEN = [
		{ id: 'ausgabe', text: 'Ausgabe', icon: 'minus' as const, dazu: 'Für Ausgaben' },
		{ id: 'einnahme', text: 'Einnahme', icon: 'plus' as const, dazu: 'Für Einnahmen' }
	];
	const kategorienEintraege = $derived<KategorieEintrag[]>(
		orga.kassaKategorien.map((k) => ({
			id: k.id,
			name: k.name,
			art: k.art,
			aus: k.aus,
			anzahl: orga.buchungen.filter((b) => b.kategorie === k.id).length
		}))
	);
	/** Dialog-Einträge als Kassa-Kategorien; neue bekommen nacheinander freie IDs. */
	function alsKassa(liste: KategorieEintrag[]) {
		const ids = liste.filter((e) => !e.id.startsWith('neu-')).map((e) => e.id);
		return liste.map((e) => {
			let id = e.id;
			if (id.startsWith('neu-')) {
				id = kategorieId(e.name, ids);
				ids.push(id);
			}
			return {
				id,
				name: e.name,
				art: (e.art === 'einnahme' ? 'einnahme' : 'ausgabe') as KassaArt,
				...(e.aus ? { aus: true as const } : {})
			};
		});
	}
	function kategorienSpeichern(liste: KategorieEintrag[]) {
		const u = kassaKategorienSetzen(aktionId, alsKassa(liste));
		if (u) melden('Kategorien gespeichert.', { rueckgaengig: u });
	}

	// Storno
	let stornoOffen = $state(false);
	let storno = $state<Buchung | null>(null);

	// Budget
	let budgetOffen = $state(false);
	let budgetEntwurf = $state<Record<string, string>>({});
	let budgetGeprueft = $state(false);
	/** Leer und 0 heißen „kein Budget“. Alles andere muss ein Betrag sein, sonst ginge der alte still verloren. */
	const budgetFehler = (id: string) => {
		const t = (budgetEntwurf[id] ?? '').replace(/[€\s]/g, '');
		return !t || /^0+([.,]0*)?$/.test(t) || centAus(t)
			? undefined
			: 'Bitte einen Betrag wie 12,50 eingeben.';
	};
	function budgetPruefen() {
		budgetGeprueft = true;
		return budgetKats.every((k) => !budgetFehler(k.id));
	}
	function budgetOeffnen() {
		budgetEntwurf = Object.fromEntries(
			budgetKats.map((k) => [
				k.id,
				orga.budget[k.id] ? (orga.budget[k.id] / 100).toFixed(2).replace('.', ',') : ''
			])
		);
		budgetGeprueft = false;
		budgetOffen = true;
	}
	function budgetSpeichern() {
		const vorher: (() => void)[] = [];
		for (const k of budgetKats) {
			const u = budgetSetzen(aktionId, k.id, centAus(budgetEntwurf[k.id] ?? '') ?? null);
			if (u) vorher.unshift(u);
		}
		if (vorher.length)
			melden('Budget gespeichert.', { rueckgaengig: () => vorher.forEach((u) => u()) });
	}
</script>

<OrgaKarte titel="Kassastand" icon="notebook-pen">
	{#snippet aktion()}
		{#if darf}
			<button type="button" class="knopf-klein voll" onclick={neu}
				><Icon name="plus" groesse={16} /> Buchung</button
			>
		{/if}
	{/snippet}
	<dl class="zahlen">
		<div class="gross">
			<dt>In der Kassa</dt>
			<dd class:minus={stand < 0}>{euro(stand)}</dd>
		</div>
		<div>
			<dt>Einnahmen</dt>
			<dd>{euro(einnahmen)}</dd>
		</div>
		<div>
			<dt>Ausgaben</dt>
			<dd>{euro(ausgaben)}</dd>
		</div>
		<div>
			<dt>Kosten je Kind</dt>
			<dd>{kinder ? euro(Math.round(ausgaben / kinder)) : '–'}</dd>
		</div>
	</dl>
</OrgaKarte>

<OrgaKarte
	titel="Budget"
	icon="sliders-horizontal"
	info={budgetSumme
		? `Geplant ${euro(budgetSumme)}, ausgegeben ${euro(ausgaben)}.`
		: 'Noch kein Budget geplant.'}
>
	{#snippet aktion()}
		{#if darf}
			<button type="button" class="knopf-klein" onclick={() => (kategorienOffen = true)}
				><Icon name="tag" groesse={16} /> Kategorien</button
			>
			<button type="button" class="knopf-klein" onclick={budgetOeffnen}
				><Icon name="pencil" groesse={16} /> Budget</button
			>
		{/if}
	{/snippet}
	<ul class="liste">
		{#each ausgabeKats as k (k.id)}
			{@const soll = k.aus ? 0 : (orga.budget[k.id] ?? 0)}
			{@const ist = Math.max(0, -(je[k.id] ?? 0))}
			{@const drueber = soll > 0 && ist > soll}
			{#if soll || ist}
				<li class="budget">
					<span class="b-name"
						>{k.name}{#if k.aus}<span class="aus-hinweis">ausgeblendet</span>{/if}</span
					>
					<span class={['b-balken', { drueber, ohne: !soll }]} aria-hidden="true">
						<span style:width="{soll ? Math.min(100, (ist / soll) * 100) : 100}%"></span>
					</span>
					<span class={['b-zahl', { drueber }]}
						>{euro(ist)}{#if soll}<span class="leise"> von {euro(soll)}</span>{/if}</span
					>
				</li>
			{/if}
		{/each}
	</ul>
</OrgaKarte>

<OrgaKarte
	titel="Kassabuch"
	icon="clipboard-list"
	info="{orga.buchungen.length} Belege. Fehler werden storniert, nie gelöscht."
>
	<div class="filter">
		<label class="suche">
			<Icon name="search" groesse={16} />
			<input
				type="search"
				aria-label="Kassabuch durchsuchen"
				placeholder="Suchen"
				bind:value={suche}
			/>
		</label>
		<Klappwahl
			icon="sliders-horizontal"
			aria-label="Nach Kategorie filtern"
			wert={filter}
			an={filter !== 'alle'}
			optionen={[
				{ wert: 'alle', text: 'Alle Kategorien' },
				...orga.kassaKategorien
					.filter((k) => !k.aus || benutzt.has(k.id))
					.map((k) => ({ wert: k.id, text: k.name }))
			]}
			onwahl={(w) => (filter = w)}
		/>
	</div>
	{#if gefiltert.length === 0}
		<p class="leise">Keine Buchung gefunden.</p>
	{/if}
	<ul class="liste">
		{#each sichtbar as b (b.nr)}
			<li class={['beleg', { storniert: !!b.storniertDurch, storno: !!b.stornoVon }]}>
				<span class="nr">#{b.nr}</span>
				<span class="b-text">
					{b.text}
					<span class="meta">
						<span class="leise">{formatTag(b.datum)}</span>
						<span class="chip">{name(b.kategorie)}</span>
						{#if b.storniertDurch}<span class="chip warn">storniert durch #{b.storniertDurch}</span
							>{/if}
					</span>
				</span>
				<span class="betrag-spalte">
					<b class={['betrag', b.cent < 0 ? 'aus' : 'ein']}>{b.cent > 0 ? '+' : ''}{euro(b.cent)}</b
					>
					<span class="stand">Stand {euro(standNach[b.nr] ?? 0)}</span>
				</span>
				{#if darf && !b.stornoVon && !b.storniertDurch}
					<button
						type="button"
						class="icon-knopf"
						aria-label="Stornieren: Beleg {b.nr}"
						title="Stornieren"
						onclick={() => {
							storno = b;
							stornoOffen = true;
						}}><Icon name="history" groesse={16} /></button
					>
				{/if}
			</li>
		{/each}
	</ul>
	{#if !alle && gefiltert.length > MAX_ZEIGEN}
		<button type="button" class="knopf-klein mehr" onclick={() => (alle = true)}
			>Alle {gefiltert.length} zeigen</button
		>
	{/if}
</OrgaKarte>

{#if darf}
	<Bestaetigung
		bind:offen={buchenOffen}
		groesse="mittel"
		icon="notebook-pen"
		titel="Neue Buchung"
		bestaetigenText="Buchen"
		rueckmeldung="speichern"
		{pruefen}
		onbestaetigen={speichern}
	>
		<div class="form">
			<Umschalter
				bezeichnung="Art der Buchung"
				optionen={[
					{ id: 'aus', label: 'Ausgabe' },
					{ id: 'ein', label: 'Einnahme' }
				]}
				bind:wert={
					() => art,
					(v) => {
						art = v;
						entwurf.kategorie = vorschlag(v);
					}
				}
			/>
			<Feld id="{uid}-text" label="Wofür" pflicht fehler={fehler.text}>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength="80"
						autocomplete="off"
						placeholder={art === 'aus' ? 'z. B. Einkauf Bäckerei' : 'z. B. Lagerbeiträge gesamt'}
						bind:value={entwurf.text}
					/>
				{/snippet}
			</Feld>
			<div class="zwei">
				<Feld id="{uid}-betrag" label="Betrag in €" pflicht fehler={fehler.betrag}>
					{#snippet children(a)}
						<input
							{...a}
							type="text"
							inputmode="decimal"
							placeholder="0,00"
							bind:value={entwurf.betrag}
						/>
					{/snippet}
				</Feld>
				<Feld id="{uid}-datum" label="Datum" pflicht fehler={fehler.datum}>
					{#snippet children(a)}
						<input {...a} type="date" bind:value={entwurf.datum} />
					{/snippet}
				</Feld>
			</div>
			<div class="feld">
				<span class="etikett">Kategorie</span>
				<Klappwahl
					art="feld"
					aria-label="Kategorie"
					wert={entwurf.kategorie}
					optionen={kategorien}
					onwahl={(w) => (entwurf.kategorie = w)}
				/>
			</div>
		</div>
	</Bestaetigung>

	<Bestaetigung
		bind:offen={stornoOffen}
		titel="Beleg {storno?.nr} stornieren?"
		gefaehrlich
		bestaetigenText="Stornieren"
		onbestaetigen={() => {
			if (!storno) return;
			const u = stornieren(aktionId, storno.nr, heute);
			if (u) melden(`Beleg ${storno.nr} storniert.`, { rueckgaengig: u });
		}}
	>
		{#if storno}
			<p>
				„{storno.text}“ ({euro(storno.cent)}) bleibt im Kassabuch stehen. Eine Gegenbuchung mit
				eigener Belegnummer hebt den Betrag auf.
			</p>
		{/if}
	</Bestaetigung>

	<KategorienDialog
		bind:offen={kategorienOffen}
		titel="Kategorien der Kassa"
		erklaerung="Gilt nur für dieses Lager. Belege behalten ihre Kategorie, auch wenn sie umbenannt wird."
		eintraege={kategorienEintraege}
		arten={ARTEN}
		ausblendbar
		zaehlwort={(n) => (n === 1 ? '1 Buchung' : `${n} Buchungen`)}
		listeFehler={(l) => kassaKategorienFehler(alsKassa(l), orga.buchungen)}
		onspeichern={kategorienSpeichern}
	/>

	<Bestaetigung
		bind:offen={budgetOffen}
		groesse="mittel"
		icon="sliders-horizontal"
		titel="Budget planen"
		bestaetigenText="Speichern"
		rueckmeldung="speichern"
		pruefen={budgetPruefen}
		onbestaetigen={budgetSpeichern}
	>
		<div class="form budget-form">
			{#each budgetKats as k (k.id)}
				<Feld
					id="{uid}-budget-{k.id}"
					label={k.name}
					fehler={budgetGeprueft ? budgetFehler(k.id) : undefined}
				>
					{#snippet children(a)}
						<input
							{...a}
							type="text"
							inputmode="decimal"
							placeholder="0,00"
							bind:value={budgetEntwurf[k.id]}
						/>
					{/snippet}
				</Feld>
			{/each}
		</div>
	</Bestaetigung>
{/if}

<style>
	.zahlen {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: var(--abstand-3);
		margin: 0;
	}
	.zahlen div {
		min-width: 0;
	}
	dt {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	dd {
		margin: 2px 0 0;
		font-size: 20px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.gross dd {
		font-size: 28px;
		color: var(--erfolg);
	}
	.gross dd.minus {
		color: var(--warnung-dunkel);
	}
	.budget {
		display: grid;
		grid-template-columns: minmax(80px, 120px) minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
	}
	.b-name {
		min-width: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.aus-hinweis {
		display: block;
		color: var(--text-leise);
		font-size: 0.75rem;
		font-weight: 400;
		line-height: 1.2;
	}
	.b-balken {
		height: 10px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 6%, transparent);
		overflow: hidden;
	}
	.b-balken span {
		display: block;
		height: 100%;
		background: var(--akzent);
	}
	/* Ohne geplantes Budget: nur zeigen, dass Geld ausgegeben wurde, nicht „voll“. */
	.b-balken.ohne span {
		background: color-mix(in srgb, var(--text) 22%, transparent);
	}
	.b-balken.drueber span {
		background: var(--warnung-dunkel);
	}
	.b-zahl .leise {
		margin-left: 4px;
	}
	.b-zahl {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.b-zahl.drueber {
		color: var(--warnung-dunkel);
		font-weight: 700;
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: var(--abstand-2);
	}
	.suche {
		flex: 1 1 200px;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		border: 0;
		outline: none;
		background: none;
		color: var(--text);
		font: inherit;
	}
	.beleg {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) auto 40px;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 56px;
		padding: 4px 0 4px 6px;
	}
	.nr {
		font-variant-numeric: tabular-nums;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.b-text {
		display: flex;
		flex-direction: column;
		gap: 3px;
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}
	.betrag-spalte {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 1px;
	}
	.stand {
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.betrag {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.betrag.ein {
		color: var(--erfolg);
	}
	.storniert .b-text,
	.storniert .betrag {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.storno .b-text {
		font-style: italic;
	}
	.mehr {
		margin-top: var(--abstand-3);
	}
	.form {
		display: grid;
		gap: var(--abstand-3);
	}
	.zwei {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: var(--abstand-3);
	}
	.budget-form {
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
	}
	.feld {
		display: grid;
		gap: 6px;
	}
	.etikett {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	@media (max-width: 599px) {
		.beleg {
			grid-template-columns: minmax(0, 1fr) auto 40px;
		}
		.nr {
			display: none;
		}
		.budget {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.b-balken {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
</style>
