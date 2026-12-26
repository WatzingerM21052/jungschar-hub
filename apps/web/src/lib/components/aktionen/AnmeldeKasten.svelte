<script lang="ts">
	import { resolve } from '$app/paths';
	import { schlussText, zeitraumText } from '#lib/aktionDatum.ts';
	import {
		kindAbmelden,
		kindAnmelden,
		meineAnmeldungen,
		type AnmeldeKind
	} from '#lib/anmeldung.svelte.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { angemeldetZahl } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import type { AktionDetail, AnmeldeStatus } from '#lib/demo/aktionen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { serverAktionen } from '#lib/echt/aktionen.svelte.ts';
	import { kontoVerwaltet } from '#lib/echt/offen.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import { istJungscharLeitung } from '#lib/verwaltung/rechte.ts';
	import AnmeldungenFehlen from './AnmeldungenFehlen.svelte';

	/*
	 * Anmeldung einer Aktion: Plätze, Stand der eigenen Kinder, An- und Abmelden
	 * mit Rückfrage. Eltern wählen das Kind, Mitglieder melden sich selbst an
	 * (Spez. §2). Eine Leitung mit Eltern-Konto meldet ihre Kinder hier ebenso an.
	 */
	let { aktion, status }: { aktion: AktionDetail; status: AnmeldeStatus } = $props();
	const uid = $props.id();
	const beendet = $derived(status === 'geschlossen');
	const kinder = $derived(meineAnmeldungen(aktion.id));
	const offen = $derived(kinder.filter((k) => k.stand === 'nicht'));

	// Vorbelegt mit dem Kind aus der Ansicht. Es kann vom vorigen Konto stammen
	// oder schon angemeldet sein: dann das erste freie, nie ein Knopf ohne Namen.
	let kindId = $state<string | null>(demo.kind);
	const gewaehlt = $derived(offen.find((k) => k.id === kindId) ?? offen[0]);
	const name = (k: AnmeldeKind | undefined) => (k?.selbst ? 'Mich' : (k?.vorname ?? ''));

	/** Steht beim Öffnen fest, damit der Dialog nach dem Anmelden nicht aufs nächste Kind springt. */
	let ziel = $state<AnmeldeKind & { warteliste: boolean }>();
	let anmeldenOffen = $state(false);
	let abmeldenOffen = $state(false);
	function fragen(k: AnmeldeKind, an: boolean) {
		ziel = { ...k, warteliste: status === 'warteliste' };
		if (an) anmeldenOffen = true;
		else abmeldenOffen = true;
	}
	const wen = $derived(ziel?.selbst ? 'Dich' : (ziel?.vorname ?? ''));

	// Testversion: Gesundheitsdaten fürs Küchenteam nur mit gültiger Einwilligung (Spez. §4.5).
	const gesundheitDa = $derived.by(() => {
		const kind = demo.kinder.find((k) => k.id === ziel?.id);
		return !!kind && gesundheitGueltig(kind.einwilligung, demoStichtag(tagSchluessel(demoJetzt())));
	});
	// Die Anmeldeliste sieht nur die Jungschar-Leitung, nicht „nur Minis“ (P0b).
	const listenLink = $derived.by(() => {
		if (geraet.echt) return kontoVerwaltet();
		const ich = demo.personen.find((p) => p.id === demo.ichId);
		return demo.rolle === 'leitung' && !!ich && istJungscharLeitung(ich);
	});
</script>

