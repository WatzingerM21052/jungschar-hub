<script lang="ts">
	import { listeMerken } from '#lib/listeMerken.ts';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import GemerktFilter from '#lib/components/GemerktFilter.svelte';
	import { anzahlGemerkt, istGemerkt } from '#lib/spiele/merkliste.svelte.ts';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import IdeenReiter from '#lib/components/IdeenReiter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import SpielFormular from '#lib/components/spiele/SpielFormular.svelte';
	import SpielKarte, { spielKartenAufbau } from '#lib/components/spiele/SpielKarte.svelte';
	import SpielMenue from '#lib/components/spiele/SpielMenue.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { filterSpiele, sortiereSpiele, type SpielSortierung } from '#lib/demo/spiele.ts';
	import { alleOrte, klassikerOrte, klassikerText } from '#lib/demo/orte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { ruhig } from '#lib/rueckmeldung.ts';
	import { tick } from 'svelte';

	// User 30.11.: Die Leitung legt Spiele an, bearbeitet und löscht sie.
	const leitung = $derived(demo.rolle === 'leitung');
	let neuOffen = $state(false);

	let suche = $state('');
	let ort = $state<'alle' | 'drinnen' | 'draussen'>('alle');
	/* Frei eingebbar statt fester Stufen (User 30.11.); leer = egal. */
	let alter = $state<number | null>(null);
	let dauer = $state<number | null>(null);
	const zahl = (z: number | null | undefined) => (typeof z === 'number' && z > 0 ? z : null);
	/* Entwurfsrunde 30.11.: nur die gemerkten Spiele zeigen (Lesezeichen am Gerät). */
	let nurGemerkt = $state(false);
	/* Klassiker je Ort (12.12.): '' = alle Spiele, '*' = irgendein Klassiker, sonst ein Ort. */
	let klassiker = $state('');
	const klassikerWahl = $derived([
		{ wert: '', text: 'Alle Spiele' },
		{ wert: '*', text: 'Alle Klassiker' },
		...alleOrte(demo.spiele)
			.filter((o) =>
				demo.spiele.some((s) => klassikerOrte(s.klassiker).some((k) => k.ort === o.ort))
			)
			.map((o) => ({ wert: o.ort, text: klassikerText(o) }))
	]);
	const gefiltert = $derived(
		suche.trim() !== '' || ort !== 'alle' || klassiker !== '' || !!zahl(alter) || !!zahl(dauer)
	);
	function zuruecksetzen() {
		suche = '';
		ort = 'alle';
		klassiker = '';
		alter = null;
		dauer = null;
	}
	const gemerktZahl = $derived(anzahlGemerkt());

	/* Sortierung (User 30.11.): kompaktes Menü statt eines weiteren Auswahlfelds. */
	let sortierung = $state<SpielSortierung>('sammlung');
	let absteigend = $state(false);
	const SORTIERUNG: { wert: SpielSortierung; text: string; auf: string; ab: string }[] = [
		{ wert: 'sammlung', text: 'Unsere Reihenfolge', auf: 'Wie in der Sammlung', ab: 'Umgekehrt' },
		{ wert: 'name', text: 'Name', auf: 'A bis Z', ab: 'Z bis A' },
		{ wert: 'dauer', text: 'Dauer', auf: 'Kürzeste zuerst', ab: 'Längste zuerst' },
		{ wert: 'alter', text: 'Alter', auf: 'Jüngste zuerst', ab: 'Älteste zuerst' }
	];
	const sortAktiv = $derived(SORTIERUNG.find((s) => s.wert === sortierung) ?? SORTIERUNG[0]);
	const sortText = $derived(
		sortierung === 'sammlung' && !absteigend
			? 'Sortieren'
			: `${sortAktiv.text}: ${absteigend ? sortAktiv.ab : sortAktiv.auf}`
	);

	const treffer = $derived(
		sortiereSpiele(
			filterSpiele(demo.spiele, {
				suche,
				ort: ort === 'alle' ? null : ort,
				alter: zahl(alter),
				maxDauer: zahl(dauer)
			})
				.filter((s) => !nurGemerkt || istGemerkt(s.id))
				.filter((s) => {
					if (!klassiker) return true;
					const orte = klassikerOrte(s.klassiker);
					return klassiker === '*' ? orte.length > 0 : orte.some((o) => o.ort === klassiker);
				}),
			sortierung,
			absteigend
		)
	);

	/*
	 * Blättern (Regel „jede Größe passt“, Nacht-Durchsicht 6.12.): 24 Spiele je
	 * Seite statt aller 112 untereinander. Jeder Filter springt auf Seite 1.
	 */
	const SPIELE_PRO_SEITE = 24;
	let seite = $state(0);
	listeMerken(
		() => ({ suche, ort, alter, dauer, nurGemerkt, klassiker, sortierung, absteigend, seite }),
		(s) => ({ suche, ort, alter, dauer, nurGemerkt, klassiker, sortierung, absteigend, seite } = s)
	);
	/** Zahl am Filterknopf (Handy); die Suche sieht man ja. */
	const aktiveFilter = $derived(
		[ort !== 'alle', klassiker !== '', zahl(alter), zahl(dauer)].filter(Boolean).length
	);
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(treffer.length / SPIELE_PRO_SEITE) - 1))
	);
	const sichtbar = $derived(
		treffer.slice(seiteJetzt * SPIELE_PRO_SEITE, (seiteJetzt + 1) * SPIELE_PRO_SEITE)
	);
	$effect(() => {
		// Filter, Suche und Sortierung lesen, dann zurück auf Seite 1.
		void [suche, ort, alter, dauer, nurGemerkt, klassiker, sortierung, absteigend];
		seite = 0;
	});

	/*
	 * „Überrasch mich“ (User 28.11.): Ein Würfel rollt, dann rückt ein
	 * zufälliges Spiel aus den aktuellen Treffern ins Bild, leuchtet einmal
	 * kurz und bekommt den Fokus auf seinen Link (seit Paket 4 öffnet die
	 * Karte die Detailseite). Nie zweimal dasselbe hintereinander. Ohne
	 * Bewegung geht es sofort.
	 */
	let rollt = $state(false);
	let gezogen = $state<string | null>(null);
	let vorschlag = $state('');
	async function ueberraschen() {
		if (rollt || treffer.length === 0) return;
		const auswahl = treffer.length > 1 ? treffer.filter((s) => s.id !== gezogen) : treffer;
		const spiel = auswahl[Math.floor(Math.random() * auswahl.length)];
		const still = ruhig();
		if (!still) {
			rollt = true;
			await new Promise((r) => setTimeout(r, 650));
			rollt = false;
		}
		gezogen = null;
		// Das Spiel kann auf einer anderen Seite liegen.
		seite = Math.floor(treffer.indexOf(spiel) / SPIELE_PRO_SEITE);
		await tick();
		gezogen = spiel.id;
		vorschlag = `Wie wär’s mit „${spiel.titel}“?`;
		const karte = document.getElementById(`spiel-${spiel.id}`);
		// Mittig statt oben (User 30.11.): sonst verschwindet die Karte unter der Kopfleiste.
		karte?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
		karte?.querySelector<HTMLElement>('h2 a')?.focus({ preventScroll: true });
	}
	const aufbau = $derived(spielKartenAufbau());
