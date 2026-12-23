<script lang="ts">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { asset } from '$app/paths';
	import { abzeichenBild, abzeichenMotive } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import BottomSheet from '#lib/components/BottomSheet.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import { darfIchSehen, kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import type { AbzeichenArt } from '#lib/demo/gruppen.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		abzeichenArtLoeschen,
		abzeichenArtSpeichern,
		abzeichenEntfernen,
		abzeichenKatalogPflegbar,
		abzeichenTraeger,
		abzeichenVergeben,
		demo,
		glRechtFehlt,
		hatAbzeichenAm
	} from '#lib/demo/zustand.svelte.ts';
	import { feiern } from '#lib/feier.svelte.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';
	import { arbeitsjahrBeginn } from '#lib/gruppe/anwesenheitJahr.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import type { Kind, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { MediaQuery } from 'svelte/reactivity';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import AbzeichenTafel from './AbzeichenTafel.svelte';

	/*
	 * Paket 7c (Entwurf R4 „Abzeichen“, User 4.12. „jede Größe passt“): links
	 * der Katalog (Suche ab 9, Filter mit Anzahl, A–Z ab 40, höchstens 60
	 * Kacheln und Blättern), rechts das gewählte Abzeichen mit „Wer bekommt
	 * es?“. Am Handy kommt das Abzeichen als Blatt von unten. Mit `aktion`
	 * statt `gruppe` (Paket 5c, Fix M-4) für die Kinder einer Einteilung, dann
	 * ohne Blatt und untereinander, sobald der Platz nicht reicht.
	 *
	 * Bezug aller Zahlen: die Kinder dieser Gruppe bzw. Einteilung. „Dieses
	 * Jahr“ heißt seit Beginn des Arbeitsjahres (1. September, wie überall).
	 * Abzeichen gibt es für Erlebnisse, darum keine Kategorien.
	 */
	let {
		gruppe,
		aktion
	}:
		| { gruppe: Verwaltungsgruppe; aktion?: undefined }
		| { gruppe?: undefined; aktion: { termin: KalenderTermin; kinder: Kind[] } } = $props();

	const SUCHE_AB = 9;
	const BUCHSTABEN_AB = 40;
	const SEITE = 60;
	const KINDER_SUCHE_AB = 13;
	const NAMEN_IM_DIALOG = 8;
	const ZULETZT = 3;

	const uid = $props.id();
	// Designs (User 6.12.): „werkbank“ (Standard) oder „tafel“ (Kinder × Abzeichen, nur für die Gruppe).
	const form = $derived(design('abzeichen'));
	const amPc = new MediaQuery('min-width: 960px');
	const heute = demoStichtag(tagSchluessel(new Date()));
	const beginn = arbeitsjahrBeginn(heute);

	// Ohne Recht „Abzeichen“ (Paket 5b Task 6): kein Vergeben, die Pässe bleiben im Stammblatt sichtbar.
	const gesperrt = $derived(glRechtFehlt('abzeichen'));
	const kinder = $derived(
		aktion ? aktion.kinder : kinderDerGruppe(gruppe!.id).filter((k) => darfIchSehen(k, heute))
	);
	const kinderLegende = $derived(
		aktion ? `Kinder von ${aktion.termin.titel}` : `Kinder der Gruppe ${gruppe!.name}`
	);
	// Gleiche Vornamen bekommen das Nachnamen-Initial (Spez. §2).
	const namen = $derived(anzeigeNamen(kinder));
	const name = (k: Kind) => namen.get(k.id) ?? k.vorname;
	const ohneTrennung = (t: string) => t.replaceAll('­', '');

	/* ── Katalog ─────────────────────────────────────────────────────────── */

	// Nur, was noch im Katalog steht; gelöschte bleiben bei den Kindern (User 30.11.).
	const katalog = $derived(
		demo.abzeichenKatalog
			.filter((a) => !a.geloescht)
			.toSorted((a, b) => ohneTrennung(a.titel).localeCompare(ohneTrennung(b.titel), 'de'))
	);

	// Je Abzeichen einmal gerechnet: wer hat es, wann zuletzt, schon in diesem Arbeitsjahr?
	type Stand = { haben: number; zuletzt: string };
	const stand = $derived.by(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
		const m = new Map<string, Stand>();
		for (const k of kinder) {
			const vergaben = demo.abzeichen[k.id] ?? [];
			for (const v of vergaben) {
				const s = m.get(v.id) ?? { haben: 0, zuletzt: '' };
				if (v.datum > s.zuletzt) s.zuletzt = v.datum;
				m.set(v.id, s);
			}
			// Kinder zählen, nicht Vergaben: Dasselbe Abzeichen gibt es öfter.
			for (const id of new Set(vergaben.map((v) => v.id))) m.get(id)!.haben++;
		}
		return m;
	});
	const diesesJahr = (a: AbzeichenArt) => (stand.get(a.id)?.zuletzt ?? '') >= beginn;
	const nieVergeben = (a: AbzeichenArt) => !stand.has(a.id);

	type Filter = 'alle' | 'jahr' | 'nie';
	const passt: Record<Filter, (a: AbzeichenArt) => boolean> = {
		alle: () => true,
		jahr: diesesJahr,
		nie: nieVergeben
	};
	let filter = $state<Filter>('alle');
	const filterOptionen = $derived.by(() => {
		const titel: Record<Filter, string> = {
			alle: 'Alle',
			jahr: 'Dieses Jahr',
			nie: 'Noch nie vergeben'
		};
		return (Object.keys(titel) as Filter[])
			.map((id) => ({ id, n: katalog.filter(passt[id]).length }))
			.filter(({ id, n }) => id === 'alle' || id === filter || n > 0)
			.map(({ id, n }) => ({ id, label: `${titel[id]} · ${n.toLocaleString('de-AT')}` }));
	});
	const mitFiltern = $derived(filterOptionen.length > 1);

	let suche = $state('');
	const mitSuche = $derived(katalog.length >= SUCHE_AB);
	const begriff = $derived(mitSuche ? suche.trim().toLocaleLowerCase('de') : '');

	const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
	const buchstabe = (a: AbzeichenArt) =>
		ohneTrennung(a.titel).normalize('NFD').charAt(0).toLocaleUpperCase('de');
	const gefiltert = $derived(katalog.filter(passt[filter]));
	const mitBuchstaben = $derived(katalog.length >= BUCHSTABEN_AB);
	const gross = $derived(gefiltert.length > SEITE);
	const vorhanden = $derived(new Set(gefiltert.map(buchstabe)));
	let gewaehlterBuchstabe = $state('');
	const aktiverBuchstabe = $derived.by(() => {
		if (!mitBuchstaben || begriff) return '';
		if (gewaehlterBuchstabe && vorhanden.has(gewaehlterBuchstabe)) return gewaehlterBuchstabe;
		return gross ? (ALPHABET.find((z) => vorhanden.has(z)) ?? '') : '';
	});

	/*
	 * Bei „Alle“ ohne Suche oder Buchstabe stehen die Abzeichen dieses
	 * Arbeitsjahres oben, darunter der Rest von A bis Z (Entwurf R4).
	 */
	type Kachel = { art: AbzeichenArt; abschnitt: string };
	const sichtbar = $derived.by((): Kachel[] => {
		if (begriff)
			return gefiltert
				.filter((a) =>
					`${ohneTrennung(a.titel)} ${a.wofuer}`.toLocaleLowerCase('de').includes(begriff)
				)
				.map((art) => ({ art, abschnitt: '' }));
		if (aktiverBuchstabe)
			return gefiltert
				.filter((a) => buchstabe(a) === aktiverBuchstabe)
				.map((art) => ({ art, abschnitt: '' }));
		if (filter !== 'alle') return gefiltert.map((art) => ({ art, abschnitt: '' }));
		const jahr = gefiltert.filter(diesesJahr);
		if (!jahr.length) return gefiltert.map((art) => ({ art, abschnitt: '' }));
		return [
			...jahr
				.toSorted((a, b) => stand.get(b.id)!.zuletzt.localeCompare(stand.get(a.id)!.zuletzt))
				.map((art) => ({ art, abschnitt: 'In diesem Arbeitsjahr' })),
			...gefiltert
				.filter((a) => !diesesJahr(a))
				.map((art) => ({ art, abschnitt: 'Weitere von A bis Z' }))
		];
	});
	let seite = $state(0);
	const seiten = $derived(Math.max(1, Math.ceil(sichtbar.length / SEITE)));
	const seiteJetzt = $derived(Math.min(seite, seiten - 1));
	const gezeigt = $derived(sichtbar.slice(seiteJetzt * SEITE, (seiteJetzt + 1) * SEITE));
	// Aufeinanderfolgende Kacheln mit gleichem Abschnitt bilden einen Block.
	const bloecke = $derived.by(() => {
		const liste: { titel: string; kacheln: AbzeichenArt[] }[] = [];
		for (const k of gezeigt) {
			const letzter = liste.at(-1);
			if (letzter && letzter.titel === k.abschnitt) letzter.kacheln.push(k.art);
			else liste.push({ titel: k.abschnitt, kacheln: [k.art] });
		}
		return liste;
	});
	const zurueck = () => (seite = 0);

	/* ── Gewähltes Abzeichen ─────────────────────────────────────────────── */

	// Am PC (und in der Einteilung) ist immer eines gewählt, am Handy erst nach einem Tipp.
	const mitBlatt = $derived(!amPc.current && !aktion);
	let gewaehltId = $state('');
	const artNachId = $derived(new Map(katalog.map((a) => [a.id, a])));
	const abzeichen = $derived(
		artNachId.get(gewaehltId) ?? (mitBlatt ? undefined : (gezeigt[0]?.art ?? katalog[0]))
	);
	const blattOffen = $derived(mitBlatt && artNachId.has(gewaehltId));
	/*
	 * Einmal je Erlebnis (User 23.12.): gesperrt ist nur, wer es für den
	 * gewählten Tag schon hat. Frühere Vergaben stehen als Hinweis dabei.
	 */
	let datum = $state(heute);
	const datumGueltig = $derived(/^\d{4}-\d{2}-\d{2}$/.test(datum) && datum <= heute);
	const hatSchon = (kindId: string) =>
		!!abzeichen && datumGueltig && hatAbzeichenAm(kindId, abzeichen.id, datum);
	const zuletztAm = (kindId: string) =>
		(demo.abzeichen[kindId] ?? []).reduce(
			(d, a) => (a.id === abzeichen?.id && a.datum > d ? a.datum : d),
			''
		);

	// Auswahl der Kinder; wechselt das Abzeichen oder die Gruppe, beginnt sie neu.
	let auswahl = $derived.by(() => {
		void abzeichen?.id;
		void (aktion ? aktion.termin.id : gruppe!.id);
		return [] as string[];
	});
	// Wer nach einem Wechsel des Datums doch schon eines hat, zählt nicht mit.
	const bekommen = $derived(auswahl.filter((id) => !hatSchon(id)));
	const ohne = $derived(kinder.filter((k) => !zuletztAm(k.id)));

	/*
	 * Schnellauswahl aus einer Gruppenstunde: die letzte als Knopf, ältere
	 * dieses Arbeitsjahres über eine Auswahlliste (Regeln R4 §2, nie eine
	 * Knopfreihe über das ganze Jahr).
	 */
	const stunden = $derived(
		aktion
			? aktion.termin.id in demo.anwesenheit
				? [aktion.termin]
				: []
			: demo.termine
					.filter(
						(t) =>
							t.gruppe === gruppe!.id &&
							t.id in demo.anwesenheit &&
							t.start.slice(0, 10) >= beginn &&
							t.start.slice(0, 10) <= heute
					)
					.toSorted((a, b) => b.start.localeCompare(a.start))
	);
	const letzte = $derived(stunden[0]);
	const warDa = $derived(new Set(letzte ? (demo.anwesenheit[letzte.id] ?? []) : []));
	function ausStunde(terminId: string) {
		auswahl = (demo.anwesenheit[terminId] ?? []).filter(
			(id) => !hatSchon(id) && kinder.some((k) => k.id === id)
		);
	}
	const kurzDatum = (iso: string) =>
		new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString('de-AT', {
			day: 'numeric',
			month: 'numeric'
		});

	// Kinderwahl: Suche ab 13, höchstens 60 Kacheln, „Alle, die es noch nicht haben“ gilt für alle Seiten.
	let kindSuche = $state('');
	const mitKindSuche = $derived(kinder.length >= KINDER_SUCHE_AB);
	const kindBegriff = $derived(mitKindSuche ? kindSuche.trim().toLocaleLowerCase('de') : '');
	const kinderSichtbar = $derived(
		(kindBegriff
			? kinder.filter((k) => name(k).toLocaleLowerCase('de').includes(kindBegriff))
			: kinder
		).toSorted((a, b) => name(a).localeCompare(name(b), 'de'))
	);
	let kindSeite = $state(0);
	const kindSeiten = $derived(Math.max(1, Math.ceil(kinderSichtbar.length / SEITE)));
	const kindSeiteJetzt = $derived(Math.min(kindSeite, kindSeiten - 1));
	const kinderGezeigt = $derived(
		kinderSichtbar.slice(kindSeiteJetzt * SEITE, (kindSeiteJetzt + 1) * SEITE)
	);

	let fragen = $state(false);
	const gewaehlteNamen = $derived(kinder.filter((k) => bekommen.includes(k.id)).map(name));
	function vergeben() {
		if (!abzeichen || !datumGueltig) return;
		const id = abzeichen.id;
		const titel = ohneTrennung(abzeichen.titel);
		const am = datum;
		const vorher = [...bekommen];
		const neu = abzeichenVergeben(id, vorher, am);
		const vergebenAn = vorher.filter((k) => hatAbzeichenAm(k, id, am));
		auswahl = [];
		melden(`„${titel}“ an ${neu} ${neu === 1 ? 'Kind' : 'Kinder'} vergeben.`, {
			// Gleich danach umkehrbar; jedes Abnehmen landet wie im Stammblatt im Protokoll.
			rueckgaengig: neu ? () => vergebenAn.forEach((k) => abzeichenEntfernen(k, id, am)) : undefined
		});
		if (neu > 0) feiern();
	}

	// Zuletzt vergeben in dieser Gruppe: Abzeichen und Tag zusammengefasst, höchstens drei.
	const zuletzt = $derived.by(() => {
		if (aktion) return [];
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
		const m = new Map<string, { id: string; datum: string; n: number }>();
		for (const k of kinder)
			for (const v of demo.abzeichen[k.id] ?? []) {
				const schluessel = `${v.datum}|${v.id}`;
				const e = m.get(schluessel) ?? { id: v.id, datum: v.datum, n: 0 };
				e.n++;
				m.set(schluessel, e);
			}
		return [...m.values()].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, ZULETZT);
	});
	const titelVon = (id: string) => {
		const art = demo.abzeichenKatalog.find((a) => a.id === id);
		return art ? ohneTrennung(art.titel) : 'Abzeichen';
	};
	const standText = (s: Stand | undefined) =>
		`${s?.haben ?? 0} von ${kinder.length} ${kinder.length === 1 ? 'Kind hat' : 'Kindern haben'} es · ` +
		(s ? `zuletzt am ${datumText(s.zuletzt)}` : 'noch nie vergeben');
	const bild = (a: AbzeichenArt) => asset(abzeichenBild(a.motiv ?? a.id));

	/* ── Katalog pflegen (User 30.11.): anlegen, bearbeiten, löschen ─────── */

	const pflegbar = $derived(abzeichenKatalogPflegbar());
	let formOffen = $state(false);
	let formId = $state<string | undefined>();
	let formTitel = $state('');
	let formWofuer = $state('');
	let formBeschreibung = $state('');
	let formMotiv = $state<string>(abzeichenMotive[0].id);
	let formFehler = $state('');
	function neuesAbzeichen() {
		formId = undefined;
		formTitel = '';
		formWofuer = '';
		formBeschreibung = '';
		formMotiv = abzeichenMotive[0].id;
		formFehler = '';
		formOffen = true;
	}
	function bearbeiten(a: AbzeichenArt) {
		formId = a.id;
		formTitel = ohneTrennung(a.titel);
		formWofuer = a.wofuer;
		formBeschreibung = a.beschreibung ?? '';
		formMotiv = a.motiv ?? a.id;
		formFehler = '';
		formOffen = true;
	}
	function formPruefen() {
		formFehler = formTitel.trim() ? '' : 'Gib dem Abzeichen einen Namen.';
		return !formFehler;
	}
	function formSpeichern() {
		const id = abzeichenArtSpeichern({
			id: formId,
			titel: formTitel,
			wofuer: formWofuer,
			beschreibung: formBeschreibung,
			motiv: formMotiv
		});
		if (!id) return;
		if (!formId) {
			gewaehltId = id;
			suche = '';
			filter = 'alle';
		}
		melden(formId ? 'Abzeichen geändert.' : `„${formTitel.trim()}“ steht jetzt im Katalog.`);
	}

	let loeschen = $state<AbzeichenArt | null>(null);
	let loeschenOffen = $state(false);
	const loeschenTraeger = $derived(loeschen ? abzeichenTraeger(loeschen.id) : 0);
	function loeschenFragen(a: AbzeichenArt) {
		loeschen = a;
		loeschenOffen = true;
	}
	function loeschenAusfuehren() {
		if (!loeschen) return;
		const titel = ohneTrennung(loeschen.titel);
		const zurueckNehmen = abzeichenArtLoeschen(loeschen.id);
		if (zurueckNehmen)
			melden(`„${titel}“ aus dem Katalog gelöscht.`, { rueckgaengig: zurueckNehmen });
		if (gewaehltId === loeschen.id) gewaehltId = '';
	}
