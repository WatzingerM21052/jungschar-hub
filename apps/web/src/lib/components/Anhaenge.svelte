<script lang="ts">
	import { onMount } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import DateienDialog, { type DokumentVorlage } from '#lib/components/bild/DateienDialog.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { anhangSenden } from '#lib/dateien.ts';
	import { dateigroesse } from '#lib/dateigroesse.ts';
	import { anhaenge, anhaengeLaden } from '#lib/echt/anhaenge.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		anhangAdresse,
		anhangNennen,
		anhangWeg,
		type Anhang,
		type AnhangOrt
	} from '#lib/testraum/anhaenge.ts';
	import { fehlerText, type Antwort } from '#lib/testraum/konto.ts';

	/*
	 * Anhänge bei einer Idee oder einem Extra-Dienst (Entscheidung 0029). Wer
	 * nur lesen darf, sieht die Liste, und ohne Anhang gar nichts.
	 */
	let {
		sammlung,
		ziel,
		aendern = false,
		erklaerung = '',
		vorlagen
	}: {
		sammlung: AnhangOrt;
		ziel: string;
		aendern?: boolean;
		/** Wer die Dateien sieht, steht so im Dialog. */
		erklaerung?: string;
		vorlagen?: readonly DokumentVorlage[];
	} = $props();

	const JE_ZIEL = 10;
	const uid = $props.id();
	const liste = $derived(anhaenge(sammlung, ziel));
	let fehlt = $state(false);
	const laden = async () => {
		fehlt = !(await anhaengeLaden(sammlung, ziel));
	};
	onMount(() => {
		if (!liste) void laden();
	});

	let dialogOffen = $state(false);
	let dabei = $state.raw<Anhang>();
	let nennenOffen = $state(false);
	let name = $state('');
	function nennen(a: Anhang) {
		dabei = a;
		name = a.name;
		nennenOffen = true;
	}
	/** Danach gilt immer die Liste vom Server, auch nach einem Fehler. */
	async function amServer(e: Promise<Antwort<unknown>>): Promise<string | undefined> {
		const antwort = await e;
		await laden();
		if (antwort.art === 'ok') return undefined;
		return antwort.art === 'nicht-gefunden'
			? 'Diesen Anhang gibt es nicht mehr.'
			: fehlerText(antwort);
	}
	async function loeschen(a: Anhang) {
		const nein = await amServer(anhangWeg(a.id, true));
		if (nein) return void melden(nein);
		melden(`„${a.name}“ gelöscht.`, {
			rueckgaengig: async () => {
				const doch = await amServer(anhangWeg(a.id, false));
				if (doch) melden(doch);
			}
		});
	}
</script>

{#if aendern || liste?.length}
	<div class="anhaenge">
		{#if fehlt && !liste}
			<p class="leise">Die Anhänge sind gerade nicht erreichbar.</p>
			<Knopf variante="leise" onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		{/if}
		{#if liste?.length}
			<ul>
				{#each liste as a (a.id)}
					<li>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Datei vom Server -->
						<a href={anhangAdresse(a.id)} download>
							<Icon name={a.typ === 'application/pdf' ? 'file-text' : 'galerie'} groesse={20} />
							<span class="worte"
								><strong>{a.name}</strong><small
									>{a.typ === 'application/pdf' ? 'PDF' : 'Bild'} · {dateigroesse(a.groesse)}</small
								></span
							>
							<Icon name="download" groesse={18} />
						</a>
						{#if aendern}
							<MehrMenue
								bezeichnung={a.name}
								eintraege={[
									{ text: 'Umbenennen', icon: 'pencil', aktion: () => nennen(a) },
									{ text: 'Löschen', icon: 'trash', gefahr: true, aktion: () => void loeschen(a) }
								]}
							/>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
		{#if aendern && liste && liste.length < JE_ZIEL}
			<Knopf variante="leise" onclick={() => (dialogOffen = true)}
				><Icon name="paperclip" groesse={18} /> Datei anhängen</Knopf
			>
		{/if}
	</div>
{/if}

{#if aendern}
	<DateienDialog
		bind:offen={dialogOffen}
		art="dokument"
		titel="Dateien anhängen"
		{erklaerung}
		hoechstens={JE_ZIEL - (liste?.length ?? 0)}
		{vorlagen}
		senden={(p) => anhangSenden(sammlung, ziel, p)}
		onfertig={(n) => {
			melden(`${mehrzahl(n, 'Datei', 'Dateien')} angehängt.`);
			void laden();
		}}
	/>
	<Bestaetigung
		bind:offen={nennenOffen}
		titel="Anhang umbenennen"
		bestaetigenText="Speichern"
		pruefen={() => !!name.trim()}
		absenden={async () => dabei && amServer(anhangNennen(dabei.id, name.trim()))}
	>
		<Feld
			id="anhang-{uid}"
			label="Name"
			fehler={name.trim() ? undefined : 'Bitte gib einen Namen ein.'}
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength="80" autocomplete="off" bind:value={name} />
			{/snippet}
		</Feld>
	</Bestaetigung>
{/if}

<style>
	.anhaenge {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
	}
	ul {
		list-style: none;
		width: 100%;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	a {
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-klein);
		color: inherit;
		text-decoration: none;
	}
	a:hover {
		background: var(--akzent-hell);
	}
	a > :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.worte {
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	strong {
		overflow-wrap: anywhere;
	}
	small,
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
</style>
