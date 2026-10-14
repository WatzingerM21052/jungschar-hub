<script lang="ts">
	import { resolve } from '$app/paths';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { anmeldeStatus } from '#lib/demo/aktionen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const aktion = $derived(data.aktion);
	const status = $derived(anmeldeStatus(aktion, demoStichtag(tagSchluessel(new Date()))));
	let anmeldeHinweis = $state(false);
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
		<button
			type="button"
			class="anmelden"
			onclick={() => (anmeldeHinweis = true)}
			disabled={status === 'geschlossen'}
		>
			{status === 'warteliste' ? 'Auf die Warteliste' : 'Lena anmelden'}
		</button>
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
	.anmelden {
		min-height: 48px;
		border: none;
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: #ffffff;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.anmelden:disabled {
		background: var(--farbe-linie);
		color: var(--text-leise);
		cursor: not-allowed;
	}
</style>
