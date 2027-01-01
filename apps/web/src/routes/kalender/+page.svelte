<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { listeMerken } from '#lib/listeMerken.ts';
	import TerminAnlegen from '#lib/components/kalender/TerminAnlegen.svelte';
	import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
	import { sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import GruppenPunkt from '#lib/components/GruppenPunkt.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import KindAuswahl from '#lib/components/KindAuswahl.svelte';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import {
		demoStichtag,
		sondergruppen,
		type Gruppe,
		type Sondergruppe
	} from '#lib/demo/termine.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import {
		kalenderKinder,
		kinderDesKontos,
		kinderFuer,
		termineFuer
	} from '#lib/demo/familie.svelte.ts';
	import { darfGottesdienstAnlegen, demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { termineBekannt, termineJetzt } from '#lib/demo/termineJetzt.svelte.ts';
	import KalenderFehlt from '#lib/components/kalender/KalenderFehlt.svelte';
	import { kontoVerwaltet } from '#lib/echt/offen.svelte.ts';
	import { serverTermine, termineLaden } from '#lib/echt/termine.svelte.ts';
	import {
		abTag,
		monatsRaster,
		monatVon,
		jeTag,
		nachTag,
		punkteFuer,
		tagName,
		tagSchluessel
	} from '#lib/kalender.ts';

	type Ansicht = 'liste' | 'monat';
	type Filter = 'alle' | 'meine' | Gruppe;

	const heute = demoStichtag(tagSchluessel(new Date()));
	/*
	 * Termine von heute, die schon vorbei sind, graut die Liste aus. Nur wenn
	 * der Stichtag wirklich heute ist (die Testdaten können einen anderen haben).
	 */
	let uhr = $state(new Date());
	$effect(() => {
		const takt = setInterval(() => (uhr = new Date()), 60_000);
		return () => clearInterval(takt);
	});
	const jetzt = $derived(tagSchluessel(uhr) === heute ? uhr : undefined);
	let ansicht = $state<Ansicht>('liste');
	let filter = $state<Filter>('alle');
	// Die Monatsansicht beginnt im aktuellen Monat, heute ist gewählt (Rework P8).
	let monat = $state(monatVon(heute));
	let gewaehlterTag = $state<string | null>(heute);
	const aktuellerMonat = $derived(
		monat.jahr === monatVon(heute).jahr && monat.monat === monatVon(heute).monat
	);
	let aboHinweis = $state(false);

	/*
	 * User 30.11.: Planen fällt weg, Termine entstehen direkt hier. Die Leitung
	 * (mit Recht „planen“) legt Termine ihrer Gruppen an, die Minis-Leitung
	 * Gottesdienste. Ein Klick auf einen Termin zeigt ihn im Detail.
	 */
	const darfAnlegen = $derived(
		demo.rolle === 'leitung' &&
			((!glRechtFehlt('planen') && sichtbareGruppen().length > 0) || darfGottesdienstAnlegen())
	);
	let neuOffen = $state(false);
	let neuDatum = $state('');
	let neuSchluessel = $state(0);
	function neuOeffnen(tag = '') {
		neuDatum = tag;
		neuSchluessel += 1;
		neuOffen = true;
	}
	let detail = $state<KalenderTermin | null>(null);
	let detailOffen = $state(false);
	let gemerktAusDemo = $state(false);
	function detailOeffnen(termin: KalenderTermin) {
		detail = termin;
		gemerktAusDemo = termineJetzt().some((t) => t.id === termin.id);
		detailOffen = true;
	}
	// Aktuellen Stand zeigen, falls der Termin im Dialog bearbeitet wurde.
	const detailAktuell = $derived(
		detail
			? (termineJetzt().find((t) => t.id === detail!.id) ??
					// Gelöscht: Dialog schließen; Feiertage/Aktionen stehen nicht in der Liste.
					(gemerktAusDemo ? null : detail))
			: null
	);
	// „Termin anlegen“ aus dem Leitungsraum: /kalender?neu
	onMount(() => {
		// Vielleicht ist inzwischen etwas abgesagt: beim Öffnen und beim Zurückkommen nachsehen.
		if (!geraet.echt || kontoVerwaltet()) return;
		const nachsehen = () => void (document.hidden || termineLaden());
		nachsehen();
		document.addEventListener('visibilitychange', nachsehen);
		return () => document.removeEventListener('visibilitychange', nachsehen);
	});
	onMount(() => {
		if (darfAnlegen && page.url.searchParams.has('neu')) neuOeffnen();
		// Direkt zu einem Termin (Aufgaben im Leitungsraum): /kalender?termin=<id>
		const id = page.url.searchParams.get('termin');
		const termin =
			id && termineFuer(termineJetzt(), demo.rolle, demo.kind).find((t) => t.id === id);
		if (termin) detailOeffnen(termin);
	});

	// Eltern filtern nach Kind, Jugendliche sehen nur das Eigene, die Leitung filtert nach Gruppe.
	const sichtbar = $derived(termineFuer(termineJetzt(), demo.rolle, demo.kind));
	// GL zugleich Elternteil: zusätzlich die Auswahl „Meine Kinder“ (Termine der
	// Gruppen der eigenen Kinder und Aktionen, für die sie angemeldet sind).
	const mitMeinenKindern = $derived(navRolle() === 'leitung' && !!kontoSicht().elternKonto);
	// Filter und Legende: die Jungschar-Gruppen aus dem Zustand, dann die Sondergruppen.
	const gruppenOptionen = $derived([
		...(serverTermine()?.gruppen ?? demo.gruppen).map((g) => g.id),
		...(Object.keys(sondergruppen) as Sondergruppe[])
	]);
	/*
	 * „Termine von“ gibt es für alle (Feinschliff 13.11.): Die Leitung wählt aus
	 * allen Gruppen, Familien und Jugendliche aus den Gruppen, die in ihren
	 * Terminen vorkommen (z. B. Gruppe, Minis, Aktionen, Pfarre).
	 */
	const filterGruppen = $derived(
		demo.rolle === 'leitung'
			? gruppenOptionen
			: gruppenOptionen.filter((id) => sichtbar.some((t) => t.gruppe === id))
	);
	const filterOptionen = $derived([
		{ id: 'alle' as const, label: 'Alle' },
		...(mitMeinenKindern ? [{ id: 'meine' as const, label: 'Meine Kinder' }] : []),
		// Sondergruppen als Mehrzahl („Aktionen“), die Legende behält die Marke („Aktion“).
		...filterGruppen.map((id) => ({
			id,
			label: Object.hasOwn(sondergruppen, id) ? filterWort[id as Sondergruppe] : gruppenMarke(id)
		}))
	]);
	// Fällt die gewählte Gruppe weg (anderes Kind gewählt), gilt wieder „Alle“.
	const wirksam = $derived<Filter>(filterOptionen.some((o) => o.id === filter) ? filter : 'alle');
	const mitKindern = $derived(demo.rolle === 'eltern' && kalenderKinder().length > 0);
	const mitFilter = $derived(mitKindern || filterOptionen.length > 2);

	const gefiltert = $derived(
		wirksam === 'alle'
			? sichtbar
			: wirksam === 'meine'
				? sichtbar.filter((t) => kinderFuer(t, kinderDesKontos()).length > 0)
				: sichtbar.filter((t) => t.gruppe === wirksam)
	);
	const liste = $derived(nachTag(abTag(gefiltert, heute)));
	/*
	 * Die Liste wächst nicht endlos (Feinschliff 13.11.): zuerst die nächsten
	 * zehn Tage mit Terminen, der Knopf darunter holt je zehn weitere.
	 */
	const TAGE_SCHRITT = 10;
	let gezeigt = $state(TAGE_SCHRITT);
	listeMerken(
		() => ({ ansicht, filter, monat, gewaehlterTag, gezeigt }),
		(s) => ({ ansicht, filter, monat, gewaehlterTag, gezeigt } = s)
	);
	const listeSichtbar = $derived(liste.slice(0, gezeigt));
	const weitereTage = $derived(Math.max(0, liste.length - gezeigt));
	const raster = $derived(monatsRaster(monat.jahr, monat.monat));
	const proTag = $derived(jeTag(gefiltert));
	const tagesTermine = $derived(gewaehlterTag ? (proTag.get(gewaehlterTag) ?? []) : []);

	// Ab 1200 px steht in der Listenansicht rechts der Monat als Übersicht.
	let breit = $state(false);
	if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
		const mq = window.matchMedia('(min-width: 1200px)');
		breit = mq.matches;
		$effect(() => {
			const folgen = (e: MediaQueryListEvent) => (breit = e.matches);
			mq.addEventListener('change', folgen);
			return () => mq.removeEventListener('change', folgen);
		});
	}

	/** Tag im Monat wählen; in der Listenansicht springt die Liste zu diesem Tag. */
	async function tagWaehlen(schluessel: string) {
		gewaehlterTag = schluessel;
		if (ansicht !== 'liste') return;
		const stelle = liste.findIndex((g) => g.tag === schluessel);
		if (stelle < 0) return;
		if (stelle >= gezeigt) gezeigt = stelle + 1;
		await tick();
		// Der ganze Tagesabschnitt, nicht nur die Überschrift: Sein Abstand hält
		// ihn unter der klebenden Kopfleiste.
		document
			.getElementById(`tag-${schluessel}`)
			?.closest('section')
			?.scrollIntoView({ block: 'start' });
		// Kurz hervorheben, damit man sieht, wohin die Liste gesprungen ist.
		angesprungen = schluessel;
		clearTimeout(hervorheben);
		hervorheben = setTimeout(() => (angesprungen = null), 2400);
	}
	let angesprungen = $state<string | null>(null);
	let hervorheben: ReturnType<typeof setTimeout> | undefined;

	/*
	 * Filterwörter, die ohne Vorwissen sagen, was gemeint ist (Rückmeldung
	 * 13.11.): „Minis“ sind die Ministrant*innen (Dienste und Proben), „Pfarre“
	 * die Termine für alle (Gottesdienste, Feste), „Aktionen“ Ausflüge und Lager.
	 */
	const filterWort: Record<Sondergruppe, string> = {
		minis: 'Minis: Dienste und Proben',
		pfarre: 'Pfarre: Gottesdienste und Feste',
		aktion: 'Ausflüge, Lager und Aktionen',
		eltern: 'Elternabende'
	};

	const monatsTitel = $derived(
		new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' }).format(
			new Date(monat.jahr, monat.monat, 1)
		)
	);
	const tagTitel = (tag: string) =>
		new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' }).format(
			new Date(tag + 'T12:00')
		);

	/*
	 * Blättern (User 28.11.): Die Wochen des neuen Monats gleiten aus der
	 * Richtung herein, in die geblättert wurde; beim ersten Anzeigen nicht.
	 */
	let blaetterRichtung = $state(0);

	function blaettern(richtung: number) {
		blaetterRichtung = richtung;
		const d = new Date(monat.jahr, monat.monat + richtung, 1);
		monat = { jahr: d.getFullYear(), monat: d.getMonth() };
		gewaehlterTag = null;
	}

	function zuHeute() {
		const ziel = monatVon(heute);
		blaetterRichtung = Math.sign(ziel.jahr * 12 + ziel.monat - (monat.jahr * 12 + monat.monat));
		monat = ziel;
		gewaehlterTag = heute;
	}
