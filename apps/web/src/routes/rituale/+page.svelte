<script lang="ts">
	import { kartenbilder } from '#lib/darstellung/kartenbilder.svelte.ts';
	import IdeenBild from '#lib/components/IdeenBild.svelte';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import IdeenReiter from '#lib/components/IdeenReiter.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import {
		RITUAL_ART_TEXT,
		RITUAL_WANN_TEXT,
		filterRituale,
		startRituale,
		type RitualArt,
		type RitualWann
	} from '#lib/demo/rituale.ts';
	import { anlassText } from '#lib/demo/gruppenstunden.ts';

	/*
	 * Rituale und Impulse (Block D, 15.12.): Bibliothek für Einstieg und
	 * Abschluss, gleiche Bedienung wie die anderen Sammlungen der Ideenkiste.
	 * In Gruppenstunden und Spielgeschichten wählt die Leitung sie je Phase.
	 */
	let suche = $state('');
	let wann = $state<RitualWann | 'alle'>('alle');
	let art = $state<RitualArt | 'alle'>('alle');
	let alter = $state<number | null>(null);

	const treffer = $derived(
		filterRituale(startRituale, {
			suche,
			wann,
			art,
			alter: typeof alter === 'number' && alter > 0 ? alter : null
		})
	);
	const gefiltert = $derived(suche.trim() !== '' || wann !== 'alle' || art !== 'alle' || !!alter);
	function zuruecksetzen() {
		suche = '';
		wann = 'alle';
		art = 'alle';
		alter = null;
	}

	const PRO_SEITE = 24;
	let seite = $state(0);
	listeMerken(
		() => ({ suche, wann, art, alter, seite }),
		(s) => ({ suche, wann, art, alter, seite } = s)
	);
	/** Zahl am Filterknopf (Handy); die Suche sieht man ja. */
	const aktiveFilter = $derived([wann !== 'alle', art !== 'alle', alter].filter(Boolean).length);
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(treffer.length / PRO_SEITE) - 1))
	);
	const sichtbar = $derived(treffer.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE));
	$effect(() => {
		void suche;
		void wann;
		void art;
		void alter;
		seite = 0;
	});
</script>

<svelte:head><title>Rituale · Jungschar-Hub</title></svelte:head>

<IdeenReiter aktuell="rituale" />
<SeitenKopf
	titel="Rituale"
	untertitel="Feste Anfänge und Abschlüsse für jede Stunde, dazu kurze Impulse zum Kirchenjahr."
/>

<div class="filter">
	<FilterLade aktiv={aktiveFilter}>
		{#snippet kopf()}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">Rituale durchsuchen</span>
				<input type="search" placeholder="Ritual suchen …" bind:value={suche} />
			</label>
		{/snippet}
		<div class="auswahl">
			<div class="wahl">
				<span aria-hidden="true">Wann</span>
				<Klappwahl
					aria-label="Wann in der Stunde"
					wert={wann}
					an={wann !== 'alle'}
					optionen={[
						{ wert: 'alle', text: 'Immer' },
						{ wert: 'einstieg', text: 'Einstieg' },
						{ wert: 'abschluss', text: 'Abschluss' }
					]}
					onwahl={(w) => (wann = w as typeof wann)}
				/>
			</div>
			<div class="wahl">
				<span aria-hidden="true">Art</span>
				<Klappwahl
					aria-label="Art"
					wert={art}
					an={art !== 'alle'}
					optionen={[
						{ wert: 'alle', text: 'Alles' },
						{ wert: 'ritual', text: 'Rituale' },
						{ wert: 'impuls', text: 'Impulse' }
					]}
					onwahl={(w) => (art = w as typeof art)}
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
		</div>
	</FilterLade>
</div>

<div class="anzahl-zeile">
	<p class="anzahl" role="status">
		{treffer.length}
		{treffer.length === 1 ? 'Eintrag' : 'Einträge'}
		{#if gefiltert && treffer.length}<FilterZuruecksetzen onclick={zuruecksetzen} />{/if}
	</p>
</div>

{#if treffer.length === 0}
	<Leer
		bild="lichtung"
		titel="Nichts gefunden"
		text="Probier einen anderen Suchbegriff oder weniger Filter."
	>
		{#snippet aktion()}<FilterZuruecksetzen onclick={zuruecksetzen} />{/snippet}
	</Leer>
{:else}
	<ul class="karten">
		{#each sichtbar as r (r.id)}
			<li class="karte" data-art={r.art}>
				{#if kartenbilder()}<IdeenBild idee={r} />{/if}
				<span class="band" aria-hidden="true">
					<Icon name={r.art === 'impuls' ? 'church' : 'flame'} groesse={18} />
					{RITUAL_ART_TEXT[r.art]} · {RITUAL_WANN_TEXT[r.wann]}
				</span>
				<div class="kopf">
					<h2><a href={resolve('/rituale/[id]', { id: r.id })}>{r.titel}</a></h2>
				</div>
				<p class="kurz">{r.kurz}</p>
				<ul class="eckdaten" aria-label="Eckdaten">
					<li><Icon name="smile" groesse={16} />{r.alterVon}–{r.alterBis} J.</li>
					<li><Icon name="clock" groesse={16} />{r.minuten} Min</li>
					{#if r.anlass}<li>
							<Icon name="calendar-days" groesse={16} />{anlassText(r.anlass)}
						</li>{/if}
					{#if r.material.length === 0}<li><Icon name="check" groesse={16} />Ohne Material</li>{/if}
				</ul>
			</li>
		{/each}
	</ul>
	{#if treffer.length > PRO_SEITE}
		<Blaettern
			seite={seiteJetzt}
			proSeite={PRO_SEITE}
			gesamt={treffer.length}
			was="Rituale"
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
	.karte {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-4) var(--abstand-4);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
	}
	/* Kein overflow: hidden (User 13.12.): sonst schneidet die Karte das ⋯-Menü ab.
	   Die offene Karte liegt über den Nachbarn, damit das Menü darüber aufklappt. */
	.karte:focus-within {
		z-index: 2;
	}
	.karte[data-art='ritual'] {
		--ton: var(--warnung-dunkel);
		--ton-flaeche: var(--warnung-flaeche);
	}
	.karte[data-art='impuls'] {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
	}
	.karte:hover,
	.karte:focus-within {
		border-color: var(--ton);
	}
	.band {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0 calc(-1 * var(--abstand-4));
		padding: var(--abstand-2) var(--abstand-4);
		border-radius: calc(var(--radius-gross) - 1px) calc(var(--radius-gross) - 1px) 0 0;
		background: var(--ton-flaeche);
		/* Kontrast-Scan 14.12.: reiner Ton war hell bei Bento/Klar zu schwach (4,2:1). */
		color: color-mix(in srgb, var(--ton) 78%, var(--text));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.kopf {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	/* Block C: Titel nimmt den Platz, Lesezeichen und ⋯ rücken zusammen nach rechts. */
	.kopf h2 {
		flex: 1;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	/* Die ganze Karte öffnet die Detailseite (Link im Titel, Fläche per ::after). */
	h2 a {
		color: var(--text);
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.kopf :global(.mehr-menue),
	.kopf :global(button) {
		position: relative;
		z-index: 1;
	}
	.kurz {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.eckdaten {
		list-style: none;
		margin: auto 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-3);
		font-size: var(--text-klein);
	}
	.eckdaten li {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.eckdaten :global(svg) {
		color: var(--ton);
	}
</style>
