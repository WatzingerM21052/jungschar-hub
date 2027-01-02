<script lang="ts">
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import IdeenReiter from '#lib/components/IdeenReiter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import GruppenstundeFormular from '#lib/components/gruppenstunden/GruppenstundeFormular.svelte';
	import GruppenstundeKarte from '#lib/components/gruppenstunden/GruppenstundeKarte.svelte';
	import GruppenstundeMenue from '#lib/components/gruppenstunden/GruppenstundeMenue.svelte';
	import LastMinute from '#lib/components/gruppenstunden/LastMinute.svelte';
	import GemerktFilter from '#lib/components/GemerktFilter.svelte';
	import { ideeGemerkt } from '#lib/spiele/merkliste.svelte.ts';
	import {
		ANLAESSE,
		ART_TEXT,
		ORT_TEXT,
		ZEITRAUM_TEXT,
		filterGruppenstunden,
		sortiereGruppenstunden,
		type GruppenstundenSortierung,
		zeitraumVon,
		type GruppenstundeArt,
		type Ort,
		type Zeitraum
	} from '#lib/demo/gruppenstunden.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Gruppenstunden (Ausbau 13.12.) und Basteln (eigener Reiter seit 1.1.):
	 * fertige Stunden in Phasen und Bastelideen, gleiche Bedienung wie die Spielesammlung (Suche mit
	 * Lupe, Klappwahl, Blättern). Alle lesen, die Leitung pflegt.
	 *
	 * „Wann“ kennt Zeiträume (Advent & Weihnachten …) und darunter die
	 * einzelnen Anlässe (1. Adventwoche, Nikolaus …); „Wo“ zeigt bei
	 * „Draußen“ auch alles, was drinnen wie draußen geht.
	 */
	let { basteln = false }: { basteln?: boolean } = $props();
	const titel = $derived(basteln ? 'Basteln' : 'Gruppenstunden');
	const alle = $derived(demo.gruppenstunden.filter((g) => (g.art === 'basteln') === basteln));
	const leitung = $derived(demo.rolle === 'leitung');
	let neuOffen = $state(false);
	let lastMinuteOffen = $state(false);
	/* Block C: Gemerktes am Gerät, wie in der Spielesammlung. */
	let nurGemerkt = $state(false);
	const gemerktZahl = $derived(alle.filter((g) => ideeGemerkt('gruppenstunde', g.id)).length);

	let suche = $state('');
	let art = $state<GruppenstundeArt | 'alle'>('alle');
	let wann = $state('alle');
	let ort = $state<Ort | 'alle' | 'daheim'>('alle');
	let alter = $state<number | null>(null);

	/* Sortierung (User 13.12.), gleich bedient wie in der Spielesammlung. */
	let sortierung = $state<GruppenstundenSortierung>('jahr');
	let absteigend = $state(false);
	const SORTIERUNG: { wert: GruppenstundenSortierung; text: string; auf: string; ab: string }[] = [
		{ wert: 'jahr', text: 'Im Jahreslauf', auf: 'Herbst bis Sommer', ab: 'Sommer bis Herbst' },
		{ wert: 'neu', text: 'Hinzugefügt', auf: 'Neueste zuerst', ab: 'Älteste zuerst' },
		{ wert: 'name', text: 'Name', auf: 'A bis Z', ab: 'Z bis A' },
		{ wert: 'dauer', text: 'Dauer', auf: 'Kürzeste zuerst', ab: 'Längste zuerst' },
		{ wert: 'alter', text: 'Alter', auf: 'Jüngste zuerst', ab: 'Älteste zuerst' }
	];
	const sortAktiv = $derived(SORTIERUNG.find((x) => x.wert === sortierung) ?? SORTIERUNG[0]);
	const sortText = $derived(
		sortierung === 'jahr' && !absteigend
			? 'Sortieren'
			: `${sortAktiv.text}: ${absteigend ? sortAktiv.ab : sortAktiv.auf}`
	);

	const gefiltertListe = $derived(
		filterGruppenstunden(alle, {
			suche,
			art,
			wann,
			ort,
			alter: typeof alter === 'number' && alter > 0 ? alter : null
		})
	);
	const treffer = $derived(
		sortiereGruppenstunden(
			gefiltertListe.filter((g) => !nurGemerkt || ideeGemerkt('gruppenstunde', g.id)),
			sortierung,
			absteigend
		)
	);
	const gefiltert = $derived(
		suche.trim() !== '' || art !== 'alle' || wann !== 'alle' || ort !== 'alle' || !!alter
	);
	function zuruecksetzen() {
		suche = '';
		art = 'alle';
		wann = 'alle';
		ort = 'alle';
		alter = null;
	}

	/* Wann: je Zeitraum zuerst „Alles in …“, darunter seine Anlässe; leere sind gesperrt. */
	const wannOptionen = $derived.by(() => {
		const da = new Set<string>(alle.map((g) => g.anlass));
		const raeume = Object.keys(ZEITRAUM_TEXT) as Zeitraum[];
		const gesperrt = (w: string, leer: boolean) => ({
			aus: w !== wann && leer,
			grund: 'noch nichts'
		});
		return [
			{ wert: 'alle', text: 'Ganzes Jahr' },
			...raeume.flatMap((z) => {
				const gruppe = ZEITRAUM_TEXT[z];
				const leer = !alle.some((g) => zeitraumVon(g.anlass) === z);
				const zeitraum = {
					wert: `zeit:${z}`,
					text: z === 'ganzjaehrig' ? 'Jederzeit' : `Alles in ${gruppe}`,
					gruppe,
					...gesperrt(`zeit:${z}`, leer)
				};
				if (z === 'ganzjaehrig') return [zeitraum];
				return [
					zeitraum,
					...ANLAESSE.filter((a) => a.zeitraum === z).map((a) => ({
						wert: `anlass:${a.id}`,
						text: a.text,
						gruppe,
						...gesperrt(`anlass:${a.id}`, !da.has(a.id))
					}))
				];
			})
		];
	});

	const PRO_SEITE = 24;
	let seite = $state(0);
	listeMerken(
		() => ({ nurGemerkt, suche, art, wann, ort, alter, sortierung, absteigend, seite }),
		(s) => ({ nurGemerkt, suche, art, wann, ort, alter, sortierung, absteigend, seite } = s),
		'/gruppenstunden'
	);
	/** Zahl am Filterknopf (Handy); die Suche sieht man ja. */
	const aktiveFilter = $derived(
		[art !== 'alle', wann !== 'alle', ort !== 'alle', alter].filter(Boolean).length
	);
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(treffer.length / PRO_SEITE) - 1))
	);
	const sichtbar = $derived(treffer.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE));
	$effect(() => {
		void suche;
		void art;
		void wann;
		void ort;
		void alter;
		void nurGemerkt;
		void sortierung;
		void absteigend;
		seite = 0;
	});
