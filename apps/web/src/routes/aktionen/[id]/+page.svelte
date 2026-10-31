<script lang="ts">
	import { resolve } from '$app/paths';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { anmeldeStatus } from '#lib/demo/aktionen.ts';
	import { kinderDesKontos } from '#lib/demo/familie.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const aktion = $derived(data.aktion);
	const status = $derived(anmeldeStatus(aktion, demoStichtag(tagSchluessel(new Date()))));
	let anmeldeHinweis = $state(false);
	// Wer angemeldet wird: Eltern wählen das Kind im Auswahlfeld (vorbelegt mit
	// dem Kind aus der Ansicht), Jugendliche melden sich selbst an (Spez. §2).
	// Eine Leitung mit Eltern-Konto (GL zugleich Elternteil) meldet ihre Kinder
	// hier ebenfalls an, im Backend dann als Eltern-Konto.
	const kinder = $derived(kinderDesKontos());
	const uid = $props.id();
	let kindId = $state(startKind());
	// Das Kind aus der Ansicht, sonst das erste eigene. `demo.kind` kann noch
	// vom vorigen Konto stammen (Review M3), dann nie „ anmelden“ ohne Namen.
	function startKind() {
		const eigene = kinderDesKontos();
		return eigene.find((k) => k.id === demo.kind)?.id ?? eigene[0]?.id ?? '';
	}
	const name = $derived(
		demo.rolle === 'jugend' ? 'Mich' : (kinder.find((k) => k.id === kindId)?.vorname ?? '')
	);
</script>

<svelte:head><title>{aktion.titel} · Jungschar-Hub</title></svelte:head>

<a class="zurueck" href={resolve('/aktionen')}>← Alle Aktionen</a>

<SeitenKopf ueber={aktion.zeitraum} titel={aktion.titel} untertitel={aktion.kurz} />

<div class="raster">
	<div class="haupt">
		<section class="karte">
			<h2>Worum geht's?</h2>
			<p>{aktion.beschreibung}</p>
			<dl class="fakten">
				<div>
					<dt>Wo</dt>
					<dd>{aktion.ort}</dd>
				</div>
				<div>
					<dt>Für wen</dt>
					<dd>{aktion.fuer}</dd>
				</div>
				<div>
					<dt>Kosten</dt>
					<dd>{aktion.kosten}</dd>
				</div>
			</dl>
		</section>

		<section class="karte">
			<h2>Ablauf</h2>
			<ol class="ablauf">
				{#each aktion.ablauf as schritt (schritt.wann + schritt.was)}
					<li><span class="wann">{schritt.wann}</span><span>{schritt.was}</span></li>
				{/each}
			</ol>
		</section>

		<section class="karte">
			<h2>Mitbringen</h2>
			<ul class="mitbringen">
				{#each aktion.mitbringen as ding (ding)}<li>{ding}</li>{/each}
			</ul>
		</section>
	</div>

	<aside class="anmeldung">
		<StatusChip {status} />
		<Fortschritt angemeldet={aktion.angemeldet} plaetze={aktion.plaetze} />
		<p class="schluss">Anmeldeschluss: <strong>{aktion.anmeldeschlussText}</strong></p>
		{#if demo.rolle === 'leitung'}
			<a class="liste" href={resolve('/leitung/aktionen')}>Anmeldeliste im Leitungsraum ›</a>
		{/if}
		{#if demo.rolle !== 'leitung' || kinder.length > 0}
			<div class="knoepfe">
				{#if demo.rolle !== 'jugend' && kinder.length > 1}
					<label class="wen" for="wen-{uid}">Wen anmelden?</label>
					<select id="wen-{uid}" bind:value={kindId}>
						{#each kinder as kind (kind.id)}
							<option value={kind.id}>{kind.vorname}</option>
						{/each}
					</select>
				{/if}
				<Knopf
					variante="haupt"
					onclick={() => (anmeldeHinweis = true)}
					disabled={status === 'geschlossen'}
				>
					{status === 'warteliste' ? `${name} auf die Warteliste` : `${name} anmelden`}
				</Knopf>
			</div>
		{/if}
		{#if anmeldeHinweis}
			<InfoBox titel="Noch nicht verfügbar">
				Die Anmeldung mit Notfall- und Allergiedaten wird erst freigeschaltet, wenn Pfarre und
				Datenschutzreferat der Diözese zugestimmt haben.
			</InfoBox>
		{/if}
	</aside>
</div>

<style>
	.zurueck {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
		text-decoration: none;
		margin-bottom: 4px;
	}
	.raster {
		display: grid;
		gap: 16px;
	}
	@media (min-width: 960px) {
		.raster {
			grid-template-columns: minmax(0, 1fr) 320px;
			align-items: start;
		}
		.anmeldung {
			position: sticky;
			top: 24px;
		}
	}
	.haupt {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.karte,
	.anmeldung {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.anmeldung {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	h2 {
		margin: 0;
		font-size: 18px;
	}
	p {
		margin: 0;
		line-height: 1.6;
	}
	.fakten {
		margin: 0;
		display: grid;
		gap: 10px;
	}
	.fakten div {
		display: grid;
		grid-template-columns: 90px minmax(0, 1fr);
		gap: 10px;
	}
	dt {
		font-weight: 700;
		color: var(--text-leise);
	}
	dd {
		margin: 0;
	}
	.ablauf {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.ablauf li {
		display: grid;
		grid-template-columns: 90px minmax(0, 1fr);
		gap: 10px;
		padding: 10px 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.ablauf li:first-child {
		border-top: none;
	}
	.wann {
		font-weight: 700;
		color: var(--akzent);
		font-variant-numeric: tabular-nums;
	}
	.mitbringen {
		margin: 0;
		padding-left: 20px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.schluss {
		font-size: 14px;
	}
	.knoepfe {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.wen {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	select {
		font: inherit;
		min-height: 44px;
		padding: 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 14px;
		background: var(--flaeche);
		color: var(--text);
	}
	.liste {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
	}
</style>
