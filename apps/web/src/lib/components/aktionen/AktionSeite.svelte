<script lang="ts">
	import { uhrzeitText, zeitraumText } from '#lib/aktionDatum.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import TeilenKnopf from '#lib/components/TeilenKnopf.svelte';
	import { aktionText } from '#lib/teilen.ts';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { aktionStatus } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import LagerAnlegen from '#lib/components/lager/LagerAnlegen.svelte';
	import LagerKarte from '#lib/components/lager/LagerKarte.svelte';
	import LagerOrgaKarte from '#lib/components/lager/LagerOrgaKarte.svelte';
	import ElternbriefKarte from '#lib/components/briefe/ElternbriefKarte.svelte';
	import { darfLagerSehen } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import AktionDruck from '#lib/components/druck/AktionDruck.svelte';
	import DruckDialog from '#lib/components/druck/DruckDialog.svelte';
	import { druckWahl } from '#lib/druckwahl.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';

	import { onMount } from 'svelte';
	import { aktionenLaden } from '#lib/echt/aktionen.svelte.ts';
	import { kontoVerwaltet, leitetGruppe } from '#lib/echt/offen.svelte.ts';
	import AnsichtKnopf from '#lib/components/elternansicht/AnsichtKnopf.svelte';
	import AktionHeute from './AktionHeute.svelte';
	import AktionBeitraege from './AktionBeitraege.svelte';
	import Fahrten from './Fahrten.svelte';
	import Mitnehmen from './Mitnehmen.svelte';
	import AktionMenue from './AktionMenue.svelte';
	import AnmeldeKasten from './AnmeldeKasten.svelte';
	import AktionTeams from './AktionTeams.svelte';
	import AnmeldeListe from './AnmeldeListe.svelte';
	import { darfAktionenPflegen } from '#lib/demo/aktionPflege.svelte.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { goto } from '$app/navigation';

	let { aktion }: { aktion: AktionDetail } = $props();
	const status = $derived(aktionStatus(aktion, demoStichtag(tagSchluessel(new Date()))));
	const beendet = $derived(status === 'geschlossen');
	const vorbei = $derived(aktion.ende.slice(0, 10) < tagSchluessel(demoJetzt()));
	const text = $derived(
		aktionText(
			aktion,
			`${page.url.origin}${resolve('/aktionen/[id]', { id: aktion.id })}`,
			!beendet
		)
	);
	/** Mit dem Menü der Leitung daneben sind die Knöpfe am Handy nur Symbole, sonst bräuchten sie zwei Zeilen. */
	const schmal = $derived(darfAktionenPflegen() ? 'nur-symbol-schmal' : undefined);
	/** Die Verwaltung hat die Liste im Leitungsraum, die Gruppenleitung auf dieser Seite. */
	const listenWeg = $derived(
		leitetGruppe()
			? 'hier'
			: (geraet.echt ? kontoVerwaltet() : darfLagerSehen())
				? 'leitungsraum'
				: undefined
	);
	let druckenOffen = $state(false);
	onMount(() => {
		if (geraet.echt) void aktionenLaden();
	});
</script>

<svelte:head><title>{aktion.titel} · Jungschar-Hub</title></svelte:head>

<RueckLink href={resolve('/aktionen')} text="Alle Aktionen" />

