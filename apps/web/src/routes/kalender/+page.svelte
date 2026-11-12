<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import GruppenPunkt from '#lib/components/GruppenPunkt.svelte';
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
	import {
		abTag,
		monatsRaster,
		monatVon,
		nachTag,
		punkteFuer,
		tagName,
		tagSchluessel
	} from '#lib/kalender.ts';

	type Ansicht = 'liste' | 'monat';
	type Filter = 'alle' | 'meine' | Gruppe;

	const heute = demoStichtag(tagSchluessel(new Date()));
	let ansicht = $state<Ansicht>('liste');
	let filter = $state<Filter>('alle');
	// Die Monatsansicht beginnt im aktuellen Monat, heute ist gewählt (Rework P8).
	let monat = $state(monatVon(heute));
	let gewaehlterTag = $state<string | null>(heute);
	const aktuellerMonat = $derived(
		monat.jahr === monatVon(heute).jahr && monat.monat === monatVon(heute).monat
	);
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

	function zuHeute() {
		monat = monatVon(heute);
		gewaehlterTag = heute;
	}
</script>

{#snippet tagUeberschrift(tag: string, id?: string)}
	{@const name = tagName(tag, heute)}
	<h2 {id} class="tag">
		{#if name}<span class="tagname">{name}</span>&nbsp;·&nbsp;{/if}{tagTitel(tag)}
	</h2>
{/snippet}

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
	<!-- Design-Runde B2 (F-13): Gruppenfarben erklären, die Legende unter dem Monat bleibt. -->
	<Erklaerung begriff="kalenderFarben" label="Farben">
		<ul class="legende im-dialog" aria-label="Farben im Kalender">
			{#each gruppenOptionen as id (id)}
				<li><GruppenPunkt gruppe={id} groesse={12} />{gruppenMarke(id)}</li>
			{/each}
		</ul>
	</Erklaerung>
	{#if demo.rolle === 'eltern'}
		<KindAuswahl />
	{:else if demo.rolle === 'leitung'}
		<FilterChips bezeichnung="Termine von" optionen={filterOptionen} bind:wert={filter} />
	{/if}
</div>

{#if ansicht === 'liste'}
	{#if liste.length === 0}
		<Leer
			bild="lichtung"
			titel="Keine Termine"
			text="Für diese Auswahl ist gerade nichts geplant."
		/>
	{:else}
		<div class="tage">
			{#each liste as gruppe (gruppe.tag)}
				<section aria-labelledby="tag-{gruppe.tag}">
					{@render tagUeberschrift(gruppe.tag, `tag-${gruppe.tag}`)}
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
	<div class="monat-bereich">
		<section class="monat" aria-label="Monatsansicht {monatsTitel}">
			<div class="monat-kopf">
				<button type="button" class="pfeil" onclick={() => blaettern(-1)} aria-label="Voriger Monat"
					><Icon name="chevron-left" groesse={18} /></button
				>
				<div class="monat-titel">
					<h2>{monatsTitel}</h2>
					{#if !aktuellerMonat}
						<button
							type="button"
							class="heute-knopf"
							aria-label="Zum heutigen Tag"
							onclick={zuHeute}>Heute</button
						>
					{/if}
				</div>
				<button type="button" class="pfeil" onclick={() => blaettern(1)} aria-label="Nächster Monat"
					><Icon name="chevron-right" groesse={18} /></button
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
								aria-selected={schluessel === gewaehlterTag}
								aria-label="{tagTitel(schluessel)}{anzahl
									? `, ${anzahl} Termin${anzahl > 1 ? 'e' : ''}`
									: ''}"
								onclick={() => (gewaehlterTag = schluessel)}
							>
								<span class="zahl">{tag.getDate()}</span>
								{#if anzahl}
									{@const punkte = punkteFuer(proTag.get(schluessel) ?? [])}
									<span class="punkte" aria-hidden="true">
										{#each punkte.sichtbar as t (t.id)}<GruppenPunkt gruppe={t.gruppe} />{/each}
										{#if punkte.mehr}<span class="mehr">+{punkte.mehr}</span>{/if}
									</span>
								{/if}
							</button>
						{/each}
					</div>
				{/each}
			</div>
			<ul class="legende" aria-label="Farben im Kalender">
				{#each gruppenOptionen as id (id)}
					<li><GruppenPunkt gruppe={id} groesse={10} />{gruppenMarke(id)}</li>
				{/each}
			</ul>
		</section>

		<div class="tagesliste" aria-live="polite">
			{#if gewaehlterTag}
				{@render tagUeberschrift(gewaehlterTag)}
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
	</div>
{/if}

<style>
	.abstand {
		padding-bottom: var(--abstand-4);
	}
	.abo {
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
	.werkzeuge {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
		align-items: flex-end;
		padding-bottom: var(--abstand-4);
	}
	.werkzeuge :global(.filter) {
		flex: 1 1 260px;
		min-width: 0;
	}
	.tage {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 860px;
	}
	.tag {
		margin: 0;
		padding: var(--abstand-1) 0 var(--abstand-2);
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
		text-transform: none;
	}
	.tagname {
		color: var(--akzent);
	}
	/* Am Handy klebt der Tag beim Scrollen unter der Kopfleiste (56 px plus sichere Zone). */
	@media (max-width: 959px) {
		.tage .tag {
			position: sticky;
			top: calc(56px + env(safe-area-inset-top, 0px));
			z-index: 1;
			background: var(--hintergrund);
		}
	}
	.termine {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.monat {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
	}
	.monat-kopf {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding-bottom: var(--abstand-2);
	}
	.monat-titel {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.heute-knopf {
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.heute-knopf:hover {
		background: var(--akzent-hell);
	}
	/* Ab 1200 px stehen Monat und Termine des Tags nebeneinander. */
	@media (min-width: 1200px) {
		.monat-bereich {
			display: grid;
			grid-template-columns: minmax(0, 560px) minmax(0, 1fr);
			gap: var(--abstand-5);
			align-items: start;
		}
		.monat-bereich .tagesliste {
			padding-top: 0;
		}
	}
	.monat-kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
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
		gap: var(--abstand-1);
	}
	.wochentage span {
		text-align: center;
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
		padding: var(--abstand-1) 0;
	}
	.woche {
		margin-top: var(--abstand-1);
	}
	.tagfeld {
		aspect-ratio: 1;
		max-height: 84px;
		border: none;
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-1);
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
		color: var(--akzent-text);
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
		align-items: center;
		gap: 3px;
	}
	.mehr {
		font-size: 10px;
		font-weight: 700;
		line-height: 1;
		color: var(--text-leise);
	}
	.legende {
		list-style: none;
		margin: var(--abstand-3) 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-3);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.legende.im-dialog {
		margin: 0;
		display: grid;
		gap: var(--abstand-2);
		font-size: 16px;
		color: var(--text);
	}
	.legende li {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	.tagesliste {
		padding-top: var(--abstand-4);
	}
	.tipp {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
</style>
