<script lang="ts">
	import { onMount } from 'svelte';
	import DruckDialog from '#lib/components/druck/DruckDialog.svelte';
	import ListeDruck from '#lib/components/druck/ListeDruck.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { serverAbmelden } from '#lib/echt/aktionen.svelte.ts';
	import { rechtFehlt } from '#lib/echt/offen.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { druckWahl } from '#lib/druckwahl.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		amServerDa,
		anmeldeAbsage,
		listeHolen,
		type Angemeldet,
		type AnmeldeListe
	} from '#lib/testraum/aktionen.ts';
	import { name } from '#lib/testraum/kinder.ts';
	import AktionAbzeichen from './AktionAbzeichen.svelte';

	/*
	 * Wer ist angemeldet (echte Konten, Entscheidung 0016)? Der Server schickt nur
	 * Kinder, die man leitet. Allergien stehen nur in der Küchenübersicht. Ab dem
	 * ersten Tag hakt man hier ab, wer wirklich da ist (Entscheidung 0038).
	 */
	let {
		aktion,
		druckbar = false,
		ongeaendert
	}: {
		aktion: AktionDetail;
		/** Nur wo sonst nichts gedruckt wird: Auf der Aktionsseite kämen die Namen mit aufs Infoblatt. */
		druckbar?: boolean;
		ongeaendert?: () => void;
	} = $props();
	const PRO_SEITE = 20;
	let liste = $state<AnmeldeListe>();
	let absage = $state('');
	let suche = $state('');
	let seite = $state(0);
	let ziel = $state<Angemeldet>();
	let abmeldenOffen = $state(false);
	let druckenOffen = $state(false);

	async function laden() {
		const e = await listeHolen(aktion.id);
		if (e.art === 'ok') liste = e.daten;
		absage = anmeldeAbsage(e) ?? '';
	}
	onMount(laden);

	const tag = $derived(aktion.beginn.slice(0, 10));
	const laeuft = $derived(tagSchluessel(new Date()) >= tag);
	const abhaken = $derived(laeuft && !rechtFehlt('anwesenheit'));
	const da = $derived((liste?.kinder ?? []).filter((k) => k.da).map((k) => k.kind));
	let abzeichenOffen = $state(false);
	/** Der Reihe nach, sonst überholt ein alter Haken einen neuen. */
	let kette: Promise<unknown> = Promise.resolve();
	function haken(kinder: string[], ist: boolean) {
		if (!liste || !kinder.length) return;
		liste.kinder = liste.kinder.map((k) => (kinder.includes(k.kind) ? { ...k, da: ist } : k));
		kette = kette.then(async () => {
			const e = await amServerDa(aktion.id, kinder, ist);
			if (e.art === 'ok') return;
			melden(`Das wurde nicht gespeichert. ${anmeldeAbsage(e) ?? ''}`.trim());
			await laden();
		});
	}

	function abmelden(k: Angemeldet) {
		ziel = k;
		abmeldenOffen = true;
	}

	const klein = (t: string) => t.toLocaleLowerCase('de-AT').trim();
	const treffer = $derived(
		(liste?.kinder ?? []).filter((k) =>
			klein(`${name(k)} ${k.gruppen.join(' ')}`).includes(klein(suche))
		)
	);
	const zeilen = $derived(treffer.slice(seite * PRO_SEITE, (seite + 1) * PRO_SEITE));
	const andere = $derived(liste ? liste.zahl - liste.kinder.length : 0);
</script>

