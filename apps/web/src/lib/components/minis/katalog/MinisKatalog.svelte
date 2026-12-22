<script lang="ts">
	import { tick } from 'svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { tagLang, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import {
		tagPlus,
		wochenBeginn,
		type Ausgabe,
		gottesdiensteDerWoche,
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
	import { farbStil } from './farben.ts';
	import KopfBand from './KopfBand.svelte';
	import KopfKalenderblatt from './KopfKalenderblatt.svelte';
	import KopfTitelblatt from './KopfTitelblatt.svelte';
	import type { Kennzahl } from './kennzahl.ts';
	import { wochenDatum } from '#lib/minis/wochenDatum.ts';
	import PlanWahl from './PlanWahl.svelte';
	import { dienstPlaetze } from '#lib/minis/plaetze.ts';
	import { formatTag } from '#lib/format.ts';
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
		darstellung = 'zeile',
		kopf = 'heft',
		besetzen = false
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
		 * (Leitung), „wochenband“ = Entwurf A, „messbuch“ = Entwurf C (alle drei
		 * seit 6.12. unter Einstellungen → Designs wählbar), „zeile“ = die
		 * bisherige Wochenzeile (ohne Angabe). „Kompakt“ bleibt davon unberührt.
		 */
		darstellung?: 'zeitleiste' | 'wochenband' | 'messbuch' | 'zeile';
		/**
		 * Kopf der ausführlichen Ansicht (User 5.12., gleiches Entwurf-Artifact):
		 * „band“ = Kopf A mit Planwahl im Band, einer Werkzeugleiste und „Noch zu
		 * besetzen“ (Leitung); „heft“ = Regal + Titelblatt wie bisher.
		 * Seit 6.12. unter Einstellungen → Designs wählbar, dazu Kopf B
		 * „titelblatt“ (Kennzahlen) und Kopf C „kalenderblatt“ (Registerkarten).
		 */
		kopf?: 'band' | 'heft' | 'titelblatt' | 'kalenderblatt';
		/**
		 * Nur Leitung: „Noch zu besetzen“ im Kopfband. Familien und Jugendliche
		 * sehen denselben Kopf ohne diese Liste; für sie gibt es den Reiter
		 * „Gesucht“ (User 6.12.: gleiches Aussehen für alle Rollen).
		 */
		besetzen?: boolean;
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

	// Kopf A: offene Plätze ab heute in der gewählten Ausgabe, mit Sprung zur Woche.
	const zuBesetzen = $derived(
		besetzen && kopf !== 'heft' && offen && !offen.entwurf
			? offen.wochen.flatMap((w) =>
					gottesdiensteDerWoche(gottesdienste, w.beginn)
						.filter((g) => g.start.slice(0, 10) >= heute)
						.map((g) => ({ w, g, p: dienstPlaetze(w, g.id, vertretungen) }))
						.filter((x) => x.p.ton === 'fehlt' || x.p.ton === 'gesucht')
				)
			: []
	);
	const ZU_BESETZEN_SICHTBAR = 3;
	const ZU_BESETZEN_HOECHSTENS = 60;
	let zbAlle = $state(false);
	const band = $derived(kopf !== 'heft' && ansicht === 'ausfuehrlich');

	/*
	 * Kopf B und C: Kennzahlen „Diese Woche“, „Noch zu besetzen“ (Leitung) und
	 * „Wer war da?“ (Leitung, sobald etwas abzuhaken ist).
	 */
	const kennzahlen = $derived.by((): Kennzahl[] => {
		if (!offen || kopf === 'band' || kopf === 'heft') return [];
		const liste: Kennzahl[] = [];
		const woche =
			offen.wochen.find((w) => w.beginn === laufend) ??
			offen.wochen.find((w) => w.beginn > laufend);
		if (woche) {
			const naechster = gottesdiensteDerWoche(gottesdienste, woche.beginn).find(
				(g) => g.start.slice(0, 10) >= heute
			);
			liste.push({
				id: 'woche',
				etikett: woche.beginn === laufend ? 'Diese Woche' : 'Als Nächstes',
				wert: wochenDatum(woche.beginn, tagPlus(woche.beginn, 6)).lang,
				unter: naechster ? `${formatTag(naechster.start)} · ${naechster.titel}` : undefined,
				ton: 'still',
				sprung: { text: 'Zur Woche', aktion: () => zurWoche(woche.beginn) }
			});
		}
		if (besetzen && !offen.entwurf) {
			const erst = zuBesetzen[0];
			liste.push(
				erst
					? {
							id: 'besetzen',
							etikett: 'Noch zu besetzen',
							wert: `${zuBesetzen.length} ${zuBesetzen.length === 1 ? 'Gottesdienst' : 'Gottesdienste'}`,
							unter: `${formatTag(erst.g.start)} · ${erst.g.titel}`,
							ton: 'offen',
							sprung: { text: 'Zur Woche', aktion: () => zurWoche(erst.w.beginn) }
						}
					: { id: 'besetzen', etikett: 'Noch zu besetzen', wert: 'Alles besetzt', ton: 'gut' }
			);
			const erfasst = offen.wochen.flatMap((w) => abhaken[w.id] ?? []);
			if (erfasst.length) {
				const fertig = erfasst.filter((a) => a.erfasst).length;
				liste.push({
					id: 'da',
					etikett: 'Wer war da?',
					wert: `${fertig} von ${erfasst.length} erfasst`,
					ton: fertig === erfasst.length ? 'gut' : 'still'
				});
			}
		}
		return liste;
	});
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
	{@const form = kompakt
		? undefined
		: darstellung === 'wochenband'
			? ('band' as const)
			: darstellung === 'messbuch'
				? ('messbuch' as const)
				: undefined}
	<ol class="wochen form-{form ?? 'zeile'}" class:zeitleiste aria-label="Wochen">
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
				{form}
				{vertretungen}
			/>
		{/each}
	</ol>
{/snippet}

