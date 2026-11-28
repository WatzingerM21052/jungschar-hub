<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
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
	let offen = $state<string | null>(null);

	const treffer = $derived(
		filterSpiele(spiele, {
			suche,
			ort: ort === 'alle' ? null : ort,
			alter: alter === 'alle' ? null : Number(alter),
			maxDauer: dauer === 'alle' ? null : Number(dauer)
		})
	);
	const ortText = { drinnen: 'drinnen', draussen: 'draußen', beides: 'drinnen & draußen' };

	/*
	 * „Überrasch mich“ (User 28.11.): Ein Würfel rollt, dann klappt ein
	 * zufälliges Spiel aus den aktuellen Treffern auf, rückt ins Bild und
	 * leuchtet einmal kurz. Nie zweimal dasselbe hintereinander. Ohne
	 * Bewegung geht es sofort.
	 */
	let rollt = $state(false);
	let gezogen = $state<string | null>(null);
	let vorschlag = $state('');
	async function ueberraschen() {
		if (rollt || treffer.length === 0) return;
		const auswahl = treffer.length > 1 ? treffer.filter((s) => s.id !== offen) : treffer;
		const spiel = auswahl[Math.floor(Math.random() * auswahl.length)];
		const still = ruhig();
		if (!still) {
			rollt = true;
			await new Promise((r) => setTimeout(r, 650));
			rollt = false;
		}
		offen = spiel.id;
		gezogen = null;
		await tick();
		gezogen = spiel.id;
		vorschlag = `Wie wär’s mit „${spiel.titel}“?`;
		const karte = document.getElementById(`spiel-${spiel.id}`);
		karte?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
		karte?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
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
	<Leer
		titel="Kein Spiel gefunden"
		text="Probier einen anderen Filter oder ein anderes Suchwort."
	/>
{:else}
	<ul class="spiele">
		{#each treffer as s (s.id)}
			<li class={['karte', { gezogen: gezogen === s.id }]} id="spiel-{s.id}">
				<div class="oben">
					<!-- Kleines Bild für den Ort: Haus (drinnen), Baum (draußen) oder beides. -->
					<span class="ortbild {s.ort}" aria-hidden="true">
						{#if s.ort !== 'draussen'}<Icon name="start" groesse={22} />{/if}
						{#if s.ort !== 'drinnen'}<Icon name="tree-pine" groesse={22} />{/if}
					</span>
					<div class="kopf">
						{#if s.klassiker}<span class="klassiker">Hofkirchner Klassiker</span>{/if}
						<h2 tabindex="-1">{s.titel}</h2>
						<p class="kurz">{s.kurz}</p>
					</div>
				</div>
				<ul class="eckdaten" aria-label="Eckdaten">
					<li>{s.alterVon}–{s.alterBis} J.</li>
					<li>{ortText[s.ort]}</li>
					<li>{s.dauer} Min</li>
					<li>{s.gruppe}</li>
				</ul>
				<button
					type="button"
					class="aufklappen"
					aria-expanded={offen === s.id}
					onclick={() => (offen = offen === s.id ? null : s.id)}
				>
					{offen === s.id ? 'Weniger anzeigen' : 'So geht’s'}
				</button>
				{#if offen === s.id}
					<div class="details">
						<p>{s.ablauf}</p>
						{#if s.regeln?.length}
							<dl class="regeln">
								{#each s.regeln as r (r.titel)}
									<dt>{r.titel}</dt>
									<dd>{r.text}</dd>
								{/each}
							</dl>
						{/if}
						<p><strong>Material:</strong> {s.material.join(', ')}</p>
					</div>
				{/if}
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
		justify-content: space-between;
		gap: var(--abstand-3);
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
	.karte h2:focus {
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
		/*
		 * Zugeklappt sind die Karten einer Reihe gleich hoch (Sichtung 16.11.). Ist eine
		 * Anleitung offen, behält jede Karte ihre eigene Höhe, damit die Nachbarn nicht
		 * mitwachsen.
		 */
		.spiele:has(.details) {
			align-items: start;
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.oben {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
	}
	.ortbild {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-width: 48px;
		height: 48px;
		padding: 0 var(--abstand-2);
		border-radius: var(--radius-mittel);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.ortbild.draussen,
	.ortbild.beides {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.kopf {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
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
		align-self: flex-start;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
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
	.eckdaten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.eckdaten li {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.aufklappen {
		align-self: flex-start;
		/* Der Knopf sitzt unten, so stehen die Knöpfe einer Reihe auf einer Linie. */
		margin-top: auto;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		border: 1.5px solid var(--akzent);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.details {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
		padding-top: var(--abstand-3);
	}
	.details p {
		margin: 0;
		line-height: 1.6;
	}
	.regeln {
		display: grid;
		gap: var(--abstand-1);
		margin: 0;
	}
	.regeln dt {
		font-weight: 700;
	}
	.regeln dd {
		margin: 0 0 var(--abstand-2);
		line-height: 1.6;
	}
	.offiziell {
		padding-top: var(--abstand-5);
	}
	/* Aufklappen: Der Inhalt blendet sanft ein und rutscht ein Stück nach. */
	.details {
		animation: aufklappen 0.25s ease-out;
	}
	@keyframes aufklappen {
		from {
			opacity: 0;
			translate: 0 -6px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.details {
			animation: none;
		}
	}
</style>