<StatusChip {status} />
{#if geraet.echt && !serverAktionen()}
	<AnmeldungenFehlen />
{:else}
	<Fortschritt angemeldet={angemeldetZahl(aktion)} plaetze={aktion.plaetze} />
{/if}
<p class="schluss">Anmeldeschluss: <strong>{schlussText(aktion)}</strong></p>
{#if listenLink}
	<a class="liste" href={resolve('/leitung/aktionen')}
		>Anmeldeliste im Leitungsraum <Icon name="chevron-right" groesse="1em" /></a
	>
{/if}
{#if kinder.length > 0}
	<ul class="stand" aria-label="Anmeldestand">
		{#each kinder as kind (kind.id)}
			{@const drin = kind.stand !== 'nicht'}
			<li class:drin>
				<span>
					{#if kind.selbst}
						{#if kind.stand === 'dabei'}Du bist angemeldet <Icon
								name="check"
								groesse="1em"
							/>{:else if drin}Du stehst auf der Warteliste{:else}Du bist nicht angemeldet{/if}
					{:else}
						{kind.vorname}
						{#if kind.stand === 'dabei'}<Icon name="check" groesse="1em" /> angemeldet{:else if drin}–
							auf der Warteliste{:else}– nicht angemeldet{/if}
					{/if}
				</span>
				{#if drin && !beendet}
					<button type="button" class="abmelden" onclick={() => fragen(kind, false)}
						>Abmelden</button
					>
				{/if}
			</li>
		{/each}
	</ul>
	{#if beendet}
		<p class="beendet">Anmeldung beendet. Fragen? Die Gruppenleitung hilft weiter.</p>
	{:else if gewaehlt}
		<div class="knoepfe">
			{#if offen.length > 1}
				<label class="wen" for="wen-{uid}">Wen anmelden?</label>
				<Klappwahl
					id="wen-{uid}"
					art="feld"
					wert={gewaehlt.id}
					optionen={offen.map((k) => ({ wert: k.id, text: k.vorname }))}
					onwahl={(w) => (kindId = w)}
				/>
			{/if}
			<Knopf variante="haupt" onclick={() => fragen(gewaehlt, true)}>
				{status === 'warteliste'
					? `${name(gewaehlt)} auf die Warteliste`
					: `${name(gewaehlt)} anmelden`}
			</Knopf>
		</div>
	{/if}
{/if}

<Bestaetigung
	bind:offen={anmeldenOffen}
	groesse="mittel"
	icon="calendar"
	titel={ziel?.warteliste ? `${wen} auf die Warteliste?` : `${wen} anmelden?`}
	bestaetigenText={ziel?.warteliste ? 'Auf die Warteliste' : 'Verbindlich anmelden'}
	rueckmeldung="zusagen"
	ansage={`${ziel?.selbst ? 'Du' : ziel?.vorname} ${
		ziel?.warteliste
			? `${ziel.selbst ? 'stehst' : 'steht'} auf der Warteliste`
			: `${ziel?.selbst ? 'bist' : 'ist'} angemeldet`
	}`}
	absenden={async () => ziel && kindAnmelden(aktion.id, ziel.id)}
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
	{#if geraet.echt}
		<!-- Die Küche bekommt hier noch keine Gesundheitsdaten (Entscheidung 0016). -->
		<p class="gesundheit">
			<Icon name="info" groesse={18} />
			Allergien gehen mit der Anmeldung nicht automatisch an die Küche. Sag sie bitte auch der Leitung.
		</p>
	{:else}
		<p class="gesundheit">
			<Icon name={gesundheitDa ? 'check' : 'info'} groesse={18} />
			{#if gesundheitDa}
				Allergien und Ernährung nimmt das Küchenteam von der Notfallkarte{ziel?.selbst
					? ''
					: ` von ${ziel?.vorname}`}.
			{:else}
				Ohne Einwilligung in Gesundheitsdaten sieht das Küchenteam keine Allergien. Du kannst sie
				jederzeit auf der Notfallkarte nachtragen.
			{/if}
		</p>
		{#if ziel && !ziel.selbst}
			<a class="notfall" href={resolve('/mehr/kinder/[kind]', { kind: ziel.id })}
				>Notfallkarte ansehen <Icon name="chevron-right" groesse="1em" /></a
			>
		{/if}
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={abmeldenOffen}
	gefaehrlich
	titel="{wen} abmelden?"
	erklaerung="Der Platz wird frei. Anmelden geht danach wieder, solange Plätze frei sind."
	bestaetigenText="Abmelden"
	rueckmeldung="absagen"
	absenden={async () => ziel && kindAbmelden(aktion.id, ziel.id)}
/>

<style>
	p {
		margin: 0;
		line-height: 1.6;
	}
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
