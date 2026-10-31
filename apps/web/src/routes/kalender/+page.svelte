<script lang="ts">
	import FilterChips from '#lib/components/FilterChips.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import KindAuswahl from '#lib/components/KindAuswahl.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { gruppenMarke, gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import {
		demoStichtag,
		sondergruppen,
		type Gruppe,
		type Sondergruppe
	} from '#lib/demo/termine.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { kinderDesKontos, kinderFuer, termineFuer } from '#lib/demo/familie.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { abTag, monatsRaster, nachTag, tagSchluessel } from '#lib/kalender.ts';

	type Ansicht = 'liste' | 'monat';
	type Filter = 'alle' | 'meine' | Gruppe;

	const heute = demoStichtag(tagSchluessel(new Date()));
	let ansicht = $state<Ansicht>('liste');
	let filter = $state<Filter>('alle');
	let monat = $state({ jahr: 2026, monat: 9 }); // Oktober 2026 (Testdaten)
	let gewaehlterTag = $state<string | null>(null);
	let aboHinweis = $state(false);

	// Eltern filtern nach Kind, Jugendliche sehen nur das Eigene, die Leitung filtert nach Gruppe.
	const sichtbar = $derived(termineFuer(demo.termine, demo.rolle, demo.kind));
	// GL zugleich Elternteil: zusätzlich die Auswahl „Meine Kinder“ (Termine der
	// Gruppen der eigenen Kinder und Aktionen, für die sie angemeldet sind).
	const mitMeinenKindern = $derived(navRolle() === 'leitung' && !!kontoSicht().elternKonto);
	const gefiltert = $derived(
		demo.rolle !== 'leitung' || filter === 'alle'
			? sichtbar
			: filter === 'meine'
				? sichtbar.filter((t) => kinderFuer(t, kinderDesKontos()).length > 0)
				: sichtbar.filter((t) => t.gruppe === filter)
	);
	const liste = $derived(nachTag(abTag(gefiltert, heute)));
	const raster = $derived(monatsRaster(monat.jahr, monat.monat));
	const proTag = $derived(new Map(nachTag(gefiltert).map((g) => [g.tag, g.termine])));
	const tagesTermine = $derived(gewaehlterTag ? (proTag.get(gewaehlterTag) ?? []) : []);

	// Filter und Legende: die Jungschar-Gruppen aus dem Zustand, dann die Sondergruppen.
	const gruppenOptionen = $derived([
		...demo.gruppen.map((g) => g.id),
		...(Object.keys(sondergruppen) as Sondergruppe[])
	]);
	const filterOptionen = $derived([
		{ id: 'alle' as const, label: 'Alle' },
		...(mitMeinenKindern ? [{ id: 'meine' as const, label: 'Meine Kinder' }] : []),
		// Sondergruppen als Mehrzahl („Aktionen“), die Legende behält die Marke („Aktion“).
		...gruppenOptionen.map((id) => ({
			id,
			label: Object.hasOwn(sondergruppen, id) ? gruppenName(id) : gruppenMarke(id)
		}))
	]);

	const monatsTitel = $derived(
		new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' }).format(
			new Date(monat.jahr, monat.monat, 1)
		)
	);
	const tagTitel = (tag: string) =>
		new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' }).format(
			new Date(tag + 'T12:00')
		);

	function blaettern(richtung: number) {
		const d = new Date(monat.jahr, monat.monat + richtung, 1);
		monat = { jahr: d.getFullYear(), monat: d.getMonth() };
		gewaehlterTag = null;
	}
</script>