</script>

<svelte:head><title>Spielesammlung · Jungschar-Hub</title></svelte:head>

<IdeenReiter aktuell="spiele" />
<SeitenKopf
	titel="Spielesammlung"
	untertitel="Unsere eigenen Spiele für Gruppenstunde, Lager und Pfarrfest."
>
	{#snippet aktionen()}
		{#if leitung}
			<Knopf variante="haupt" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={18} /> Spiel anlegen</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>
{#if leitung}<SpielFormular bind:offen={neuOffen} />{/if}

<div class="filter">
	<FilterLade aktiv={aktiveFilter}>
		{#snippet kopf()}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">Spiele durchsuchen</span>
				<input type="search" placeholder="Spiel suchen …" bind:value={suche} />
			</label>
		{/snippet}
		<!-- Rework P11 (Review B2): kompakte Felder in einer Zeile, die umbricht. Alter und Dauer frei (User 30.11.), dazu das Sortier-Menü. -->
		<div class="auswahl">
			<div class="wahl">
				<span aria-hidden="true">Ort</span>
				<Klappwahl
					aria-label="Ort"
					wert={ort}
					icon="map-pin"
					an={ort !== 'alle'}
					optionen={[
						{ wert: 'alle', text: 'Überall' },
						{ wert: 'drinnen', text: 'Drinnen' },
						{ wert: 'draussen', text: 'Draußen' }
					]}
					onwahl={(w) => (ort = w as typeof ort)}
				/>
			</div>
			<div class="wahl">
				<span aria-hidden="true">Klassiker</span>
				<Klappwahl
					aria-label="Klassiker"
					wert={klassiker}
					icon="star"
					an={klassiker !== ''}
					optionen={klassikerWahl}
					onwahl={(w) => (klassiker = w)}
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
			<label class="zahl">
				<span>Dauer bis</span>
				<input
					type="number"
					inputmode="numeric"
					min="1"
					max="240"
					step="5"
					placeholder="egal"
					bind:value={dauer}
				/>
				<span class="einheit">Min</span>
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
						wahl: SORTIERUNG.map((s) => ({
							text: s.text,
							gewaehlt: s.wert === sortierung,
							aktion: () => (sortierung = s.wert)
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
	<p class="anzahl" role="status">{treffer.length} {treffer.length === 1 ? 'Spiel' : 'Spiele'}</p>
	{#if gefiltert && treffer.length}<FilterZuruecksetzen onclick={zuruecksetzen} />{/if}
	<GemerktFilter bind:an={nurGemerkt} zahl={gemerktZahl} />
	{#if treffer.length > 1}
		<button type="button" class="ueberraschen" onclick={ueberraschen} aria-busy={rollt}>
			<svg class={['wuerfel', { rollt }]} viewBox="0 0 24 24" aria-hidden="true">
				<rect x="3.5" y="3.5" width="17" height="17" rx="4" />
				<circle cx="8.5" cy="8.5" r="1.4" />
				<circle cx="15.5" cy="8.5" r="1.4" />
				<circle cx="12" cy="12" r="1.4" />
				<circle cx="8.5" cy="15.5" r="1.4" />
				<circle cx="15.5" cy="15.5" r="1.4" />
			</svg>
			Überrasch mich
		</button>
	{/if}
</div>
<p class="unsichtbar" aria-live="polite">{vorschlag}</p>

{#if treffer.length === 0}
	{#if nurGemerkt && gemerktZahl === 0}
		<Leer
			titel="Noch nichts gemerkt"
			text="Tipp bei einem Spiel auf das Lesezeichen, dann findest du es hier wieder."
		>
			{#snippet aktion()}<FilterZuruecksetzen
					text="Alle zeigen"
					onclick={() => (nurGemerkt = false)}
				/>{/snippet}
		</Leer>
	{:else}
		<Leer
			titel="Kein Spiel gefunden"
			text="Probier einen anderen Filter oder ein anderes Suchwort."
		>
			{#snippet aktion()}<FilterZuruecksetzen onclick={zuruecksetzen} />{/snippet}
		</Leer>
	{/if}
{:else}
	<ul class={['spiele', aufbau]}>
		{#each sichtbar as s (s.id)}
			<SpielKarte spiel={s} id="spiel-{s.id}" gezogen={gezogen === s.id}>
				{#snippet menue()}{#if leitung}<SpielMenue spiel={s} />{/if}{/snippet}
			</SpielKarte>
		{/each}
	</ul>
	{#if treffer.length > SPIELE_PRO_SEITE}
		<div class="blaettern">
			<Blaettern
				seite={seiteJetzt}
				proSeite={SPIELE_PRO_SEITE}
				gesamt={treffer.length}
				was="Spiele"
				onseite={(s) => {
					seite = s;
					window.scrollTo({ top: 0 });
				}}
			/>
		</div>
	{/if}
{/if}

<style>
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding-bottom: var(--abstand-2);
	}
	/* Wie die anderen Suchfelder (Aktionen, Archiv): Lupe in der Pille. */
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
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.anzahl-zeile {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0 0 var(--abstand-2);
	}
	.ueberraschen {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.ueberraschen:hover {
		background: var(--flaeche-zart);
	}
	.ueberraschen:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	@media (max-width: 719px) {
		.anzahl-zeile {
			gap: var(--abstand-2);
		}
		.anzahl-zeile :global(.gemerkt-filter),
		.ueberraschen {
			padding: 0 var(--abstand-3);
		}
	}
	.wuerfel {
		width: 20px;
		height: 20px;
		flex: none;
	}
	.wuerfel rect {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
	}
	.wuerfel circle {
		fill: currentColor;
	}
	/* Der Würfel im Knopf kullert, der Knopf selbst bleibt stehen. */
	.wuerfel.rollt {
		animation: wuerfeln 0.65s cubic-bezier(0.3, 0, 0.3, 1);
	}
	@keyframes wuerfeln {
		0% {
			transform: rotate(0) scale(1);
		}
		30% {
			transform: rotate(200deg) scale(0.8);
		}
		70% {
			transform: rotate(330deg) scale(1.1);
		}
		100% {
			transform: rotate(360deg) scale(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wuerfel.rollt {
			animation: none;
		}
	}
	.anzahl {
		margin: 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	/* Wie auf /aktionen. */
	.blaettern {
		margin-top: var(--abstand-4);
	}
	.spiele {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.spiele {
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.auswahl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-4);
	}
	.auswahl label,
	.auswahl .wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.auswahl input {
		font: inherit;
		font-weight: 700;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
	}
	.auswahl input {
		width: 5.5em;
		text-align: center;
		/* Ohne Pfeilknöpfe: Im schmalen Feld verdecken sie sonst die Zahl. */
		appearance: textfield;
		-moz-appearance: textfield;
	}
	.auswahl input::-webkit-inner-spin-button,
	.auswahl input::-webkit-outer-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}
	.einheit {
		font-weight: 400;
	}
	.kartei {
		padding-top: var(--abstand-4);
		row-gap: var(--abstand-6);
	}
</style>
