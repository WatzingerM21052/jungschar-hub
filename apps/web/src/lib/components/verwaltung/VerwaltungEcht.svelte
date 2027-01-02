<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { offeneRueckmeldungen } from '#lib/echt/feedback.svelte.ts';
	import { galerieLaden, serverGalerie } from '#lib/echt/galerie.svelte.ts';
	import { serverUebergabe, uebergabeLaden } from '#lib/echt/uebergabe.svelte.ts';
	import { gruppenBestand } from '#lib/echt/gruppenBestand.svelte.ts';
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { ANFRAGE_TAGE } from '#lib/testraum/anfragen.ts';
	import { uebersichtHolen, type Uebersicht } from '#lib/testraum/einladungen.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';
	import { papierkorbHolen, type PapierkorbStand } from '#lib/testraum/papierkorb.ts';
	import AnfragenAmServer from './AnfragenAmServer.svelte';
	import ErkennungSchalter from './ErkennungSchalter.svelte';
	import FotosSchalter from './FotosSchalter.svelte';
	import GruppenAmServer from './GruppenAmServer.svelte';
	import KontenAmServer from './KontenAmServer.svelte';
	import MailHinweis from './MailHinweis.svelte';
	import LoeschantraegeAmServer from './LoeschantraegeAmServer.svelte';
	import PapierkorbAmServer from './PapierkorbAmServer.svelte';
	import SicherungKarte from './SicherungKarte.svelte';
	import RueckmeldungenAmServer from './RueckmeldungenAmServer.svelte';
	import UebergabeAmServer from './UebergabeAmServer.svelte';

	/*
	 * „Verwaltung“ für echte Konten (Entscheidung 0021): derselbe Aufbau wie in der
	 * Testversion, Gruppen, Leitung und Anfragen kommen vom Server. „Konten“ mit
	 * den Familien sieht nur der Admin. Das Protokoll steht im ⋯-Menü.
	 */
	type Teil = 'gruppen' | 'leitung' | 'anfragen' | 'papierkorb' | 'rueckmeldungen' | 'konten';
	const TEILE: Teil[] = [
		'gruppen',
		'leitung',
		'anfragen',
		'papierkorb',
		'rueckmeldungen',
		'konten'
	];
	// Auch wenn die Seite schon offen ist: Glocke und Handy-Nachricht führen direkt zu einem Teil.
	const ausHash = $derived(page.url.hash.slice(1) as Teil);
	let gewaehlt = $derived<Teil>(TEILE.includes(ausHash) ? ausHash : 'gruppen');

	const b = gruppenBestand();
	let daten = $state.raw<Uebersicht>();
	let papierkorb = $state.raw<PapierkorbStand>();
	let absage = $state('');
	async function laden() {
		const [e, p] = await Promise.all([
			uebersichtHolen(),
			papierkorbHolen(),
			b.laden(),
			uebergabeLaden()
		]);
		if (e.art === 'ok') daten = e.daten;
		if (p) papierkorb = p;
		absage = e.art === 'ok' ? b.absage : fehlerText(e);
	}
	onMount(() => {
		void laden();
		// Steht der Schalter „Fotos in Alben“ auf ein?
		void galerieLaden();
	});
	let fotosOffen = $state(false);
	let erkennungOffen = $state(false);

	const teil = $derived(gewaehlt === 'konten' && !daten?.admin ? 'gruppen' : gewaehlt);
	const kinder = $derived(b.daten?.kinder.filter((k) => k.leitung && k.status === 'aktiv') ?? []);
	const antraege = $derived(papierkorb?.antraege ?? []);
	const uebergabe = $derived(serverUebergabe().antrag);
	const offeneAnfragen = $derived(
		(daten?.anfragen.length ?? 0) + antraege.length + Number(!!uebergabe)
	);
	let gruppen = $state<GruppenAmServer>();
</script>

<svelte:head><title>Verwaltung · Leitungsraum · Jungschar-Hub</title></svelte:head>

