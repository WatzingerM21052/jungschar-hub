<script lang="ts">
	import { tick } from 'svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { tagLang, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import {
		wochenBeginn,
		type Ausgabe,
		type Dienstwoche,
		type Mini,
		type Vertretung,
		type WochenHinweis
	} from '#lib/minis/dienstwochen.ts';
	import { ausgabeAm, ausgabeTitelVon, katalog, wochenDerAusgabe } from '#lib/minis/katalog.ts';
	import { leitendeZeit } from '#lib/minis/kirchenjahr.ts';
	import { dranSatz, wannDran, wochenKurz } from '#lib/minis/leitung.ts';
	import AusgabeBand from './AusgabeBand.svelte';
	import AusgabeHeft from './AusgabeHeft.svelte';
	import KatalogLegende from './KatalogLegende.svelte';
	import KatalogRegal from './KatalogRegal.svelte';
	import KatalogWerkzeug from './KatalogWerkzeug.svelte';
	import type { KatalogAnsicht, RegalEintrag, WocheAbhaken } from './text.ts';
	import WochenZeile from './WochenZeile.svelte';

	/*
	 * Der Minis-Plan als Katalog (Rework P9c, Spez. §5): oben „Gehe zu“,
	 * „Heute“ und Ausführlich/Kompakt, darunter das Regal mit der aktuellen
	 * und den künftigen Ausgaben (am Ende „Archiv“ mit den beendeten der
	 * letzten 12 Monate) und die gewählte Ausgabe als Heft. Kompakt zeigt
	 * Farbbänder, die gewählte aufgeklappt. Nur lesend; auf /minis mit den
	 * eigenen Minis, im Leitungsraum mit Hinweisen und Entwurf.
	 * P9c2 (E-P9c2-3/4/6): Ansicht, Drucken und (Leitung) „Titel und Gruß
	 * ändern …“ stehen im „⋯“ der Bedienzeile; darunter die volle Legende;
	 * „Gehe zu“ nennt das Jahr, wenn es nicht das laufende ist.
	 */
	type Entwurf = {
		beginn: string;
		ende: string;
		titel: string;
		gruss?: string;
		wochen: Dienstwoche[];
	};

	let {
		ausgaben,
		wochen,
		gottesdienste,
		minis,
		heute,
		eigeneMinis = [],
		eigeneText = 'eure Woche',
		entwurf = null,
		beschriften,
		ondrucken,
		onkalender,
		hinweise = {},
		onwahl,
		abhaken = {},
		onabhaken,
		suche = false,
		vertretungen = [],
		ferienwoche,
		geaendert = [],
		wochenAktionen,
		ausgabeAktionen,
		darstellung = 'wochenband'
	}: {
		ausgaben: readonly Ausgabe[];
		/** Veröffentlichte Wochen; jede gehört zu der Ausgabe, in deren Zeitraum sie beginnt. */
		wochen: readonly Dienstwoche[];
		gottesdienste: readonly PlanGottesdienst[];
		/** Für Namen, Obermini-Schild und „+“ (in Vorbereitung). */
		minis: readonly Mini[];
		/** Stichtag (ISO-Tag). */
		heute: string;
		/** Eigene Minis (nur /minis): ihre Wochen gelb, ihre Namen fett. */
		eigeneMinis?: readonly string[];
		/** Vorlese-Text für eigene Wochen, z. B. „deine Woche“. */
		eigeneText?: string;
		/** Nur Leitung: der Entwurf, schraffiert im Regal. */
		entwurf?: Entwurf | null;
		/** Vorhanden ⇒ „⋯“ → „Titel und Gruß ändern …“ (nur Leitung, nicht beim Entwurf). */
		beschriften?: (a: Ausgabe) => void;
		/** Vorhanden ⇒ „⋯“ → „Drucken oder als PDF“ (druckt die gewählte Ausgabe). */
		ondrucken?: () => void;
		/** Vorhanden ⇒ „⋯“ → „Meine Dienste in den Kalender“ (nur Familien-Seite, P9e). */
		onkalender?: () => void;
		/** Hinweise je Wochen-ID (Leitung), als Pillen. */
		hinweise?: Record<string, readonly WochenHinweis[]>;
		/** Meldet die gewählte Ausgabe (ID), z. B. für den Druck; der Entwurf heißt `entwurf`. */
		onwahl?: (id: string | null) => void;
		/** P9f1, nur Leitung: vergangene Gottesdienste je Wochen-ID für „Wer war da?“. */
		abhaken?: Record<string, readonly WocheAbhaken[]>;
		onabhaken?: (gottesdienstId: string) => void;
		/** P9f1, nur Leitung: Suche „Wann ist … dran?“ über dem Katalog. */
		suche?: boolean;
		/** Für die Suche: bestätigte Vertretungen zählen als Dienst. */
		vertretungen?: readonly Vertretung[];
		/** P9f2b §2.1, nur Leitung: Ist die Woche ab `beginn` eine Ferienwoche? */
		ferienwoche?: (beginn: string) => boolean;
		/** P9f2c: nachträglich geänderte Wochen (IDs), Marke „geändert“. */
		geaendert?: readonly string[];
		/** P9f2c, nur Leitung: ⋯ je veröffentlichter Woche (leer: keins). */
		wochenAktionen?: (w: Dienstwoche) => MenueEintrag[];
		/** P9f2c, nur Leitung: weitere Einträge im ⋯ der gewählten Ausgabe. */
		ausgabeAktionen?: (a: Ausgabe) => MenueEintrag[];
		/**
		 * Darstellung der ausführlichen Ansicht (User 5.12., Entwurf-Artifact
		 * NGg1SZgUUqWHuLPANVHuPg): „zeitleiste“ = B mit Plätzen je Gottesdienst
		 * (Leitung), „wochenband“ = die bisherige Wochenzeile. Später in
		 * „Designs selbst gestalten“ wählbar; „Kompakt“ bleibt davon unberührt.
		 */
		darstellung?: 'zeitleiste' | 'wochenband';
	} = $props();
	type MenueEintrag = { text: string; aktion: () => void; gefahr?: boolean };

	const uid = $props.id();
	const ENTWURF = 'entwurf';
	const SPEICHER = 'jungschar-hub:minis-katalog-ansicht';

	const namen = $derived(new Map(minis.map((m) => [m.id, m.name])));
	const inVorbereitung = $derived(new Set(minis.filter((m) => m.inVorbereitung).map((m) => m.id)));
	const oberminis = $derived(new Set(minis.filter((m) => m.obermini).map((m) => m.id)));

	const k = $derived(katalog({ ausgaben, heute }));
	function eintragVon(a: Ausgabe): RegalEintrag {
		const w = wochenDerAusgabe(a, wochen);
		return {
			id: a.id,
			titel: ausgabeTitelVon(a, wochen),
			beginn: a.beginn,
			ende: a.ende,
			zeit: leitendeZeit(w.map((x) => x.beginn)),
			...(a.gruss ? { gruss: a.gruss } : {}),
			wochen: w
		};
	}
	const entwurfEintrag = $derived<RegalEintrag | null>(
		entwurf
			? {
					id: ENTWURF,
					titel: entwurf.titel,
					beginn: entwurf.beginn,
					ende: entwurf.ende,
					zeit: leitendeZeit(entwurf.wochen.map((w) => w.beginn)),
					...(entwurf.gruss ? { gruss: entwurf.gruss } : {}),
					wochen: [...entwurf.wochen].sort((a, b) => a.beginn.localeCompare(b.beginn)),
					entwurf: true
				}
			: null
	);
	const vorne = $derived([
		...[...(k.aktuell ? [k.aktuell] : []), ...k.kuenftig].map(eintragVon),
		...(entwurfEintrag ? [entwurfEintrag] : [])
	]);
	const archiv = $derived(k.archiv.map(eintragVon));

	// Beim Öffnen die aktuelle Ausgabe, ohne sie die jüngste im Archiv (Lücke zwischen Plänen).
	const standard = $derived(k.aktuell ? k.aktuell.id : (archiv[0]?.id ?? vorne[0]?.id ?? null));
	let wahl = $state<string | null>(null);
	const offen = $derived(
		[...vorne, ...archiv].find((e) => e.id === wahl) ??
			[...vorne, ...archiv].find((e) => e.id === standard) ??
			null
	);
	const imArchiv = $derived(!!offen && archiv.some((e) => e.id === offen.id));
	const reihe = $derived(imArchiv ? archiv : vorne);
	$effect(() => {
		onwahl?.(offen?.id ?? null);
	});

	function gemerkt(): KatalogAnsicht {
		try {
			return localStorage.getItem(SPEICHER) === 'kompakt' ? 'kompakt' : 'ausfuehrlich';
		} catch {
			return 'ausfuehrlich';
		}
	}
	let ansicht = $state<KatalogAnsicht>(gemerkt());
	function ansichtSetzen(a: KatalogAnsicht) {
		ansicht = a;
		try {
			localStorage.setItem(SPEICHER, a);
		} catch {
			// Ohne Speicher gilt die Wahl nur bis zum Neuladen.
		}
	}

	const tabId = (id: string) => `${uid}-tab-${id}`;
	const panelId = `${uid}-heft`;
	const wocheId = (beginn: string) => `${uid}-woche-${beginn}`;
	const titelId = `${uid}-titel`;
	const laufend = $derived(wochenBeginn(heute));

	let meldung = $state('');
	const ruhig = () =>
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	function zurWoche(beginn: string) {
		document
			.getElementById(wocheId(beginn))
			?.scrollIntoView({ block: 'center', behavior: ruhig() ? 'auto' : 'smooth' });
	}

	// Kompakt: Ein Klick auf das offene Band klappt es wieder zu (Rückmeldung 16.11.).
	let bandZu = $state(false);
	function waehlen(id: string) {
		meldung = '';
		wahl = id;
		bandZu = false;
	}
	function bandWaehlen(id: string) {
		if (!bandZu && id === offen?.id) bandZu = true;
		else waehlen(id);
	}
	async function geheZu(tag: string) {
		bandZu = false;
		if (!/^\d{4}-\d{2}-\d{2}$/.test(tag)) return;
		// Beim Tippen der Jahreszahl entstehen kurz Tage wie 0202-03-03: abwarten.
		if (Number(tag.slice(0, 4)) < 1000) return;
		const r = ausgabeAm(ausgaben, tag, heute);
		// Mit Jahr, wenn es nicht das laufende ist (E-P9c2-6).
		const jahr = tag.slice(0, 4) === heute.slice(0, 4) ? '' : ` ${tag.slice(0, 4)}`;
		if (!r.ausgabe) {
			// Erst leeren, damit dieselbe Meldung erneut vorgelesen wird.
			meldung = '';
			await tick();
			meldung =
				r.grund === 'zu-alt'
					? 'Pläne älter als 12 Monate sind nicht mehr gespeichert.'
					: `Für den ${tagLang(tag)}${jahr} gibt es noch keinen Plan.`;
			return;
		}
		waehlen(r.ausgabe.id);
		await tick();
		zurWoche(wochenBeginn(tag));
	}
	async function zuHeute() {
		meldung = '';
		wahl = null;
		await tick();
		zurWoche(laufend);
	}
	const ausgabeVon = (id: string) => ausgaben.find((a) => a.id === id);

	/*
	 * „Wann ist … dran?“ (P9f1, Spez. §4): Name aus der Vorschlagsliste, dann
	 * ein Satz mit Sprunglinks zu seinen laufenden und künftigen Wochen; im
	 * Katalog sind sie mit Rand, Icon und Name hervorgehoben. Das Archiv
	 * bleibt zu.
	 */
	let sucheText = $state('');
	const gesucht = $derived(
		suche ? minis.find((m) => m.name.toLowerCase() === sucheText.trim().toLowerCase()) : undefined
	);
	const treffer = $derived(gesucht ? wannDran(gesucht.id, wochen, vertretungen, heute) : []);
	const trefferIds = $derived(new Set(treffer.map((t) => t.woche.id)));
	const namenSortiert = $derived(
		[...minis].map((m) => m.name).sort((a, b) => a.localeCompare(b, 'de'))
	);
	const DOPPELPUNKT = ': ';
	const KOMMA = ', ';
	const ALLE = ' (alle)';

	// Aktionen im „⋯“ für die gewählte Ausgabe; den Entwurf beschriftet „Neu“.
	const aktionen = $derived.by(() => {
		const a = offen && !offen.entwurf ? ausgabeVon(offen.id) : undefined;
		return [
			...(ondrucken ? [{ text: 'Drucken oder als PDF', aktion: ondrucken }] : []),
			...(onkalender ? [{ text: 'Meine Dienste in den Kalender', aktion: onkalender }] : []),
			...(beschriften && a
				? [{ text: 'Titel und Gruß ändern …', aktion: () => beschriften(a) }]
				: []),
			...(ausgabeAktionen && a ? ausgabeAktionen(a) : [])
		];
	});