<SeitenKopf ueber={zeitraumText(aktion)} titel={aktion.titel} untertitel={aktion.kurz}>
	{#snippet aktionen()}
		<AnsichtKnopf ziel={resolve('/aktionen/[id]', { id: aktion.id })} />
		<TeilenKnopf {text} class={schmal} />
		<Knopf class={schmal} aria-label="Drucken" title="Drucken" onclick={() => (druckenOffen = true)}
			><Icon name="printer" groesse={18} /><span class="knopf-text">Drucken</span></Knopf
		>
		{#if darfAktionenPflegen()}
			<AktionMenue {aktion} ongeloescht={() => goto(resolve('/aktionen'))} />
		{/if}
	{/snippet}
</SeitenKopf>
<DruckDialog bind:offen={druckenOffen} />
<AktionDruck {aktion} vorbei={beendet} bunt={druckWahl.farbe === 'bunt'} />

<AktionHeute {aktion} liste={listenWeg} />

<!-- Titelbild aus der Bildwelt (Brief §9.2), reine Dekoration. -->
<div class="titelbild"><AktionsBild motiv={aktion.motiv} form="detail" /></div>

<!-- Rework P10: Am Handy steht die Anmeldung unter dem Inhalt, der Sprung dorthin ganz oben. -->
<a class="sprung" href="#anmeldung">
	<span>Zur Anmeldung</span>
	<Icon name="chevron-down" groesse={18} />
</a>

<div class="raster">
	<div class="haupt">
		{#if aktion.art === 'lager' && darfLagerSehen()}
			<LagerKarte aktionId={aktion.id} titel="Tage, Blöcke, Material" />
			<LagerOrgaKarte aktionId={aktion.id} titel="Essen, Einkauf, Dienste, Kassa" />
			{#if darfAktionenPflegen() && !(demo.lagerplaene[aktion.id] && demo.lagerorga[aktion.id])}
				<LagerAnlegen aktionId={aktion.id} />
			{/if}
		{/if}
		{#if aktion.art === 'gruppen' && darfLagerSehen()}<AktionTeams {aktion} />{/if}
		<ElternbriefKarte aktionId={aktion.id} vorlage={aktion.art === 'lager' ? 'lager' : 'aktion'} />
		<section class="karte">
			<h2>Worum geht's?</h2>
			<p class="beschreibung">{aktion.beschreibung}</p>
			<dl class="fakten">
				<div>
					<dt>Wo</dt>
					<dd>{aktion.ort}</dd>
				</div>
				<div>
					<dt>Wann</dt>
					<dd>{uhrzeitText(aktion)}</dd>
				</div>
				{#if aktion.fuer}
					<div>
						<dt>Für wen</dt>
						<dd>{aktion.fuer}</dd>
					</div>
				{/if}
				{#if aktion.kosten}
					<div>
						<dt>Kosten</dt>
						<dd>{aktion.kosten}</dd>
					</div>
				{/if}
			</dl>
			{#if !vorbei}<div><Mitnehmen {aktion} /></div>{/if}
		</section>

		{#if aktion.ablauf.length}
			<section class="karte">
				<h2>Ablauf</h2>
				<ol class="ablauf">
					{#each aktion.ablauf as schritt, i (i)}
						<li><span class="wann">{schritt.wann}</span><span>{schritt.was}</span></li>
					{/each}
				</ol>
			</section>
		{/if}

		<!-- Die Verwaltung hat die Liste im Leitungsraum, die Gruppenleitung hier. -->
		{#if leitetGruppe()}<AnmeldeListe {aktion} />{/if}

		{#if aktion.mitbringen.length}
			<section class="karte">
				<h2>Mitbringen</h2>
				<ul class="mitbringen">
					{#each new Set(aktion.mitbringen) as ding (ding)}<li>{ding}</li>{/each}
				</ul>
			</section>
		{/if}
		<AktionBeitraege {aktion} leitung={!!listenWeg} />
		<Fahrten aktionId={aktion.id} />
	</div>

	<aside class="anmeldung" id="anmeldung" aria-labelledby="anmeldung-titel">
		<h2 id="anmeldung-titel">Anmeldung</h2>
		<AnmeldeKasten {aktion} {status} />
	</aside>
</div>

<style>
	@media (max-width: 600px) {
		:global(.nur-symbol-schmal) {
			width: 44px;
			padding: 0;
			justify-content: center;
		}
		:global(.nur-symbol-schmal .knopf-text) {
			display: none;
		}
	}
	.titelbild {
		margin-bottom: var(--abstand-3);
	}
	/* Am Tag selbst steht oben die Karte „Heute“, da braucht es den Sprung nicht. */
	:global(.heute) ~ .sprung {
		display: none;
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
		color: var(--text-stark);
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
	.beschreibung {
		white-space: pre-line;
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
</style>
