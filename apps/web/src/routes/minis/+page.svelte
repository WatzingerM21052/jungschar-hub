<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { istElternKonto, meineMinis } from '#lib/demo/familie.svelte.ts';
	import { gottesdienstVergangen, type Dienstrolle } from '#lib/demo/minis.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, type Tausch } from '#lib/demo/zustand.svelte.ts';
	import {
		dienstSchluessel,
		dienstZusagen,
		zusageZuruecknehmen,
		tauschAnfragen,
		tauschZurueckziehen,
		uebernahmeZurueckziehen,
		uebernehmen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { miniBegriff, miniBegriffe, wortschatz } from '#lib/wortschatz.ts';

	// Wessen Dienste: Eltern die ihres Mini-Kindes, Jugendliche die eigenen (Spez. §2).
	// Die Leitung hat hier keine eigenen Dienste (das macht sie im Leitungsraum).
	// Design-Runde D1: „Meine Dienste“ zeigt die Dienste aller eigenen Minis,
	// sonst verspräche der Reiter „Dienste unserer Kinder“ mehr, als er zeigt.
	const minis = $derived(meineMinis());
	const ich = $derived(minis[0] ?? '');
	const heute = demoStichtag(tagSchluessel(new Date()));

	// Design-Runde B2: der Reiter „Was ist was?“ ist ins ⓘ am Titel und in die Dienst-Chips gewandert.
	type Bereich = 'meine' | 'plan' | 'tausch';
	let bereich = $state<Bereich>('meine');

	// Name des Reiters (Spez. §3): Eltern nach Kind, Jugendliche und Mitglieder „Meine Dienste“.
	const meineLabel = $derived(
		istElternKonto() && minis.length > 1
			? 'Dienste unserer Kinder'
			: istElternKonto() && minis.length === 1
				? `Dienste von ${minis[0]}`
				: 'Meine Dienste'
	);

	const meineDienste = $derived(
		demo.dienstplan.flatMap((g) =>
			g.dienste
				.filter((d) => d.mini && minis.includes(d.mini))
				.map((d) => ({ gottesdienst: g, rolle: d.rolle, mini: d.mini! }))
		)
	);
	// Vergangen ist, was vor dem Stichtag lag (nur der Tag zählt, Spez. §3).
	const kommende = $derived(
		meineDienste.filter((d) => !gottesdienstVergangen(d.gottesdienst, heute))
	);
	const vergangene = $derived(
		meineDienste.filter((d) => gottesdienstVergangen(d.gottesdienst, heute))
	);
	// Tauschbörse: Gesuche zu vergangenen Gottesdiensten nicht zeigen, die Daten bleiben.
	// Gesuche der eigenen Mini-Kinder sind nicht „übernehmbar“ (Review D1).
	const offeneTausche = $derived(
		demo.tausch.filter((t) => {
			const g = demo.dienstplan.find((x) => x.id === t.gottesdienstId);
			return !minis.includes(t.von) && !!g && !gottesdienstVergangen(g, heute);
		})
	);
	const gd = (id: string) => demo.dienstplan.find((g) => g.id === id)!;
	const angefragt = (gottesdienstId: string, rolle: Dienstrolle, mini: string) =>
		demo.tausch.some(
			(t) => t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === mini
		);

	// Alles hier betrifft nur das eigene Kind bzw. einen selbst: sofort, mit
	// Rückgängig in der Meldung (Spez. §4.1). Bestätigen tun die Mini-Verantwortlichen.
	function zusagen(gottesdienstId: string, rolle: Dienstrolle, mini: string) {
		const umkehr = dienstZusagen(dienstSchluessel(gottesdienstId, rolle, mini));
		if (umkehr)
			melden(`Zugesagt: ${mini} ist am ${formatTag(gd(gottesdienstId).start)} da.`, {
				rueckgaengig: umkehr
			});
	}

	function tauschAnfrage(gottesdienstId: string, rolle: Dienstrolle, mini: string) {
		const umkehr = tauschAnfragen(gottesdienstId, rolle, mini);
		if (umkehr)
			melden('Tauschanfrage an alle Minis der Gruppe geschickt.', { rueckgaengig: umkehr });
	}

	// Wer übernimmt: bei einem Mini-Kind dieses, bei mehreren wählt man oben in
	// der Tauschbörse (Review D1). Rückfall auf das erste, falls die Wahl fehlt.
	const uid = $props.id();
	let uebernehmerWahl = $state('');
	const uebernehmer = $derived(minis.includes(uebernehmerWahl) ? uebernehmerWahl : ich);
	const mehrereMinis = $derived(minis.length > 1);

	function uebernehmenJetzt(t: Tausch) {
		const wer = uebernehmer;
		const umkehr = uebernehmen(t.id, wer);
		if (umkehr)
			melden(
				mehrereMinis
					? `Danke! ${wer} übernimmt ${t.rolle} für ${t.von}, sobald der Tausch bestätigt ist.`
					: `Danke! Du übernimmst ${t.rolle} für ${t.von}, sobald der Tausch bestätigt ist.`,
				{ rueckgaengig: umkehr }
			);
	}
</script>

<svelte:head><title>Minis · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Minis" untertitel="Dienste, Tauschbörse und alles rund ums Ministrieren.">
	{#snippet info()}
		<Erklaerung begriff="minis">
			<dl class="glossar">
				{#each miniBegriffe as s (s)}
					<div>
						<dt>{wortschatz[s].name}</dt>
						<dd>{wortschatz[s].erklaerung}</dd>
					</div>
				{/each}
			</dl>
		</Erklaerung>
	{/snippet}
</SeitenKopf>

<!-- Dienst-Chip: antippbar, erklärt den Dienst (Design-Runde B2, F-22). -->
{#snippet dienstChip(rolle: string)}
	{@const s = miniBegriff(rolle)}
	{#if s}
		<Erklaerung begriff={s}>
			{#snippet ausloeser(oeffnen)}
				<button type="button" class="rolle" aria-haspopup="dialog" onclick={oeffnen}>{rolle}</button
				>
			{/snippet}
		</Erklaerung>
	{:else}
		<span class="rolle">{rolle}</span>
	{/if}
{/snippet}

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich"
		optionen={[
			{ id: 'meine', label: meineLabel },
			{ id: 'plan', label: 'Dienstplan' },
			{ id: 'tausch', label: `Tausch (${offeneTausche.length})` }
		]}
		bind:wert={bereich}
	/>
</div>

{#snippet dienstKopf(d: (typeof meineDienste)[number])}
	<div class="kopf">
		<span class="datum"
			>{formatTag(d.gottesdienst.start)} · {formatUhrzeit(d.gottesdienst.start)}</span
		>
		{@render dienstChip(d.rolle)}
	</div>
	<h2>{d.gottesdienst.titel}</h2>
	{#if minis.length > 1}<p class="leise">{d.mini}</p>{/if}
{/snippet}

{#if bereich === 'meine'}
	{#if kommende.length === 0}
		<Leer
			titel={vergangene.length ? 'Keine kommenden Dienste' : 'Keine Dienste eingeteilt'}
			text="Sobald du eingeteilt bist, steht der Dienst hier."
		/>
	{:else}
		<ul class="liste">
			{#each kommende as d (d.gottesdienst.id + d.rolle + d.mini)}
				<li class="karte">
					{@render dienstKopf(d)}
					{#if angefragt(d.gottesdienst.id, d.rolle, d.mini)}
						<p class="status">
							Tausch angefragt. Die Minis werden benachrichtigt, die Mini-Verantwortlichen
							bestätigen.
							<Knopf
								variante="leise"
								onclick={() => {
									tauschZurueckziehen(d.gottesdienst.id, d.rolle, d.mini);
									melden('Tauschanfrage zurückgezogen.');
								}}>Zurückziehen</Knopf
							>
						</p>
					{:else if demo.zugesagt.includes(dienstSchluessel(d.gottesdienst.id, d.rolle, d.mini))}
						<p class="status">
							<span><Icon name="check" groesse="1em" /> Zugesagt</span>
							<Knopf
								variante="leise"
								onclick={() =>
									zusageZuruecknehmen(dienstSchluessel(d.gottesdienst.id, d.rolle, d.mini))}
								>Rückgängig</Knopf
							>
						</p>
					{:else}
						<div class="knoepfe">
							<Knopf onclick={() => tauschAnfrage(d.gottesdienst.id, d.rolle, d.mini)}
								>Tausch anfragen</Knopf
							>
							<Knopf variante="haupt" onclick={() => zusagen(d.gottesdienst.id, d.rolle, d.mini)}
								>{wortschatz.zusagen.name}</Knopf
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	{#if vergangene.length}
		<!-- Design-Runde D1: Vergangenes eingeklappt und ohne Knöpfe. -->
		<details class="vergangen">
			<summary>Vergangen ({vergangene.length})</summary>
			<ul class="liste">
				{#each vergangene as d (d.gottesdienst.id + d.rolle + d.mini)}
					<li class="karte">{@render dienstKopf(d)}</li>
				{/each}
			</ul>
		</details>
	{/if}
{:else if bereich === 'plan'}
	<div class="plan">
		{#each demo.dienstplan as g (g.id)}
			<section class="karte" aria-labelledby="gd-{g.id}">
				<div class="kopf">
					<span class="datum">{formatTag(g.start)} · {formatUhrzeit(g.start)}</span>
				</div>
				<h2 id="gd-{g.id}">{g.titel}</h2>
				<ul class="dienste">
					{#each g.dienste as d, i (i)}
						<li class:ich={!!d.mini && minis.includes(d.mini)} class:frei={!d.mini}>
							<span>{d.rolle}</span>
							<strong>{d.mini ?? 'noch frei'}</strong>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{:else if bereich === 'tausch'}
	<InfoBox
		>Tausch-Anfragen gehen immer an alle Minis der Gruppe, nie an eine einzelne Person. Die
		Mini-Verantwortlichen bestätigen jeden Tausch.</InfoBox
	>
	{#if mehrereMinis && offeneTausche.length}
		<div class="wer">
			<label for="wer-{uid}">Wer übernimmt?</label>
			<select id="wer-{uid}" bind:value={uebernehmerWahl}>
				{#each minis as mini (mini)}
					<option value={mini}>{mini}</option>
				{/each}
			</select>
		</div>
	{/if}
	<ul class="liste abstand">
		{#each offeneTausche as t (t.id)}
			{@const g = gd(t.gottesdienstId)}
			<li class="karte">
				<div class="kopf">
					<span class="datum">{formatTag(g.start)} · {formatUhrzeit(g.start)}</span>
					{@render dienstChip(t.rolle)}
				</div>
				<h2>{t.von} sucht eine Vertretung</h2>
				<p class="leise">{g.titel}{t.grund ? ` · ${t.grund}` : ''}</p>
				{#if t.uebernimmt && minis.includes(t.uebernimmt)}
					<p class="status">
						{mehrereMinis
							? `Danke! ${t.uebernimmt} hat sich gemeldet.`
							: 'Danke! Du hast dich gemeldet.'} Die Mini-Verantwortlichen bestätigen den Tausch.
						<Knopf
							variante="leise"
							onclick={() => {
								uebernahmeZurueckziehen(t.id);
								melden('Meldung zurückgezogen.');
							}}>Zurückziehen</Knopf
						>
					</p>
				{:else if t.uebernimmt}
					<p class="leise">{t.uebernimmt} hat sich schon gemeldet.</p>
				{:else if ich}
					<Knopf onclick={() => uebernehmenJetzt(t)}
						>{mehrereMinis ? `${uebernehmer} kann übernehmen` : 'Ich kann übernehmen'}</Knopf
					>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<div class="offiziell">
	<OffiziellLink name="Mini-App der KJSÖ" url="https://einteilung.minis.at" />
</div>

<style>
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	.abstand {
		margin-top: var(--abstand-3);
	}
	.plan {
		display: grid;
		gap: var(--abstand-3);
		margin: 0;
	}
	@media (min-width: 760px) {
		.liste,
		.plan {
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--abstand-2);
	}
	.datum {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.rolle {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	/* Als Knopf: sichtbar gleich klein, Trefferfläche 44 px über den Rand hinaus. */
	button.rolle {
		position: relative;
		border: none;
		font-family: inherit;
		cursor: pointer;
		text-decoration: underline dotted;
		text-underline-offset: 3px;
	}
	button.rolle::after {
		content: '';
		position: absolute;
		inset: -12px -4px;
	}
	button.rolle:is(:hover, :active) {
		box-shadow: inset 0 0 0 1.5px var(--zweit-akzent);
		text-decoration-style: solid;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.dienste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.dienste li {
		display: flex;
		justify-content: space-between;
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
		font-size: 15px;
	}
	.dienste li:first-child {
		border-top: none;
	}
	.dienste li.ich strong {
		color: var(--akzent);
	}
	.dienste li.frei strong {
		color: var(--zweit-text);
		font-weight: 500;
		font-style: italic;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.knoepfe :global(.knopf) {
		flex: 1 1 140px;
	}
	.karte > :global(.knopf) {
		align-self: flex-start;
	}
	.status {
		margin: 0;
		background: var(--akzent-hell);
		color: var(--navigation);
		border-radius: var(--radius-mittel);
		padding: var(--abstand-2) var(--abstand-3);
		font-size: 14px;
	}
	.glossar {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	dt {
		font-weight: 700;
		color: var(--text);
	}
	dd {
		margin: 0;
	}
	.wer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin-top: var(--abstand-3);
	}
	.wer label {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	.wer select {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	.vergangen {
		margin-top: var(--abstand-4);
	}
	.vergangen summary {
		display: flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
		color: var(--text-leise);
		cursor: pointer;
	}
	.vergangen .liste {
		margin-top: var(--abstand-2);
	}
	.offiziell {
		padding-top: var(--abstand-5);
	}
</style>
