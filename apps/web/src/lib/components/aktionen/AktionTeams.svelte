<script lang="ts">
	import { onMount } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import {
		aufteilen,
		TEAM_GRENZEN as G,
		teamText,
		type AktionTeam,
		type TeamEingabe
	} from '#lib/aktionTeams.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { darfAktionenPflegen } from '#lib/demo/aktionPflege.svelte.ts';
	import {
		demoTeamStand,
		insTeam,
		serverTeamStand,
		teamLoeschen,
		teamSpeichern,
		type TeamKind,
		type TeamStand
	} from '#lib/demo/aktionTeams.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';

	/*
	 * Gruppen beim Sternsingen, Ratschen und Ähnlichem (Entscheidung 0045): Wer
	 * geht mit wem, wo und wann? Die Leitung sieht hier nur Kinder, die sie leitet.
	 */
	let { aktion }: { aktion: AktionDetail } = $props();
	const uid = $props.id();
	const HOECHSTENS = 60;

	let geladen = $state<TeamStand>();
	let absage = $state('');
	async function laden() {
		if (!geraet.echt) return;
		const s = await serverTeamStand(aktion.id);
		if (typeof s === 'string') absage = s || 'Bitte versuche es noch einmal.';
		else [geladen, absage] = [s, ''];
	}
	onMount(laden);
	const stand = $derived(geraet.echt ? geladen : demoTeamStand(aktion.id));

	const teams = $derived(aktion.teams ?? []);
	const darf = $derived(darfAktionenPflegen());
	const imTeam = (id: string) => (stand?.kinder ?? []).filter((k) => k.team === id);
	const teamVon = (k: TeamKind) => teams.find((t) => t.id === k.team);
	const ohne = $derived((stand?.kinder ?? []).filter((k) => !teamVon(k)));

	async function zuteilen(kinder: string[], team: string): Promise<string | undefined> {
		const fehler = await insTeam(aktion.id, kinder, team);
		await laden();
		return fehler;
	}

	let teiltAuf = $state(false);
	async function alleAufteilen() {
		if (!stand || teiltAuf) return;
		teiltAuf = true;
		const plan = aufteilen(stand.kinder, teams);
		const wer = [...plan.values()].flat();
		let fehler: string | undefined;
		for (const [team, kinder] of plan) fehler ??= await insTeam(aktion.id, kinder, team);
		await laden();
		teiltAuf = false;
		if (fehler) melden(fehler);
		else
			melden(`${mehrzahl(wer.length, 'Kind', 'Kinder')} aufgeteilt.`, {
				rueckgaengig: () => void zuteilen(wer, '')
			});
	}

	// Gruppe anlegen oder ändern
	const leer = (): TeamEingabe => ({ name: '', gebiet: '', wann: '', begleitung: '' });
	let formOffen = $state(false);
	let form = $state(leer());
	let bearbeitet = $state<string>();
	let gesendet = $state(false);
	function oeffnen(t?: AktionTeam) {
		bearbeitet = t?.id;
		form = { ...leer(), ...t };
		gesendet = false;
		formOffen = true;
	}
	function pruefen() {
		gesendet = true;
		return teamSpeichern(aktion.id, form, bearbeitet);
	}
	function loeschen(t: AktionTeam) {
		const zurueck = teamLoeschen(aktion.id, t.id);
		if (zurueck) melden(`„${t.name}“ gelöscht.`, { rueckgaengig: zurueck });
	}

	// Kinder wählen
	let wahlOffen = $state(false);
	let wahlTeam = $state<AktionTeam>();
	let gewaehlt = $state<string[]>([]);
	let suche = $state('');
	function kinderWaehlen(t: AktionTeam) {
		wahlTeam = t;
		gewaehlt = imTeam(t.id).map((k) => k.id);
		suche = '';
		wahlOffen = true;
	}
	const klein = (t: string) => t.toLocaleLowerCase('de-AT').trim();
	/** Zuerst die eigenen und alle ohne Gruppe. Die Reihenfolge bleibt beim Anhaken gleich. */
	const auswahl = $derived(
		(stand?.kinder ?? [])
			.filter((k) => klein(`${k.name} ${k.gruppe}`).includes(klein(suche)))
			.map((k) => ({ ...k, rang: k.team === wahlTeam?.id ? 0 : teamVon(k) ? 2 : 1 }))
			.sort((a, b) => a.rang - b.rang)
	);
	async function wahlSpeichern(): Promise<string | undefined> {
		if (!wahlTeam) return;
		const vorher = imTeam(wahlTeam.id).map((k) => k.id);
		const raus = vorher.filter((id) => !gewaehlt.includes(id));
		const rein = gewaehlt.filter((id) => !vorher.includes(id));
		return (
			(raus.length ? await zuteilen(raus, '') : undefined) ??
			(rein.length ? await zuteilen(rein, wahlTeam.id) : undefined)
		);
	}
</script>

