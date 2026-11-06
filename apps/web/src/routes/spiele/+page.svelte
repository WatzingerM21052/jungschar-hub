<script lang="ts">
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { filterSpiele, spiele } from '#lib/demo/spiele.ts';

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
	<FilterChips
		bezeichnung="Ort"
		optionen={[
			{ id: 'alle', label: 'Überall' },
			{ id: 'drinnen', label: 'Drinnen' },
			{ id: 'draussen', label: 'Draußen' }
		]}
		bind:wert={ort}
	/>
	<FilterChips
		bezeichnung="Alter"
		optionen={[
			{ id: 'alle', label: 'Jedes Alter' },
			{ id: '6', label: '6 Jahre' },
			{ id: '9', label: '9 Jahre' },
			{ id: '12', label: '12 Jahre' }
		]}
		bind:wert={alter}
	/>
	<FilterChips
		bezeichnung="Dauer"
		optionen={[
			{ id: 'alle', label: 'Jede Dauer' },
			{ id: '15', label: 'bis 15 Min' },
			{ id: '30', label: 'bis 30 Min' }
		]}
		bind:wert={dauer}
	/>
</div>

<p class="anzahl" role="status">{treffer.length} {treffer.length === 1 ? 'Spiel' : 'Spiele'}</p>

{#if treffer.length === 0}
	<Leer
		titel="Kein Spiel gefunden"
		text="Probier einen anderen Filter oder ein anderes Suchwort."
	/>
{:else}
	<ul class="spiele">
		{#each treffer as s (s.id)}
			<li class="karte">
				<div class="kopf">
					{#if s.klassiker}<span class="klassiker">Hofkirchner Klassiker</span>{/if}
					<h2>{s.titel}</h2>
					<p class="kurz">{s.kurz}</p>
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
	.anzahl {
		margin: 0 0 var(--abstand-2);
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
	.kopf {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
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
		min-height: 40px;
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
</style>
