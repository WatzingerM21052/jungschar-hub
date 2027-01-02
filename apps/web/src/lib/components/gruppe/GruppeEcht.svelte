<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import AbzeichenVergeben from '#lib/components/leitung/AbzeichenVergeben.svelte';
	import Anwesenheit from '#lib/components/leitung/Anwesenheit.svelte';
	import InfosSchicken from '#lib/components/leitung/InfosSchicken.svelte';
	import GruppenBild from '#lib/components/GruppenBild.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { gruppenBestand } from '#lib/echt/gruppenBestand.svelte.ts';
	import { serverQuelle } from '#lib/echt/gruppenQuelle.svelte.ts';
	import {
		alsWechselKind,
		ankommend,
		serverWechselQuelle,
		wechselLaden,
		wechselStand
	} from '#lib/echt/wechsel.svelte.ts';
	import { rechtFehlt } from '#lib/echt/offen.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import type { GruppenQuelle } from '#lib/gruppe/quelle.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { istJahreswechselZeit, jahreswechselVorschlaege } from '#lib/verwaltung/gruppen.ts';
	import AbzeichenAmKind from './AbzeichenAmKind.svelte';
	import Gruppenraum from './Gruppenraum.svelte';
	import GruppenLaden from './GruppenLaden.svelte';
	import Jahreswechsel from './Jahreswechsel.svelte';
	import WechselAnnehmen from './WechselAnnehmen.svelte';
	import KinderAmServer, { OHNE, WEG } from './KinderAmServer.svelte';

	/*
	 * „Gruppe“ für echte Konten (Entscheidung 0018): derselbe Aufbau und dieselben
	 * Teile wie in der Testversion, nur kommen Kinder, Anwesenheit und Abzeichen
	 * vom Server. „Aufnehmen“ steht unter „Einladen“.
	 */
	type Teil = 'ueberblick' | 'anwesenheit' | 'kinder' | 'abzeichen' | 'infos' | 'jahreswechsel';
	const TEILE: Teil[] = [
		'ueberblick',
		'anwesenheit',
		'kinder',
		'abzeichen',
		'infos',
		'jahreswechsel'
	];
	const ausHash = $derived(page.url.hash.slice(1) as Teil);
	let teil = $derived<Teil>(TEILE.includes(ausHash) ? ausHash : 'ueberblick');
	const heute = demoStichtag(tagSchluessel(new Date()));

	const b = gruppenBestand();
	onMount(() => {
		void b.laden();
		void wechselLaden();
	});
	let liste = $state<KinderAmServer>();
	/** Dialoge gehören zum Teil „Kinder“: In einem ausgeblendeten Teil sähe man sie nicht. */
	async function inDerListe(tun: (l: KinderAmServer) => void) {
		teil = 'kinder';
		await tick();
		if (liste) tun(liste);
	}

	let gewaehlt = $state(page.url.searchParams.get('gruppe') ?? '');
	const kinder = $derived(b.daten?.kinder.filter((k) => k.leitung) ?? []);
	const ohne = $derived(kinder.filter((k) => k.status === 'aktiv' && !k.gruppen.length).length);
	const weg = $derived(kinder.filter((k) => k.status === 'gesperrt').length);
	const optionen = $derived([
		...b.gruppen.map((g) => ({ id: g.id, label: g.name })),
		...(b.verwaltet && ohne ? [{ id: OHNE, label: `Ohne Gruppe (${ohne})` }] : []),
		...(b.verwaltet && weg ? [{ id: WEG, label: `Nicht mehr dabei (${weg})` }] : [])
	]);
	const auswahl = $derived(
		optionen.some((o) => o.id === gewaehlt) ? gewaehlt : (optionen[0]?.id ?? '')
	);
	const gruppe = $derived(b.gruppen.find((g) => g.id === auswahl));
	const sonder = $derived(auswahl === OHNE || auswahl === WEG);
	const anzahl = $derived(
		gruppe
			? kinder.filter((k) => k.status === 'aktiv' && k.gruppen.includes(gruppe.id)).length
			: auswahl === OHNE
				? ohne
				: weg
	);

	/* Anwesenheit und Abzeichen der Gruppe. Neu geladen, wenn sich Gruppe oder Kinder ändern. */
	let quelle = $state.raw<GruppenQuelle>();
	let fehler = $state('');
	let anfrage = 0;
	async function quelleLaden() {
		const diese = ++anfrage;
		fehler = '';
		if (quelle?.id !== gruppe?.id) quelle = undefined;
		if (!gruppe || !b.daten) return;
		const neu = await serverQuelle(gruppe, b.daten.kinder, b.verwaltet);
		if (diese !== anfrage) return;
		if ('fehler' in neu) fehler = neu.fehler;
		else quelle = neu;
	}
	$effect(() => {
		void [gruppe, b.daten];
		// Nur bei neuer Gruppe oder neuen Kindern, nicht bei allem, was beim Laden gelesen wird.
		untrack(() => void quelleLaden());
	});

	/* Jahreswechsel: im September und Oktober, sonst sobald jemand zu alt ist oder kommen soll. */
	const wechselQuelle = $derived(
		gruppe &&
			serverWechselQuelle(
				gruppe.id,
				() => kinder,
				(id) => void inDerListe((l) => l.kindOeffnen(id))
			)
	);
	const kommen = $derived(gruppe ? ankommend(gruppe.id) : []);
	const wechselOffen = $derived.by(() => {
		const s = wechselStand();
		if (!gruppe || !s) return 0;
		const zuAlt = jahreswechselVorschlaege(
			kinder.map(alsWechselKind),
			s.gruppen,
			gruppe.id,
			heute
		).filter((v) => !s.wechsel.some((w) => w.kind === v.kind.id));
		return zuAlt.length + kommen.length;
	});
	const wechselGruppe = $derived(wechselStand()?.gruppen.find((g) => g.id === gruppe?.id));

	const titel = $derived(
		gruppe
			? `Gruppe ${gruppe.name}`
			: auswahl === OHNE
				? 'Ohne Gruppe'
				: auswahl === WEG
					? 'Nicht mehr dabei'
					: 'Gruppe'
	);
	const alter = $derived(
		gruppe?.alterVon != null && gruppe.alterBis != null
			? `${gruppe.alterVon} bis ${gruppe.alterBis} Jahre · `
			: ''
	);
	const teile = $derived<{ id: Teil; label: string }[]>([
		{ id: 'ueberblick', label: 'Überblick' },
		{ id: 'anwesenheit', label: 'Anwesenheit' },
		{ id: 'kinder', label: `Kinder (${anzahl})` },
		{ id: 'abzeichen', label: 'Abzeichen' },
		{ id: 'infos', label: 'Infos' },
		...(istJahreswechselZeit(heute) || wechselOffen || teil === 'jahreswechsel'
			? [
					{
						id: 'jahreswechsel' as const,
						label: wechselOffen ? `Jahreswechsel (${wechselOffen})` : 'Jahreswechsel'
					}
				]
			: [])
	]);
