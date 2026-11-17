<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import DienstKarte from '#lib/components/minis/DienstKarte.svelte';
	import MinisKatalog from '#lib/components/minis/katalog/MinisKatalog.svelte';
	import PlanDruck from '#lib/components/minis/PlanDruck.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import { istElternKonto, meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import {
		gottesdienstKommend,
		wocheOffen,
		wochenDerMinis,
		wochenZeitraumLang,
		type PlanGottesdienst
	} from '#lib/demo/minis.ts';
	import {
		alleGottesdienste,
		alleMinis,
		ersatzVorschau,
		jetztLokal,
		kannNichtMelden,
		meldungZurueckziehen,
		uebernahmeZurueckziehen,
		vertretungUebernehmen,
		zeitraumEintragen,
		zeitraumLoeschen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		darfUebernehmen,
		gottesdiensteDerWoche,
		kurzfristig,
		type Dienstwoche,
		type Vertretung
	} from '#lib/minis/dienstwochen.ts';
	import { dran as dranVon, eigeneDienste, uhrzeit } from '#lib/minis/dran.ts';
	import { ICS_DATEINAME, icsText } from '#lib/minis/ics.ts';
	import { ausgabeTitelVon, wochenDerAusgabe } from '#lib/minis/katalog.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';
	import { minisGlossar, wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Minis nach Dienstwochen (Rework P9a, Spez. §4): drei Reiter „Meine
	 * Wochen“, „Plan“ und „Vertretung (n)“. Eingeteilt wird für die ganze Woche,
	 * „Ich kann nicht“ gilt je Gottesdienst. Eltern handeln für ihre
	 * Mini-Kinder, Jugendliche und Mitglieder für sich. Die Leitung ohne eigene
	 * Minis sieht Plan und Vertretung ohne Knöpfe; bestätigt wird im
	 * Leitungsraum.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const jetzt = jetztLokal();

	const minis = $derived(meineMiniIds());
	const mehrereMinis = $derived(minis.length > 1);
	/*
	 * P9a-Fix W2: Eltern sprechen immer in der 3. Person über ihr Kind („Jonas
	 * kann nicht“), Jugendliche und Mitglieder in „ich/du“. Bei mehreren eigenen
	 * Minis steht immer der Name dabei.
	 */
	const fuerKind = $derived(istElternKonto() || mehrereMinis);
	const alle = $derived(alleMinis());
	const namen = $derived(new Map(alle.map((m) => [m.id, m.name])));
	const name = (id: string | undefined) => (id ? (namen.get(id) ?? 'Unbekannt') : '');
	const inVorbereitung = $derived(new Set(alle.filter((m) => m.inVorbereitung).map((m) => m.id)));
	const oberminis = $derived(new Set(alle.filter((m) => m.obermini).map((m) => m.id)));
	const gottesdienste = $derived(alleGottesdienste());
	// P9c: veröffentlichte Wochen für den Katalog, die gewählte Ausgabe für den Druck.
	const veroeffentlicht = $derived(demo.dienstwochen.filter((w) => w.veroeffentlicht));
	let gewaehlt = $state<string | null>(null);
	const druckAusgabe = $derived(demo.ausgaben.find((a) => a.id === gewaehlt));
	const derWoche = (w: Dienstwoche): PlanGottesdienst[] =>
		gottesdiensteDerWoche(gottesdienste, w.beginn);
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const wann = (g: PlanGottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;
	const kommend = (g: PlanGottesdienst) => gottesdienstKommend(g, jetzt);

	type Bereich = 'meine' | 'plan' | 'vertretung';
	// Ohne eigene Minis (Leitung) gibt es keine eigenen Wochen: gleich der Plan.
	let bereich = $state<Bereich>(meineMiniIds().length ? 'meine' : 'plan');

	// Meine Wochen: die Dienst-Karte (P9e), weitere kommende und Vergangenes eingeklappt.
	// „Offen“ ist dieselbe Regel wie auf Startseite und im Leitungsraum (`wocheOffen`).
	const meineWochen = $derived(minis.length ? wochenDerMinis(demo.dienstwochen, minis) : []);
	const offen = (w: Dienstwoche) => wocheOffen(w, gottesdienste, jetzt);
	const kommende = $derived(meineWochen.filter(offen));
	const dranEingabe = $derived({
		wochen: demo.dienstwochen,
		gottesdienste,
		vertretungen: demo.vertretungen,
		miniIds: minis,
		jetzt
	});
	const stand = $derived(dranVon(dranEingabe));
	// Die Woche der Karte (läuft oder steht bevor), auch eine Woche für alle (E-P9e-7).
	const kartenWoche = $derived(
		stand.zustand === 'davor' || stand.zustand === 'laeuft' ? stand.woche : undefined
	);
	const kartenNamen = $derived(fuerKind && stand.zustand !== 'keine' ? stand.minis.map(name) : []);
	const weitere = $derived(kommende.filter((w) => w.id !== kartenWoche?.id));
	// D3 (Spez. §3.1): „Mit wem“ – die übrigen Minis der Woche, Namen wie im Plan.
	const mitWem = $derived(
		kartenWoche && !kartenWoche.alle
			? kartenWoche.minis.filter((id) => !minis.includes(id)).map(name)
			: []
	);

	// Kalender-Export (P9e, Spez. §3): alle kommenden eigenen Dienste, ohne Namen.
	const dienste = $derived(eigeneDienste(dranEingabe));
	function inKalender() {
		const termine = dienste.map(({ gottesdienst: g }) => ({
			id: g.id,
			start: g.start,
			titel: g.titel,
			ort: g.ort
		}));
		herunterladen(
			new Blob([icsText(termine, new Date())], { type: 'text/calendar;charset=utf-8' }),
			ICS_DATEINAME
		);
		melden('Datei gespeichert. Öffne sie, um die Termine zu übernehmen.');
	}
	const vergangene = $derived(meineWochen.filter((w) => !offen(w)));
	const eigeneIn = (w: Dienstwoche) => w.minis.filter((id) => minis.includes(id));

	const meldungVon = (w: Dienstwoche, g: PlanGottesdienst, mini: string) =>
		demo.vertretungen.find(
			(v) => v.dienstwocheId === w.id && v.gottesdienstId === g.id && v.von === mini
		);

	// Vertretung: offene Meldungen fremder Minis zu kommenden Gottesdiensten.
	const offene = $derived(
		demo.vertretungen
			.filter((v) => {
				const g = gd(v.gottesdienstId);
				return !v.uebernimmt && !v.bestaetigt && !!g && kommend(g) && !minis.includes(v.von);
			})
			.sort((a, b) => gd(a.gottesdienstId)!.start.localeCompare(gd(b.gottesdienstId)!.start))
	);
	const offenNachGottesdienst = $derived(
		offene.reduce<{ g: PlanGottesdienst; liste: Vertretung[] }[]>((gruppen, v) => {
			const letzte = gruppen.at(-1);
			if (letzte?.g.id === v.gottesdienstId) letzte.liste.push(v);
			else gruppen.push({ g: gd(v.gottesdienstId)!, liste: [v] });
			return gruppen;
		}, [])
	);
	const eigeneUebernahmen = $derived(
		demo.vertretungen.filter((v) => {
			const g = gd(v.gottesdienstId);
			return !!v.uebernimmt && minis.includes(v.uebernimmt) && !!g && kommend(g);
		})
	);
	const uebernahmenTitel = $derived(
		!fuerKind
			? 'Meine Übernahmen'
			: mehrereMinis
				? 'Übernahmen unserer Kinder'
				: `Übernahmen von ${name(minis[0])}`
	);

	// Wer übernimmt: bei einem Mini dieser, bei mehreren die Auswahl oben.
	const uid = $props.id();
	let uebernehmerWahl = $state('');
	const uebernehmer = $derived(
		minis.includes(uebernehmerWahl) ? uebernehmerWahl : (minis[0] ?? '')
	);
	function darfIch(v: Vertretung): boolean {
		const woche = demo.dienstwochen.find((w) => w.id === v.dienstwocheId);
		const g = gd(v.gottesdienstId);
		if (!uebernehmer || !woche || !g) return false;
		return darfUebernehmen({
			vertretung: v,
			miniId: uebernehmer,
			woche,
			gottesdienst: g,
			vertretungen: demo.vertretungen,
			zeitraeume: demo.zeitraeume
		});
	}
	const uebernehmenText = $derived(
		fuerKind ? `${name(uebernehmer)} übernimmt` : 'Ich kann übernehmen'
	);

	// Ein Bestätigungsdialog für „Ich kann nicht“, Übernehmen und Zeitraum löschen.
	type Frage = {
		titel: string;
		text: string;
		hinweis?: string;
		knopf: string;
		gefaehrlich?: boolean;
		aktion: () => void;
	};
	let frage = $state<Frage | null>(null);
	let frageOffen = $state(false);
	function fragen(f: Frage) {
		frage = f;
		frageOffen = true;
	}

	const kannNichtText = (mini: string) =>
		fuerKind ? `${name(mini)} kann nicht` : 'Ich kann nicht';

	function kannNichtFragen(w: Dienstwoche, g: PlanGottesdienst, mini: string) {
		fragen({
			titel: 'Für diesen Gottesdienst abmelden?',
			text: `${fuerKind ? `${name(mini)} meldet sich` : 'Du meldest dich'} für ${formatTag(g.start)} (${g.titel}) ab. Die Abmeldung steht dann für alle Minis im Reiter „Vertretung“, die Minis-Verantwortlichen bestätigen, wer einspringt.`,
			hinweis: kurzfristig(g, jetztLokal())
				? fuerKind
					? 'Der Gottesdienst ist in weniger als 24 Stunden: Bitte sagt zusätzlich direkt den Minis-Verantwortlichen Bescheid.'
					: 'Der Gottesdienst ist in weniger als 24 Stunden: Bitte sag zusätzlich direkt den Minis-Verantwortlichen Bescheid.'
				: undefined,
			knopf: 'Abmelden',
			aktion: () => {
				const umkehr = kannNichtMelden(w.id, g.id, mini);
				if (umkehr)
					melden(
						`${fuerKind ? `${name(mini)} ist abgemeldet` : 'Abgemeldet'}. Die Abmeldung steht jetzt im Reiter „Vertretung“.`,
						{ rueckgaengig: umkehr }
					);
			}
		});
	}

	function meldungZurueck(v: Vertretung) {
		const umkehr = meldungZurueckziehen(v.id);
		if (umkehr) melden('Abmeldung zurückgezogen.', { rueckgaengig: umkehr });
	}

	function uebernehmenFragen(v: Vertretung, g: PlanGottesdienst) {
		const wer = uebernehmer;
		fragen({
			titel: 'Vertretung übernehmen?',
			text: `${fuerKind ? `${name(wer)} übernimmt` : 'Du übernimmst'} am ${formatTag(g.start)} (${g.titel}) für ${name(v.von)}. Erst wenn die Minis-Verantwortlichen bestätigen, gilt es.`,
			knopf: 'Übernehmen',
			aktion: () => {
				const umkehr = vertretungUebernehmen(v.id, wer);
				if (umkehr)
					melden('Danke! Die Minis-Verantwortlichen bestätigen die Vertretung.', {
						rueckgaengig: umkehr
					});
			}
		});
	}

	function uebernahmeZurueck(v: Vertretung) {
		const umkehr = uebernahmeZurueckziehen(v.id);
		if (umkehr) melden('Übernahme zurückgezogen.', { rueckgaengig: umkehr });
	}

	// Wann ich nicht kann: Zeiträume der eigenen Minis.
	const tagKurz = (tag: string) => formatTag(`${tag}T12:00`);
	const meineZeitraeume = $derived(
		demo.zeitraeume
			.filter((z) => minis.includes(z.miniId))
			.sort((a, b) => a.von.localeCompare(b.von))
	);
	const zeitraumTitel = $derived(
		!fuerKind
			? 'Wann ich nicht kann'
			: mehrereMinis
				? 'Wann unsere Kinder nicht können'
				: `Wann ${name(minis[0])} nicht kann`
	);
	const zeitraumErklaerung = $derived(
		!fuerKind
			? 'Urlaub, Skikurs, Prüfungen: In diesen Zeiten wirst du nicht eingeteilt.'
			: mehrereMinis
				? 'Urlaub, Skikurs, Prüfungen: In diesen Zeiten werden eure Kinder nicht eingeteilt.'
				: `Urlaub, Skikurs, Prüfungen: In diesen Zeiten wird ${name(minis[0])} nicht eingeteilt.`
	);

	function zeitraumLoeschenFragen(id: string, von: string, bis: string) {
		fragen({
			titel: 'Zeitraum löschen?',
			text: `Der Zeitraum ${tagKurz(von)} bis ${tagKurz(bis)} wird gelöscht. Abmeldungen, die daraus schon entstanden sind, bleiben stehen.`,
			knopf: 'Löschen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = zeitraumLoeschen(id);
				if (umkehr) melden('Zeitraum gelöscht.', { rueckgaengig: umkehr });
			}
		});
	}

	let zeitraumOffen = $state(false);
	let zeitraumMini = $state('');
	let zeitraumVon = $state('');
	let zeitraumBis = $state('');
	let zeitraumFehler = $state('');
	const zeitraumFuer = $derived(minis.includes(zeitraumMini) ? zeitraumMini : (minis[0] ?? ''));
	const vorschau = $derived(
		zeitraumVon && zeitraumBis && zeitraumFuer
			? ersatzVorschau(zeitraumFuer, zeitraumVon, zeitraumBis)
			: []
	);

	function zeitraumOeffnen() {
		zeitraumMini = minis[0] ?? '';
		zeitraumVon = '';
		zeitraumBis = '';
		zeitraumFehler = '';
		zeitraumOffen = true;
	}
	function zeitraumPruefen(): boolean {
		zeitraumFehler =
			!zeitraumVon || !zeitraumBis
				? 'Bitte „von“ und „bis“ ausfüllen.'
				: zeitraumVon > zeitraumBis
					? '„Bis“ darf nicht vor „von“ liegen.'
					: '';
		return !zeitraumFehler;
	}
	function zeitraumSpeichern() {
		const ersatz = vorschau.length;
		const umkehr = zeitraumEintragen(zeitraumFuer, zeitraumVon, zeitraumBis);
		if (umkehr)
			melden(
				ersatz
					? `Eingetragen. Für ${ersatz === 1 ? '1 Gottesdienst' : `${ersatz} Gottesdienste`} wird Ersatz gesucht.`
					: 'Eingetragen.',
				{ rueckgaengig: umkehr }
			);
	}
</script>

<svelte:head><title>Minis · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Minis" untertitel="Dienstwochen, Plan und Vertretung.">
	{#snippet info()}
		<Erklaerung begriff="minis">
			<dl class="glossar">
				{#each minisGlossar as s (s)}
					<div>
						<dt>{wortschatz[s].name}</dt>
						<dd>{wortschatz[s].erklaerung}</dd>
					</div>
				{/each}
			</dl>
		</Erklaerung>
	{/snippet}
</SeitenKopf>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich"
		optionen={[
			...(minis.length ? [{ id: 'meine' as const, label: 'Meine Wochen' }] : []),
			{ id: 'plan', label: 'Plan' },
			{ id: 'vertretung', label: `Vertretung (${offene.length})` }
		]}
		bind:wert={bereich}
	/>
</div>

<!-- Status einer Abmeldung: Icon und Farbe, kurz. -->
{#snippet status(v: Vertretung)}
	{#if v.bestaetigt}
		<span class="status gut"
			><Icon name="circle-check" groesse="1.1em" /> {name(v.uebernimmt)} übernimmt</span
		>
	{:else if v.uebernimmt}
		<span class="status wartet"
			><Icon name="clock" groesse="1.1em" />
			{name(v.uebernimmt)} übernimmt, wartet auf Bestätigung</span
		>
	{:else}
		<span class="status gesucht"
			><Icon name="triangle-alert" groesse="1.1em" /> Vertretung gesucht</span
		>
	{/if}
{/snippet}

<!--
	Die Gottesdienste einer Woche (D3, Spez. §3.1): je Gottesdienst eine Zeile
	mit Datumsmarke im Ton der Zeit im Kirchenjahr, darunter bzw. daneben je
	eigenem Mini „… kann nicht“ (Umriss) oder der Status mit „Zurückziehen“.
-->
{#snippet woche(w: Dienstwoche, mitKnoepfen: boolean)}
	{@const eigene = eigeneIn(w)}
	<ul class="gottesdienste">
		{#each derWoche(w) as g (g.id)}
			{@const tag = g.start.slice(0, 10)}
			{@const zeilen = eigene.filter(
				(mini) => meldungVon(w, g, mini) || (mitKnoepfen && kommend(g))
			)}
			<li class="gd" class:feiertag={g.feiertag}>
				<div class="gd-zeile">
					<Zeile titel={g.titel} text="{uhrzeit(g.start)} · {g.ort}">
						{#snippet vorne()}<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />{/snippet}
					</Zeile>
				</div>
				{#if zeilen.length}
					<div class="gd-aktionen">
						{#each zeilen as mini (mini)}
							{@const meldung = meldungVon(w, g, mini)}
							<div class="gd-mini">
								{#if mehrereMinis}<Namensmarke vorname={name(mini)} groesse={24} />{/if}
								{#if meldung}
									{@render status(meldung)}
									{#if mitKnoepfen && !meldung.bestaetigt && kommend(g)}
										<Knopf
											variante="leise"
											aria-label="Abmeldung {fuerKind ? `von ${name(mini)} ` : ''}für {formatTag(
												g.start
											)} zurückziehen"
											onclick={() => meldungZurueck(meldung)}>Zurückziehen</Knopf
										>
									{/if}
								{:else}
									{@const text = kannNichtText(mini)}
									<Knopf
										aria-label="{text}: {formatTag(g.start)}"
										onclick={() => kannNichtFragen(w, g, mini)}>{text}</Knopf
									>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</li>
		{:else}
			<li class="leise keine">In dieser Woche stehen keine Gottesdienste im Kalender.</li>
		{/each}
	</ul>
{/snippet}

<!-- Kalender als Icon-Knopf mit ⓘ in der Knopfzeile der Bühne (D3, Spez. §3.1). -->
{#snippet kalender()}
	{#if dienste.length}
		<span class="kalender">
			<button
				type="button"
				class="icon-knopf umriss"
				aria-label="In meinen Kalender"
				title="In meinen Kalender"
				onclick={inKalender}><Icon name="calendar" groesse={20} /></button
			>
			<Erklaerung
				titel="Kalender-Datei"
				text="Der Kalender aktualisiert sich nicht von selbst. Nach einem neuen Plan oder einer Änderung bitte noch einmal übernehmen."
			/>
		</span>
	{/if}
{/snippet}

<!-- Kopf einer Woche: der Zeitraum als Überschrift, bei mehreren Minis mit Namen. -->
{#snippet wochenKopf(w: Dienstwoche)}
	{#if w.alle}
		<h2>{wochenZeitraumLang(w.beginn)}</h2>
		<p class="leise">Woche für alle: Wir bitten alle Minis zu ministrieren.</p>
	{:else}
		<h2>
			{wochenZeitraumLang(w.beginn)}{mehrereMinis ? ` · ${eigeneIn(w).map(name).join(', ')}` : ''}
		</h2>
	{/if}
{/snippet}

{#if bereich === 'meine'}
	{#if stand.zustand === 'keine' && !stand.vertretung}
		<Leer
			titel={vergangene.length ? 'Keine kommende Dienstwoche' : 'Noch keine Dienstwoche'}
			text="Sobald der Plan veröffentlicht ist, steht die nächste Woche hier."
		/>
	{:else}
		<div class="haupt-karte">
			<DienstKarte
				dran={stand}
				namen={kartenNamen}
				{mitWem}
				{heute}
				aktionen={dienste.length ? kalender : undefined}
			>
				{#if kartenWoche}{@render woche(kartenWoche, !kartenWoche.alle)}{/if}
			</DienstKarte>
		</div>
	{/if}

	{#if weitere.length}
		<details class="aufklapp">
			<summary
				>Weitere Wochen ({weitere.length})<span class="chevron" aria-hidden="true"
					><Icon name="chevron-down" groesse={20} /></span
				></summary
			>
			<ul class="liste">
				{#each weitere as w (w.id)}
					<li class="karte">
						{@render wochenKopf(w)}
						{@render woche(w, !w.alle)}
					</li>
				{/each}
			</ul>
		</details>
	{/if}

	{#if vergangene.length}
		<!-- Vergangenes eingeklappt und ohne Knöpfe. -->
		<details class="aufklapp">
			<summary
				>Vergangen ({vergangene.length})<span class="chevron" aria-hidden="true"
					><Icon name="chevron-down" groesse={20} /></span
				></summary
			>
			<ul class="liste">
				{#each vergangene as w (w.id)}
					<li class="karte">
						{@render wochenKopf(w)}
						{@render woche(w, false)}
					</li>
				{/each}
			</ul>
		</details>
	{/if}

	<section class="karte zeitraeume" aria-labelledby="zeitraum-titel">
		<h2 id="zeitraum-titel">{zeitraumTitel}</h2>
		<p class="leise">
			{zeitraumErklaerung} Trifft ein Zeitraum eine schon geplante Woche, wird für diese Gottesdienste
			Ersatz gesucht.
		</p>
		{#if meineZeitraeume.length}
			<ul class="zeitraum-liste">
				{#each meineZeitraeume as z (z.id)}
					<li>
						<span>
							{#if mehrereMinis}<strong>{name(z.miniId)}</strong> ·
							{/if}{tagKurz(z.von)} bis {tagKurz(z.bis)}
						</span>
						<button
							type="button"
							class="icon-knopf"
							aria-label="Zeitraum {tagKurz(z.von)} bis {tagKurz(z.bis)} löschen"
							onclick={() => zeitraumLoeschenFragen(z.id, z.von, z.bis)}
							><Icon name="x" groesse={18} /></button
						>
					</li>
				{/each}
			</ul>
		{/if}
		<div>
			<Knopf onclick={zeitraumOeffnen}>Zeitraum eintragen</Knopf>
		</div>
	</section>
{:else if bereich === 'plan'}
	<!-- P9c: der Plan als Katalog mit Archiv; gedruckt wird die gewählte Ausgabe (P9c2: im „⋯“). -->
	<MinisKatalog
		ausgaben={demo.ausgaben}
		wochen={veroeffentlicht}
		{gottesdienste}
		minis={alle}
		{heute}
		eigeneMinis={minis}
		eigeneText={fuerKind ? 'eure Dienstwoche' : 'deine Dienstwoche'}
		ondrucken={druckAusgabe ? () => window.print() : undefined}
		onkalender={dienste.length ? inKalender : undefined}
		onwahl={(id) => (gewaehlt = id)}
	/>
	{#if druckAusgabe}
		<PlanDruck
			titel={ausgabeTitelVon(druckAusgabe, veroeffentlicht)}
			gruss={druckAusgabe.gruss}
			wochen={wochenDerAusgabe(druckAusgabe, veroeffentlicht)}
			{gottesdienste}
			{namen}
			{inVorbereitung}
			{oberminis}
		/>
	{/if}
{:else if bereich === 'vertretung'}
	<InfoBox
		>Abmeldungen stehen hier für alle Minis, nie nur für eine einzelne Person. Die
		Minis-Verantwortlichen bestätigen jede Vertretung.</InfoBox
	>
	{#if mehrereMinis && offene.length}
		<div class="wer-wahl">
			<label for="wer-{uid}">Wer übernimmt?</label>
			<select id="wer-{uid}" bind:value={uebernehmerWahl}>
				{#each minis as mini (mini)}
					<option value={mini}>{name(mini)}</option>
				{/each}
			</select>
		</div>
	{/if}

	{#if offenNachGottesdienst.length === 0}
		<Leer
			titel="Gerade wird keine Vertretung gesucht"
			text="Sobald jemand nicht kann, steht es hier."
		/>
	{:else}
		<ul class="liste abstand">
			{#each offenNachGottesdienst as gruppe (gruppe.g.id)}
				<li class="karte" class:feiertag-karte={gruppe.g.feiertag}>
					<span class="datum">{wann(gruppe.g)}</span>
					<h2>{gruppe.g.titel}</h2>
					<ul class="offen-liste">
						{#each gruppe.liste as v (v.id)}
							<li>
								<span>{name(v.von)} kann nicht</span>
								{#if minis.length && darfIch(v)}
									<Knopf
										aria-label="{uebernehmenText}: {formatTag(gruppe.g.start)} für {name(v.von)}"
										onclick={() => uebernehmenFragen(v, gruppe.g)}>{uebernehmenText}</Knopf
									>
								{:else if minis.length}
									<span class="leise">Schon eingeteilt oder verhindert</span>
								{/if}
							</li>
						{/each}
					</ul>
				</li>
			{/each}
		</ul>
	{/if}

	{#if eigeneUebernahmen.length}
		<h2 class="abschnitt">{uebernahmenTitel}</h2>
		<ul class="liste">
			{#each eigeneUebernahmen as v (v.id)}
				{@const g = gd(v.gottesdienstId)!}
				<li class="karte">
					<span class="datum">{wann(g)}</span>
					<h3>{g.titel}</h3>
					<div class="gd-zeile">
						<span>Für {name(v.von)}:</span>
						{@render status(v)}
						{#if !v.bestaetigt && kommend(g)}
							<Knopf
								variante="leise"
								aria-label="Übernahme am {formatTag(g.start)} für {name(v.von)} zurückziehen"
								onclick={() => uebernahmeZurueck(v)}>Zurückziehen</Knopf
							>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
{/if}

{#if frage}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={frage.titel}
		bestaetigenText={frage.knopf}
		gefaehrlich={frage.gefaehrlich}
		onbestaetigen={frage.aktion}
	>
		<p class="dialog-text">{frage.text}</p>
		{#if frage.hinweis}<InfoBox art="achtung">{frage.hinweis}</InfoBox>{/if}
	</Bestaetigung>
{/if}

<Bestaetigung
	bind:offen={zeitraumOffen}
	titel="Zeitraum eintragen"
	bestaetigenText="Eintragen"
	pruefen={zeitraumPruefen}
	onbestaetigen={zeitraumSpeichern}
>
	<div class="felder">
		{#if mehrereMinis}
			<label class="feld">
				<span>Für wen?</span>
				<select bind:value={zeitraumMini}>
					{#each minis as mini (mini)}
						<option value={mini}>{name(mini)}</option>
					{/each}
				</select>
			</label>
		{:else if fuerKind}
			<p class="dialog-text">Für {name(minis[0])}</p>
		{/if}
		<div class="von-bis">
			<label class="feld">
				<span>Von</span>
				<input type="date" bind:value={zeitraumVon} min={heute} />
			</label>
			<label class="feld">
				<span>Bis</span>
				<input type="date" bind:value={zeitraumBis} min={zeitraumVon || heute} />
			</label>
		</div>
		{#if zeitraumFehler}<p class="fehler" role="alert">{zeitraumFehler}</p>{/if}
		{#if vorschau.length}
			<InfoBox art="achtung" titel="Dafür wird Ersatz gesucht">
				<ul class="ersatz">
					{#each vorschau as v (v.id)}
						{@const g = gd(v.gottesdienstId)}
						{#if g}<li>{wann(g)} · {g.titel}</li>{/if}
					{/each}
				</ul>
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<div class="offiziell">
	<OffiziellLink name="Mini-App der KJSÖ" url="https://einteilung.minis.at" />
</div>

<style>
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	.abstand {
		margin-top: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.haupt-karte {
		max-width: 720px;
	}
	.kalender {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	.datum {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3, 20px);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.abschnitt {
		margin: var(--abstand-5) 0 var(--abstand-2);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	/* Gottesdienste: weiße innere Fläche in der Bühne bzw. Karte (Spez. §3.1). */
	.gottesdienste {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1);
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.gd {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
		min-width: 0;
	}
	.gd:first-child {
		border-top: none;
	}
	.gd-zeile {
		flex: 1;
		min-width: 0;
	}
	/* Knöpfe und Status am Handy unter dem Text, bündig mit ihm (Marke 48 + Abstände). */
	.gd-aktionen {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-2) var(--abstand-2) calc(48px + var(--abstand-3) + var(--abstand-2));
		min-width: 0;
	}
	@media (min-width: 600px) {
		.gd {
			flex-direction: row;
			align-items: center;
		}
		.gd-aktionen {
			align-items: flex-end;
			padding: 0 var(--abstand-2) 0 0;
			max-width: 50%;
		}
	}
	.gd-mini {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-width: 0;
	}
	.keine {
		padding: var(--abstand-2) var(--abstand-3);
	}
	/* Feiertage wie am Papierplan rot hervorgehoben. */
	.feiertag :global(.titel),
	.feiertag-karte h2 {
		color: var(--farbe-wappen-rot);
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: 14px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.status.gut {
		color: var(--erfolg);
	}
	.status.wartet {
		color: var(--hinweis-text);
	}
	.status.gesucht {
		color: var(--warnung);
	}
	.aufklapp {
		margin-top: var(--abstand-4);
	}
	/*
	 * „Weitere Wochen“ und „Vergangen“ (E-P9c2-5): eine Fläche wie eine Karte
	 * mit Chevron, der sich beim Öffnen dreht. Kein transform beim Hover.
	 */
	.aufklapp summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 52px;
		max-width: 720px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		font-weight: 700;
		color: var(--text);
		cursor: pointer;
		list-style: none;
		transition: background-color 0.15s;
	}
	.aufklapp summary::-webkit-details-marker {
		display: none;
	}
	.aufklapp summary:hover {
		background: var(--akzent-hell);
	}
	.chevron {
		display: inline-flex;
		flex: none;
		color: var(--text-leise);
	}
	.aufklapp[open] .chevron {
		transform: rotate(180deg);
	}
	@media (prefers-reduced-motion: no-preference) {
		.chevron {
			transition: transform 0.15s;
		}
	}
	.aufklapp .liste {
		margin-top: var(--abstand-2);
	}
	.zeitraeume {
		margin-top: var(--abstand-5);
		max-width: 720px;
	}
	.zeitraum-liste {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeitraum-liste li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeitraum-liste li:first-child {
		border-top: none;
	}
	.icon-knopf {
		min-width: 44px;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.icon-knopf:hover,
	.icon-knopf:focus-visible {
		background: var(--zweit-flaeche);
		color: var(--text);
	}
	/* Kalender: Icon-Knopf als Umriss, 44 px (wie Knopf „neben“). */
	.icon-knopf.umriss {
		width: 44px;
		height: 44px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.icon-knopf.umriss:is(:hover, :focus-visible) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}

	.wer-wahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin-top: var(--abstand-3);
	}
	.wer-wahl label {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	select,
	input[type='date'] {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.offen-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.offen-liste li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.glossar {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	dt {
		font-weight: 700;
		color: var(--text);
	}
	dd {
		margin: 0;
	}
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.von-bis {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		color: var(--text);
		min-width: 0;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
	}
	.ersatz {
		margin: 0;
		padding-left: 1.2em;
	}
	.offiziell {
		padding-top: var(--abstand-5);
	}
</style>
