<script lang="ts">
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { aktionArchiv, aktionVorbei } from '#lib/demo/archiv.svelte.ts';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import {
		AKTIONEN_PRO_SEITE,
		FILTER_TEXT,
		SORTIERUNG_TEXT,
		aktionenFiltern,
		type AktionenFilter,
		type AktionenSortierung
	} from '#lib/aktionenListe.ts';
	import { onMount } from 'svelte';
	import { anmeldeText, meineAnmeldungen } from '#lib/anmeldung.svelte.ts';
	import AnmeldungenFehlen from '#lib/components/aktionen/AnmeldungenFehlen.svelte';
	import { aktionenLaden, serverAktionen } from '#lib/echt/aktionen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { goto } from '$app/navigation';
	import AktionFormular from '#lib/components/aktionen/AktionFormular.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { darfAktionenPflegen } from '#lib/demo/aktionPflege.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import AktionEintrag from '#lib/components/aktionen/AktionEintrag.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { aktionStatus } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));
	let neuOffen = $state(false);

	// Familie und Jugend sehen in der Fußzeile den Stand der eigenen Kinder (Design-Runde D1).
	const angemeldetText = (aktion: AktionDetail): string =>
		demo.rolle === 'leitung' ? '' : anmeldeText(meineAnmeldungen(aktion.id));
	/** Echtes Konto ohne Verbindung: „keine Aktionen“ wäre falsch. */
	const nichtDa = $derived(geraet.echt && !serverAktionen());
	onMount(() => {
		if (geraet.echt) void aktionenLaden();
	});

	/*
	 * Suche, Filter, Sortierung und Blättern (User 5.12.: „falls mal 1000
	 * Einträge werden“). Vergangene Aktionen stehen im Archiv, darauf weist
	 * unten eine leise Zeile hin.
	 */
	let suche = $state('');
	let filter = $state<AktionenFilter>('alle');
	let sortierung = $state<AktionenSortierung>('datum');
	let seite = $state(0);
	listeMerken(
		() => ({ suche, filter, sortierung, seite }),
		(s) => ({ suche, filter, sortierung, seite } = s)
	);
	const filterOptionen = $derived(
		(Object.keys(FILTER_TEXT) as AktionenFilter[]).filter(
			(f) => f !== 'angemeldet' || demo.rolle !== 'leitung'
		)
	);
	const aktuelle = $derived(alleAktionen().filter((a) => !aktionVorbei(a)));
	const treffer = $derived(
		aktionenFiltern(
			aktuelle,
			{ suche, filter, sortierung },
			{
				status: (a) => aktionStatus(a, heute),
				dabei: (a) => angemeldetText(a) !== ''
			}
		)
	);
	const gefiltert = $derived(suche.trim() !== '' || filter !== 'alle');
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(treffer.length / AKTIONEN_PRO_SEITE) - 1))
	);
	const sichtbar = $derived(
		treffer.slice(seiteJetzt * AKTIONEN_PRO_SEITE, (seiteJetzt + 1) * AKTIONEN_PRO_SEITE)
	);
	const vergangen = $derived(aktionArchiv().length);
	// Kartenform aus den Einstellungen (User 6.12.): B „Eintrittskarte“ ist Standard.
	const form = $derived(design('aktionen'));

	function zuruecksetzen() {
		suche = '';
		filter = 'alle';
		seite = 0;
	}
</script>

<svelte:head><title>{wortschatz.aktionen.name} · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	archiv="aktionen"
	titel={wortschatz.aktionen.name}
	untertitel="Ausflüge, Sternsingen und Lager. Alles, wofür man sich anmelden kann."
