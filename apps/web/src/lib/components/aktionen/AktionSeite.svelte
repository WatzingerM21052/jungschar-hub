<script lang="ts">
	import { schlussText, uhrzeitText, zeitraumText } from '#lib/aktionDatum.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { kinderDesKontos } from '#lib/demo/familie.svelte.ts';
	import {
		aktionAbmelden,
		aktionAnmelden,
		angemeldetIn,
		angemeldetZahl,
		aktionStatus
	} from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { istJungscharLeitung } from '#lib/verwaltung/rechte.ts';
	import LagerKarte from '#lib/components/lager/LagerKarte.svelte';
	import LagerOrgaKarte from '#lib/components/lager/LagerOrgaKarte.svelte';
	import ElternbriefKarte from '#lib/components/briefe/ElternbriefKarte.svelte';
	import { darfLagerSehen } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import AktionDruck from '#lib/components/druck/AktionDruck.svelte';
	import DruckDialog from '#lib/components/druck/DruckDialog.svelte';
	import { druckWahl } from '#lib/druckwahl.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';

	import AktionMenue from './AktionMenue.svelte';
	import { darfAktionenPflegen } from '#lib/demo/aktionPflege.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { goto } from '$app/navigation';

	let { aktion }: { aktion: AktionDetail } = $props();
	const status = $derived(aktionStatus(aktion, demoStichtag(tagSchluessel(new Date()))));
	const beendet = $derived(status === 'geschlossen');
	// 13.12.: Anmelden wirkt wirklich (Demo wie Echtbetrieb), mit Rückfrage.
	let anmeldenOffen = $state(false);
	let abmeldenKind = $state<{ id: string; vorname: string } | null>(null);
	let abmeldenOffen = $state(false);
	let druckenOffen = $state(false);
	const zahl = $derived(angemeldetZahl(aktion));
	// Wer angemeldet wird: Eltern wählen das Kind im Auswahlfeld (vorbelegt mit
	// dem Kind aus der Ansicht), Jugendliche melden sich selbst an (Spez. §2).
	// Eine Leitung mit Eltern-Konto (GL zugleich Elternteil) meldet ihre Kinder
	// hier ebenfalls an, im Backend dann als Eltern-Konto.
	const kinder = $derived(kinderDesKontos());
	// Design-Runde D1 (Spez. §2): angemeldet ist, wer in einem Termin der Aktion
	// steht. Auswahl und Knopf gibt es nur für die noch nicht angemeldeten Kinder.
	const angemeldet = $derived(
		angemeldetIn(
			aktion.id,
			kinder.map((k) => k.id)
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
				!angemeldetIn(
					aktion.id,
					eigene.map((e) => e.id)
				).includes(k.id)
		);
		return frei.find((k) => k.id === demo.kind)?.id ?? frei[0]?.id ?? '';
	}
	// Rückfall auf das erste freie Kind, damit der Knopf nie einen schon
	// angemeldeten Namen trägt.
	const gewaehlt = $derived(offen.find((k) => k.id === kindId) ?? offen[0]);
	const name = $derived(demo.rolle === 'jugend' ? 'Mich' : (gewaehlt?.vorname ?? ''));
	// Gesundheitsdaten fürs Küchenteam nur mit gültiger Einwilligung (Spez. §4.5).
	const gewaehltKind = $derived(demo.kinder.find((k) => k.id === gewaehlt?.id));
	const gesundheitDa = $derived(
		!!gewaehltKind &&
			gesundheitGueltig(gewaehltKind.einwilligung, demoStichtag(tagSchluessel(demoJetzt())))
	);
	const wer = $derived(demo.rolle === 'jugend' ? 'dich' : (gewaehlt?.vorname ?? ''));
	// P0b: Die Anmeldeliste sieht nur die Jungschar-Leitung, nicht „nur Minis“.
	const ichPerson = $derived(demo.personen.find((p) => p.id === demo.ichId));
	const jungscharLeitung = $derived(!!ichPerson && istJungscharLeitung(ichPerson));
</script>

<svelte:head><title>{aktion.titel} · Jungschar-Hub</title></svelte:head>

<RueckLink href={resolve('/aktionen')} text="Alle Aktionen" />