{#snippet person(k: Angemeldet)}
	<span class="wer">
		<strong>{name(k)}</strong>
		<span class="leise"
			>{[
				...k.gruppen,
				k.wartet ? 'Warteliste' : 'Fixer Platz',
				...(laeuft && !abhaken && k.da ? ['war da'] : [])
			].join(' · ')}</span
		>
	</span>
{/snippet}

<section class="karte" aria-labelledby="anmeldeliste-titel">
	<h2 id="anmeldeliste-titel">Anmeldeliste{liste ? ` (${liste.kinder.length})` : ''}</h2>
	{#if absage}
		<InfoBox art="fehlt" titel="Die Liste lädt nicht">
			{absage}
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		</InfoBox>
	{:else if !liste}
		<div role="status"><Ladegeruest /></div>
	{:else}
		{#if liste.kinder.length > 10}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">Anmeldeliste durchsuchen</span>
				<input
					type="search"
					placeholder="Name oder Gruppe"
					autocomplete="off"
					bind:value={suche}
					oninput={() => (seite = 0)}
				/>
			</label>
		{/if}
		{#if laeuft && liste.kinder.length}
			<div class="dabei">
				<strong role="status">{da.length} von {liste.kinder.length} da</strong>
				{#if abhaken && da.length < liste.kinder.length}
					<Knopf
						onclick={() =>
							haken(
								liste!.kinder.filter((k) => !k.da && !k.wartet).map((k) => k.kind),
								true
							)}>Alle da</Knopf
					>
				{/if}
				{#if da.length && !rechtFehlt('abzeichen')}
					<Knopf onclick={() => (abzeichenOffen = true)}
						><Icon name="star" groesse={18} />Abzeichen vergeben</Knopf
					>
				{/if}
			</div>
		{/if}
		{#if zeilen.length}
			<ul>
				{#each zeilen as k (k.kind)}
					<li>
						{#if abhaken}
							<label class="zeile">
								<input
									type="checkbox"
									checked={k.da}
									onchange={(ev) => haken([k.kind], ev.currentTarget.checked)}
								/>
								{@render person(k)}
							</label>
							<MehrMenue
								bezeichnung={name(k)}
								eintraege={[{ text: 'Abmelden…', gefahr: true, aktion: () => abmelden(k) }]}
							/>
						{:else}
							<span class="platz" class:wartet={k.wartet}
								><Icon name={k.wartet ? 'clock' : 'circle-check'} groesse={18} /></span
							>
							{@render person(k)}
							<button type="button" aria-label="{name(k)} abmelden" onclick={() => abmelden(k)}
								>Abmelden</button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="leise">
				{suche.trim() ? `Niemand passt zu „${suche.trim()}“.` : 'Noch niemand angemeldet.'}
			</p>
		{/if}
		{#if treffer.length > PRO_SEITE}
			<Blaettern
				{seite}
				proSeite={PRO_SEITE}
				gesamt={treffer.length}
				was="Anmeldungen"
				onseite={(n) => (seite = n)}
			/>
		{/if}
		{#if andere > 0}
			<p class="leise">Dazu {mehrzahl(andere, 'Kind', 'Kinder')} aus anderen Gruppen.</p>
		{/if}
		{#if druckbar && liste.kinder.length}
			<div>
				<Knopf onclick={() => (druckenOffen = true)}
					><Icon name="printer" groesse={18} />Liste drucken</Knopf
				>
			</div>
		{/if}
	{/if}
</section>

<Bestaetigung
	bind:offen={abmeldenOffen}
	gefaehrlich
	titel="{ziel ? name(ziel) : ''} abmelden?"
	erklaerung="Der Platz wird frei. Sag bitte auch der Familie Bescheid."
	bestaetigenText="Abmelden"
	rueckmeldung="absagen"
	absenden={async () => ziel && serverAbmelden(aktion.id, ziel.kind)}
	onbestaetigen={() => {
		void laden();
		ongeaendert?.();
	}}
/>

{#if laeuft}<AktionAbzeichen bind:offen={abzeichenOffen} kinder={da} datum={tag} />{/if}

{#if druckbar && liste}
	<DruckDialog bind:offen={druckenOffen} />
	<ListeDruck
		{aktion}
		liste={liste.kinder.map((k) => ({
			id: k.kind,
			name: name(k),
			gruppe: k.gruppen.join(', '),
			wartet: k.wartet
		}))}
		{andere}
		bunt={druckWahl.farbe === 'bunt'}
	/>{/if}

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
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--text-h3);
	}
	ul {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 56px;
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	li:first-child {
		border-top: none;
	}
	.platz {
		display: inline-flex;
		color: var(--akzent);
	}
	.platz.wartet,
	.leise {
		color: var(--text-leise);
	}
	.leise {
		font-size: var(--text-mittel);
	}
	.wer {
		display: grid;
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.dabei {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.dabei strong {
		margin-right: auto;
	}
	.zeile {
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
		min-height: 52px;
		cursor: pointer;
	}
	.zeile input {
		flex: none;
		width: 24px;
		height: 24px;
		margin: 0;
		accent-color: var(--akzent);
	}
	li > button {
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text-leise);
		font: inherit;
		font-size: var(--text-mittel);
		cursor: pointer;
	}
	li > button:hover {
		border-color: var(--text-leise);
		color: var(--text);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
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