{#snippet namen(kinder: TeamKind[])}
	<ul class="namen">
		{#each kinder.slice(0, HOECHSTENS) as k (k.id)}<li>{k.name}</li>{/each}
		{#if kinder.length > HOECHSTENS}<li>und {kinder.length - HOECHSTENS} weitere</li>{/if}
	</ul>
{/snippet}

<section class="karte" aria-labelledby="teams-{uid}">
	<div class="kopf">
		<h2 id="teams-{uid}">Gruppen</h2>
		{#if darf && teams.length < G.teams}
			<Knopf onclick={() => oeffnen()}><Icon name="plus" groesse={18} />Neue Gruppe</Knopf>
		{/if}
	</div>
	{#if absage}
		<InfoBox art="fehlt" titel="Die Kinder laden nicht">
			{absage}
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		</InfoBox>
	{:else if !stand}
		<div role="status"><Ladegeruest /></div>
	{/if}
	{#if teams.length}
		<ul class="teams">
			{#each teams as t (t.id)}
				{@const kinder = imTeam(t.id)}
				<li>
					<div class="team-kopf">
						<h3>{t.name}</h3>
						{#if stand}<span class="zahl">{mehrzahl(kinder.length, 'Kind', 'Kinder')}</span>{/if}
						{#if darf}
							<MehrMenue
								bezeichnung={t.name}
								eintraege={[
									{ text: 'Bearbeiten', icon: 'pencil', aktion: () => oeffnen(t) },
									{ text: 'Löschen', icon: 'trash', gefahr: true, aktion: () => loeschen(t) }
								]}
							/>
						{/if}
					</div>
					{#if teamText(t)}<p class="leise">{teamText(t)}</p>{/if}
					{#if kinder.length}{@render namen(kinder)}{/if}
					{#if darf && stand?.kinder.length}
						<div>
							<Knopf aria-label="Kinder für {t.name} wählen" onclick={() => kinderWaehlen(t)}
								><Icon name="users" groesse={18} />Kinder wählen</Knopf
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<p class="leise">Noch keine Gruppen.</p>
	{/if}
	{#if stand && ohne.length && teams.length}
		<div class="ohne">
			<div class="team-kopf">
				<h3>Noch ohne Gruppe</h3>
				<span class="zahl">{mehrzahl(ohne.length, 'Kind', 'Kinder')}</span>
				{#if darf}
					<Knopf disabled={teiltAuf} onclick={() => void alleAufteilen()}>Aufteilen</Knopf>
				{/if}
			</div>
			{@render namen(ohne)}
		</div>
	{/if}
	{#if stand && stand.andere > 0}
		<p class="leise">Dazu {mehrzahl(stand.andere, 'Kind', 'Kinder')}, die du nicht leitest.</p>
	{/if}
</section>

<Bestaetigung
	bind:offen={formOffen}
	groesse="mittel"
	icon="users"
	titel={bearbeitet ? 'Gruppe bearbeiten' : 'Neue Gruppe'}
	erklaerung="Das sehen nur die Leitung und die Familien dieser Gruppe."
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={() => {}}
>
	<div class="felder">
		<Feld
			id="team-name-{uid}"
			label="Name"
			pflicht
			fehler={gesendet && !form.name.trim() ? 'Wie heißt die Gruppe?' : undefined}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.name}
					autocomplete="off"
					placeholder="z. B. Gruppe Caspar"
					bind:value={form.name}
				/>
			{/snippet}
		</Feld>
		<Feld id="team-gebiet-{uid}" label="Gebiet" hilfe="Nur Ortsteil oder Route, keine Adressen.">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.gebiet}
					autocomplete="off"
					placeholder="z. B. Ortsmitte und Siedlung"
					bind:value={form.gebiet}
				/>
			{/snippet}
		</Feld>
		<Feld id="team-wann-{uid}" label="Wann">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.wann}
					autocomplete="off"
					placeholder="z. B. Samstag, 9 bis 15 Uhr"
					bind:value={form.wann}
				/>
			{/snippet}
		</Feld>
		<Feld id="team-begleitung-{uid}" label="Begleitung">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.begleitung}
					autocomplete="off"
					placeholder="Wer geht mit?"
					bind:value={form.begleitung}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={wahlOffen}
	groesse="mittel"
	icon="users"
	titel={wahlTeam?.name ?? ''}
	bestaetigenText="Speichern ({gewaehlt.length})"
	absenden={wahlSpeichern}
	rueckmeldung="speichern"
>
	{#if (stand?.kinder.length ?? 0) > 10}
		<label class="suche">
			<Icon name="search" groesse={18} />
			<span class="unsichtbar">Kinder durchsuchen</span>
			<input type="search" placeholder="Name oder Gruppe" autocomplete="off" bind:value={suche} />
		</label>
	{/if}
	<ul class="wahl">
		{#each auswahl.slice(0, HOECHSTENS) as k (k.id)}
			<li>
				<label>
					<input type="checkbox" value={k.id} bind:group={gewaehlt} />
					<span class="wer">
						<strong>{k.name}</strong>
						<span class="leise">{k.gruppe}</span>
					</span>
					{#if k.rang === 2}<span class="schon">{teamVon(k)?.name}</span>{/if}
				</label>
			</li>
		{:else}
			<li class="leise">Niemand passt zu „{suche.trim()}“.</li>
		{/each}
	</ul>
	{#if auswahl.length > HOECHSTENS}
		<p class="leise">Die ersten {HOECHSTENS} von {auswahl.length}. Such nach einem Namen.</p>
	{/if}
</Bestaetigung>

<style>
	.karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	h2,
	h3,
	p,
	ul {
		margin: 0;
	}
	h2 {
		font-size: var(--text-h3);
	}
	h3 {
		min-width: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-lesen);
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	ul {
		padding: 0;
		list-style: none;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.teams {
		display: grid;
		gap: var(--abstand-3);
	}
	.teams > li,
	.ohne {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
	}
	.ohne {
		border-style: dashed;
	}
	@media (min-width: 720px) {
		.teams {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.team-kopf + .leise {
		margin-top: calc(-1 * var(--abstand-2));
	}
	.team-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
	}
	.zahl {
		margin-right: auto;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		white-space: nowrap;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.namen {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.namen li {
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		font-size: var(--text-mittel);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.felder {
		display: grid;
		gap: var(--abstand-3);
	}
	.wahl li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.wahl label {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		cursor: pointer;
	}
	.wahl input {
		flex: none;
		width: 24px;
		height: 24px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.wer {
		display: grid;
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.schon {
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--text);
		font-size: var(--text-klein);
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 44px;
		border: none;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
</style>
