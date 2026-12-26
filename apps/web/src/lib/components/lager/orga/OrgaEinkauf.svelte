<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { ABTEILUNGEN, type Abteilung, type Lagerorga } from '#lib/demo/lagerorga.ts';
	import {
		einkaufExtraDazu,
		einkaufExtraWeg,
		einkaufHaken,
		einkaufGruppen,
		einkaufNeu,
		einkaufPosten,
		kinderZahl
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import { tagKurz, type Lagerplan } from '#lib/demo/lagerplan.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import OrgaKarte from './OrgaKarte.svelte';
	import ZahlenFehlen from './ZahlenFehlen.svelte';

	/*
	 * Einkaufsliste (Block E2): aus dem Essensplan hochgerechnet (alle, die
	 * mitessen), gleiche Zutaten zusammengefasst, nach Abteilung im Geschäft.
	 * Dazu eigene Posten und „Zu besorgen“ aus der Materialliste des
	 * Programms. Abhaken bleibt gespeichert, „Neue Einkaufsfahrt“ leert es.
	 */
	let {
		aktionId,
		orga,
		plan,
		darf
	}: { aktionId: string; orga: Lagerorga; plan: Lagerplan | null; darf: boolean } = $props();

	const tage = $derived(plan?.tage ?? []);
	let von = $state(0);
	let bis = $state(Number.MAX_SAFE_INTEGER);
	const bisEcht = $derived(Math.min(bis, Math.max(0, tage.length - 1)));
	const kinder = $derived(kinderZahl(aktionId));
	const personen = $derived(kinder === null ? null : kinder + orga.leitung);

	const zeilen = $derived(einkaufPosten(aktionId, orga, plan, von, bisEcht));
	const gruppen = $derived(einkaufGruppen(zeilen));
	const erledigt = $derived(zeilen.filter((z) => orga.eingekauft.includes(z.schluessel)).length);

	const tagOptionen = $derived(
		tage.map((t, i) => ({
			wert: String(i),
			text: `${tagKurz(t.datum)}${t.titel ? ` · ${t.titel}` : ''}`
		}))
	);

	let neu = $state('');
	let neuAbteilung = $state<Abteilung>('Sonstiges');
	function dazu(e: SubmitEvent) {
		e.preventDefault();
		const u = einkaufExtraDazu(aktionId, neu, neuAbteilung);
		if (u) {
			melden('Auf die Einkaufsliste gesetzt.', { rueckgaengig: u });
			neu = '';
		}
	}
</script>

<OrgaKarte
	titel="Einkaufsliste"
	icon="clipboard-list"
	info="{personen === null
		? ''
		: `Für ${personen} Portionen je Mahlzeit, aufgerundet. `}Abgehakt: {erledigt} von {zeilen.length}."
>
	{#snippet aktion()}
		{#if darf && orga.eingekauft.length}
			<button
				type="button"
				class="knopf-klein"
				onclick={() => {
					const u = einkaufNeu(aktionId);
					if (u) melden('Alle Haken entfernt.', { rueckgaengig: u });
				}}><Icon name="history" groesse={16} /> Neue Einkaufsfahrt</button
			>
		{/if}
	{/snippet}

	{#if tage.length}
		<div class="zeitraum">
			<span class="etikett">Einkauf für</span>
			<Klappwahl
				icon="calendar-days"
				aria-label="Einkauf ab Tag"
				wert={String(von)}
				optionen={tagOptionen}
				onwahl={(w) => {
					von = Number(w);
					if (bis < von) bis = von;
				}}
			/>
			<span aria-hidden="true">bis</span>
			<Klappwahl
				icon="calendar-days"
				aria-label="Einkauf bis Tag"
				wert={String(bisEcht)}
				optionen={tagOptionen.filter((o) => Number(o.wert) >= von)}
				onwahl={(w) => (bis = Number(w))}
			/>
		</div>
	{/if}

	<div class="balken" aria-hidden="true">
		<span style:width="{zeilen.length ? (erledigt / zeilen.length) * 100 : 0}%"></span>
	</div>

	{#if personen === null}
		<ZahlenFehlen {aktionId} was="Darum fehlen hier die Zutaten aus dem Essensplan." />
	{:else if gruppen.length === 0}
		<p class="leise">Noch nichts zu kaufen: Zuerst im Reiter „Essen“ Gerichte planen.</p>
	{/if}
	{#each gruppen as g (g.a)}
		{@const offen = g.zeilen.filter((z) => !orga.eingekauft.includes(z.schluessel)).length}
		<h3 class="gruppenkopf">{g.a} <span class="zahl">{offen}</span></h3>
		<ul class="liste">
			{#each g.zeilen as z (z.schluessel)}
				{@const an = orga.eingekauft.includes(z.schluessel)}
				<li class={['posten', { an }]}>
					<label>
						<input
							type="checkbox"
							checked={an}
							disabled={!darf}
							onchange={(e) => einkaufHaken(aktionId, z.schluessel, e.currentTarget.checked)}
						/>
						<span class="name"
							>{z.name}{#if z.fuer}<small class="leise">{z.fuer}</small>{/if}</span
						>
						{#if z.menge}<b class="menge">{z.menge}</b>{/if}
					</label>
					{#if z.extra && darf}
						<button
							type="button"
							class="icon-knopf"
							aria-label="Von der Liste nehmen: {z.name}"
							onclick={() => {
								const u = einkaufExtraWeg(aktionId, z.extra!);
								if (u) melden('Von der Einkaufsliste genommen.', { rueckgaengig: u });
							}}><Icon name="x" groesse={16} /></button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}

	{#if darf}
		<form class="neu-zeile" onsubmit={dazu}>
			<input
				type="text"
				aria-label="Eigener Posten"
				placeholder="Eigener Posten, z. B. Klopapier"
				maxlength="80"
				bind:value={neu}
			/>
			<Klappwahl
				aria-label="Abteilung des Postens"
				wert={neuAbteilung}
				optionen={ABTEILUNGEN.map((a) => ({ wert: a, text: a }))}
				listeMinBreite={200}
				onwahl={(w) => (neuAbteilung = w as Abteilung)}
			/>
			<button type="submit" class="knopf-klein voll"><Icon name="plus" groesse={16} /> Dazu</button>
		</form>
	{/if}
</OrgaKarte>

<style>
	.zeitraum {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: var(--abstand-3);
		font-size: var(--text-mittel);
	}
	.etikett {
		font-weight: 700;
	}
	.balken {
		height: 8px;
		margin-bottom: var(--abstand-2);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 8%, transparent);
		overflow: hidden;
	}
	.balken span {
		display: block;
		height: 100%;
		background: var(--erfolg);
	}
	.posten {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.posten label {
		flex: 1;
		min-width: 0;
		display: grid;
		grid-template-columns: 20px minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		min-height: 48px;
		padding: 4px 10px;
		cursor: pointer;
	}
	.posten input {
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.name {
		display: flex;
		flex-direction: column;
		overflow-wrap: anywhere;
	}
	.name small {
		font-size: var(--text-etikett);
	}
	.menge {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.an .name,
	.an .menge {
		text-decoration: line-through;
		color: var(--text-leise);
	}
</style>