</script>

<svelte:head><title>{titel} · Jungschar-Hub</title></svelte:head>

<IdeenReiter aktuell={basteln ? 'basteln' : 'gruppenstunden'} />
<SeitenKopf {titel}>
	{#snippet aktionen()}
		{#if leitung}
			{#if !basteln}
				<Knopf onclick={() => (lastMinuteOffen = true)}
					><Icon name="zap" groesse={18} /> Last-Minute</Knopf
				>
			{/if}
			<Knopf variante="haupt" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={18} /> Idee anlegen</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>
{#if leitung}
	<!-- Nach dem Anlegen gleich zur neuen Idee: in der sortierten Liste
	     könnte sie sonst auf einer späteren Seite stehen. -->
	<GruppenstundeFormular
		bind:offen={neuOffen}
		{basteln}
		ongespeichert={(id) => goto(resolve('/gruppenstunden/[id]', { id }))}
	/>
	<LastMinute bind:offen={lastMinuteOffen} />
{/if}

<div class="filter">
	<FilterLade aktiv={aktiveFilter}>
		{#snippet kopf()}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">{titel} durchsuchen</span>
				<input type="search" placeholder="Idee suchen …" bind:value={suche} />
			</label>
		{/snippet}
		<div class="auswahl">
			{#if !basteln}
				<div class="wahl">
					<span aria-hidden="true">Art</span>
					<Klappwahl
						aria-label="Art"
						wert={art}
						an={art !== 'alle'}
						optionen={[
							{ wert: 'alle', text: 'Alles' },
							{ wert: 'gruppenstunde', text: ART_TEXT.gruppenstunde },
							{ wert: 'spielestunde', text: ART_TEXT.spielestunde }
						]}
						onwahl={(w) => (art = w as typeof art)}
					/>
				</div>
			{/if}
			<div class="wahl">
				<span aria-hidden="true">Wann</span>
				<Klappwahl
					aria-label="Wann im Jahr"
					wert={wann}
					icon="calendar-days"
					an={wann !== 'alle'}
					optionen={wannOptionen}
					listeMinBreite={280}
					onwahl={(w) => (wann = w)}
				/>
			</div>
			<div class="wahl">
				<span aria-hidden="true">Wo</span>
				<Klappwahl
					aria-label="Wo"
					wert={ort}
					an={ort !== 'alle'}
					optionen={[
						{ wert: 'alle', text: 'Egal' },
						{ wert: 'drinnen', text: ORT_TEXT.drinnen },
						{ wert: 'draussen', text: ORT_TEXT.draussen },
						...(basteln ? [{ wert: 'daheim', text: 'Auch daheim' }] : [])
					]}
					onwahl={(w) => (ort = w as typeof ort)}
				/>
			</div>
			<label class="zahl">
				<span>Alter</span>
				<input
					type="number"
					inputmode="numeric"
					min="3"
					max="99"
					placeholder="egal"
					bind:value={alter}
				/>
			</label>
			<MehrMenue
				filter
				bezeichnung="Sortieren"
				text={sortText}
				icon="arrow-up-down"
				eintraege={[]}
				abschnitte={[
					{
						abschnitt: 'Sortieren nach',
						wahl: SORTIERUNG.map((x) => ({
							text: x.text,
							gewaehlt: x.wert === sortierung,
							aktion: () => (sortierung = x.wert)
						}))
					},
					{
						abschnitt: 'Reihenfolge',
						wahl: [
							{ text: sortAktiv.auf, gewaehlt: !absteigend, aktion: () => (absteigend = false) },
							{ text: sortAktiv.ab, gewaehlt: absteigend, aktion: () => (absteigend = true) }
						]
					}
				]}
			/>
		</div>
	</FilterLade>
</div>

<div class="anzahl-zeile">
	<p class="anzahl" role="status">
		{treffer.length}
		{treffer.length === 1 ? 'Idee' : 'Ideen'}
		{#if gefiltert && treffer.length}<FilterZuruecksetzen onclick={zuruecksetzen} />{/if}
	</p>
	<GemerktFilter bind:an={nurGemerkt} zahl={gemerktZahl} />
</div>

{#if treffer.length === 0 && nurGemerkt && gemerktZahl === 0}
	<Leer
		titel="Noch nichts gemerkt"
		text="Tipp bei einer Idee auf das Lesezeichen, dann findest du sie hier wieder."
	>
		{#snippet aktion()}<FilterZuruecksetzen
				text="Alle zeigen"
				onclick={() => (nurGemerkt = false)}
			/>{/snippet}
	</Leer>
{:else if treffer.length === 0}
	<Leer
		bild="lichtung"
		titel="Nichts gefunden"
		text="Probier einen anderen Suchbegriff oder weniger Filter."
	>
		{#snippet aktion()}<FilterZuruecksetzen onclick={zuruecksetzen} />{/snippet}
	</Leer>
{:else}
	<ul class="karten">
		{#each sichtbar as g (g.id)}
			<GruppenstundeKarte gruppenstunde={g}>
				{#snippet menue()}{#if leitung}<GruppenstundeMenue gruppenstunde={g} />{/if}{/snippet}
			</GruppenstundeKarte>
		{/each}
	</ul>
	{#if treffer.length > PRO_SEITE}
		<Blaettern
			seite={seiteJetzt}
			proSeite={PRO_SEITE}
			gesamt={treffer.length}
			was={basteln ? 'Bastelideen' : 'Gruppenstunden'}
			onseite={(s) => (seite = s)}
		/>
	{/if}
{/if}

<style>
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding-bottom: var(--abstand-2);
		max-width: 1180px;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 25%, transparent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 46px;
		border: 0;
		background: transparent;
		font: inherit;
		color: var(--text);
	}
	.suche input:focus {
		outline: none;
	}
	.auswahl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-4);
	}
	.wahl,
	.zahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.zahl input {
		width: 5.5em;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-align: center;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.anzahl-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-2);
	}
	.anzahl {
		margin: var(--abstand-2) 0 var(--abstand-3);
		color: var(--text-leise);
		font-size: var(--text-klein);
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		max-width: 1180px;
	}
</style>