</script>

{#snippet tagUeberschrift(tag: string, id?: string)}
	{@const name = tagName(tag, heute)}
	<h2 {id} class="tag">
		{#if name}<span class="tagname">{name}</span>&nbsp;·&nbsp;{/if}{tagTitel(tag)}
	</h2>
{/snippet}

{#snippet monatBlock()}
	<section class="monat theme-karte" aria-label="Monatsansicht {monatsTitel}">
		<div class="monat-kopf">
			<button type="button" class="pfeil" onclick={() => blaettern(-1)} aria-label="Voriger Monat"
				><Icon name="chevron-left" groesse={18} /></button
			>
			<div class="monat-titel">
				<h2>{monatsTitel}</h2>
				{#if !aktuellerMonat}
					<button type="button" class="heute-knopf" aria-label="Zum heutigen Tag" onclick={zuHeute}
						>Heute</button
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
			{#each raster as woche, i (`${monat.jahr}-${monat.monat}-${i}`)}
				<div
					class="woche"
					class:von-rechts={blaetterRichtung > 0}
					class:von-links={blaetterRichtung < 0}
					style:--w={i}
					role="row"
				>
					{#each woche as tag (tagSchluessel(tag))}
						{@const schluessel = tagSchluessel(tag)}
						{@const anzahl = proTag.get(schluessel)?.length ?? 0}
						<button
							type="button"
							role="gridcell"
							class="tagfeld"
							class:fremd={tag.getMonth() !== monat.monat}
							class:heute={schluessel === heute}
							class:vorbei={schluessel < heute}
							class:gewaehlt={schluessel === gewaehlterTag}
							aria-selected={schluessel === gewaehlterTag}
							aria-label="{tagTitel(schluessel)}{anzahl
								? `, ${anzahl} Termin${anzahl > 1 ? 'e' : ''}`
								: ''}"
							onclick={() => tagWaehlen(schluessel)}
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
	</section>
{/snippet}

<svelte:head><title>Kalender · Jungschar-Hub</title></svelte:head>

<SeitenKopf archiv="termine" titel="Kalender">
	{#snippet aktionen()}
		{#if darfAnlegen}
			<button type="button" class="neu" onclick={() => neuOeffnen()}>
				<Icon name="plus" groesse="1.1em" />Neuer Termin
			</button>
		{/if}
		<!-- Das Abo gibt es noch nicht; die Testversion zeigt, was kommt. -->
		{#if !geraet.echt}
			<button
				type="button"
				class="abo"
				onclick={() => (aboHinweis = !aboHinweis)}
				aria-expanded={aboHinweis}
			>
				Im Handy-Kalender abonnieren
			</button>
		{/if}
	{/snippet}
</SeitenKopf>

{#if aboHinweis}
	<div class="abstand">
		<InfoBox titel="Kalender-Abo">
			Im Echtbetrieb gibt es hier einen Link für deinen Google-, Apple- oder Outlook-Kalender, ohne
			Namen.
		</InfoBox>
	</div>
{/if}

{#if !termineBekannt()}<div class="abstand"><KalenderFehlt /></div>{/if}

<div class="werkzeuge">
	{#if mitFilter}
		<FilterLade
			aktiv={[demo.rolle === 'eltern' && demo.kind, wirksam !== 'alle'].filter(Boolean).length}
			kopf={ansichtWahl}
		>
			{#if mitKindern}
				<div class="wahl"><KindAuswahl /></div>
			{/if}
			{#if filterOptionen.length > 2}
				<div class="von wahl">
					<label for="k-von">Termine von</label>
					<Klappwahl
						id="k-von"
						wert={wirksam}
						icon="calendar-days"
						optionen={filterOptionen.map((o) => ({ wert: o.id, text: o.label }))}
						onwahl={(w) => {
							filter = w as Filter;
							gezeigt = TAGE_SCHRITT;
						}}
					/>
				</div>
			{/if}
		</FilterLade>
	{:else}
		{@render ansichtWahl()}
	{/if}
</div>

{#snippet ansichtWahl()}
	<Umschalter
		bezeichnung="Ansicht"
		optionen={[
			{ id: 'liste', label: 'Liste' },
			{ id: 'monat', label: 'Monat' }
		]}
		bind:wert={ansicht}
	/>
	<!-- Design-Runde B2 (F-13), User 30.11.: Gruppenfarben nur noch im ⓘ-Dialog, keine Legende unter dem Monat. -->
	<Erklaerung begriff="kalenderFarben" label="Farben">
		<ul class="legende im-dialog" aria-label="Farben im Kalender">
			{#each gruppenOptionen as id (id)}
				<li><GruppenPunkt gruppe={id} groesse={12} />{gruppenMarke(id)}</li>
			{/each}
		</ul>
	</Erklaerung>
{/snippet}

{#if ansicht === 'liste'}
	<div class="listen-bereich" class:mit-monat={breit}>
		<div class="listen-spalte">
			{#if liste.length === 0 && termineBekannt()}
				<Leer
					bild="lichtung"
					titel="Keine Termine"
					text="Für diese Auswahl ist gerade nichts geplant."
				>
					{#snippet aktion()}
						{#if filter !== 'alle'}<Knopf onclick={() => (filter = 'alle')}
								>Alle Termine zeigen</Knopf
							>{/if}
					{/snippet}
				</Leer>
			{:else}
				<div class="tage">
					{#each listeSichtbar as gruppe (gruppe.tag)}
						<section
							aria-labelledby="tag-{gruppe.tag}"
							class:angesprungen={angesprungen === gruppe.tag}
						>
							{@render tagUeberschrift(gruppe.tag, `tag-${gruppe.tag}`)}
							<ul class="termine">
								{#each gruppe.termine as termin (termin.id)}
									<TerminZeile {termin} {jetzt} onoeffnen={detailOeffnen} />
								{/each}
							</ul>
						</section>
					{/each}
				</div>
				{#if weitereTage > 0}
					<button type="button" class="mehr-tage" onclick={() => (gezeigt += TAGE_SCHRITT)}>
						Weitere Termine anzeigen
						<span class="leise">({weitereTage} {weitereTage === 1 ? 'Tag' : 'Tage'})</span>
					</button>
				{/if}
			{/if}
		</div>
		<!-- Nur am großen Bildschirm im Dokument, damit am Handy nichts Unsichtbares vorgelesen wird. -->
		{#if breit}
			<aside class="seitenmonat" aria-label="Monatsübersicht">{@render monatBlock()}</aside>
		{/if}
	</div>
{:else}
	<div class="monat-bereich">
		{@render monatBlock()}
		<div
			class="tagesliste"
			class:vorbei={!!gewaehlterTag && gewaehlterTag < heute}
			aria-live="polite"
		>
			{#if gewaehlterTag}
				{@render tagUeberschrift(gewaehlterTag)}
				{#if tagesTermine.length}
					<ul class="termine">
						{#each tagesTermine as termin (termin.id)}<TerminZeile
								{termin}
								{jetzt}
								onoeffnen={detailOeffnen}
							/>{/each}
					</ul>
				{:else}
					<Leer titel="An diesem Tag ist nichts geplant." />
				{/if}
				{#if darfAnlegen && gewaehlterTag >= heute}
					<button type="button" class="an-tag" onclick={() => neuOeffnen(gewaehlterTag ?? '')}>
						<Icon name="plus" groesse="1.1em" />Termin an diesem Tag
					</button>
				{/if}
			{:else}
				<p class="tipp">Tippe auf einen Tag, um seine Termine zu sehen.</p>
			{/if}
		</div>
	</div>
{/if}

{#if neuOffen}
	{#key neuSchluessel}
		<TerminAnlegen bind:offen={neuOffen} {heute} datum={neuDatum} />
	{/key}
{/if}
{#if detailAktuell}
	{#key detailAktuell.id}
		<TerminDetail bind:offen={detailOffen} termin={detailAktuell} {heute} />
	{/key}
{/if}

<style>
	.neu,
	.an-tag {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		border: none;
		background: var(--akzent);
		color: var(--akzent-text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.neu:hover,
	.an-tag:hover {
		background: var(--akzent-dunkel);
	}
	.an-tag {
		margin-top: var(--abstand-3);
		background: var(--flaeche);
		color: var(--akzent);
		border: 1.5px dashed var(--akzent);
	}
	.an-tag:hover {
		background: var(--flaeche-zart);
	}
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
		align-items: center;
		padding-bottom: var(--abstand-4);
	}
	/* „Termine von“: kompaktes Auswahlfeld im Stil von „Ansicht für“. */
	.von {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.von label {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.listen-spalte {
		min-width: 0;
		max-width: 860px;
	}
	/* Großer Bildschirm: Liste links, der Monat als Übersicht klebt rechts. */
	.listen-bereich.mit-monat {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(360px, 480px);
		gap: var(--abstand-6);
		align-items: start;
	}
	.mit-monat .listen-spalte {
		max-width: none;
	}
	.seitenmonat {
		position: sticky;
		top: calc(56px + var(--abstand-4));
	}
	.seitenmonat :global(.tagfeld) {
		height: 60px;
	}
	.tage {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.tage section {
		/* Der Sprung aus dem Monat landet unter der klebenden Kopfleiste. */
		scroll-margin-top: calc(56px + var(--abstand-5));
		border-radius: var(--radius-mittel);
	}
	/* Angesprungener Tag: ein Rahmen, der nach kurzer Zeit wieder verschwindet. */
	.tage section.angesprungen {
		outline: 3px solid var(--akzent);
		outline-offset: 6px;
		background: var(--akzent-hell);
		box-shadow: 0 0 0 6px var(--akzent-hell);
	}
	.tage section.angesprungen :global(.tag) {
		background: transparent;
		color: var(--text-stark);
	}
	.mehr-tage {
		margin-top: var(--abstand-4);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.mehr-tage:hover {
		border-color: var(--akzent);
	}
	.mehr-tage .leise {
		font-weight: 400;
		color: var(--text-leise);
	}
	.tag {
		margin: 0;
		padding: var(--abstand-1) 0 var(--abstand-2);
		font-size: var(--text-mittel);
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
		font-size: var(--text-mittel);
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
		font-size: var(--text-h2);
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
	/*
	 * Zwei Stufen blasser, über Farben statt Deckkraft, damit die Zahlen lesbar
	 * bleiben: Vergangene Tage (Wunschliste 30.11.) mit zartem Feld und leiser
	 * Zahl, Tage des Nachbarmonats ganz ohne Feld und noch leiser.
	 */
	.tagfeld.vorbei {
		background: color-mix(in srgb, var(--hintergrund) 50%, transparent);
	}
	.tagfeld.vorbei .zahl {
		color: var(--text-leise);
		font-weight: 400;
	}
	.tagfeld.fremd {
		background: transparent;
	}
	.tagfeld.fremd .zahl {
		color: color-mix(in srgb, var(--text-leise) 88%, var(--flaeche));
		font-weight: 400;
	}
	.tagfeld.fremd .punkte {
		opacity: 0.6;
	}
	.tagfeld.vorbei .punkte {
		filter: grayscale(1);
		opacity: 0.55;
	}
	.tagesliste.vorbei :global(.termine) {
		opacity: 0.88;
		filter: grayscale(0.6);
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
		font-size: var(--text-mittel);
	}
	.punkte {
		display: flex;
		align-items: center;
		gap: 3px;
	}
	.mehr {
		font-size: var(--text-etikett);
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
		font-size: var(--text-mittel);
	}
	/* Monat blättern: Wochen gleiten leicht versetzt herein. */
	.woche.von-rechts,
	.woche.von-links {
		animation: woche-rein 0.32s cubic-bezier(0.3, 0, 0.2, 1) calc(var(--w) * 25ms) backwards;
	}
	.woche.von-rechts {
		--von: 28px;
	}
	.woche.von-links {
		--von: -28px;
	}
	@keyframes woche-rein {
		from {
			opacity: 0;
			translate: var(--von) 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.woche.von-rechts,
		.woche.von-links {
			animation: none;
		}
	}
	@media print {
		.listen-bereich.mit-monat {
			display: block;
		}
		.seitenmonat,
		.werkzeuge,
		.mehr-tage,
		.neu,
		.abo {
			display: none;
		}
	}
</style>
