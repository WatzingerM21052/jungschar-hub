<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { angemeldeteKinder, anmeldeStatus } from '#lib/demo/aktionen.ts';
	import { kinderDesKontos } from '#lib/demo/familie.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { istJungscharLeitung } from '#lib/verwaltung/rechte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const aktion = $derived(data.aktion);
	const status = $derived(anmeldeStatus(aktion, demoStichtag(tagSchluessel(new Date()))));
	const beendet = $derived(status === 'geschlossen');
	let anmeldeHinweis = $state(false);
	// Wer angemeldet wird: Eltern wählen das Kind im Auswahlfeld (vorbelegt mit
	// dem Kind aus der Ansicht), Jugendliche melden sich selbst an (Spez. §2).
	// Eine Leitung mit Eltern-Konto (GL zugleich Elternteil) meldet ihre Kinder
	// hier ebenfalls an, im Backend dann als Eltern-Konto.
	const kinder = $derived(kinderDesKontos());
	// Design-Runde D1 (Spez. §2): angemeldet ist, wer in einem Termin der Aktion
	// steht. Auswahl und Knopf gibt es nur für die noch nicht angemeldeten Kinder.
	const angemeldet = $derived(
		angemeldeteKinder(
			aktion.id,
			kinder.map((k) => k.id),
			demo.termine
		)
	);
	const offen = $derived(kinder.filter((k) => !angemeldet.includes(k.id)));
	const uid = $props.id();
	let kindId = $state(startKind());
	// Das Kind aus der Ansicht, sonst das erste noch nicht angemeldete. `demo.kind`
	// kann noch vom vorigen Konto stammen (Review M3), dann nie „ anmelden“ ohne Namen.
	function startKind() {
		const eigene = kinderDesKontos();
		const frei = eigene.filter(
			(k) =>
				!angemeldeteKinder(
					data.aktion.id,
					eigene.map((e) => e.id),
					demo.termine
				).includes(k.id)
		);
		return frei.find((k) => k.id === demo.kind)?.id ?? frei[0]?.id ?? '';
	}
	// Rückfall auf das erste freie Kind, damit der Knopf nie einen schon
	// angemeldeten Namen trägt.
	const gewaehlt = $derived(offen.find((k) => k.id === kindId) ?? offen[0]);
	const name = $derived(demo.rolle === 'jugend' ? 'Mich' : (gewaehlt?.vorname ?? ''));
	// P0b: Die Anmeldeliste sieht nur die Jungschar-Leitung, nicht „nur Minis“.
	const ichPerson = $derived(demo.personen.find((p) => p.id === demo.ichId));
	const jungscharLeitung = $derived(!!ichPerson && istJungscharLeitung(ichPerson));
</script>

<svelte:head><title>{aktion.titel} · Jungschar-Hub</title></svelte:head>

<a class="zurueck" href={resolve('/aktionen')}
	><Icon name="arrow-left" groesse="1em" /> Alle Aktionen</a
>

<SeitenKopf ueber={aktion.zeitraum} titel={aktion.titel} untertitel={aktion.kurz} />

<!-- Titelbild aus der Bildwelt (Brief §9.2), reine Dekoration. -->
<div class="titelbild"><AktionsBild id={aktion.id} form="detail" /></div>

<!-- Rework P10: Am Handy steht die Anmeldung unter dem Inhalt, der Sprung dorthin ganz oben. -->
<a class="sprung" href="#anmeldung">
	<span>Zur Anmeldung</span>
	<Icon name="chevron-down" groesse={18} />
</a>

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

	<aside class="anmeldung" id="anmeldung" aria-labelledby="anmeldung-titel">
		<h2 id="anmeldung-titel">Anmeldung</h2>
		<StatusChip {status} />
		<Fortschritt angemeldet={aktion.angemeldet} plaetze={aktion.plaetze} />
		<p class="schluss">Anmeldeschluss: <strong>{aktion.anmeldeschlussText}</strong></p>
		{#if demo.rolle === 'leitung' && jungscharLeitung}
			<a class="liste" href={resolve('/leitung/aktionen')}
				>Anmeldeliste im Leitungsraum <Icon name="chevron-right" groesse="1em" /></a
			>
		{/if}
		{#if kinder.length > 0}
			<ul class="stand" aria-label="Anmeldestand">
				{#each kinder as kind (kind.id)}
					{@const drin = angemeldet.includes(kind.id)}
					<li class:drin>
						{#if demo.rolle === 'jugend'}
							{#if drin}Du bist angemeldet <Icon name="check" groesse="1em" />{:else}Du bist nicht
								angemeldet{/if}
						{:else}
							{kind.vorname}
							{#if drin}<Icon name="check" groesse="1em" /> angemeldet{:else}– nicht angemeldet{/if}
						{/if}
					</li>
				{/each}
			</ul>
			{#if beendet}
				<p class="beendet">Anmeldung beendet. Fragen? Die Gruppenleitung hilft weiter.</p>
			{:else if offen.length > 0}
				<div class="knoepfe">
					{#if demo.rolle !== 'jugend' && offen.length > 1}
						<label class="wen" for="wen-{uid}">Wen anmelden?</label>
						<select id="wen-{uid}" bind:value={kindId}>
							{#each offen as kind (kind.id)}
								<option value={kind.id}>{kind.vorname}</option>
							{/each}
						</select>
					{/if}
					<Knopf variante="haupt" onclick={() => (anmeldeHinweis = true)}>
						{status === 'warteliste' ? `${name} auf die Warteliste` : `${name} anmelden`}
					</Knopf>
				</div>
			{/if}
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
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
		text-decoration: none;
		margin-bottom: var(--abstand-1);
	}
	.titelbild {
		margin-bottom: var(--abstand-3);
	}
	.sprung {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 48px;
		margin-bottom: var(--abstand-3);
		padding: var(--abstand-1) var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--zweit-flaeche);
		/* Dunkles Petrol wie beim Link zur Anmeldeliste (Kontrast auf Ocker). */
		color: var(--navigation);
		font-weight: 700;
		text-decoration: none;
	}
	.anmeldung {
		/* Der Sprung landet unter der klebenden Kopfleiste. */
		scroll-margin-top: 80px;
	}
	/* Die Statusmarke bleibt so breit wie ihr Text, statt die Spalte zu füllen. */
	.anmeldung :global(.chip) {
		align-self: flex-start;
	}
	.raster {
		display: grid;
		gap: var(--abstand-4);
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
		/* Am PC steht die Anmeldung schon rechts im Blick. */
		.sprung {
			display: none;
		}
	}
	.haupt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.karte,
	.anmeldung {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.anmeldung {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	p {
		margin: 0;
		line-height: 1.6;
	}
	.fakten {
		margin: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.fakten div {
		display: grid;
		grid-template-columns: 90px minmax(0, 1fr);
		gap: var(--abstand-2);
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
		gap: var(--abstand-2);
		padding: var(--abstand-2) 0;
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
		padding-left: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.schluss {
		font-size: 14px;
	}
	.knoepfe {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.stand {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
		font-size: 15px;
	}
	.stand li.drin {
		font-weight: 700;
	}
	.beendet {
		font-size: 14px;
	}
	.wen {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	select {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	.liste {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
		/* Dunkles Petrol: --akzent hätte auf der hellen Ockerfläche nur 4,3:1. */
		color: var(--navigation);
	}
</style>