{#snippet sucheKurz()}{@render sucheFeld(true)}{/snippet}

{#snippet sucheFeld(still: boolean)}
	<label class="suche-titel" class:vorlesen={still} for="{uid}-suche">Wann ist … dran?</label>
	<div class="suche-zeile">
		<span class="suche-feld">
			<Auswahlfeld
				id="{uid}-suche"
				typ="search"
				icon="user-check"
				vorschlaege={namenSortiert}
				listeName="Namen"
				placeholder={still ? 'Wann ist … dran? Name eines Minis' : 'Name eines Minis'}
				bind:wert={sucheText}
			/>
		</span>
		{#if sucheText}
			<button type="button" class="suche-loeschen" onclick={() => (sucheText = '')}
				>Suche löschen</button
			>
		{/if}
	</div>
{/snippet}

{#snippet trefferZeile()}
	{#if gesucht}
		<p class="treffer">
			{dranSatz(
				gesucht.name,
				treffer.length
			)}{#if treffer.length}{DOPPELPUNKT}{#each treffer as t, i (t.woche.id)}{i ? KOMMA : ''}<button
						type="button"
						class="sprung"
						onclick={() => geheZu(t.woche.beginn)}
						>{wochenKurz(t.woche.beginn)}{t.alle ? ALLE : ''}</button
					>{/each}{/if}
		</p>
	{/if}
{/snippet}

{#snippet werkzeug()}
	<KatalogWerkzeug
		{ansicht}
		onansicht={ansichtSetzen}
		ongehezu={geheZu}
		onheute={zuHeute}
		{meldung}
		bezeichnung={offen!.titel}
		{aktionen}
	/>
{/snippet}

{#snippet planwahlReihe()}
	<div class="planwahl-reihe">
		{#if imArchiv}
			<button type="button" class="band-knopf" onclick={() => waehlen(vorne[0].id)}
				><Icon name="arrow-left" groesse="1.1em" />Zurück zu aktuell</button
			>
		{:else if vorne.length > 1}
			<PlanWahl
				eintraege={vorne}
				gewaehlt={offen!.id}
				onwaehlen={waehlen}
				text={offen!.titel}
				listeName="Aktuelle und kommende Pläne"
			/>
		{/if}
		{#if archiv.length}
			<PlanWahl
				eintraege={archiv}
				gewaehlt={imArchiv ? offen!.id : null}
				onwaehlen={waehlen}
				text={imArchiv ? `Archiv: ${offen!.titel}` : 'Archiv'}
				icon="history"
				listeName="Archiv: frühere Pläne"
			/>
		{/if}
	</div>
{/snippet}

{#snippet register()}
	{#each vorne as e (e.id)}
		<button
			type="button"
			class="register-karte"
			aria-pressed={e.id === offen?.id}
			style={farbStil(e.zeit)}
			onclick={() => waehlen(e.id)}>{e.titel}</button
		>
	{/each}
	{#if imArchiv}
		<span class="register-karte archiv-karte" aria-current="true">{offen?.titel}</span>
	{/if}
	{#if archiv.length}
		<PlanWahl
			eintraege={archiv}
			gewaehlt={imArchiv ? offen!.id : null}
			onwaehlen={waehlen}
			text="Archiv"
			icon="history"
			listeName="Archiv: frühere Pläne"
		/>
	{/if}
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
		{#if !band}
			{#if suche}
				<div class="suche">
					{@render sucheFeld(false)}
					{@render trefferZeile()}
				</div>
			{/if}
			{@render werkzeug()}
		{/if}
		{#if !k.aktuell && archiv.length}
			<InfoBox>Der nächste Plan ist noch nicht veröffentlicht.</InfoBox>
		{/if}
		{#if imArchiv && vorne.length && !band}
			<!-- Über dem Regal: am Reihenende läge der Rückweg bei 390 px außer Sicht. -->
			<div class="archiv-kopf">
				<button type="button" class="reihen-knopf" onclick={() => waehlen(vorne[0].id)}
					><Icon name="arrow-left" groesse={18} /> Zurück zu aktuell</button
				>
			</div>
		{/if}

		{#if band}
			<article class="heft kopfband-karte kopf-{kopf}" aria-labelledby={titelId}>
				{#if kopf === 'titelblatt'}
					<div class="leiste leiste-oben">
						<div class="leiste-planwahl">{@render planwahlReihe()}</div>
						{#if suche}<div class="leiste-suche">{@render sucheFeld(true)}</div>{/if}
						<div class="leiste-werkzeug">{@render werkzeug()}</div>
					</div>
					<KopfTitelblatt
						titel={offen.titel}
						beginn={offen.beginn}
						ende={offen.ende}
						anzahl={offen.wochen.length}
						zeit={offen.zeit}
						gruss={offen.gruss}
						entwurf={offen.entwurf}
						{titelId}
						{kennzahlen}
					/>
				{:else if kopf === 'kalenderblatt'}
					<KopfKalenderblatt
						titel={offen.titel}
						beginn={offen.beginn}
						ende={offen.ende}
						anzahl={offen.wochen.length}
						zeit={offen.zeit}
						gruss={offen.gruss}
						entwurf={offen.entwurf}
						{titelId}
						kennzahlen={kennzahlen.filter((k) => k.id === 'besetzen')}
						register={vorne.length > 1 || archiv.length ? register : undefined}
						{werkzeug}
						suche={suche ? sucheKurz : undefined}
					/>
				{:else}
					<KopfBand
						titel={offen.titel}
						beginn={offen.beginn}
						ende={offen.ende}
						anzahl={offen.wochen.length}
						zeit={offen.zeit}
						gruss={offen.gruss}
						entwurf={offen.entwurf}
						{titelId}
					>
						{#snippet planwahl()}{@render planwahlReihe()}{/snippet}
					</KopfBand>
					<div class="leiste">
						{#if suche}<div class="leiste-suche">{@render sucheFeld(true)}</div>{/if}
						<div class="leiste-werkzeug">{@render werkzeug()}</div>
					</div>
					{#if suche && gesucht}<div class="leiste-treffer">{@render trefferZeile()}</div>{/if}
					{#if zuBesetzen.length}
						<div class="zu-besetzen" class:auf={zbAlle}>
							<span class="zb-marke"
								><Icon name="circle-alert" groesse="1em" />Noch zu besetzen · {zuBesetzen.length}</span
							>
							<ul class:zb-liste={zbAlle} id="{uid}-zb">
								{#each zbAlle ? zuBesetzen.slice(0, ZU_BESETZEN_HOECHSTENS) : zuBesetzen.slice(0, ZU_BESETZEN_SICHTBAR) as z (z.w.id + z.g.id)}
									<li>
										<button type="button" class="sprung" onclick={() => zurWoche(z.w.beginn)}
											>{formatTag(z.g.start)} · {z.g.titel} · {z.p.stand}</button
										>
									</li>
								{/each}
							</ul>
							{#if zbAlle && zuBesetzen.length > ZU_BESETZEN_HOECHSTENS}
								<p class="zb-mehr">
									Die ersten {ZU_BESETZEN_HOECHSTENS}; die übrigen folgen, sobald diese besetzt
									sind.
								</p>
							{/if}
							{#if zuBesetzen.length > ZU_BESETZEN_SICHTBAR}
								<button
									type="button"
									class="zb-umschalten"
									aria-expanded={zbAlle}
									aria-controls="{uid}-zb"
									onclick={() => (zbAlle = !zbAlle)}
									>{zbAlle ? 'Weniger zeigen' : `Alle ${zuBesetzen.length} zeigen`}<Icon
										name="chevron-down"
										groesse="1em"
									/></button
								>
							{/if}
						</div>
					{/if}
				{/if}
				{#if kopf !== 'band' && suche && gesucht}<div class="leiste-treffer">
						{@render trefferZeile()}
					</div>{/if}
				<div class="heft-rahmen" id={panelId}>
					{#key offen.id}
						<div class="blatt">{@render wochenListe(offen, false)}</div>
					{/key}
				</div>
			</article>
		{:else if ansicht === 'ausfuehrlich'}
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
	/* Wochenband (Entwurf A): Karten mit Abstand statt Linien. */
	.wochen.form-band {
		padding: var(--abstand-2);
	}
	/*
	 * Messbuch (Entwurf C): cremefarbenes Heft, ab genug Breite zwei Seiten mit
	 * einem Falz in der Mitte.
	 */
	.wochen.form-messbuch {
		margin: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-5);
		border: 1px solid var(--papier-rand);
		border-radius: 10px;
		background: var(--papier);
		columns: 2 340px;
		column-gap: calc(2 * var(--abstand-5));
		column-rule: 1px solid var(--papier-rand);
	}
	@media (max-width: 599px) {
		.wochen.form-messbuch {
			margin: 0;
			padding: var(--abstand-1) var(--abstand-4);
			border-radius: 0;
			border-inline: none;
		}
	}
	/* Kopf A „Kopfband“ (5.12.): Band, eine Werkzeugleiste, „Noch zu besetzen“, dann die Wochen in einer Karte. */
	.kopfband-karte {
		max-width: 960px;
		min-width: 0;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.leiste {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.leiste-suche {
		flex: 1 1 280px;
		min-width: 0;
	}
	.leiste-werkzeug {
		flex: 0 1 auto;
		min-width: 0;
	}
	.leiste-treffer {
		padding: var(--abstand-2) var(--abstand-4);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.zu-besetzen {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-4);
		background: color-mix(in srgb, var(--hinweis-flaeche) 40%, var(--flaeche));
		border-bottom: 1px solid var(--farbe-linie);
	}
	.zb-marke {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-klein);
		font-weight: 700;
		white-space: nowrap;
	}
	.zu-besetzen ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--abstand-3);
	}
	.zb-mehr {
		flex-basis: 100%;
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	/* Aufgeklappt: eine Spalte, scrollt in sich, die Seite bleibt ruhig. */
	.zu-besetzen ul.zb-liste {
		flex-basis: 100%;
		flex-direction: column;
		align-items: flex-start;
		max-height: 240px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.zb-umschalten {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 36px;
		margin-left: auto;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent-dunkel);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.zb-umschalten:hover {
		border-color: var(--akzent);
	}
	.zb-umschalten[aria-expanded='true'] :global(svg) {
		rotate: 180deg;
	}
	.kopfband-karte .heft-rahmen {
		padding: var(--abstand-2) var(--abstand-3) var(--abstand-3);
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Ohne overflow an der Karte: Die Liste der Planwahl darf über den Rand ragen. */
	.kopfband-karte :global(.kopfband) {
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
	}
	.planwahl-reihe {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--abstand-2);
	}
	.band-knopf {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid color-mix(in srgb, currentColor 35%, transparent);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, #000 20%, transparent);
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.band-knopf:hover {
		border-color: currentColor;
	}
	@media (max-width: 759px) {
		.planwahl-reihe {
			justify-content: flex-start;
		}
	}
	/* Kopf B: Planwahl, Suche und Werkzeuge als schlanke Leiste über dem Titelblatt. */
	.kopf-titelblatt .leiste-oben {
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
		background: color-mix(in srgb, var(--flaeche-zart) 50%, var(--flaeche));
		color: var(--text);
	}
	.leiste-planwahl {
		flex: 0 1 auto;
	}
	.leiste-planwahl .planwahl-reihe {
		justify-content: flex-start;
	}
	.kopf-titelblatt .band-knopf {
		background: var(--flaeche);
	}
	/* Kopf C: die Pläne als Registerkarten über dem Blatt. */
	.register-karte {
		flex: none;
		min-height: 40px;
		padding: 8px 16px;
		border: 1px solid var(--farbe-linie);
		border-bottom: none;
		border-radius: 14px 14px 0 0;
		background: color-mix(in srgb, var(--flaeche-zart) 70%, var(--flaeche));
		color: var(--text-leise);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		transition: background 0.15s;
	}
	.register-karte:hover {
		background: var(--flaeche);
	}
	.register-karte[aria-pressed='true'],
	.archiv-karte {
		background: var(--flaeche);
		color: var(--text);
		box-shadow: inset 0 3px 0 var(--l-flaeche, var(--akzent));
		cursor: default;
	}
	.register-karte:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	.kopf-kalenderblatt :global(.register .planwahl) {
		align-self: center;
		margin-left: var(--abstand-2);
	}
</style>