</script>

{#snippet wochenListe(e: RegalEintrag, kompakt: boolean)}
	{@const zeitleiste = !kompakt && darstellung === 'zeitleiste'}
	<ol class="wochen" class:zeitleiste aria-label="Wochen">
		{#each e.wochen as w (w.id)}
			<WochenZeile
				woche={w}
				{gottesdienste}
				{namen}
				{inVorbereitung}
				{oberminis}
				{eigeneMinis}
				{eigeneText}
				jetzt={w.beginn === laufend && !e.entwurf}
				hinweise={hinweise[w.id] ?? []}
				{kompakt}
				domId={wocheId(w.beginn)}
				abhaken={e.entwurf ? [] : (abhaken[w.id] ?? [])}
				{onabhaken}
				ferien={ferienwoche?.(w.beginn) ?? false}
				geaendert={!e.entwurf && geaendert.includes(w.id)}
				aktionen={!e.entwurf && wochenAktionen ? wochenAktionen(w) : []}
				gesucht={!e.entwurf && trefferIds.has(w.id) ? gesucht?.name : undefined}
				{zeitleiste}
				{vertretungen}
			/>
		{/each}
	</ol>
{/snippet}

{#snippet reihenEnde()}
	{#if !imArchiv && archiv.length}
		<button type="button" class="reihen-knopf" onclick={() => waehlen(archiv[0].id)}
			>Archiv ({archiv.length}) <Icon name="chevron-right" groesse={18} /></button
		>
	{/if}
{/snippet}

<section class="katalog" aria-label="Minis-Plan">
	{#if !offen}
		<Leer
			bild="lichtung"
			titel="Noch kein Minis-Plan veröffentlicht."
			text="Sobald der Plan veröffentlicht ist, steht er hier."
		/>
	{:else}
		{#if suche}
			<div class="suche">
				<label class="suche-titel" for="{uid}-suche">Wann ist … dran?</label>
				<div class="suche-zeile">
					<span class="suche-feld">
						<Auswahlfeld
							id="{uid}-suche"
							typ="search"
							icon="user-check"
							vorschlaege={namenSortiert}
							listeName="Namen"
							placeholder="Name eines Minis"
							bind:wert={sucheText}
						/>
					</span>
					{#if sucheText}
						<button type="button" class="suche-loeschen" onclick={() => (sucheText = '')}
							>Suche löschen</button
						>
					{/if}
				</div>
				{#if gesucht}
					<p class="treffer">
						{dranSatz(
							gesucht.name,
							treffer.length
						)}{#if treffer.length}{DOPPELPUNKT}{#each treffer as t, i (t.woche.id)}{i
									? KOMMA
									: ''}<button type="button" class="sprung" onclick={() => geheZu(t.woche.beginn)}
									>{wochenKurz(t.woche.beginn)}{t.alle ? ALLE : ''}</button
								>{/each}{/if}
					</p>
				{/if}
			</div>
		{/if}
		<KatalogWerkzeug
			{ansicht}
			onansicht={ansichtSetzen}
			ongehezu={geheZu}
			onheute={zuHeute}
			{meldung}
			bezeichnung={offen.titel}
			{aktionen}
		/>
		{#if !k.aktuell && archiv.length}
			<InfoBox>Der nächste Plan ist noch nicht veröffentlicht.</InfoBox>
		{/if}
		{#if imArchiv && vorne.length}
			<!-- Über dem Regal: am Reihenende läge der Rückweg bei 390 px außer Sicht. -->
			<div class="archiv-kopf">
				<button type="button" class="reihen-knopf" onclick={() => waehlen(vorne[0].id)}
					><Icon name="arrow-left" groesse={18} /> Zurück zu aktuell</button
				>
			</div>
		{/if}

		{#if ansicht === 'ausfuehrlich'}
			<KatalogRegal
				eintraege={reihe}
				gewaehlt={offen.id}
				onwaehlen={waehlen}
				bezeichnung={imArchiv ? 'Archiv: frühere Pläne' : 'Pläne'}
				{panelId}
				{tabId}
				ende={reihenEnde}
			/>
			<div class="heft-rahmen" id={panelId} role="tabpanel" aria-labelledby={tabId(offen.id)}>
				{#key offen.id}
					<div class="blatt">
						<AusgabeHeft
							titel={offen.titel}
							beginn={offen.beginn}
							ende={offen.ende}
							anzahl={offen.wochen.length}
							zeit={offen.zeit}
							gruss={offen.gruss}
							entwurf={offen.entwurf}
							{titelId}
						>
							{@render wochenListe(offen, false)}
						</AusgabeHeft>
					</div>
				{/key}
			</div>
		{:else}
			<ul class="baender" aria-label={imArchiv ? 'Archiv: frühere Pläne' : 'Pläne'}>
				{#each reihe as e (e.id)}
					<AusgabeBand
						eintrag={e}
						offen={!bandZu && e.id === offen.id}
						onwaehlen={bandWaehlen}
						inhaltId="{uid}-band-{e.id}"
					>
						{@render wochenListe(e, true)}
					</AusgabeBand>
				{/each}
			</ul>
			<div class="band-ende">{@render reihenEnde()}</div>
		{/if}

		<KatalogLegende
			eigeneText={eigeneMinis.length ? eigeneText : ''}
			obermini={oberminis.size > 0}
		/>
	{/if}
</section>

<style>
	/* Abstände nach Designbild §2 (D4, Spez. §3): 24 px zwischen Karten. */
	.katalog {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-karten);
		min-width: 0;
		max-width: 100%;
	}
	/* P9f1: Suche „Wann ist … dran?“ (nur Leitung). */
	.suche {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		max-width: 640px;
	}
	.suche-titel {
		font-weight: 700;
		color: var(--text);
	}
	.suche-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.suche-feld {
		flex: 1 1 240px;
		min-width: 0;
		display: flex;
	}
	.suche-loeschen {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.suche-loeschen:hover {
		border-color: var(--akzent);
	}
	.treffer {
		margin: 0;
		color: var(--text);
		line-height: 1.8;
	}
	.sprung {
		min-height: 32px;
		padding: 0 2px;
		border: none;
		background: none;
		font: inherit;
		font-weight: 700;
		color: var(--akzent-dunkel);
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
		cursor: pointer;
	}
	.sprung:hover {
		text-decoration-color: var(--akzent);
	}
	.heft-rahmen {
		min-width: 0;
	}
	/* Ein kurzer, ruhiger Übergang beim Blättern, nur ohne „weniger Bewegung“. */
	@media (prefers-reduced-motion: no-preference) {
		.blatt {
			animation: einblenden 0.18s ease-out;
		}
	}
	@keyframes einblenden {
		from {
			opacity: 0.4;
		}
		to {
			opacity: 1;
		}
	}
	/* Mit dem Innenabstand der Zeile stehen die Marken 16 px vom Kartenrand. */
	.wochen {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1);
	}
	.baender {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-karten);
		max-width: 960px;
	}
	.reihen-knopf {
		flex: none;
		align-self: stretch;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		padding: 0 var(--abstand-4);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text);
		font: inherit;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.reihen-knopf:hover {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.band-ende,
	.archiv-kopf {
		display: flex;
	}
	/* Zeitleiste (Entwurf B): feine Linie links, die Wochen sitzen mit ihrem Punkt darauf. */
	.wochen.zeitleiste {
		position: relative;
		padding-left: 32px;
	}
	.wochen.zeitleiste::before {
		content: '';
		position: absolute;
		left: 12px;
		top: var(--abstand-4);
		bottom: var(--abstand-4);
		width: 2px;
		border-radius: 1px;
		background: var(--farbe-linie);
	}
</style>
