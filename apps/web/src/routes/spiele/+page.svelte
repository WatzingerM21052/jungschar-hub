<script lang="ts">
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MerkKnopf from '#lib/components/spiele/MerkKnopf.svelte';
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import GemerktFilter from '#lib/components/GemerktFilter.svelte';
	import { kartenbilder } from '#lib/darstellung/kartenbilder.svelte.ts';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import SpielEckdaten from '#lib/components/spiele/SpielEckdaten.svelte';
	import { anzahlGemerkt, istGemerkt } from '#lib/spiele/merkliste.svelte.ts';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import IdeenReiter from '#lib/components/IdeenReiter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import SpielFormular from '#lib/components/spiele/SpielFormular.svelte';
	import SpielMenue from '#lib/components/spiele/SpielMenue.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { filterSpiele, sortiereSpiele, type SpielSortierung } from '#lib/demo/spiele.ts';
	import { alleOrte, klassikerKurz, klassikerOrte, klassikerText } from '#lib/demo/orte.ts';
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
	/*
	 * Design „Karteikarten“ (Entwurfsrunde 30.11., wählbar seit 6.12.): jedes
	 * Spiel als linierte Karteikarte mit Reiter nach Ort (drinnen, draußen,
	 * abends), ohne Stimmungsbild. Standard sind Karten mit farbigem Band;
	 * mit Bild, wenn es in den Einstellungen eingeschaltet ist (24.12.).
	 */
	const kartei = $derived(design('spiele') === 'kartei');
	const mitBild = $derived(kartenbilder() && !kartei);
	const ORT_ICON = { drinnen: 'start', draussen: 'tree-pine', beides: 'entdecken' } as const;
	const REITER = { drinnen: 'Drinnen', draussen: 'Draußen', beides: 'Überall' } as const;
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
	<ul class={['spiele', { kartei, schlicht: !kartei && !mitBild }]}>
		{#each sichtbar as s (s.id)}
			<li class={['karte', { gezogen: gezogen === s.id }]} id="spiel-{s.id}">
				<!-- Entwurfsrunde 30.11. (A): Stimmungsbild aus den Daten, Lesezeichen in der Ecke. -->
				{#if kartei}
					<span class={['reiter', s.abends ? 'abend' : s.ort]}
						>{s.abends ? 'Abends' : REITER[s.ort]}{#if klassikerOrte(s.klassiker).length}&nbsp;·
							Klassiker{/if}</span
					>
				{/if}
				{#if mitBild}
					<div class="bild">
						<SpielBild spiel={s} />
						{#if klassikerOrte(s.klassiker).length}<span class="klassiker"
								>{klassikerKurz(klassikerOrte(s.klassiker))}</span
							>{/if}
					</div>
				{:else if !kartei}
					<span class={['band', s.abends ? 'abend' : s.ort]}>
						<Icon name={s.abends ? 'moon' : ORT_ICON[s.ort]} groesse={18} />
						{[s.abends ? 'Abends' : REITER[s.ort], klassikerKurz(klassikerOrte(s.klassiker))]
							.filter(Boolean)
							.join(' · ')}
					</span>
				{/if}
				<div class="merkplatz"><MerkKnopf id={s.id} titel={s.titel} /></div>
				{#if leitung}<div class="menueplatz"><SpielMenue spiel={s} /></div>{/if}
				<div class="koerper">
					<!-- Paket 4: Die ganze Karte öffnet die Detailseite (Link im Titel, Fläche per ::after). -->
					<h2><a href={resolve('/spiele/[id]', { id: s.id })}>{s.titel}</a></h2>
					<p class="kurz">{s.kurz}</p>
					<SpielEckdaten spiel={s} />
				</div>
			</li>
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
	/* Am Handy passen Zahl, „Gemerkt“ und „Überrasch mich“ in eine Zeile. */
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
	/* Das gezogene Spiel leuchtet einmal kurz auf. */
	.karte.gezogen {
		animation: gezogen 1.6s ease-out;
	}
	@keyframes gezogen {
		0%,
		15% {
			box-shadow:
				0 0 0 3px var(--farbe-gelb),
				0 0 0 10px rgb(253 198 56 / 0.25);
		}
		100% {
			box-shadow:
				0 0 0 3px transparent,
				0 0 0 14px transparent;
		}
	}
	/* Die ganze Karte ist die Klickfläche des Titel-Links; nichts bewegt sich. */
	.karte {
		position: relative;
		transition: box-shadow 0.15s ease;
	}
	.karte:hover,
	.karte:has(h2 a:focus-visible) {
		box-shadow: 0 0 0 2px var(--akzent);
	}
	h2 a {
		color: inherit;
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius-gross);
	}
	h2 a:focus-visible {
		outline: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.wuerfel.rollt,
		.karte.gezogen {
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
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		display: flex;
		flex-direction: column;
	}
	/* Runde Ecken oben statt `overflow` an der Karte: sonst bleibt das ⋯-Menü darin gefangen. */
	.karte > .bild,
	.karte > .band {
		overflow: hidden;
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
	}
	.bild {
		position: relative;
		aspect-ratio: 16 / 7;
	}
	.merkplatz {
		position: absolute;
		top: 4px;
		right: 4px;
	}
	/* ⋯ der Leitung: links neben dem Lesezeichen, auf einem hellen Kreis über dem Bild. */
	.menueplatz {
		position: absolute;
		z-index: 2;
		top: 4px;
		right: 52px;
	}
	/* Offen: über den ⋯-Knöpfen der Karten darunter. */
	.menueplatz:has(:global([aria-expanded='true'])) {
		z-index: 5;
	}
	.menueplatz :global(.ausloeser) {
		/* Im Dunkeln dunkles Glas statt weißem Kreis (12.12.). */
		background: color-mix(in srgb, var(--flaeche) 92%, transparent);
		color: var(--text);
		border-radius: 50%;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.15);
	}
	.koerper {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}
	/* Am Handy eine kompakte Zeile: Bild links, Text rechts. */
	@media (max-width: 559px) {
		.karte {
			flex-direction: row;
		}
		.bild {
			flex: none;
			width: 104px;
			aspect-ratio: auto;
			--kinder: 0.62;
		}
		.bild .klassiker {
			display: none;
		}
		.merkplatz {
			top: auto;
			bottom: 2px;
		}
		.menueplatz {
			top: 2px;
			right: 2px;
		}
		.menueplatz :global(.ausloeser) {
			background: none;
			box-shadow: none;
		}
		.koerper {
			padding: var(--abstand-3) 48px var(--abstand-3) var(--abstand-3);
		}
		h2 {
			font-size: var(--text-h3);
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
	.klassiker {
		position: absolute;
		top: 12px;
		left: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 3px var(--abstand-3);
		border-radius: 0 var(--radius-pille) var(--radius-pille) 0;
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.kurz {
		margin: 0;
		color: var(--text-leise);
	}
	/* Ohne Bild (Standard seit 24.12.): Band nach Ort wie bei Ritualen und
	   Stunden, Lesezeichen und ⋯ daneben in der Titelzeile. */
	.band {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-4);
		background: var(--ton-flaeche);
		color: color-mix(in srgb, var(--ton) 78%, var(--text));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.band.drinnen {
		--ton: var(--zweit-text);
		--ton-flaeche: var(--zweit-flaeche);
	}
	.band.draussen {
		--ton: var(--erfolg);
		--ton-flaeche: color-mix(in srgb, var(--erfolg) 14%, var(--flaeche));
	}
	.schlicht .karte {
		flex-direction: column;
	}
	.schlicht .merkplatz {
		top: 38px;
		bottom: auto;
	}
	.schlicht .menueplatz {
		top: 38px;
		right: 48px;
	}
	.schlicht .menueplatz :global(.ausloeser) {
		background: none;
		box-shadow: none;
	}
	.schlicht .koerper {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}
	.schlicht h2 {
		padding-right: 76px;
	}
	/* Karteikarten: liniert, roter Randstrich, Reiter nach Ort. */
	.reiter {
		display: none;
	}
	.kartei {
		padding-top: var(--abstand-4);
		row-gap: var(--abstand-6);
	}
	.kartei .karte {
		overflow: visible;
		border-radius: 4px 4px 10px 10px;
		background-color: #fffdf7;
		background-image:
			linear-gradient(transparent 52px, #e7a3a0 52px 53px, transparent 53px),
			repeating-linear-gradient(transparent 0 23px, #dfe8ee 23px 24px);
		background-position:
			0 0,
			0 53px;
		box-shadow:
			0 2px 0 #e9dfc8,
			0 6px 14px rgb(110 82 38 / 0.1);
	}
	.kartei .karte:hover,
	.kartei .karte:has(h2 a:focus-visible) {
		box-shadow:
			0 0 0 2px var(--akzent),
			0 6px 14px rgb(110 82 38 / 0.1);
	}
	.kartei .reiter {
		position: absolute;
		top: -16px;
		left: 14px;
		display: flex;
		align-items: center;
		height: 17px;
		padding: 0 12px;
		border-radius: 6px 6px 0 0;
		color: #fff;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.reiter.drinnen {
		background: #8a6a2f;
	}
	.reiter.draussen {
		background: #3b7a3f;
	}
	.reiter.beides {
		background: var(--farbe-petrol-700);
	}
	.reiter.abend {
		background: #2c3d63;
	}
	.kartei .koerper {
		padding: var(--abstand-3) 56px var(--abstand-4) var(--abstand-4);
	}
	.kartei .kurz {
		padding-top: 4px;
	}
	.kartei .menueplatz {
		right: 48px;
	}
	.kartei .menueplatz :global(.ausloeser) {
		background: none;
		box-shadow: none;
	}
	@media (max-width: 559px) {
		.kartei .karte {
			flex-direction: column;
		}
		.kartei .merkplatz {
			top: 4px;
			bottom: auto;
		}
	}
</style>
