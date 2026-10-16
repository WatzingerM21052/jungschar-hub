<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { meineMinis } from '#lib/demo/familie.ts';
	import { glossar, type Dienstrolle } from '#lib/demo/minis.ts';
	import {
		demo,
		dienstSchluessel,
		dienstZusagen,
		zusageZuruecknehmen,
		tauschAnfragen,
		tauschZurueckziehen,
		uebernahmeZurueckziehen,
		uebernehmen,
		type Tausch
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	// Wessen Dienste: Eltern die ihres Mini-Kindes, Jugendliche die eigenen (Spez. §2).
	// Die Leitung hat hier keine eigenen Dienste (das macht sie im Leitungsraum).
	const ich = $derived(meineMinis(demo.rolle)[0] ?? '');

	type Bereich = 'meine' | 'plan' | 'tausch' | 'wissen';
	let bereich = $state<Bereich>('meine');

	const meineDienste = $derived(
		demo.dienstplan.flatMap((g) =>
			g.dienste.filter((d) => d.mini === ich).map((d) => ({ gottesdienst: g, rolle: d.rolle }))
		)
	);
	const offeneTausche = $derived(demo.tausch.filter((t) => t.von !== ich));
	const gd = (id: string) => demo.dienstplan.find((g) => g.id === id)!;
	const angefragt = (gottesdienstId: string, rolle: Dienstrolle) =>
		demo.tausch.some(
			(t) => t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === ich
		);

	// Ein Dialog für alle verbindlichen Aktionen dieser Seite.
	type Frage = { titel: string; text: string; knopf: string; aktion: () => void };
	let frage = $state<Frage | null>(null);
	let frageOffen = $state(false);
	function fragen(f: Frage) {
		frage = f;
		frageOffen = true;
	}

	// Betrifft nur das eigene Kind: sofort, mit Rückgängig (Spez. §4.1).
	function binDa(gottesdienstId: string, rolle: Dienstrolle) {
		const umkehr = dienstZusagen(dienstSchluessel(gottesdienstId, rolle, ich));
		if (umkehr)
			melden(`Zugesagt: ${ich} ist am ${formatTag(gd(gottesdienstId).start)} da.`, {
				rueckgaengig: umkehr
			});
	}

	function tauschFragen(gottesdienstId: string, rolle: Dienstrolle) {
		const g = gd(gottesdienstId);
		fragen({
			titel: 'Tausch anfragen?',
			text: `${rolle} am ${formatTag(g.start)}: Die Anfrage geht an alle Minis der Gruppe. Bis jemand übernimmt und der Tausch bestätigt ist, bleibst du eingeteilt.`,
			knopf: 'Anfrage schicken',
			aktion: () => {
				tauschAnfragen(gottesdienstId, rolle, ich);
				melden('Tauschanfrage an die Minis der Gruppe geschickt.');
			}
		});
	}

	function uebernehmenFragen(t: Tausch) {
		const g = gd(t.gottesdienstId);
		fragen({
			titel: 'Dienst übernehmen?',
			text: `Du übernimmst ${t.rolle} am ${formatTag(g.start)} um ${formatUhrzeit(g.start)} Uhr für ${t.von}. Die Mini-Verantwortlichen bestätigen den Tausch, dann bist du eingeteilt.`,
			knopf: 'Ja, ich übernehme',
			aktion: () => {
				uebernehmen(t.id, ich);
				melden('Danke! Deine Meldung wartet auf Bestätigung.');
			}
		});
	}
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
				<li class="karte">
					<div class="kopf">
						<span class="datum"
							>{formatTag(d.gottesdienst.start)} · {formatUhrzeit(d.gottesdienst.start)}</span
						>
						<span class="rolle">{d.rolle}</span>
					</div>
					<h2>{d.gottesdienst.titel}</h2>
					{#if angefragt(d.gottesdienst.id, d.rolle)}
						<p class="status">
							Tausch angefragt. Die Minis werden benachrichtigt, die Mini-Verantwortlichen
							bestätigen.
							<button
								type="button"
								class="link"
								onclick={() => {
									tauschZurueckziehen(d.gottesdienst.id, d.rolle, ich);
									melden('Tauschanfrage zurückgezogen.');
								}}>Zurückziehen</button
							>
						</p>
					{:else if demo.zugesagt.includes(dienstSchluessel(d.gottesdienst.id, d.rolle, ich))}
						<p class="status">
							Zugesagt: {ich} ist da.
							<button
								type="button"
								class="link"
								onclick={() =>
									zusageZuruecknehmen(dienstSchluessel(d.gottesdienst.id, d.rolle, ich))}
								>Zurücknehmen</button
							>
						</p>
					{:else}
						<div class="knoepfe">
							<button
								type="button"
								class="zweit"
								onclick={() => tauschFragen(d.gottesdienst.id, d.rolle)}>Tausch anfragen</button
							>
							<button type="button" class="haupt" onclick={() => binDa(d.gottesdienst.id, d.rolle)}
								>Bin da</button
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
{:else if bereich === 'plan'}
	<div class="plan">
		{#each demo.dienstplan as g (g.id)}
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
				{#if ich && t.uebernimmt === ich}
					<p class="status">
						Danke! Du hast dich gemeldet. Die Mini-Verantwortlichen bestätigen den Tausch.
						<button
							type="button"
							class="link"
							onclick={() => {
								uebernahmeZurueckziehen(t.id);
								melden('Meldung zurückgezogen.');
							}}>Zurückziehen</button
						>
					</p>
				{:else if t.uebernimmt}
					<p class="leise">{t.uebernimmt} hat sich schon gemeldet.</p>
				{:else if ich}
					<button type="button" class="haupt" onclick={() => uebernehmenFragen(t)}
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

{#if frage}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={frage.titel}
		bestaetigenText={frage.knopf}
		onbestaetigen={frage.aktion}
	>
		{frage.text}
	</Bestaetigung>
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
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.knoepfe button {
		flex: 1 1 140px;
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
