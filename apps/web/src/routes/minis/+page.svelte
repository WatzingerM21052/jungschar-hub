<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { dienstplan, glossar, ich, tauschboerse } from '#lib/demo/minis.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';

	type Bereich = 'meine' | 'plan' | 'tausch' | 'wissen';
	let bereich = $state<Bereich>('meine');

	// Lokaler Zustand der Demo: Tauschanfragen und Übernahmen werden nicht gespeichert.
	let angefragt = $state<string[]>([]);
	let uebernommen = $state<string[]>([]);

	const meineDienste = $derived(
		dienstplan.flatMap((g) =>
			g.dienste.filter((d) => d.mini === ich).map((d) => ({ gottesdienst: g, rolle: d.rolle }))
		)
	);
	const offeneTausche = $derived(tauschboerse.filter((t) => t.von !== ich));
	const gd = (id: string) => dienstplan.find((g) => g.id === id)!;
</script>

<svelte:head><title>Minis · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Minis" untertitel="Dienste, Tauschbörse und alles rund ums Ministrieren." />

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich"
		optionen={[
			{ id: 'meine', label: 'Meine Dienste' },
			{ id: 'plan', label: 'Dienstplan' },
			{ id: 'tausch', label: `Tausch (${offeneTausche.length})` },
			{ id: 'wissen', label: 'Was ist was?' }
		]}
		bind:wert={bereich}
	/>
</div>

{#if bereich === 'meine'}
	{#if meineDienste.length === 0}
		<Leer
			titel="Keine Dienste eingeteilt"
			text="Sobald du eingeteilt bist, steht der Dienst hier."
		/>
	{:else}
		<ul class="liste">
			{#each meineDienste as d (d.gottesdienst.id + d.rolle)}
				{@const schluessel = d.gottesdienst.id + d.rolle}
				<li class="karte">
					<div class="kopf">
						<span class="datum"
							>{formatTag(d.gottesdienst.start)} · {formatUhrzeit(d.gottesdienst.start)}</span
						>
						<span class="rolle">{d.rolle}</span>
					</div>
					<h2>{d.gottesdienst.titel}</h2>
					{#if angefragt.includes(schluessel)}
						<p class="status" role="status">
							Tausch angefragt. Die Minis werden benachrichtigt, die Mini-Verantwortlichen
							bestätigen.
							<button
								type="button"
								class="link"
								onclick={() => (angefragt = angefragt.filter((x) => x !== schluessel))}
								>Zurückziehen</button
							>
						</p>
					{:else}
						<button
							type="button"
							class="zweit"
							onclick={() => (angefragt = [...angefragt, schluessel])}>Tausch anfragen</button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
{:else if bereich === 'plan'}
	<div class="plan">
		{#each dienstplan as g (g.id)}
			<section class="karte" aria-labelledby="gd-{g.id}">
				<div class="kopf">
					<span class="datum">{formatTag(g.start)} · {formatUhrzeit(g.start)}</span>
				</div>
				<h2 id="gd-{g.id}">{g.titel}</h2>
				<ul class="dienste">
					{#each g.dienste as d, i (i)}
						<li class:ich={d.mini === ich} class:frei={!d.mini}>
							<span>{d.rolle}</span>
							<strong>{d.mini ?? 'noch frei'}</strong>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{:else if bereich === 'tausch'}
	<InfoBox
		>Tausch-Anfragen gehen immer an alle Minis der Gruppe, nie an eine einzelne Person. Die
		Mini-Verantwortlichen bestätigen jeden Tausch.</InfoBox
	>
	<ul class="liste abstand">
		{#each offeneTausche as t (t.id)}
			{@const g = gd(t.gottesdienstId)}
			<li class="karte">
				<div class="kopf">
					<span class="datum">{formatTag(g.start)} · {formatUhrzeit(g.start)}</span>
					<span class="rolle">{t.rolle}</span>
				</div>
				<h2>{t.von} sucht eine Vertretung</h2>
				<p class="leise">{g.titel}{t.grund ? ` · ${t.grund}` : ''}</p>
				{#if uebernommen.includes(t.id)}
					<p class="status" role="status">
						Danke! Du hast dich gemeldet. Die Mini-Verantwortlichen bestätigen den Tausch.
						<button
							type="button"
							class="link"
							onclick={() => (uebernommen = uebernommen.filter((x) => x !== t.id))}
							>Zurückziehen</button
						>
					</p>
				{:else}
					<button type="button" class="haupt" onclick={() => (uebernommen = [...uebernommen, t.id])}
						>Ich kann übernehmen</button
					>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="einleitung">
		Was machen die Minis eigentlich im Gottesdienst? Hier sind die wichtigsten Dinge einfach
		erklärt.
	</p>
	<dl class="glossar">
		{#each glossar as eintrag (eintrag.begriff)}
			<div class="karte">
				<dt>
					{eintrag.begriff}{#if eintrag.auch}<span class="auch"> · {eintrag.auch}</span>{/if}
				</dt>
				<dd>{eintrag.erklaerung}</dd>
			</div>
		{/each}
	</dl>
{/if}

<div class="offiziell">
	<OffiziellLink name="Mini-App der KJSÖ" url="https://einteilung.minis.at" />
</div>

<style>
	.werkzeug {
		padding-bottom: 18px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.abstand {
		margin-top: 14px;
	}
	.plan,
	.glossar {
		display: grid;
		gap: 12px;
		margin: 0;
	}
	@media (min-width: 760px) {
		.liste,
		.plan,
		.glossar {
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
			gap: 16px;
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
	}
	.datum {
		font-size: 13px;
		font-weight: 700;
		color: var(--text-leise);
	}
	.rolle {
		font-size: 12px;
		font-weight: 700;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
		line-height: 1.15;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.dienste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.dienste li {
		display: flex;
		justify-content: space-between;
		padding: 9px 0;
		border-top: 1px solid var(--farbe-linie);
		font-size: 15px;
	}
	.dienste li:first-child {
		border-top: none;
	}
	.dienste li.ich strong {
		color: var(--akzent);
	}
	.dienste li.frei strong {
		color: var(--zweit-text);
		font-weight: 500;
		font-style: italic;
	}
	button {
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.zweit,
	.haupt {
		align-self: flex-start;
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
	}
	.zweit {
		border: 1.5px solid var(--akzent);
		background: var(--flaeche);
		color: var(--akzent);
	}
	.haupt {
		border: none;
		background: var(--akzent);
		color: #ffffff;
	}
	.status {
		margin: 0;
		background: var(--akzent-hell);
		color: var(--navigation);
		border-radius: 14px;
		padding: 10px 12px;
		font-size: 14px;
	}
	.link {
		border: none;
		background: none;
		padding: 0 0 0 6px;
		color: var(--akzent);
		text-decoration: underline;
	}
	.einleitung {
		margin: 0 0 14px;
		color: var(--text-leise);
		max-width: 60ch;
	}
	dt {
		font-family: var(--schrift-anzeige);
		font-size: 21px;
	}
	.auch {
		font-family: var(--schrift-text);
		font-size: 14px;
		color: var(--text-leise);
	}
	dd {
		margin: 0;
		line-height: 1.55;
	}
	.offiziell {
		padding-top: 22px;
	}
</style>
