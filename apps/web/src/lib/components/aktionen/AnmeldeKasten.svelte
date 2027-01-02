<script lang="ts">
	import { resolve } from '$app/paths';
	import { schlussText, zeitraumText } from '#lib/aktionDatum.ts';
	import {
		kindAbmelden,
		kindAnmelden,
		anmeldeText,
		meineAnmeldungen,
		type AnmeldeKind
	} from '#lib/anmeldung.svelte.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { teamText } from '#lib/aktionTeams.ts';
	import { teamVomKind } from '#lib/demo/aktionTeams.svelte.ts';
	import { angemeldetZahl } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import type { AktionDetail, AnmeldeStatus } from '#lib/demo/aktionen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { serverAktionen } from '#lib/echt/aktionen.svelte.ts';
	import { kontoVerwaltet } from '#lib/echt/offen.svelte.ts';
	import { undListe } from '#lib/namenListe.ts';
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
	/** Geschwister, die im selben Dialog mitkommen, und wer davon schon durch ist. */
	let mit = $state<string[]>([]);
	let fertig = $state<string[]>([]);
	let anmeldenOffen = $state(false);
	let abmeldenOffen = $state(false);
	function fragen(k: AnmeldeKind, an: boolean) {
		ziel = { ...k, warteliste: status === 'warteliste' };
		mit = [];
		fertig = [];
		if (an) anmeldenOffen = true;
		else abmeldenOffen = true;
	}
	const wen = $derived(ziel?.selbst ? 'Dich' : (ziel?.vorname ?? ''));

	const nochOffen = $derived(kinder.filter((k) => !fertig.includes(k.id)));
	const weitere = $derived(nochOffen.filter((k) => k.id !== ziel?.id && k.stand === 'nicht'));
	/** Wen der Hauptknopf anmeldet, das gewählte Kind zuerst: Es bekommt den ersten freien Platz. */
	const wahl = $derived([
		...nochOffen.filter((k) => k.id === ziel?.id),
		...weitere.filter((k) => mit.includes(k.id))
	]);
	const namen = $derived(
		wahl.length > 1 || fertig.length ? undListe(wahl.map((k) => k.vorname)) || wen : wen
	);
	const frei = $derived(aktion.plaetze - angemeldetZahl(aktion));
	/** Was wirklich herausgekommen ist: Der Letzte kann auf der Warteliste gelandet sein. */
	const ergebnis = $derived(
		anmeldeText(
			kinder
				.filter((k) => fertig.includes(k.id))
				.map((k) => ({
					...k,
					stand: k.stand === 'wartet' || (!geraet.echt && ziel?.warteliste) ? 'wartet' : 'dabei'
				}))
		)
	);
	/** Eines nach dem anderen. Geht eines nicht, bleiben die anderen angemeldet und nur der Rest offen. */
	async function alleAnmelden(): Promise<string | undefined> {
		for (const k of [...wahl]) {
			const fehler = await kindAnmelden(aktion.id, k.id);
			if (fehler) return fertig.length ? `${ergebnis}. Bei ${k.vorname} nicht: ${fehler}` : fehler;
			fertig.push(k.id);
		}
	}

	// Gesundheitsdaten fürs Küchenteam nur mit gültiger Einwilligung (Spez. §4.5).
	function karteDa(id: string): boolean {
		if (geraet.echt) return !!serverAktionen()?.kinder.find((k) => k.id === id)?.karte;
		const kind = demo.kinder.find((k) => k.id === id);
		return !!kind && gesundheitGueltig(kind.einwilligung, demoStichtag(tagSchluessel(demoJetzt())));
	}
	const ohneKarte = $derived(wahl.filter((k) => !karteDa(k.id)));
	const gesundheitDa = $derived(ohneKarte.length === 0);
	/** Der Link zur Notfallkarte führt zum ersten Kind, bei dem sie fehlt. */
	const kartenKind = $derived(ohneKarte[0] ?? ziel);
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
			{@const team = kind.stand === 'dabei' ? teamVomKind(aktion.id, kind.id) : undefined}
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
					{#if team}
						<span class="team"><strong>{team.name}</strong>{teamText(team)}</span>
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
	titel={ziel?.warteliste ? `${namen} auf die Warteliste?` : `${namen} anmelden?`}
	bestaetigenText={ziel?.warteliste ? 'Auf die Warteliste' : 'Verbindlich anmelden'}
	rueckmeldung="zusagen"
	ansage={ergebnis}
	absenden={alleAnmelden}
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
	{#if weitere.length}
		<fieldset class="mit">
			<legend>Auch gleich anmelden</legend>
			{#each weitere as k (k.id)}
				<label><input type="checkbox" value={k.id} bind:group={mit} /> {k.vorname}</label>
			{/each}
		</fieldset>
	{/if}
	{#if !ziel?.warteliste && frei > 0 && wahl.length > frei}
		<p class="knapp" role="status">
			<Icon name="info" groesse={18} />
			{frei === 1 ? 'Nur noch 1 Platz ist' : `Nur noch ${frei} Plätze sind`} frei. {undListe(
				wahl.slice(frei).map((k) => k.vorname)
			)}
			{wahl.length - frei === 1 ? 'kommt' : 'kommen'} auf die Warteliste.
		</p>
	{/if}
	<p class="gesundheit">
		<Icon name={gesundheitDa ? 'check' : 'info'} groesse={18} />
		{#if gesundheitDa}
			Allergien und Ernährung nimmt das Küchenteam von der Notfallkarte{ziel?.selbst
				? ''
				: ` von ${undListe(wahl.map((k) => k.vorname)) || ziel?.vorname}`}.
		{:else if wahl.length > 1}
			Bei {undListe(ohneKarte.map((k) => k.vorname))} fehlt die Notfallkarte. Ohne sie weiß das Küchenteam
			nichts von Allergien. Füll sie bitte aus oder sag es der Leitung.
		{:else}
			Ohne Notfallkarte weiß das Küchenteam nichts von Allergien. Füll sie bitte aus oder sag es der
			Leitung.
		{/if}
	</p>
	{#if geraet.echt}
		<a class="notfall" href={resolve('/konto/kinder')}
			>Notfallkarte öffnen <Icon name="chevron-right" groesse="1em" /></a
		>
	{:else if kartenKind && !kartenKind.selbst}
		<a class="notfall" href={resolve('/mehr/kinder/[kind]', { kind: kartenKind.id })}
			>Notfallkarte ansehen <Icon name="chevron-right" groesse="1em" /></a
		>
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
	.mit {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--abstand-4);
		margin: 0 0 var(--abstand-3);
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.mit legend {
		padding: 0;
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.mit label {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		cursor: pointer;
	}
	.mit input {
		width: 20px;
		height: 20px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.knapp {
		margin: 0 0 var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-klein);
		background: var(--hinweis-flaeche);
		color: var(--text);
	}
	.knapp :global(svg) {
		vertical-align: -3px;
		color: var(--hinweis-text);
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
	.team {
		display: grid;
		margin-top: 2px;
		font-size: var(--text-mittel);
		font-weight: 400;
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