</script>

{#snippet detail(a: AbzeichenArt)}
	{@const s = stand.get(a.id)}
	{@const titel = ohneTrennung(a.titel)}
	<div class="kopf">
		<img src={bild(a)} alt="" width="84" height="84" />
		<div class="kopf-text">
			<h2 id="abz-detail-{uid}">{titel}</h2>
			{#if a.wofuer}<p class="wofuer">{a.wofuer}</p>{/if}
			<p class="leise">{standText(s)}</p>
		</div>
		{#if pflegbar}
			<MehrMenue
				bezeichnung={titel}
				eintraege={[
					{ text: 'Bearbeiten', aktion: () => bearbeiten(a) },
					{ text: 'Aus dem Katalog löschen', gefahr: true, aktion: () => loeschenFragen(a) }
				]}
			/>
		{/if}
	</div>

	<section class="wer" aria-labelledby="abz-wer-{uid}">
		<h3 id="abz-wer-{uid}">Wer bekommt es?</h3>
		<div class="schnell">
			{#if letzte}
				<button type="button" class="schnellwahl" onclick={() => ausStunde(letzte.id)}
					>Wer am {kurzDatum(letzte.start)} da war</button
				>
			{/if}
			<button
				type="button"
				class="schnellwahl"
				disabled={ohne.length === 0}
				onclick={() => (auswahl = ohne.map((k) => k.id))}>Alle, die es noch nicht haben</button
			>
			{#if stunden.length > 1}
				<div class="aeltere">
					<Klappwahl
						aria-label="Aus einer älteren Gruppenstunde"
						wert=""
						platzhalter="Ältere Stunde …"
						optionen={stunden
							.slice(1)
							.map((t) => ({ wert: t.id, text: `Wer am ${kurzDatum(t.start)} da war` }))}
						onwahl={ausStunde}
					/>
				</div>
			{/if}
		</div>

		{#if mitKindSuche}
			<div class="suche klein">
				<label class="unsichtbar" for="abz-kind-suche-{uid}">Kind suchen</label>
				<Icon name="search" groesse={18} />
				<input
					id="abz-kind-suche-{uid}"
					type="search"
					placeholder="Kind suchen"
					autocomplete="off"
					bind:value={kindSuche}
					oninput={() => (kindSeite = 0)}
				/>
			</div>
		{/if}

		<fieldset>
			<legend class="unsichtbar">{kinderLegende}</legend>
			{#if kinderGezeigt.length === 0}
				<p class="leise">
					{kindBegriff ? `Kein Kind passt zu „${kindSuche.trim()}“.` : 'Noch keine Kinder.'}
				</p>
			{:else}
				<div class="kinder">
					{#each kinderGezeigt as kind (kind.id)}
						{@const schon = hatSchon(kind.id)}
						{@const frueher = zuletztAm(kind.id)}
						{@const da = !schon && warDa.has(kind.id)}
						<label class="kind" class:gewaehlt={auswahl.includes(kind.id)} class:schon>
							<input type="checkbox" value={kind.id} bind:group={auswahl} disabled={schon} />
							<span class="kind-text">
								<span class="kind-name">{name(kind)}</span>
								{#if schon}<span class="notiz"><span class="unsichtbar">, </span>hat es schon</span
									>{:else if da}<span class="notiz da"
										><span class="unsichtbar">, </span>war dabei</span
									>{/if}
								{#if !schon && frueher}<span class="notiz"
										><span class="unsichtbar">, </span>zuletzt {datumText(frueher)}</span
									>{/if}
							</span>
						</label>
					{/each}
				</div>
				{#if kindSeiten > 1}
					<Blaettern
						seite={kindSeiteJetzt}
						proSeite={SEITE}
						gesamt={kinderSichtbar.length}
						was="Kinder"
						onseite={(s) => (kindSeite = s)}
					/>
				{/if}
			{/if}
		</fieldset>
	</section>

	{#if zuletzt.length}
		<section class="zuletzt" aria-labelledby="abz-zuletzt-{uid}">
			<h3 id="abz-zuletzt-{uid}" class="klein-gross">Zuletzt vergeben</h3>
			<ul>
				{#each zuletzt as z (`${z.datum}|${z.id}`)}
					<li>
						<strong>{titelVon(z.id)}</strong> an {z.n}
						{z.n === 1 ? 'Kind' : 'Kinder'} · {datumText(z.datum)}
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	<div class="leiste">
		<label class="datum">
			<span>Vergeben am</span>
			<input type="date" bind:value={datum} max={heute} required />
		</label>
		<p class="zusammenfassung" aria-live="polite">
			{bekommen.length
				? `${bekommen.length} ${bekommen.length === 1 ? 'Kind bekommt' : 'Kinder bekommen'} „${titel}“.`
				: 'Kinder antippen oder oben schnell auswählen.'}
		</p>
		<Knopf
			variante="haupt"
			disabled={bekommen.length === 0 || !datumGueltig}
			onclick={() => (fragen = true)}
		>
			{bekommen.length === 0
				? 'Erst Kinder auswählen'
				: `An ${bekommen.length} ${bekommen.length === 1 ? 'Kind' : 'Kinder'} vergeben`}
		</Knopf>
	</div>
{/snippet}

{#if gesperrt}
	<div class="gesperrt"><NichtFreigeschaltet /></div>
{:else}
	<div class="abz" class:einteilung={!!aktion}>
		<div class="oben">
			<!-- User 30.11.: Erklärung hinter ⓘ statt als Kasten. -->
			<Erklaerung
				titel="Abzeichen vergeben"
				label="So geht's"
				text="Abzeichen gibt es für Erlebnisse, nicht für Leistung. Gib sie allen, die dabei waren, bei jedem Erlebnis neu. Die Familien sehen sie im Abenteuer-Pass."
			/>
			{#if pflegbar}
				<Knopf onclick={neuesAbzeichen}><Icon name="plus" groesse={18} /> Neues Abzeichen</Knopf>
			{/if}
		</div>

		{#if katalog.length === 0}
			<Leer
				titel="Noch keine Abzeichen im Katalog"
				text={pflegbar
					? 'Leg das erste an, z. B. für das nächste Lager.'
					: 'Sobald die Verantwortlichen welche anlegen, stehen sie hier.'}
				bild="lichtung"
			/>
		{:else if form === 'tafel' && !aktion}
			<AbzeichenTafel {kinder} {name} {katalog} {heute} {bild} />
		{:else}
			<div class="raster" class:mit-detail={!mitBlatt}>
				<section class="katalog" aria-labelledby="abz-katalog-{uid}">
					<h2 class="unsichtbar" id="abz-katalog-{uid}">Welches Abzeichen?</h2>
					{#if mitSuche || mitFiltern}
						<div class="werkzeuge">
							{#if mitSuche}
								<div class="suche">
									<label class="unsichtbar" for="abz-suche-{uid}">Abzeichen suchen</label>
									<Icon name="search" groesse={18} />
									<input
										id="abz-suche-{uid}"
										type="search"
										placeholder="Abzeichen suchen"
										autocomplete="off"
										bind:value={suche}
										oninput={zurueck}
									/>
								</div>
							{/if}
							{#if mitFiltern}
								<div class="filter" onchange={zurueck}>
									<FilterChips
										optionen={filterOptionen}
										bind:wert={filter}
										bezeichnung="Zeigen"
										titelSichtbar={false}
									/>
								</div>
							{/if}
						</div>
					{/if}

					{#if mitBuchstaben}
						<nav
							{@attach randVerlauf}
							class="buchstaben"
							aria-label="Abzeichen nach Anfangsbuchstabe"
						>
							{#if !gross}
								<button
									type="button"
									class="alle-buchstaben"
									aria-current={!aktiverBuchstabe && !begriff ? 'true' : undefined}
									onclick={() => {
										gewaehlterBuchstabe = '';
										seite = 0;
									}}>Alle</button
								>
							{/if}
							{#each ALPHABET as zeichen (zeichen)}
								<button
									type="button"
									disabled={!vorhanden.has(zeichen)}
									aria-current={aktiverBuchstabe === zeichen ? 'true' : undefined}
									onclick={() => {
										suche = '';
										gewaehlterBuchstabe = zeichen;
										seite = 0;
									}}>{zeichen}</button
								>
							{/each}
						</nav>
					{/if}

					<div class="karte">
						{#if sichtbar.length === 0}
							<p class="leise nichts">
								{begriff
									? `Kein Abzeichen passt zu „${suche.trim()}“.`
									: 'Gerade passt kein Abzeichen dazu.'}
							</p>
						{:else}
							{#each bloecke as block, i (i)}
								{#if block.titel}<h3 class="klein-gross abschnitt">{block.titel}</h3>{/if}
								<ul class="kacheln">
									{#each block.kacheln as a (a.id)}
										{@const an = !mitBlatt && abzeichen?.id === a.id}
										<li>
											<button
												type="button"
												class="kachel"
												class:an
												aria-pressed={mitBlatt ? undefined : an}
												aria-haspopup={mitBlatt ? 'dialog' : undefined}
												onclick={() => (gewaehltId = a.id)}
											>
												<img src={bild(a)} alt="" width="48" height="48" loading="lazy" />
												<span class="kachel-titel">{a.titel}</span>
											</button>
										</li>
									{/each}
								</ul>
							{/each}
							{#if seiten > 1}
								<Blaettern
									seite={seiteJetzt}
									proSeite={SEITE}
									gesamt={sichtbar.length}
									was="Abzeichen"
									onseite={(s) => (seite = s)}
								/>
							{/if}
						{/if}
					</div>
				</section>

				{#if !mitBlatt && abzeichen}
					<aside class="detail" aria-labelledby="abz-detail-{uid}">
						{@render detail(abzeichen)}
					</aside>
				{/if}
			</div>
		{/if}
	</div>

	<BottomSheet
		offen={blattOffen}
		onschliessen={() => (gewaehltId = '')}
		ariaLabelledby="abz-detail-{uid}"
		klasse="abzeichen-blatt"
	>
		{#if blattOffen && abzeichen}
			<div class="detail im-blatt">{@render detail(abzeichen)}</div>
		{/if}
	</BottomSheet>
{/if}

<Bestaetigung
	bind:offen={fragen}
	rueckmeldung="feiern"
	titel="Abzeichen vergeben?"
	bestaetigenText="Ja, vergeben"
	onbestaetigen={vergeben}
>
	„{ohneTrennung(abzeichen?.titel ?? '')}“ am {datumGueltig ? datumText(datum) : ''} für
	{bekommen.length}
	{bekommen.length === 1 ? 'Kind' : 'Kinder'}:
	{gewaehlteNamen.slice(0, NAMEN_IM_DIALOG).join(', ')}{gewaehlteNamen.length > NAMEN_IM_DIALOG
		? ` und ${gewaehlteNamen.length - NAMEN_IM_DIALOG} weitere`
		: ''}. Die Familien sehen es danach im Abenteuer-Pass.
</Bestaetigung>

<Bestaetigung
	bind:offen={formOffen}
	groesse="mittel"
	titel={formId ? 'Abzeichen bearbeiten' : 'Neues Abzeichen'}
	bestaetigenText={formId ? 'Speichern' : 'Anlegen'}
	rueckmeldung="speichern"
	pruefen={formPruefen}
	onbestaetigen={formSpeichern}
>
	<div class="formular">
		<Feld id="abz-titel-{uid}" label="Name" pflicht fehler={formFehler || undefined}>
			{#snippet children(a)}
				<input {...a} type="text" maxlength="30" bind:value={formTitel} autocomplete="off" />
			{/snippet}
		</Feld>
		<Feld
			id="abz-wofuer-{uid}"
			label="Woran es erinnert"
			hilfe="Ein kurzer Satz, z. B. „Beim Sommerfest dabei“."
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength="60" bind:value={formWofuer} autocomplete="off" />
			{/snippet}
		</Feld>
		<Feld
			id="abz-beschreibung-{uid}"
			label="Beschreibung"
			hilfe="Was bei dem Erlebnis passiert. Steht im Abenteuer-Pass, wenn man das Abzeichen antippt."
		>
			{#snippet children(a)}
				<textarea {...a} rows="3" maxlength="400" bind:value={formBeschreibung}></textarea>
			{/snippet}
		</Feld>
		<fieldset class="motive">
			<legend>Bild</legend>
			<div class="motiv-raster">
				{#each abzeichenMotive as m (m.id)}
					<label class="motiv" class:gewaehlt={formMotiv === m.id}>
						<input type="radio" name="abz-motiv-{uid}" value={m.id} bind:group={formMotiv} />
						<img src={asset(abzeichenBild(m.id))} alt="" width="48" height="48" />
						<span>{m.name}</span>
					</label>
				{/each}
			</div>
		</fieldset>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="Abzeichen aus dem Katalog löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	onbestaetigen={loeschenAusfuehren}
>
	„{ohneTrennung(loeschen?.titel ?? '')}“ kann danach nicht mehr vergeben werden.
	{#if loeschenTraeger > 0}
		{loeschenTraeger === 1
			? 'Ein Kind hat es schon und behält es im Abenteuer-Pass.'
			: `${loeschenTraeger} Kinder haben es schon und behalten es im Abenteuer-Pass.`}
		Einzeln abnehmen kannst du es im Stammblatt des Kindes.
	{/if}
</Bestaetigung>

<style>
	.abz {
		container-type: inline-size;
		display: grid;
		gap: var(--abstand-3);
	}
	.oben {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--abstand-2);
	}
	.raster {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	/* Daneben nur, wenn der Platz reicht (in der Einteilung oft nicht). */
	@container (min-width: 760px) {
		.raster.mit-detail {
			grid-template-columns: minmax(0, 1fr) minmax(340px, 440px);
		}
		/* Bleibt beim Blättern im Katalog stehen; lange Kinderlisten scrollen darin. */
		.raster.mit-detail .detail {
			position: sticky;
			top: var(--abstand-4);
			max-height: calc(100dvh - 2 * var(--abstand-4));
			overflow-y: auto;
			overscroll-behavior: contain;
		}
	}
	.katalog {
		display: grid;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.werkzeuge {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.suche {
		flex: 1 1 100%;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	.filter {
		flex: 1 1 0;
		min-width: 0;
	}
	.buchstaben {
		display: flex;
		gap: 2px;
		overflow-x: auto;
		scrollbar-width: none;
		padding: 4px;
		margin: -4px;
	}
	.buchstaben button {
		flex: 0 0 auto;
		min-width: 36px;
		min-height: 44px;
		padding: 0;
		border: none;
		border-radius: var(--radius-klein);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.buchstaben button:hover:not(:disabled) {
		background: var(--akzent-hell);
	}
	.buchstaben button:disabled {
		color: var(--text-leise);
		opacity: 0.45;
		cursor: default;
	}
	.buchstaben button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	.buchstaben button[aria-current='true'] {
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.buchstaben .alle-buchstaben {
		padding: 0 var(--abstand-2);
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-3);
		display: grid;
		gap: var(--abstand-2);
	}
	.klein-gross {
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.abschnitt:not(:first-child) {
		margin-top: var(--abstand-2);
	}
	.nichts {
		margin: 0;
		padding: var(--abstand-2);
	}
	.kacheln {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: var(--abstand-1);
	}
	.kachel {
		width: 100%;
		min-height: 44px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-1);
		padding: var(--abstand-2) var(--abstand-1);
		border: 2px solid transparent;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text);
		font: inherit;
		cursor: pointer;
	}
	.kachel:hover {
		background: var(--flaeche-zart);
	}
	.kachel.an {
		border-color: var(--farbe-ocker-dunkel);
		background: var(--flaeche);
	}
	.kachel:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kachel img {
		filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.18));
	}
	.kachel-titel {
		font-size: 13px;
		font-weight: 700;
		line-height: 1.2;
		text-align: center;
		hyphens: manual;
		overflow-wrap: anywhere;
	}

	.detail {
		min-width: 0;
		display: grid;
		gap: var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
	}
	.detail.im-blatt {
		border: 0;
		padding: 0 0 var(--abstand-2);
		background: transparent;
	}
	.kopf {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: start;
		gap: var(--abstand-3);
	}
	.kopf img {
		filter: drop-shadow(0 2px 4px rgb(0 0 0 / 0.2));
	}
	.kopf-text {
		display: grid;
		gap: var(--abstand-1);
	}
	.kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.kopf p {
		margin: 0;
	}
	.wofuer {
		font-weight: 700;
	}
	.leise {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
	.wer {
		display: grid;
		gap: var(--abstand-3);
	}
	.wer h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.schnell {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.schnellwahl {
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.schnellwahl:hover:not(:disabled) {
		background: var(--akzent-hell);
	}
	.schnellwahl:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.schnellwahl:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.kinder {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
		gap: var(--abstand-2);
	}
	.kind {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: var(--abstand-1) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		cursor: pointer;
	}
	.kind.gewaehlt {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.kind.schon {
		cursor: default;
		color: var(--text-leise);
		border-style: dashed;
		background: transparent;
	}
	.kind input {
		flex: none;
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.kind:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kind-text {
		min-width: 0;
		line-height: 1.25;
	}
	.kind-name {
		font-weight: 700;
	}
	.notiz {
		display: block;
		font-size: var(--text-klein);
	}
	.notiz.da {
		color: var(--akzent);
	}
	.leiste {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	/* Der Hauptknopf bleibt am Daumen bzw. unten in der Spalte sichtbar. */
	.leiste {
		position: sticky;
		bottom: calc(-1 * var(--abstand-4));
		z-index: 1;
		background: var(--flaeche);
		padding-bottom: var(--abstand-2);
	}
	/* Im Blatt bis an den unteren Rand (dessen Innenabstand), damit nichts darunter durchscheint. */
	.im-blatt .leiste {
		bottom: calc(-1 * (var(--abstand-4) + env(safe-area-inset-bottom, 0px)));
		padding-bottom: calc(var(--abstand-4) + env(safe-area-inset-bottom, 0px));
		margin-bottom: calc(-1 * var(--abstand-4));
	}
	.im-blatt .zusammenfassung {
		display: none;
	}
	.datum {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: 14px;
		font-weight: 700;
	}
	.datum input {
		min-height: 44px;
		padding: 0 var(--abstand-2);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 400;
	}
	.datum input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.zusammenfassung {
		flex: 1 1 12rem;
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
	.zuletzt {
		display: grid;
		gap: var(--abstand-2);
	}
	.zuletzt ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
		font-size: 14px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.gesperrt {
		margin-top: var(--abstand-4);
	}
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.motive {
		border: none;
		margin: 0;
		padding: 0;
	}
	.motive legend {
		font-weight: 700;
		margin-bottom: var(--abstand-2);
	}
	.motiv-raster {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
		gap: var(--abstand-2);
	}
	.motiv {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-1);
		padding: var(--abstand-2);
		border: 2px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		font-size: 14px;
		cursor: pointer;
	}
	.motiv.gewaehlt {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
		font-weight: 700;
	}
	.motiv input {
		position: absolute;
		inset: 0;
		opacity: 0;
		margin: 0;
		cursor: pointer;
	}
	.motiv:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