</script>

<svelte:head><title>{titel} · Leitungsraum · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	{titel}
	untertitel={auswahl ? `${alter}${mehrzahl(anzahl, 'Kind', 'Kinder')}` : undefined}
>
	{#snippet bild()}
		{#if gruppe?.symbol}<GruppenBild name={gruppe.name} symbol={gruppe.symbol} groesse={56} />{/if}
	{/snippet}
	{#snippet aktionen()}
		{#if b.gruppen.length && !rechtFehlt('aufnehmen')}<Knopf
				variante="haupt"
				onclick={() => void inDerListe((l) => l.neuOeffnen())}>Kind anlegen</Knopf
			>{/if}
		{#if b.verwaltet}<Knopf onclick={() => void inDerListe((l) => l.gruppeOeffnen())}
				>Neue Gruppe</Knopf
			>{/if}
	{/snippet}
</SeitenKopf>

<GruppenLaden bestand={b}>
	{#snippet children(daten)}
		{#if optionen.length > 1}
			<div {@attach randVerlauf} class="werkzeug">
				<Umschalter
					bezeichnung="Gruppe"
					{optionen}
					bind:wert={() => auswahl, (w) => (gewaehlt = w)}
				/>
			</div>
		{/if}
		{#if gruppe}
			<div {@attach randVerlauf} class="werkzeug">
				<Umschalter bezeichnung="Teil der Gruppe" optionen={teile} bind:wert={teil} />
			</div>
		{:else if !sonder}
			<Leer
				titel="Noch keine Gruppe"
				text="Leg die erste Gruppe an. Danach kannst du Kinder eintragen und Familien einladen."
			/>
		{/if}

		<!-- Bleibt eingehängt, damit Suche und Blättern beim Wechsel der Teile gleich bleiben. -->
		<div hidden={!!gruppe && teil !== 'kinder'} class="liste">
			{#if auswahl || !b.gruppen.length}
				<KinderAmServer
					bind:this={liste}
					{daten}
					verwaltet={b.verwaltet}
					laden={b.laden}
					fest={auswahl}
					start={page.url.searchParams.get('kind') ?? undefined}
					ongruppe={(id) => (gewaehlt = id)}
				>
					{#snippet zusatz(kind)}
						{#if quelle}<AbzeichenAmKind {quelle} {kind} />{/if}
					{/snippet}
				</KinderAmServer>
			{/if}
		</div>

		{#if gruppe && teil === 'infos'}
			{#key gruppe.id}<InfosSchicken gruppen={[gruppe]} />{/key}
		{:else if gruppe && teil === 'jahreswechsel'}
			{#if !wechselStand()}
				<Ladegeruest karten={2} />
			{:else if wechselGruppe && wechselQuelle}
				{#if kommen.length}
					<WechselAnnehmen
						liste={kommen}
						gruppenname={(id) => wechselStand()?.gruppen.find((g) => g.id === id)?.name ?? ''}
						gesperrt={rechtFehlt('wechsel')}
						onfertig={() => Promise.all([b.laden(), wechselLaden()])}
					/>
				{/if}
				{#key gruppe.id}
					<Jahreswechsel gruppe={wechselGruppe} stichtag={heute} quelle={wechselQuelle} />
				{/key}
			{/if}
		{:else if gruppe && teil !== 'kinder'}
			{#if fehler}
				<Leer titel="Gerade nicht erreichbar" text={fehler}>
					{#snippet aktion()}
						<Knopf onclick={() => void quelleLaden()}>Noch einmal versuchen</Knopf>
					{/snippet}
				</Leer>
			{:else if !quelle}
				<Ladegeruest karten={2} />
			{:else}
				{#key quelle.id}
					{#if teil === 'ueberblick'}
						<Gruppenraum
							{quelle}
							{heute}
							onteil={(t) => {
								if (t !== 'aufnehmen') teil = t;
								window.scrollTo({ top: 0 });
							}}
						/>
					{:else if teil === 'anwesenheit'}
						<Anwesenheit {quelle} />
					{:else}
						<AbzeichenVergeben {quelle} />
					{/if}
				{/key}
			{/if}
		{/if}
	{/snippet}
</GruppenLaden>

<style>
	.werkzeug {
		margin: var(--abstand-4) 0;
		overflow-x: auto;
	}
	.liste {
		max-width: 960px;
	}
</style>
