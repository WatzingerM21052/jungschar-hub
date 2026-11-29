<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import MerkKnopf from '#lib/components/spiele/MerkKnopf.svelte';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import SpielEckdaten from '#lib/components/spiele/SpielEckdaten.svelte';
	import { anzahlGemerkt, istGemerkt } from '#lib/spiele/merkliste.svelte.ts';
	import Leer from '#lib/components/Leer.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { filterSpiele, spiele } from '#lib/demo/spiele.ts';
	import { ruhig } from '#lib/rueckmeldung.ts';
	import { tick } from 'svelte';

	let suche = $state('');
	let ort = $state<'alle' | 'drinnen' | 'draussen'>('alle');
	let alter = $state<'alle' | '6' | '9' | '12'>('alle');
	let dauer = $state<'alle' | '15' | '30'>('alle');
	/* Entwurfsrunde 30.11.: nur die gemerkten Spiele zeigen (Lesezeichen am Gerät). */
	let nurGemerkt = $state(false);
	const gemerktZahl = $derived(anzahlGemerkt());

	const treffer = $derived(
		filterSpiele(spiele, {
			suche,
			ort: ort === 'alle' ? null : ort,
			alter: alter === 'alle' ? null : Number(alter),
			maxDauer: dauer === 'alle' ? null : Number(dauer)
		}).filter((s) => !nurGemerkt || istGemerkt(s.id))
	);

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
		await tick();
		gezogen = spiel.id;
		vorschlag = `Wie wär’s mit „${spiel.titel}“?`;
		const karte = document.getElementById(`spiel-${spiel.id}`);
		karte?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
		karte?.querySelector<HTMLElement>('h2 a')?.focus({ preventScroll: true });
	}
</script>

<svelte:head><title>Spielesammlung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Spielesammlung"
	untertitel="Unsere eigenen Spiele für Gruppenstunde, Lager und Pfarrfest."
/>

<div class="filter">
	<label class="suche">
		<span class="unsichtbar">Spiele durchsuchen</span>
		<input type="search" placeholder="Spiel suchen …" bind:value={suche} />
	</label>
	<!-- Rework P11 (Review B2): drei kompakte Auswahlfelder in einer Zeile, die umbricht. -->
	<div class="auswahl">
		<label>
			<span>Ort</span>
			<select bind:value={ort}>
				<option value="alle">Überall</option>
				<option value="drinnen">Drinnen</option>
				<option value="draussen">Draußen</option>
			</select>
		</label>
		<label>
			<span>Alter</span>
			<select bind:value={alter}>
				<option value="alle">Jedes Alter</option>
				<option value="6">6 Jahre</option>
				<option value="9">9 Jahre</option>
				<option value="12">12 Jahre</option>
			</select>
		</label>
		<label>
			<span>Dauer</span>
			<select bind:value={dauer}>
				<option value="alle">Jede Dauer</option>
				<option value="15">bis 15 Min</option>
				<option value="30">bis 30 Min</option>
			</select>
		</label>
	</div>
</div>

<div class="anzahl-zeile">
	<p class="anzahl" role="status">{treffer.length} {treffer.length === 1 ? 'Spiel' : 'Spiele'}</p>
	<button
		type="button"
		class={['gemerkt-filter', { an: nurGemerkt }]}
		aria-pressed={nurGemerkt}
		onclick={() => (nurGemerkt = !nurGemerkt)}
	>
		<Icon name="bookmark" groesse={18} />
		Gemerkt{#if gemerktZahl > 0}<span class="zahl">{gemerktZahl}</span>{/if}
	</button>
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
		/>
	{:else}
		<Leer
			titel="Kein Spiel gefunden"
			text="Probier einen anderen Filter oder ein anderes Suchwort."
		/>
	{/if}
{:else}
	<ul class="spiele">
		{#each treffer as s (s.id)}
			<li class={['karte', { gezogen: gezogen === s.id }]} id="spiel-{s.id}">
				<!-- Entwurfsrunde 30.11. (A): Stimmungsbild aus den Daten, Lesezeichen in der Ecke. -->
				<div class="bild">
					<SpielBild spiel={s} />
					{#if s.klassiker}<span class="klassiker">Hofkirchner Klassiker</span>{/if}
				</div>
				<div class="merkplatz"><MerkKnopf id={s.id} titel={s.titel} /></div>
				<div class="koerper">
					<!-- Paket 4: Die ganze Karte öffnet die Detailseite (Link im Titel, Fläche per ::after). -->
					<h2><a href={resolve('/spiele/[id]', { id: s.id })}>{s.titel}</a></h2>
					<p class="kurz">{s.kurz}</p>
					<SpielEckdaten spiel={s} />
				</div>
			</li>
		{/each}
	</ul>
{/if}

<div class="offiziell">
	<OffiziellLink name="Spieledatenbank der Jungschar" url="https://spiele.wien.jungschar.at/" />
</div>

<style>
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding-bottom: var(--abstand-2);
	}
	.suche input {
		width: 100%;
		min-height: 48px;
		border-radius: var(--radius-pille);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		padding: 0 var(--abstand-5);
		font: inherit;
		color: var(--text);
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
		font-weight: 600;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.ueberraschen:hover {
		background: var(--farbe-petrol-50);
	}
	.ueberraschen:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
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
	.gemerkt-filter {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		margin-left: auto;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 600;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.gemerkt-filter:hover {
		background: var(--farbe-petrol-50);
	}
	.gemerkt-filter.an {
		background: var(--navigation);
		border-color: var(--navigation);
		color: #fff;
	}
	.gemerkt-filter.an :global(svg) {
		fill: currentColor;
	}
	.gemerkt-filter:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	.gemerkt-filter .zahl {
		min-width: 20px;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: var(--farbe-gelb);
		color: #3b2a00;
		font-size: 12px;
		text-align: center;
	}
	@media (prefers-reduced-motion: reduce) {
		.wuerfel.rollt,
		.karte.gezogen {
			animation: none;
		}
	}
	.anzahl {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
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
		overflow: hidden;
		display: flex;
		flex-direction: column;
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
		}
		.bild .klassiker {
			display: none;
		}
		.merkplatz {
			top: auto;
			bottom: 2px;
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
	.auswahl label {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	.auswahl select {
		font: inherit;
		font-weight: 700;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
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
	.offiziell {
		padding-top: var(--abstand-5);
	}
</style>
