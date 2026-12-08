<script lang="ts">
	import { resolve } from '$app/paths';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { untrack } from 'svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import type { Kind, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { ich, kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag, type KalenderTermin } from '#lib/demo/termine.ts';
	import {
		alleAbwesend,
		alleAnwesend,
		anwesenheitUmschalten,
		demo,
		glRechtFehlt
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { arbeitsjahrName, jahresVerlauf, laengerNichtDa } from '#lib/gruppe/anwesenheitJahr.ts';
	import { geburtstageBald } from '#lib/gruppe/ueberblick.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { erkennungsFoto, type FotoBetrachter } from '#lib/verwaltung/erkennungsfoto.ts';

	/*
	 * Anwesenheit abhaken (Spez. §4.1/§4.3): Jeder Tipp speichert sofort, ein
	 * zweiter nimmt ihn zurück. Kein Speichern-Knopf, keine Rückfrage.
	 * „Alle da“ und „Zurücksetzen“ mit Rückgängig (P12a).
	 *
	 * Paket 7 (Entwurf „Runde 4“, User 4.12.): Sitzkreis auf dem Teppich statt
	 * Raster. Bis 18 Kinder sitzen in einem oder zwei Ringen, jedes Kissen mit
	 * vollem Namen (und Foto zum Erkennen nach Prüfliste F5). Ab 19 Kindern
	 * Kissen in Reihen mit Suche, ab 40 zusätzlich A–Z. Kein „Mehr anzeigen“:
	 * beim Abhaken darf kein Kind versteckt sein. Die Reihenfolge im DOM bleibt
	 * nach Namen sortiert (Tastatur, Vorleser), der Kreis ist nur Gestaltung.
	 *
	 * Daneben: die Heute-Karte (Ring, wer fehlt, Sammelknöpfe), ein freundlicher
	 * Hinweis auf Kinder, die länger nicht da waren, und das Arbeitsjahr mit
	 * Bezug („seit 1. Sept. · N Gruppenstunden“). Gezählt werden nur Stunden
	 * mit Eintrag; abgesagte und offene stehen im Verlauf eigens.
	 *
	 * Paket 5c: Mit `aktion` statt `gruppe` für genau einen Aktionstermin und
	 * die Kinder einer Einteilung. Dann ohne Stundenwahl und ohne Jahreszahlen.
	 */
	let {
		gruppe,
		aktion
	}:
		| { gruppe: Verwaltungsgruppe; aktion?: undefined }
		| { gruppe?: undefined; aktion: { termin: KalenderTermin; kinder: Kind[] } } = $props();
	const roh = $derived(aktion ? aktion.kinder : kinderDerGruppe(gruppe!.id));
	/*
	 * Designs (User 6.12., alle Runden wählbar): „kreis“ Sitzkreis (Standard),
	 * „garderobe“ Namensschilder an Haken (auch bei großen Gruppen), „feuer“
	 * Lagerfeuer-Kreis bei Nacht (bis 18 Kinder, darüber Reihen wie gehabt).
	 * Nur die Gestaltung wechselt, Abhaken und Reihenfolge bleiben gleich.
	 */
	const form = $derived(design('anwesenheit'));
	// Ohne Recht „Anwesenheit“ (Paket 5b Task 6) nur lesen: keine Schalter, kein „Alle da“.
	const gesperrt = $derived(glRechtFehlt('anwesenheit'));

	const heute = demoStichtag(tagSchluessel(new Date()));
	const namen = $derived(anzeigeNamen(roh));
	const name = (k: Kind) => namen.get(k.id) ?? k.vorname;
	const kinder = $derived([...roh].sort((a, b) => name(a).localeCompare(name(b), 'de')));
	const kinderIds = $derived(kinder.map((k) => k.id));

	// Foto nur über die zentrale Regel: Gruppenleitung der Gruppe des Kindes (Prüfliste F5).
	const betrachter = $derived<FotoBetrachter>(
		demo.rolle === 'leitung'
			? { art: 'leitung', person: ich(), gruppen: demo.gruppen }
			: { art: 'sonst' }
	);

	// Gruppenstunden bis heute ohne abgesagte, die jüngste zuerst.
	const stunden = $derived(
		aktion
			? [aktion.termin]
			: demo.termine
					.filter(
						(t) =>
							t.gruppe === gruppe!.id &&
							!t.feiertag &&
							t.start.slice(0, 10) <= heute &&
							!demo.abgesagt.includes(t.id)
					)
					.sort((a, b) => b.start.localeCompare(a.start))
	);
	// Vorauswahl einmal beim Öffnen: jüngste Stunde ohne Eintrag, sonst die jüngste.
	// Nicht nach jedem Haken neu berechnen, sonst springt die Ansicht weg.
	let terminId = $state(
		untrack(() => (stunden.find((t) => !(t.id in demo.anwesenheit)) ?? stunden[0])?.id ?? '')
	);
	const termin = $derived(stunden.find((t) => t.id === terminId));
	const anwesend = $derived(demo.anwesenheit[terminId] ?? []);
	// Als Menge: Bei sehr großen Gruppen wäre `includes` je Kind quadratisch langsam.
	const daMenge = $derived(new Set(anwesend));
	const istDa = (k: Kind) => daMenge.has(k.id);
	const anzahlDa = $derived(kinder.filter(istDa).length);
	const alleDa = $derived(kinder.length > 0 && anzahlDa === kinder.length);
	const fehlen = $derived(kinder.filter((k) => !istDa(k)));

	// Stunden zum Wählen: die letzten vier als Pillen, ältere im Auswahlfeld.
	const PILLEN = 4;
	const kurzTag = (t: KalenderTermin) => formatTag(t.start).replace(/^\w+\.?,?\s*/, '');
	const pillen = $derived(
		stunden.slice(0, PILLEN).map((t) => ({
			id: t.id,
			label: `${kurzTag(t)}${t.id in demo.anwesenheit ? '' : ' · offen'}`
		}))
	);
	const aeltere = $derived(stunden.slice(PILLEN));
	function stundeWaehlen(id: string) {
		if (id) terminId = id;
	}

	/*
	 * Jede Größe passt (User 4.12.: „egal ob 0 oder 100 000“, nie lange
	 * scrollen): Sitzkreis bis 18 (mehr passt am Handy nicht ohne Überlappen),
	 * danach Reihen mit Suche. Ab 40 die A–Z-Leiste als Filter. Nie mehr als
	 * 60 Kissen auf einmal: Über 60 Kindern zeigt A–Z immer einen Buchstaben,
	 * und hat der mehr als 60, wird geblättert („1–60 von 4.012“).
	 */
	const KREIS_BIS = 18;
	const BUCHSTABEN_AB = 40;
	const SEITE = 60;
	const imKreis = $derived(kinder.length <= KREIS_BIS);
	const uid = $props.id();
	let suche = $state('');
	let seite = $state(0);
	// Auch nur lesend: Bei großen Gruppen muss man ein Kind finden können.
	const mitSuche = $derived(!imKreis);
	const begriff = $derived(mitSuche ? suche.trim().toLowerCase() : '');

	/*
	 * Plätze im Kreis in Prozent der Teppichbreite (Container-Einheiten): bis
	 * zehn Kinder ein Ring, sonst innen ein Drittel, außen der Rest, der äußere
	 * Ring um einen halben Platz versetzt. Oben (12 Uhr) beginnt der Kreis.
	 */
	const plaetze = $derived.by(() => {
		const n = kinder.length;
		const innen = n <= 10 ? 0 : Math.round(n / 3);
		const ring = (anzahl: number, radius: number, versatz: number) =>
			Array.from({ length: anzahl }, (_, i) => {
				const w = -Math.PI / 2 + ((i + versatz) / anzahl) * 2 * Math.PI;
				return { x: Math.cos(w) * radius, y: Math.sin(w) * radius };
			});
		return [...ring(innen, 24, 0), ...ring(n - innen, innen ? 42 : 34, innen ? 0.5 : 0)];
	});

	// A–Z ab 40 Kindern: erster Buchstabe des Anzeigenamens, Umlaute beim Grundbuchstaben.
	const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
	const buchstabe = (k: Kind) => (name(k).normalize('NFD').charAt(0) || '').toLocaleUpperCase('de');
	const mitBuchstaben = $derived(!imKreis && kinder.length >= BUCHSTABEN_AB);
	const gross = $derived(kinder.length > SEITE);
	const vorhanden = $derived(new Set(kinder.map(buchstabe)));
	let gewaehlt = $state('');
	// Über 60 Kindern gibt es kein „Alle“: ohne Wahl der erste Buchstabe mit Kindern.
	const aktiverBuchstabe = $derived(
		!mitBuchstaben || begriff
			? ''
			: gewaehlt || (gross ? (ALPHABET.find((z) => vorhanden.has(z)) ?? '') : '')
	);
	function buchstabeWaehlen(zeichen: string) {
		gewaehlt = zeichen;
		seite = 0;
	}
	// Die Auswahl (Suche oder Buchstabe): Für sie gelten „Alle da“ und „Zurücksetzen“.
	const sichtbar = $derived(
		begriff
			? kinder.filter((k) => name(k).toLowerCase().includes(begriff))
			: aktiverBuchstabe
				? kinder.filter((k) => buchstabe(k) === aktiverBuchstabe)
				: kinder
	);
	const auswahl = $derived(begriff !== '' || aktiverBuchstabe !== '');
	const daSichtbar = $derived(sichtbar.filter(istDa).length);
	const mit = $derived(begriff ? 'Treffer' : `mit „${aktiverBuchstabe}“`);
	const trefferText = $derived(
		sichtbar.length === 1 ? `1 ${mit}` : `Alle ${sichtbar.length.toLocaleString('de-AT')} ${mit}`
	);
	const seiten = $derived(Math.max(1, Math.ceil(sichtbar.length / SEITE)));
	const seiteJetzt = $derived(Math.min(seite, seiten - 1));
	const gezeigt = $derived(sichtbar.slice(seiteJetzt * SEITE, (seiteJetzt + 1) * SEITE));
	const kachelId = (k: Kind) => `anw-${uid}-${k.id}`;

	const geburtstag = $derived(new Map(geburtstageBald(kinder, heute).map((g) => [g.kindId, g])));

	// Arbeitsjahr: nur Stunden mit Eintrag zählen.
	const verlauf = $derived(
		aktion
			? undefined
			: jahresVerlauf(demo.termine, demo.anwesenheit, demo.abgesagt, gruppe!.id, heute, kinderIds)
	);
	const lange = $derived(verlauf ? laengerNichtDa(verlauf, demo.anwesenheit, kinderIds) : []);
	const LANGE_ZEIGEN = 3;
	const LANGE_SEITE = 10;
	let langeAlle = $state(false);
	let langeSeite = $state(0);
	const langeSeiten = $derived(Math.max(1, Math.ceil(lange.length / LANGE_SEITE)));
	const langeGezeigt = $derived(
		langeAlle
			? lange.slice(
					Math.min(langeSeite, langeSeiten - 1) * LANGE_SEITE,
					(Math.min(langeSeite, langeSeiten - 1) + 1) * LANGE_SEITE
				)
			: lange.slice(0, LANGE_ZEIGEN)
	);
	const kindNachId = $derived(new Map(kinder.map((k) => [k.id, k])));
	const kindVon = (id: string) => kindNachId.get(id)!;

	// Ring der Heute-Karte (Umfang bei r = 42).
	const UMFANG = 2 * Math.PI * 42;
	const anteil = $derived(kinder.length ? anzahlDa / kinder.length : 0);

	function tippen(k: Kind) {
		anwesenheitUmschalten(terminId, k.id, heute);
	}

	function wofuer(t: KalenderTermin) {
		return `${aktion ? `${t.titel}, ` : ''}${formatTag(t.start)}`;
	}
	function alleAuswaehlen() {
		if (!termin) return;
		const ids = sichtbar.map((k) => k.id);
		const umkehr = alleAnwesend(terminId, ids, heute);
		if (!umkehr) return;
		// Fix M-5: die tatsächlich eingetragenen Kinder zählen, nicht die Liste.
		const da = demo.anwesenheit[terminId] ?? [];
		const n = ids.filter((id) => da.includes(id)).length;
		const wer = auswahl ? trefferText : `Alle ${n} Kinder`;
		melden(
			n === ids.length
				? `${wer} für ${wofuer(termin)} eingetragen.`
				: `${n} von ${ids.length} Kindern für ${wofuer(termin)} eingetragen.`,
			{ rueckgaengig: umkehr }
		);
	}
	function alleAbwaehlen() {
		if (!termin) return;
		const ids = sichtbar.map((k) => k.id);
		const vorher = new Set(anwesend);
		const umkehr = alleAbwesend(terminId, ids, heute);
		if (!umkehr) return;
		const da = demo.anwesenheit[terminId] ?? [];
		const n = ids.filter((id) => vorher.has(id) && !da.includes(id)).length;
		const wer = begriff
			? mehrzahl(n, 'Treffer', 'Treffer')
			: aktiverBuchstabe
				? `${n} ${mit}`
				: mehrzahl(n, 'Kind', 'Kinder');
		melden(`${wer} für ${wofuer(termin)} ausgetragen.`, {
			rueckgaengig: umkehr
		});
	}
	const daText = $derived(auswahl ? `${trefferText} da` : 'Alle da');
	const zuruecksetzenText = $derived(
		auswahl ? `${sichtbar.length.toLocaleString('de-AT')} ${mit} zurücksetzen` : 'Zurücksetzen'
	);
	const zahl = (n: number) => n.toLocaleString('de-AT');
</script>

{#snippet kissen(kind: Kind, stil: string)}
	{@const da = istDa(kind)}
	{@const foto = erkennungsFoto(kind, betrachter, heute)}
	{@const feier = geburtstag.get(kind.id)}
	<li class="platz" style={stil}>
		{#if gesperrt}
			<div class="kissen nur-lesen" class:da id={kachelId(kind)}>
				<span class="avatar" class:ohne-foto={!foto}
					><MarkenKreis
						zeichen={buchstabe(kind)}
						farbe={da ? 'var(--erfolg)' : 'var(--akzent)'}
						groesse={24}
						{foto}
						aria-hidden="true"
					/></span
				>
				<span class="zeilen">
					<span class="name">{name(kind)}</span>
					<span class="status">{da ? 'da' : 'nicht da'}</span>
				</span>
			</div>
		{:else}
			<button
				type="button"
				class="kissen"
				class:da
				id={kachelId(kind)}
				aria-pressed={da}
				title={feier ? `Hat bald Geburtstag (${formatTag(feier.tag)})` : undefined}
				onclick={() => tippen(kind)}
			>
				<span class="avatar" class:ohne-foto={!foto}
					><MarkenKreis
						zeichen={buchstabe(kind)}
						farbe={da ? 'var(--erfolg)' : 'var(--akzent)'}
						groesse={24}
						{foto}
						aria-hidden="true"
					/></span
				>
				<span class="name">{name(kind)}</span>
				{#if da}<span class="haken" aria-hidden="true"><Icon name="check" groesse={12} /></span
					>{/if}
			</button>
		{/if}
		{#if feier}<span class="feier" aria-hidden="true"><Icon name="sparkles" groesse={12} /></span
			>{/if}
	</li>
{/snippet}

{#if stunden.length === 0}
	<Leer
		titel="Noch keine Gruppenstunde"
		text="Nach der ersten Stunde kannst du hier abhaken."
		bild="kalender-leer"
	/>
{:else if kinder.length === 0}
	<Leer
		titel="Noch keine Kinder"
		text="Sobald Kinder in der Gruppe sind, kannst du hier abhaken."
	/>
{:else}
	<div class="anwesenheit form-{form}">
		{#if !aktion}
			<div class="stunden">
				<FilterChips
					bezeichnung="Gruppenstunde"
					titelSichtbar={false}
					optionen={pillen}
					bind:wert={() => terminId, stundeWaehlen}
				/>
				{#if aeltere.length > 0}
					<label class="aeltere">
						<span class="unsichtbar">Ältere Gruppenstunde</span>
						<select
							value={aeltere.some((t) => t.id === terminId) ? terminId : ''}
							onchange={(e) => stundeWaehlen(e.currentTarget.value)}
						>
							<option value="">Ältere …</option>
							{#each aeltere as t (t.id)}
								<option value={t.id}
									>{formatTag(t.start)}, {formatUhrzeit(t.start)}{t.id in demo.anwesenheit
										? ''
										: ' (offen)'}</option
								>
							{/each}
						</select>
					</label>
				{/if}
			</div>
		{/if}

		<div class="buehne">
			<fieldset class="kreis-bereich">
				<legend class="unsichtbar">
					{aktion
						? `Wer war bei ${aktion.termin.titel} da?`
						: `Wer war am ${termin ? formatTag(termin.start) : ''} da?`}
				</legend>

				{#if mitSuche}
					<div class="suche">
						<label class="unsichtbar" for="anw-suche-{uid}">Kind suchen</label>
						<Icon name="search" groesse={18} />
						<input
							id="anw-suche-{uid}"
							type="search"
							placeholder="Kind suchen"
							autocomplete="off"
							bind:value={suche}
							oninput={() => (seite = 0)}
						/>
					</div>
					<p class="unsichtbar" aria-live="polite">
						{#if begriff}{mehrzahl(sichtbar.length, 'Treffer', 'Treffer')} von {zahl(
								kinder.length
							)}{/if}
					</p>
				{/if}

				{#if mitBuchstaben}
					<nav class="buchstaben" aria-label="Nach Anfangsbuchstabe zeigen">
						{#if !gross}
							<button
								type="button"
								class="alle-buchstaben"
								aria-current={!aktiverBuchstabe && !begriff ? 'true' : undefined}
								onclick={() => buchstabeWaehlen('')}>Alle</button
							>
						{/if}
						{#each ALPHABET as zeichen (zeichen)}
							<button
								type="button"
								disabled={!vorhanden.has(zeichen)}
								aria-current={aktiverBuchstabe === zeichen ? 'true' : undefined}
								onclick={() => {
									suche = '';
									buchstabeWaehlen(zeichen);
								}}>{zeichen}</button
							>
						{/each}
					</nav>
				{/if}

				{#if form === 'garderobe' && (!begriff || sichtbar.length > 0)}
					<div class="garderobe">
						<ul class="schilder">
							{#each imKreis ? kinder : gezeigt as kind (kind.id)}
								{@render kissen(kind, '')}
							{/each}
						</ul>
					</div>
					{#if !imKreis && seiten > 1}
						<Blaettern
							seite={seiteJetzt}
							proSeite={SEITE}
							gesamt={sichtbar.length}
							was="Kinder"
							onseite={(s) => (seite = s)}
						/>
					{/if}
				{:else if imKreis}
					<div class={['teppich', form === 'feuer' && 'feuer']}>
						{#if form === 'feuer'}
							<svg class="sterne" viewBox="0 0 100 100" aria-hidden="true">
								{#each [[12, 14], [24, 8], [80, 12], [88, 24], [70, 6], [40, 5], [8, 30], [93, 40]] as [x, y], i (i)}
									<circle cx={x} cy={y} r={i % 2 ? 0.5 : 0.8} />
								{/each}
							</svg>
						{/if}
						<div class="mitte" aria-hidden="true">
							{#if form === 'feuer'}
								<svg class="flamme" viewBox="0 0 110 110">
									<path
										class="f1"
										d="M55 8 C 70 34, 88 46, 80 72 C 76 86, 64 94, 55 94 C 44 94, 32 86, 30 72 C 26 54, 44 44, 46 26 C 50 36, 54 40, 55 8 Z"
									/>
									<path
										class="f2"
										d="M56 36 C 64 52, 72 60, 68 76 C 66 84, 60 88, 55 88 C 48 88, 42 84, 41 76 C 40 66, 50 60, 50 48 C 53 54, 55 56, 56 36 Z"
									/>
									<path
										class="f3"
										d="M56 62 C 60 70, 63 74, 61 80 C 60 84, 58 86, 55 86 C 52 86, 49 84, 49 80 C 49 75, 53 72, 56 62 Z"
									/>
									<rect
										x="18"
										y="88"
										width="74"
										height="12"
										rx="6"
										fill="#6e4a22"
										transform="rotate(-12 55 94)"
									/>
									<rect
										x="18"
										y="88"
										width="74"
										height="12"
										rx="6"
										fill="#8a5f2f"
										transform="rotate(12 55 94)"
									/>
								</svg>
							{/if}
							<span class="mitte-zahl">{anzahlDa}</span>
							<span>von {kinder.length}</span>
						</div>
						<ul class="kreis">
							{#each kinder as kind, i (kind.id)}
								{@render kissen(
									kind,
									`--x: ${plaetze[i].x.toFixed(2)}; --y: ${plaetze[i].y.toFixed(2)}`
								)}
							{/each}
						</ul>
					</div>
				{:else if begriff && sichtbar.length === 0}
					<p class="leise">Kein Kind passt zu „{suche.trim()}“.</p>
				{:else}
					<ul class="reihen">
						{#each gezeigt as kind (kind.id)}
							{@render kissen(kind, '')}
						{/each}
					</ul>
					{#if seiten > 1}
						<Blaettern
							seite={seiteJetzt}
							proSeite={SEITE}
							gesamt={sichtbar.length}
							was="Kinder"
							onseite={(s) => (seite = s)}
						/>
					{/if}
				{/if}
			</fieldset>

			<div class="karten">
				<section class="karte heute" aria-label="Heute">
					<div class="heute-kopf">
						<svg class="ring" viewBox="0 0 100 100" aria-hidden="true">
							<circle cx="50" cy="50" r="42" class="ring-grund" />
							{#if anzahlDa > 0}<circle
									cx="50"
									cy="50"
									r="42"
									class="ring-wert"
									class:alle={alleDa}
									stroke-dasharray="{anteil * UMFANG} {UMFANG}"
								/>{/if}
						</svg>
						<div class="heute-text">
							<!-- Alle da (User 28.11.): Zähler grün, der Haken springt kurz auf. -->
							<p class="zaehler" class:alle={alleDa}>
								{#if alleDa}<Icon name="check" groesse={20} />{/if}<span class="zahl"
									>{anzahlDa}</span
								>
								von {kinder.length} da
							</p>
							{#if termin}<p class="leise">{wofuer(termin)}</p>{/if}
						</div>
					</div>
					{#if !gesperrt}
						<div class="sammel">
							<Knopf
								disabled={sichtbar.length === 0 || daSichtbar === sichtbar.length}
								onclick={alleAuswaehlen}>{daText}</Knopf
							>
							<Knopf variante="leise" disabled={daSichtbar === 0} onclick={alleAbwaehlen}
								>{zuruecksetzenText}</Knopf
							>
						</div>
					{/if}
					{#if fehlen.length > 0 && fehlen.length < kinder.length}
						<div class="fehlen">
							<span class="ueberzeile">Fehlen</span>
							<ul class="namen">
								{#each fehlen.slice(0, 8) as k (k.id)}<li>{name(k)}</li>{/each}
								{#if fehlen.length > 8}<li class="mehr">
										+ {zahl(fehlen.length - 8)} weitere
									</li>{/if}
							</ul>
						</div>
					{/if}
				</section>

				{#if lange.length > 0}
					<section class="karte lange" aria-labelledby="lange-{uid}">
						<h3 id="lange-{uid}">Länger nicht da – vielleicht kurz nachfragen?</h3>
						<ul>
							{#each langeGezeigt as l (l.kindId)}
								<li>
									<span><strong>{name(kindVon(l.kindId))}</strong> · {l.mal} Gruppenstunden</span>
									<a href={resolve('/leitung/gruppe/[kind]', { kind: l.kindId })}
										>Stammblatt<span class="unsichtbar"> von {name(kindVon(l.kindId))}</span></a
									>
								</li>
							{/each}
						</ul>
						{#if langeAlle && langeSeiten > 1}
							<Blaettern
								seite={langeSeite}
								proSeite={LANGE_SEITE}
								gesamt={lange.length}
								was="Kinder, die länger nicht da waren"
								onseite={(s) => (langeSeite = s)}
							/>
						{/if}
						{#if lange.length > LANGE_ZEIGEN}
							<button
								type="button"
								class="aufklappen"
								onclick={() => {
									langeAlle = !langeAlle;
									langeSeite = 0;
								}}>{langeAlle ? 'Weniger anzeigen' : `Alle ${zahl(lange.length)} anzeigen`}</button
							>
						{/if}
					</section>
				{/if}

				{#if verlauf}
					<section class="karte jahr" aria-labelledby="jahr-{uid}">
						<div class="jahr-kopf">
							<h3 id="jahr-{uid}">Arbeitsjahr {arbeitsjahrName(heute)}</h3>
							{#if verlauf.quote !== null}<span class="quote" class:gut={verlauf.quote >= 75}
									>{verlauf.quote} %</span
								>{/if}
						</div>
						{#if verlauf.quote === null}
							<p class="leise">
								Sobald eine Gruppenstunde eingetragen ist, steht hier der Verlauf.
							</p>
						{:else}
							<p class="bezug">
								Ø {verlauf.schnitt} von {kinder.length} da · {mehrzahl(
									verlauf.erfasst,
									'Gruppenstunde',
									'Gruppenstunden'
								)} seit 1. Sept.
							</p>
							<ol class="saeulen" aria-label="Verlauf seit 1. September">
								{#each verlauf.stunden as s (s.termin.id)}
									<li
										class={['saeule', s.stand, { gewaehlt: s.termin.id === terminId }]}
										style="--h: {s.stand === 'erfasst'
											? Math.max(4, (s.da / kinder.length) * 100)
											: 35}%"
									>
										<span class="unsichtbar"
											>{formatTag(s.termin.start)}: {s.stand === 'erfasst'
												? `${s.da} da`
												: s.stand === 'abgesagt'
													? 'fiel aus'
													: 'noch nicht eingetragen'}</span
										>
									</li>
								{/each}
							</ol>
							<p class="legende" aria-hidden="true">
								<span><i class="punkt erfasst"></i>da</span>
								<span><i class="punkt abgesagt"></i>fiel aus</span>
								<span><i class="punkt offen"></i>offen</span>
							</p>
						{/if}
					</section>
				{/if}
			</div>
		</div>

		<!-- Bewusst keine Live-Region: Rückmeldungen laufen über `melden()`. -->
		<div class="leiste">
			<span class="summe">{anzahlDa} da · {kinder.length - anzahlDa} nicht da</span>
			{#if !gesperrt}
				<span class="gespeichert">
					{#if terminId in demo.anwesenheit}<Icon name="check" groesse={16} /> Gespeichert{:else}Antippen
						speichert sofort{/if}
				</span>
			{/if}
		</div>

		{#if gesperrt}
			<NichtFreigeschaltet />
		{/if}
	</div>
{/if}

<style>
	.anwesenheit {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		container-type: inline-size;
	}
	.stunden {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.aeltere select {
		font: inherit;
		font-size: 14px;
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.buehne {
		display: grid;
		gap: var(--abstand-3);
		grid-template-columns: minmax(0, 1fr);
	}
	@container (min-width: 820px) {
		.buehne {
			grid-template-columns: minmax(0, 1.35fr) minmax(280px, 1fr);
			align-items: start;
		}
	}
	fieldset {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
		border: none;
		margin: 0;
		padding: 0;
	}

	/* Teppich: gewebte Bänder, ruhig, damit die Namen vorne bleiben. */
	.teppich {
		position: relative;
		width: 100%;
		max-width: 600px;
		margin-inline: auto;
		aspect-ratio: 1;
		container-type: inline-size;
		border-radius: 50%;
		background:
			repeating-radial-gradient(
				circle at 50% 50%,
				transparent 0 14px,
				color-mix(in srgb, var(--farbe-ocker) 10%, transparent) 14px 16px
			),
			radial-gradient(
				circle at 50% 50%,
				var(--farbe-ocker-hell) 0 30%,
				color-mix(in srgb, var(--farbe-ocker-hell) 70%, var(--farbe-ocker)) 30% 31%,
				var(--farbe-ocker-hell) 31% 62%,
				color-mix(in srgb, var(--farbe-ocker-hell) 60%, var(--farbe-ocker)) 62% 63.5%,
				var(--farbe-ocker-hell) 63.5% 100%
			);
		box-shadow: inset 0 0 0 6px color-mix(in srgb, var(--farbe-ocker) 35%, transparent);
	}
	/* Lagerfeuer: Nachthimmel, Feuerschein in der Mitte, wer da ist, glüht. */
	.teppich.feuer {
		border-radius: 28px;
		aspect-ratio: 1 / 0.92;
		background:
			radial-gradient(
				ellipse at 50% 52%,
				rgb(253 160 70 / 0.55) 0%,
				rgb(200 97 28 / 0.25) 22%,
				rgb(11 40 52 / 0) 46%
			),
			linear-gradient(180deg, #102a3a 0%, #17384a 55%, #1d3a2e 100%);
		box-shadow: none;
		overflow: hidden;
	}
	.sterne {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		fill: #fff6dc;
	}
	.feuer .mitte {
		color: #c7e3e5;
	}
	.feuer .mitte-zahl {
		color: #fdc638;
	}
	.flamme {
		width: clamp(56px, 18cqi, 110px);
		height: auto;
	}
	.f1 {
		fill: #f08a24;
	}
	.f2 {
		fill: #fdc638;
	}
	.f3 {
		fill: #fff3c4;
	}
	@media (prefers-reduced-motion: no-preference) {
		.f1,
		.f2,
		.f3 {
			transform-box: fill-box;
			transform-origin: 50% 100%;
			animation: flackern 1.6s ease-in-out infinite alternate;
		}
		.f2 {
			animation-duration: 1.1s;
		}
		.f3 {
			animation-duration: 0.8s;
		}
	}
	@keyframes flackern {
		from {
			scale: 1 1;
		}
		to {
			scale: 0.94 1.06;
		}
	}
	.feuer .kissen {
		border-color: #4d6a78;
		background: #2b4656;
		color: #d5e3e8;
		box-shadow: inset 0 -4px 6px rgb(0 0 0 / 0.3);
	}
	.feuer button.kissen:hover {
		border-color: #fdc638;
	}
	.feuer .kissen.da {
		border: 1.5px solid #f6a55a;
		background: radial-gradient(ellipse at 50% 30%, #f6a55a 0%, #c8611c 75%);
		color: #fff;
		box-shadow:
			0 0 18px 2px rgb(253 160 70 / 0.45),
			inset 0 -4px 6px rgb(90 40 5 / 0.35);
	}

	/* Garderobe: jedes Kind ein Namensschild an seinem Haken, farbig heißt da. */
	.garderobe {
		padding: var(--abstand-4) var(--abstand-4) var(--abstand-3);
		border: 1px solid #dccdb2;
		border-radius: 22px;
		background: linear-gradient(180deg, #efe4d0 0%, #e9dcc4 100%);
		overflow: hidden;
	}
	.schilder {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 88px), 1fr));
		column-gap: 14px;
		row-gap: var(--abstand-3);
	}
	.schilder .platz {
		flex-direction: column;
		align-items: center;
		padding-top: 30px;
	}
	/* Leiste: Jedes Stück reicht in den Spalt, nebeneinander eine durchgehende Latte. */
	.schilder .platz::before {
		content: '';
		position: absolute;
		top: 0;
		left: -8px;
		right: -8px;
		height: 12px;
		border-radius: 3px;
		background: linear-gradient(180deg, #a77a45 0%, #8a5f2f 60%, #6e4a22 100%);
		box-shadow: 0 5px 8px -5px rgb(60 35 10 / 0.6);
	}
	.schilder .platz::after {
		content: '';
		position: absolute;
		top: 8px;
		left: 50%;
		translate: -50% 0;
		width: 8px;
		height: 14px;
		border: 3px solid #5c6a6b;
		border-top: 0;
		border-radius: 0 0 6px 6px;
	}
	.schilder .kissen {
		width: 100%;
		flex-direction: column;
		justify-content: center;
		min-height: 78px;
		padding: 8px 6px 10px;
		border: 2px dashed #c9b994;
		border-radius: 10px 10px 14px 14px;
		background: #fbf8f2;
		color: #4e6567;
		box-shadow: none;
		text-align: center;
	}
	.schilder .kissen .name {
		font-family: var(--schrift-anzeige);
		font-size: 18px;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.schilder button.kissen:hover {
		border-color: #c8611c;
	}
	.schilder .kissen.da {
		border: 2px solid #a94f14;
		background: #c8611c;
		color: #fff;
		box-shadow: 0 10px 14px -10px rgb(110 50 10 / 0.75);
	}
	@media (max-width: 599px) {
		.garderobe {
			padding: var(--abstand-3);
		}
		.schilder {
			column-gap: 10px;
		}
		.schilder .kissen {
			min-height: 58px;
		}
		.schilder .kissen .name {
			font-size: 15px;
		}
		.schilder .avatar.ohne-foto {
			display: none;
		}
	}
	.mitte {
		position: absolute;
		left: 50%;
		top: 50%;
		translate: -50% -50%;
		display: flex;
		flex-direction: column;
		align-items: center;
		color: var(--farbe-ocker-dunkel);
		font-size: 13px;
		font-weight: 700;
		pointer-events: none;
	}
	.mitte-zahl {
		font-family: var(--schrift-anzeige);
		font-size: clamp(28px, 9cqi, 48px);
		line-height: 1;
		color: var(--text);
	}
	.kreis,
	.reihen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.kreis {
		position: absolute;
		inset: 0;
	}
	.kreis .platz {
		position: absolute;
		left: calc(50% + var(--x) * 1cqi);
		top: calc(50% + var(--y) * 1cqi);
		translate: -50% -50%;
		width: clamp(58px, 18cqi, 116px);
	}
	.reihen {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
		gap: var(--abstand-2);
	}
	.platz {
		position: relative;
		display: flex;
	}
	.kissen {
		position: relative;
		flex: 1;
		min-width: 0;
		min-height: 44px;
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 4px 8px 4px 4px;
		border: 1.5px dashed color-mix(in srgb, var(--farbe-ocker) 55%, transparent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
		scroll-margin-bottom: 96px;
		box-shadow: 0 3px 0 color-mix(in srgb, var(--farbe-ocker) 25%, transparent);
	}
	button.kissen:hover {
		border-style: solid;
		border-color: var(--akzent);
	}
	button.kissen:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kissen.da {
		border: 1.5px solid var(--akzent-dunkel);
		background: linear-gradient(180deg, var(--akzent) 0%, var(--akzent-dunkel) 100%);
		color: var(--akzent-text);
		box-shadow: 0 3px 0 color-mix(in srgb, var(--akzent-dunkel) 45%, transparent);
	}
	/* Dunkel (Runde 7.12.): „da“ als tiefe Akzentfläche statt grellem Pastell. */
	:global(:root[data-modus='dunkel']) .kissen.da {
		border-color: var(--akzent);
		background: var(--akzent-tief);
		color: var(--text);
		box-shadow: none;
	}
	.kissen.nur-lesen {
		cursor: default;
	}
	.avatar {
		display: flex;
		flex: none;
	}
	/* Schmaler Teppich (Handy): Der Name braucht den Platz, der Kreis bleibt nur fürs Foto. */
	@container (max-width: 479px) {
		.avatar.ohne-foto {
			display: none;
		}
		.kissen {
			justify-content: center;
			padding-inline: 5px;
		}
		.kreis .name {
			font-size: 12px;
		}
	}
	.zeilen {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.name {
		min-width: 0;
		font-weight: 700;
		font-size: 13px;
		line-height: 1.15;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.status {
		font-size: 11px;
		font-weight: 700;
		opacity: 0.85;
	}
	.haken {
		position: absolute;
		top: -6px;
		right: -4px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--erfolg);
		border: 2px solid var(--flaeche);
		color: var(--akzent-text);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.feier {
		position: absolute;
		top: -8px;
		left: -6px;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--farbe-gelb);
		color: var(--text);
		display: flex;
		align-items: center;
		justify-content: center;
		pointer-events: none;
	}

	.karten {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-gross);
	}
	.karte h3 {
		margin: 0;
		font-size: 15px;
	}
	.heute-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	.ring {
		width: 64px;
		height: 64px;
		flex: none;
		rotate: -90deg;
	}
	.ring circle {
		fill: none;
		stroke-width: 12;
	}
	.ring-grund {
		stroke: var(--akzent-hell);
	}
	.ring-wert {
		stroke: var(--akzent);
		stroke-linecap: round;
		transition: stroke-dasharray 0.3s;
	}
	.ring-wert.alle {
		stroke: var(--erfolg);
	}
	.heute-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.zaehler {
		margin: 0;
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		transition: color 0.2s;
	}
	.zaehler :global(svg) {
		align-self: center;
	}
	.zaehler.alle {
		color: var(--erfolg);
	}
	.zaehler.alle :global(svg) {
		animation: alle-da 0.4s cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	@keyframes alle-da {
		from {
			opacity: 0;
			scale: 0.3;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.zaehler,
		.ring-wert {
			transition: none;
		}
		.zaehler.alle :global(svg) {
			animation: none;
		}
	}
	.zahl {
		font-family: var(--schrift-anzeige);
		font-size: 30px;
		line-height: 1;
	}
	.sammel {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.ueberzeile {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.fehlen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.namen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.namen li {
		padding: 3px 9px;
		border-radius: var(--radius-pille);
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
		font-size: 13px;
		font-weight: 700;
	}
	.namen li.mehr {
		background: transparent;
		color: var(--text-leise);
	}
	.lange {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.lange ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.lange li {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0 var(--abstand-2);
		min-height: 36px;
		font-size: 14px;
	}
	.buchstaben button[aria-current='true'] {
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.buchstaben .alle-buchstaben {
		padding: 0 var(--abstand-2);
	}
	.aufklappen {
		align-self: flex-start;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	.aufklappen:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.lange a {
		font-weight: 700;
		font-size: 14px;
		color: inherit;
		min-height: 36px;
		display: inline-flex;
		align-items: center;
	}
	.jahr-kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.quote {
		font-family: var(--schrift-anzeige);
		font-size: 30px;
		line-height: 1;
		color: var(--farbe-ocker-dunkel);
	}
	.quote.gut {
		color: var(--akzent);
	}
	.bezug {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
	.saeulen {
		list-style: none;
		margin: var(--abstand-1) 0 0;
		padding: 0;
		height: 96px;
		display: flex;
		align-items: flex-end;
		gap: 4px;
	}
	.saeule {
		flex: 1;
		min-width: 4px;
		max-width: 28px;
		height: var(--h);
		border-radius: 5px 5px 2px 2px;
		box-sizing: border-box;
	}
	.saeule.erfasst {
		background: var(--akzent);
	}
	.saeule.abgesagt {
		border: 1.5px dashed var(--farbe-linie);
	}
	.saeule.offen {
		border: 1.5px dotted var(--farbe-ocker);
	}
	.saeule.gewaehlt {
		outline: 2px solid var(--farbe-ocker);
		outline-offset: 2px;
	}
	.legende {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.legende span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.punkt {
		width: 10px;
		height: 10px;
		border-radius: 3px;
		box-sizing: border-box;
	}
	.punkt.erfasst {
		background: var(--akzent);
	}
	.punkt.abgesagt {
		border: 1.5px dashed var(--text-leise);
	}
	.punkt.offen {
		border: 1.5px dotted var(--farbe-ocker);
	}

	.suche {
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
	.buchstaben {
		display: flex;
		gap: 2px;
		overflow-x: auto;
		scrollbar-width: none;
		/* Platz für den Fokusring, sonst schneidet die scrollbare Reihe ihn ab. */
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
	/*
	 * Klebt beim Scrollen unten, am Handy über der unteren Navigation (wie
	 * `--fuss-unten` in `AppRahmen`), am PC am Fensterrand.
	 */
	.leiste {
		position: sticky;
		bottom: calc(64px + env(safe-area-inset-bottom, 0px));
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	@media (min-width: 960px) {
		.leiste {
			bottom: 0;
		}
	}
	.summe {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.gespeichert {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.leise {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