>
	{#snippet aktionen()}
		{#if darfAktionenPflegen()}
			<Knopf variante="haupt" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={18} /> Aktion anlegen</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>
{#if darfAktionenPflegen()}
	<AktionFormular
		bind:offen={neuOffen}
		ongespeichert={(id) => goto(resolve('/aktionen/[id]', { id }))}
	/>
{/if}

<div class="werkzeuge">
	<FilterLade aktiv={filter !== filterOptionen[0] ? 1 : 0}>
		{#snippet kopf()}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">Aktionen durchsuchen</span>
				<input
					type="search"
					placeholder="Aktion suchen …"
					bind:value={suche}
					oninput={() => (seite = 0)}
				/>
			</label>
		{/snippet}
		<div class="auswahl wahl">
			<span aria-hidden="true">Zeigen</span>
			<Klappwahl
				aria-label="Zeigen"
				wert={filter}
				an={filter !== filterOptionen[0]}
				optionen={filterOptionen.map((f) => ({ wert: f, text: FILTER_TEXT[f] }))}
				onwahl={(w) => {
					filter = w as typeof filter;
					seite = 0;
				}}
			/>
		</div>
		<div class="auswahl wahl">
			<span aria-hidden="true">Sortieren</span>
			<Klappwahl
				aria-label="Sortieren"
				wert={sortierung}
				icon="arrow-up-down"
				optionen={Object.entries(SORTIERUNG_TEXT).map(([id, text]) => ({ wert: id, text }))}
				onwahl={(w) => {
					sortierung = w as typeof sortierung;
					seite = 0;
				}}
			/>
		</div>
	</FilterLade>
</div>
{#if gefiltert && treffer.length}
	<p class="anzahl" role="status">
		{treffer.length} von {aktuelle.length}
		{aktuelle.length === 1 ? 'Aktion' : 'Aktionen'}
		<FilterZuruecksetzen onclick={zuruecksetzen} />
	</p>
{/if}

{#if nichtDa}<AnmeldungenFehlen />{/if}
{#if treffer.length === 0 && (gefiltert || !nichtDa)}
	<Leer
		bild="lichtung"
		titel={gefiltert ? 'Keine Aktion passt' : 'Gerade keine Aktionen'}
		text={gefiltert
			? 'Probier einen anderen Suchbegriff oder zeig alle Aktionen.'
			: darfAktionenPflegen()
				? 'Leg mit „Aktion anlegen“ die erste an.'
				: 'Sobald die Leitung etwas ausschreibt, steht es hier.'}
	>
		{#snippet aktion()}
			{#if gefiltert}
				<button type="button" class="leise-knopf" onclick={zuruecksetzen}>Alle zeigen</button>
			{/if}
		{/snippet}
	</Leer>
{/if}

<ul class="liste" class:hoch={form !== 'ticket'}>
	<!-- Archiv (28.11.): Vorbei steht unten im Archiv, nicht mehr in der Liste. -->
	{#each sichtbar as aktion (aktion.id)}
		<li><AktionEintrag {aktion} {heute} dabei={angemeldetText(aktion)} /></li>
	{/each}
</ul>

{#if treffer.length > AKTIONEN_PRO_SEITE}
	<div class="blaettern">
		<Blaettern
			seite={seiteJetzt}
			proSeite={AKTIONEN_PRO_SEITE}
			gesamt={treffer.length}
			was="Aktionen"
			onseite={(s) => {
				seite = s;
				window.scrollTo({ top: 0 });
			}}
		/>
	</div>
{/if}

{#if vergangen > 0 && routeOffen('/archiv')}
	<p class="vergangen">
		<a href="{resolve('/archiv')}?bereich=aktionen"
			><Icon name="history" groesse={18} />Vergangene Aktionen im Archiv ({vergangen})<Icon
				name="chevron-right"
				groesse="1em"
			/></a
		>
	</p>
{/if}

<style>
	.werkzeuge {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--abstand-2) var(--abstand-3);
		margin-bottom: var(--abstand-3);
	}
	.suche {
		flex: 1 1 260px;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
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
		min-height: 42px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	/* Beschriftung links neben dem Feld, wie bei Kalender und Spielesammlung. */
	.auswahl {
		flex: 0 1 auto;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.anzahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0 0 var(--abstand-3);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.leise-knopf {
		min-height: 44px;
		padding: 0 var(--abstand-2);
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.blaettern {
		margin-top: var(--abstand-4);
	}
	.vergangen {
		margin: var(--abstand-4) 0 0;
	}
	.vergangen a {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text-leise);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	.vergangen a:hover {
		color: var(--akzent);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr));
			gap: var(--abstand-4);
		}
		/* Bühne und Programmheft sind hoch: am PC drei, schmaler zwei Spalten. */
		.liste.hoch {
			grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
		}
	}
</style>