<svelte:head><title>Kalender · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Kalender" untertitel="Alle Termine eurer Gruppen, der Minis und der Pfarre.">
	{#snippet aktionen()}
		<button
			type="button"
			class="abo"
			onclick={() => (aboHinweis = !aboHinweis)}
			aria-expanded={aboHinweis}
		>
			Im Handy-Kalender abonnieren
		</button>
	{/snippet}
</SeitenKopf>

{#if aboHinweis}
	<div class="abstand">
		<InfoBox titel="Kalender-Abo">
			Im Echtbetrieb bekommst du hier einen persönlichen Link für Google-, Apple- oder
			Outlook-Kalender. Er enthält nur Titel, Zeit und Ort, keine Namen, und du kannst ihn jederzeit
			zurückziehen.
		</InfoBox>
	</div>
{/if}

<div class="werkzeuge">
	<Umschalter
		bezeichnung="Ansicht"
		optionen={[
			{ id: 'liste', label: 'Liste' },
			{ id: 'monat', label: 'Monat' }
		]}
		bind:wert={ansicht}
	/>
	{#if demo.rolle === 'eltern'}
		<KindAuswahl />
	{:else if demo.rolle === 'leitung'}
		<FilterChips bezeichnung="Termine von" optionen={filterOptionen} bind:wert={filter} />
	{/if}
</div>

{#if ansicht === 'liste'}
	{#if liste.length === 0}
		<Leer titel="Keine Termine" text="Für diese Auswahl ist gerade nichts geplant." />
	{:else}
		<div class="tage">
			{#each liste as gruppe (gruppe.tag)}
				<section aria-labelledby="tag-{gruppe.tag}">
					<h2 id="tag-{gruppe.tag}" class="tag">{tagTitel(gruppe.tag)}</h2>
					<ul class="termine">
						{#each gruppe.termine as termin (termin.id)}
							<TerminZeile {termin} />
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	{/if}
{:else}
	<section class="monat" aria-label="Monatsansicht {monatsTitel}">
		<div class="monat-kopf">
			<button type="button" class="pfeil" onclick={() => blaettern(-1)} aria-label="Voriger Monat"
				>‹</button
			>
			<h2>{monatsTitel}</h2>
			<button type="button" class="pfeil" onclick={() => blaettern(1)} aria-label="Nächster Monat"
				>›</button
			>
		</div>
		<div class="raster" role="grid">
			<div class="wochentage" role="row">
				{#each ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as wt (wt)}<span role="columnheader"
						>{wt}</span
					>{/each}
			</div>
			{#each raster as woche, i (i)}
				<div class="woche" role="row">
					{#each woche as tag (tagSchluessel(tag))}
						{@const schluessel = tagSchluessel(tag)}
						{@const anzahl = proTag.get(schluessel)?.length ?? 0}
						<button
							type="button"
							role="gridcell"
							class="tagfeld"
							class:fremd={tag.getMonth() !== monat.monat}
							class:heute={schluessel === heute}
							class:gewaehlt={schluessel === gewaehlterTag}
							aria-label="{tagTitel(schluessel)}{anzahl
								? `, ${anzahl} Termin${anzahl > 1 ? 'e' : ''}`
								: ''}"
							onclick={() => (gewaehlterTag = schluessel)}
						>
							<span class="zahl">{tag.getDate()}</span>
							{#if anzahl}
								<span class="punkte" aria-hidden="true">
									{#each proTag.get(schluessel) ?? [] as t (t.id)}<i class="punkt gruppe-{t.gruppe}"
										></i>{/each}
								</span>
							{/if}
						</button>
					{/each}
				</div>
			{/each}
		</div>
		<ul class="legende" aria-label="Farben im Kalender">
			{#each gruppenOptionen as id (id)}
				<li><i class="punkt gruppe-{id}" aria-hidden="true"></i>{gruppenMarke(id)}</li>
			{/each}
		</ul>
	</section>

	<div class="tagesliste" aria-live="polite">
		{#if gewaehlterTag}
			<h2 class="tag">{tagTitel(gewaehlterTag)}</h2>
			{#if tagesTermine.length}
				<ul class="termine">
					{#each tagesTermine as termin (termin.id)}<TerminZeile {termin} />{/each}
				</ul>
			{:else}
				<Leer titel="An diesem Tag ist nichts geplant." />
			{/if}
		{:else}
			<p class="tipp">Tippe auf einen Tag, um seine Termine zu sehen.</p>
		{/if}
	</div>
{/if}

<style>
	.abstand {
		padding-bottom: 16px;
	}
	.abo {
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
		border: 1.5px solid var(--akzent);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.werkzeuge {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: flex-end;
		padding-bottom: 18px;
	}
	.werkzeuge :global(.filter) {
		flex: 1 1 260px;
		min-width: 0;
	}
	.tage {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.tag {
		margin: 0 0 8px;
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
		text-transform: none;
	}
	.termine {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.monat {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 16px;
	}
	.monat-kopf {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding-bottom: 10px;
	}
	.monat-kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.pfeil {
		width: 44px;
		height: 44px;
		border-radius: 50%;
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		font-size: 22px;
		cursor: pointer;
		color: var(--text);
	}
	.wochentage,
	.woche {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
	}
	.wochentage span {
		text-align: center;
		font-size: 12px;
		font-weight: 700;
		color: var(--text-leise);
		padding: 4px 0;
	}
	.woche {
		margin-top: 4px;
	}
	.tagfeld {
		aspect-ratio: 1;
		max-height: 84px;
		border: none;
		border-radius: 14px;
		background: var(--hintergrund);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		font: inherit;
		cursor: pointer;
		color: var(--text);
		min-width: 0;
	}
	@media (min-width: 760px) {
		.tagfeld {
			aspect-ratio: auto;
			height: 76px;
			max-height: none;
		}
	}
	.tagfeld.fremd {
		opacity: 0.4;
	}
	.tagfeld.heute .zahl {
		background: var(--akzent);
		color: #ffffff;
	}
	.tagfeld.gewaehlt {
		outline: 2px solid var(--akzent);
	}
	.zahl {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		font-size: 14px;
	}
	.punkte {
		display: flex;
		gap: 3px;
	}
	.punkt {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--akzent);
	}
	/* Eigene Farbe für Füchse, sonst gleich mit dem Fallback (--akzent) für
	   unbekannte Gruppen-IDs und damit nicht von diesem zu unterscheiden. */
	.punkt.gruppe-fuechse {
		background: var(--farbe-kind-1);
	}
	.punkt.gruppe-wichtel {
		background: var(--farbe-petrol-500);
	}
	.punkt.gruppe-minis {
		background: var(--farbe-ocker);
	}
	.punkt.gruppe-pfarre {
		background: var(--farbe-wappen-gruen);
	}
	.punkt.gruppe-aktion {
		background: #c79400;
	}
	.legende {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		font-size: 13px;
		color: var(--text-leise);
	}
	.legende li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.legende .punkt {
		width: 10px;
		height: 10px;
	}
	.tagesliste {
		padding-top: 18px;
	}
	.tipp {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
</style>