<SeitenKopf ueber={zeitraumText(aktion)} titel={aktion.titel} untertitel={aktion.kurz}>
	{#snippet aktionen()}
		<Knopf
			class="nur-symbol-schmal"
			aria-label="Drucken"
			title="Drucken"
			onclick={() => (druckenOffen = true)}
			><Icon name="printer" groesse={18} /><span class="knopf-text">Drucken</span></Knopf
		>
		{#if darfAktionenPflegen()}
			<AktionMenue {aktion} ongeloescht={() => goto(resolve('/aktionen'))} />
		{/if}
	{/snippet}
</SeitenKopf>
<DruckDialog bind:offen={druckenOffen} />
<AktionDruck {aktion} vorbei={beendet} bunt={druckWahl.farbe === 'bunt'} />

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
		{/if}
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

		{#if aktion.mitbringen.length}
			<section class="karte">
				<h2>Mitbringen</h2>
				<ul class="mitbringen">
					{#each aktion.mitbringen as ding (ding)}<li>{ding}</li>{/each}
				</ul>
			</section>
		{/if}
	</div>

	<aside class="anmeldung" id="anmeldung" aria-labelledby="anmeldung-titel">
		<h2 id="anmeldung-titel">Anmeldung</h2>
		<StatusChip {status} />
		<Fortschritt angemeldet={zahl} plaetze={aktion.plaetze} />
		<p class="schluss">Anmeldeschluss: <strong>{schlussText(aktion)}</strong></p>
		{#if geraet.echt}
			<p>Anmelden geht hier bald.</p>
		{:else if demo.rolle === 'leitung' && jungscharLeitung}
			<a class="liste" href={resolve('/leitung/aktionen')}
				>Anmeldeliste im Leitungsraum <Icon name="chevron-right" groesse="1em" /></a
			>
		{/if}
		{#if kinder.length > 0}
			<ul class="stand" aria-label="Anmeldestand">
				{#each kinder as kind (kind.id)}
					{@const drin = angemeldet.includes(kind.id)}
					<li class:drin>
						<span>
							{#if demo.rolle === 'jugend'}
								{#if drin}Du bist angemeldet <Icon name="check" groesse="1em" />{:else}Du bist nicht
									angemeldet{/if}
							{:else}
								{kind.vorname}
								{#if drin}<Icon name="check" groesse="1em" /> angemeldet{:else}– nicht angemeldet{/if}
							{/if}
						</span>
						{#if drin && !beendet}
							<button
								type="button"
								class="abmelden"
								onclick={() => {
									abmeldenKind = { id: kind.id, vorname: kind.vorname };
									abmeldenOffen = true;
								}}>Abmelden</button
							>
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
						<Klappwahl
							id="wen-{uid}"
							art="feld"
							wert={kindId}
							optionen={offen.map((kind) => ({ wert: kind.id, text: kind.vorname }))}
							onwahl={(w) => (kindId = w)}
						/>
					{/if}
					<Knopf variante="haupt" onclick={() => (anmeldenOffen = true)}>
						{status === 'warteliste' ? `${name} auf die Warteliste` : `${name} anmelden`}
					</Knopf>
				</div>
			{/if}
		{/if}
	</aside>
</div>

<Bestaetigung
	bind:offen={anmeldenOffen}
	groesse="mittel"
	icon="calendar"
	titel={status === 'warteliste'
		? `${demo.rolle === 'jugend' ? 'Dich' : name} auf die Warteliste?`
		: `${demo.rolle === 'jugend' ? 'Dich' : name} anmelden?`}
	bestaetigenText={status === 'warteliste' ? 'Auf die Warteliste' : 'Verbindlich anmelden'}
	rueckmeldung="zusagen"
	ansage={demo.rolle === 'jugend'
		? status === 'warteliste'
			? 'Du stehst auf der Warteliste'
			: 'Du bist angemeldet'
		: status === 'warteliste'
			? `${name} steht auf der Warteliste`
			: `${name} ist angemeldet`}
	onbestaetigen={() => gewaehlt && aktionAnmelden(aktion.id, gewaehlt.id)}
>
	<dl class="zusammen">
		<div>
			<dt>Aktion</dt>
			<dd>{aktion.titel}</dd>
		</div>
		<div>
			<dt>Wann</dt>
			<dd>{zeitraumText(aktion)}</dd>
		</div>
		{#if aktion.kosten}
			<div>
				<dt>Kosten</dt>
				<dd>{aktion.kosten}</dd>
			</div>
		{/if}
	</dl>
	<p class="gesundheit">
		<Icon name={gesundheitDa ? 'check' : 'info'} groesse={18} />
		{#if gesundheitDa}
			Allergien und Ernährung nimmt das Küchenteam von der Notfallkarte{demo.rolle === 'jugend'
				? ''
				: ` von ${wer}`}.
		{:else}
			Ohne Einwilligung in Gesundheitsdaten sieht das Küchenteam keine Allergien. {demo.rolle ===
			'jugend'
				? 'Du kannst sie'
				: 'Du kannst sie'} jederzeit auf der Notfallkarte nachtragen.
		{/if}
	</p>
	{#if gewaehlt && demo.rolle !== 'jugend'}
		<a class="notfall" href={resolve('/mehr/kinder/[kind]', { kind: gewaehlt.id })}
			>Notfallkarte ansehen <Icon name="chevron-right" groesse="1em" /></a
		>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={abmeldenOffen}
	gefaehrlich
	titel={demo.rolle === 'jugend' ? 'Dich abmelden?' : `${abmeldenKind?.vorname ?? ''} abmelden?`}
	erklaerung="Der Platz wird frei. Anmelden geht danach wieder, solange Plätze frei sind."
	bestaetigenText="Abmelden"
	rueckmeldung="absagen"
	onbestaetigen={() => abmeldenKind && aktionAbmelden(aktion.id, abmeldenKind.id)}
/>

<style>
	.zusammen {
		display: grid;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-3);
	}
	.zusammen div {
		display: grid;
		grid-template-columns: 5.5rem minmax(0, 1fr);
		gap: var(--abstand-2);
	}
	.zusammen dt {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.zusammen dd {
		margin: 0;
		font-weight: 700;
	}
	.gesundheit {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-klein);
		background: var(--flaeche-zart);
	}
	.gesundheit :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--akzent);
	}
	.notfall {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
	}
	.abmelden {
		margin-left: auto;
		min-height: 32px;
		padding: 0 var(--abstand-2);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text-leise);
		font: inherit;
		font-size: var(--text-klein);
		cursor: pointer;
	}
	.abmelden:hover {
		color: var(--text);
		border-color: var(--text-leise);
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
	.schluss {
		font-size: var(--text-mittel);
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
		font-size: var(--text-lesen);
	}
	.stand li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 32px;
	}
	.stand li.drin {
		font-weight: 700;
	}
	.beendet {
		font-size: var(--text-mittel);
	}
	.wen {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.liste {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
		/* Dunkles Petrol: --akzent hätte auf der hellen Ockerfläche nur 4,3:1. */
		color: var(--text-stark);
	}
</style>