<FotosSchalter bind:offen={fotosOffen} />
<ErkennungSchalter bind:offen={erkennungOffen} an={!!b.daten?.erkennung} ongeaendert={b.laden} />
<SeitenKopf titel="Verwaltung">
	{#snippet aktionen()}
		{#if daten?.verwaltet && b.daten}
			{#if teil === 'gruppen'}
				<Knopf variante="haupt" onclick={() => gruppen?.neuOeffnen()}
					><Icon name="plus" groesse={18} /> Gruppe anlegen</Knopf
				>
			{:else if teil === 'leitung' && daten.admin}
				<Knopf
					variante="haupt"
					onclick={() => void goto(resolve('/konto/einladen?rolle=gl' as '/konto/einladen'))}
					><Icon name="plus" groesse={18} /> Person hinzufügen</Knopf
				>
			{:else if teil === 'anfragen' || teil === 'konten'}
				<Knopf variante="haupt" onclick={() => void goto(resolve('/konto/einladen'))}
					><Icon name="plus" groesse={18} /> Einladen</Knopf
				>
			{/if}
			<MehrMenue
				bezeichnung="Verwaltung"
				eintraege={[
					{
						text: 'Protokoll ansehen',
						icon: 'history',
						aktion: () => void goto(resolve('/leitung/verwaltung/protokoll'))
					},
					...(serverGalerie()?.admin
						? [
								{
									text: serverGalerie()?.fotos
										? 'Fotos in Alben ausschalten'
										: 'Fotos in Alben einschalten',
									icon: 'galerie' as const,
									aktion: () => (fotosOffen = true)
								}
							]
						: []),
					...(daten.admin
						? [
								{
									text: b.daten.erkennung
										? 'Fotos zum Erkennen ausschalten'
										: 'Fotos zum Erkennen einschalten',
									icon: 'person' as const,
									aktion: () => (erkennungOffen = true)
								}
							]
						: [])
				]}
			/>
		{/if}
	{/snippet}
</SeitenKopf>

{#if absage}
	<Leer titel="Gerade nicht erreichbar" text={absage}>
		{#snippet aktion()}
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		{/snippet}
	</Leer>
{:else if !daten || !b.daten}
	<Ladegeruest karten={2} />
{:else if !daten.verwaltet}
	<Leer
		bild="wegweiser"
		titel="Kein Zugriff"
		text="Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin."
	/>
{:else}
	<div {@attach randVerlauf} class="werkzeug">
		<Umschalter
			bezeichnung="Teil der Verwaltung"
			optionen={[
				{ id: 'gruppen', label: 'Gruppen' },
				{ id: 'leitung', label: 'Leitung' },
				{ id: 'anfragen', label: `Anfragen (${offeneAnfragen})` },
				{ id: 'papierkorb', label: 'Papierkorb' },
				{ id: 'rueckmeldungen', label: `Rückmeldungen (${offeneRueckmeldungen().length})` },
				...(daten.admin ? [{ id: 'konten' as const, label: 'Konten' }] : [])
			]}
			bind:wert={() => teil, (w) => (gewaehlt = w)}
		/>
	</div>

	{#if daten.admin}<MailHinweis />{/if}
	{#if teil === 'gruppen'}
		<GruppenAmServer
			bind:this={gruppen}
			bestand={b.daten}
			konten={daten.konten}
			admin={daten.admin}
			tage={papierkorb?.fristen.leitung}
			{laden}
		/>
	{:else if teil === 'leitung'}
		<KontenAmServer {daten} {laden} nurLeitung />
	{:else if teil === 'anfragen'}
		<!-- Immer da: Sonst verschwindet mit dem letzten Antrag auch ein offener Dialog samt Meldung. -->
		<LoeschantraegeAmServer {antraege} {laden} />
		<UebergabeAmServer {daten} {laden} />
		{#if daten.anfragen.length}
			<section class="karte" aria-label="Anfragen">
				<p>Ohne Antwort werden sie nach {ANFRAGE_TAGE} Tagen gelöscht.</p>
				<AnfragenAmServer {daten} {kinder} {laden} />
			</section>
		{:else if !offeneAnfragen}
			<Leer
				titel="Keine offenen Anfragen"
				text="Wer einen Gruppen-Code verwendet, erscheint hier."
			/>
		{/if}
	{:else if teil === 'papierkorb'}
		{#if papierkorb}
			<PapierkorbAmServer stand={papierkorb} {laden} />
			{#if papierkorb.admin}<SicherungKarte />{/if}
		{:else}
			<Leer titel="Gerade nicht erreichbar">
				{#snippet aktion()}
					<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
				{/snippet}
			</Leer>
		{/if}
	{:else if teil === 'rueckmeldungen'}
		<RueckmeldungenAmServer />
	{:else}
		<KontenAmServer {daten} {laden} />
	{/if}
{/if}

<style>
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.karte {
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	.karte p {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
</style>
