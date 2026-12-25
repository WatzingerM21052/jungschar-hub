<script lang="ts">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { asset, resolve } from '$app/paths';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import BottomSheet from '#lib/components/BottomSheet.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import AufEinenBlick from '#lib/components/stammblatt/AufEinenBlick.svelte';
	import { abzeichenBild } from '#lib/bilder.ts';
	import { darfIchSehen, ich, kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { abzeichenKatalog } from '#lib/demo/gruppen.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, mehrzahl } from '#lib/format.ts';
	import { jahresVerlauf } from '#lib/gruppe/anwesenheitJahr.ts';
	import { geburtstageBald } from '#lib/gruppe/ueberblick.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import { erkennungsFoto, type FotoBetrachter } from '#lib/verwaltung/erkennungsfoto.ts';
	import type { Kind, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { alterAm, erlaubnisStand, geburtstagText } from '#lib/verwaltung/stammblatt.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { MediaQuery } from 'svelte/reactivity';
	import { design } from '#lib/darstellung/designs.svelte.ts';

	/*
	 * Teil „Kinder“ der Gruppe (Paket 7b, Entwurf R4): eine ruhige Liste mit
	 * Alter, Geburtstag, Marken (Allergie, Geburtstag bald, offene Angaben) und
	 * dem Anteil der Gruppenstunden seit 1. September. Ein Tipp öffnet den
	 * Steckbrief: am PC daneben, am Handy als Blatt von unten. Das volle
	 * Stammblatt bleibt eine eigene Seite (dort steht auch der volle Nachname),
	 * die Notfallkarte erscheint hier nie (sie wird beim Öffnen protokolliert).
	 *
	 * Größenregel (User 4.12., „jede Größe passt“): bis 12 Kinder alles auf einmal,
	 * ab 13 eine Suche, ab 40 A–Z als Filter, nie mehr als 60 Zeilen, darüber
	 * Blättern. Die Filter stapeln sich: Marke, Suche, Buchstabe, Sortierung, Seite.
	 */
	let {
		gruppe,
		heute,
		oneinladen,
		onanlegen
	}: {
		gruppe: Verwaltungsgruppe;
		heute: string;
		/** Nur wer aufnehmen darf: Knöpfe in der leeren Gruppe. */
		oneinladen?: () => void;
		onanlegen?: () => void;
	} = $props();

	const SUCHE_AB = 13;
	const BUCHSTABEN_AB = 40;
	const SEITE = 60;
	const ABZEICHEN_ZEIGEN = 6;

	const uid = $props.id();
	const amPc = new MediaQuery('min-width: 960px');
	/*
	 * Designs (User 6.12., alle Runden wählbar): „zeilen“ mit Steckbrief daneben
	 * (Standard), „steckbriefe“ als Karten im Raster (Steckbrief als Blatt) und
	 * „jahrgang“ Zeilen unter Jahrgangs-Überschriften. Filter, Suche, A–Z und
	 * Blättern gelten für alle gleich.
	 */
	const form = $derived(design('gruppenkinder'));
	const seitlich = $derived(amPc.current && form !== 'steckbriefe');

	const kinder = $derived(kinderDerGruppe(gruppe.id).filter((k) => darfIchSehen(k, heute)));
	const namen = $derived(anzeigeNamen(kinder));
	const name = (k: Kind) => namen.get(k.id) ?? k.vorname;
	const kinderIds = $derived(kinder.map((k) => k.id));

	// Foto nur über die zentrale Regel (Prüfliste F5), wie in der Anwesenheit.
	const betrachter = $derived<FotoBetrachter>(
		demo.rolle === 'leitung'
			? { art: 'leitung', person: ich(), gruppen: demo.gruppen }
			: { art: 'sonst' }
	);

	// Allergien nur mit gültiger Einwilligung in Gesundheitsdaten (wie im Stammblatt).
	const allergie = (k: Kind) =>
		k.notfall.allergene.length > 0 && gesundheitGueltig(k.einwilligung, heute);
	const offen = (k: Kind) => erlaubnisStand(k.erlaubnisse).offen;

	const geburtstag = $derived(new Map(geburtstageBald(kinder, heute).map((g) => [g.kindId, g])));
	function bald(tag: string): string {
		const tage = Math.round((Date.parse(tag) - Date.parse(heute)) / 86_400_000);
		return tage === 0 ? 'heute' : tage === 1 ? 'morgen' : `in ${tage} Tagen`;
	}

	/*
	 * Anwesenheit seit 1. September, einmal für die ganze Gruppe gerechnet: je
	 * Kind, wie oft da von den erfassten Stunden. Ohne erfasste Stunde kein Wert.
	 */
	const verlauf = $derived(
		jahresVerlauf(demo.termine, demo.anwesenheit, demo.abgesagt, gruppe.id, heute, kinderIds)
	);
	const erfasste = $derived(verlauf.stunden.filter((s) => s.stand === 'erfasst'));
	const daMengen = $derived(
		new Map(erfasste.map((s) => [s.termin.id, new Set(demo.anwesenheit[s.termin.id] ?? [])]))
	);
	const daZahl = $derived.by(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
		const zahl = new Map<string, number>();
		for (const menge of daMengen.values())
			for (const id of menge) zahl.set(id, (zahl.get(id) ?? 0) + 1);
		return zahl;
	});
	const quote = (k: Kind): number | null =>
		erfasste.length ? Math.round(((daZahl.get(k.id) ?? 0) / erfasste.length) * 100) : null;

	// Marken-Filter mit Anzahl über die ganze Gruppe; leere Filter bleiben weg.
	type Filter = 'alle' | 'allergie' | 'geburtstag' | 'offen';
	let filter = $state<Filter>('alle');
	const passt: Record<Filter, (k: Kind) => boolean> = {
		alle: () => true,
		allergie,
		geburtstag: (k) => geburtstag.has(k.id),
		offen: (k) => offen(k) > 0
	};
	const filterOptionen = $derived.by(() => {
		const titel: Record<Filter, string> = {
			alle: 'Alle',
			allergie: 'Allergien',
			geburtstag: 'Geburtstag bald',
			offen: 'Angaben offen'
		};
		return (Object.keys(titel) as Filter[])
			.map((id) => ({ id, n: kinder.filter(passt[id]).length }))
			.filter(({ id, n }) => id === 'alle' || id === filter || n > 0)
			.map(({ id, n }) => ({ id, label: `${titel[id]} · ${n.toLocaleString('de-AT')}` }));
	});
	const mitFiltern = $derived(filterOptionen.length > 1);
	const gefiltert = $derived(filter === 'alle' ? kinder : kinder.filter(passt[filter]));

	let suche = $state('');
	const mitSuche = $derived(kinder.length >= SUCHE_AB);
	const begriff = $derived(mitSuche ? suche.trim().toLowerCase() : '');

	// A–Z ab 40 Kindern, Umlaute beim Grundbuchstaben; über 60 ohne „Alle“.
	const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
	const buchstabe = (k: Kind) => (name(k).normalize('NFD').charAt(0) || '').toLocaleUpperCase('de');
	const mitBuchstaben = $derived(kinder.length >= BUCHSTABEN_AB);
	const gross = $derived(gefiltert.length > SEITE);
	const vorhanden = $derived(new Set(gefiltert.map(buchstabe)));
	let gewaehlterBuchstabe = $state('');
	const aktiverBuchstabe = $derived.by(() => {
		if (!mitBuchstaben || begriff) return '';
		if (gewaehlterBuchstabe && vorhanden.has(gewaehlterBuchstabe)) return gewaehlterBuchstabe;
		return gross ? (ALPHABET.find((z) => vorhanden.has(z)) ?? '') : '';
	});

	type Sortierung = 'name' | 'alter' | 'geburtstag' | 'da';
	let sortierung = $state<Sortierung>('name');
	// Tage bis zum nächsten Geburtstag (29. Februar am 28.), ohne Datum ganz hinten.
	function bisGeburtstag(k: Kind): number {
		if (!k.geburtsdatum) return Infinity;
		const [, m, t] = k.geburtsdatum.split('-');
		const jahr = Number(heute.slice(0, 4));
		const tag = (j: number) => {
			const schalt = (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
			return `${j}-${m}-${m === '02' && t === '29' && !schalt ? '28' : t}`;
		};
		const naechster = tag(jahr) >= heute ? tag(jahr) : tag(jahr + 1);
		return Math.round((Date.parse(naechster) - Date.parse(heute)) / 86_400_000);
	}
	const nachName = (a: Kind, b: Kind) => name(a).localeCompare(name(b), 'de');
	const vergleich: Record<Sortierung, (a: Kind, b: Kind) => number> = {
		name: nachName,
		// Die Ältesten zuerst, ohne Geburtsdatum ganz hinten.
		alter: (a, b) =>
			(a.geburtsdatum ?? '9999').localeCompare(b.geburtsdatum ?? '9999') || nachName(a, b),
		geburtstag: (a, b) => bisGeburtstag(a) - bisGeburtstag(b) || nachName(a, b),
		da: (a, b) => (quote(b) ?? -1) - (quote(a) ?? -1) || nachName(a, b)
	};

	const sichtbar = $derived.by(() => {
		const liste = begriff
			? gefiltert.filter((k) => name(k).toLowerCase().includes(begriff))
			: aktiverBuchstabe
				? gefiltert.filter((k) => buchstabe(k) === aktiverBuchstabe)
				: gefiltert;
		return [...liste].sort(vergleich[sortierung]);
	});
	let seite = $state(0);
	const seiten = $derived(Math.max(1, Math.ceil(sichtbar.length / SEITE)));
	const seiteJetzt = $derived(Math.min(seite, seiten - 1));
	const gezeigt = $derived(sichtbar.slice(seiteJetzt * SEITE, (seiteJetzt + 1) * SEITE));

	const anzahlText = $derived.by(() => {
		const n = sichtbar.length.toLocaleString('de-AT');
		if (begriff) return `${n} ${sichtbar.length === 1 ? 'Treffer' : 'Treffer'}`;
		if (aktiverBuchstabe) return `${n} mit „${aktiverBuchstabe}“`;
		return `${n} ${sichtbar.length === 1 ? 'Kind' : 'Kinder'}`;
	});

	/*
	 * Gewähltes Kind: am PC immer eines (sonst das erste der Seite), am Handy
	 * nur nach einem Tipp, dann als Blatt von unten.
	 */
	let gewaehltId = $state('');
	const kindNachId = $derived(new Map(kinder.map((k) => [k.id, k])));

	// Jahrgänge: älteste zuerst, ohne Geburtsdatum am Ende; innen die gewählte Sortierung.
	const abschnitte = $derived.by(() => {
		if (form !== 'jahrgang') return [{ titel: '', kinder: gezeigt }];
		const nachJahr: Record<string, Kind[]> = {};
		for (const k of gezeigt) (nachJahr[k.geburtsdatum?.slice(0, 4) ?? ''] ??= []).push(k);
		return Object.entries(nachJahr)
			.sort(([a], [b]) => (a || '9999').localeCompare(b || '9999'))
			.map(([jahr, liste]) => ({
				titel: jahr
					? `Jahrgang ${jahr} · ${mehrzahl(liste.length, 'Kind', 'Kinder')}`
					: `Geburtsdatum offen · ${mehrzahl(liste.length, 'Kind', 'Kinder')}`,
				kinder: liste
			}));
	});
	const aktiv = $derived(
		kindNachId.get(gewaehltId) ?? (seitlich ? abschnitte[0]?.kinder[0] : undefined)
	);
	const sheetOffen = $derived(!seitlich && kindNachId.has(gewaehltId));

	function zuruecksetzenSeite() {
		seite = 0;
	}

	const stammblatt = (k: Kind) => resolve('/leitung/gruppe/[kind]', { kind: k.id });
	const unterzeile = (k: Kind) =>
		k.geburtsdatum
			? `${alterAm(k.geburtsdatum, heute)} Jahre · Geb. ${geburtstagText(k.geburtsdatum)}`
			: 'Alter offen';

	const monat = (datum: string) =>
		new Date(`${datum}T12:00`).toLocaleDateString('de-AT', { month: 'short', year: 'numeric' });
	const abzeichenVon = (k: Kind) =>
		[...(demo.abzeichen[k.id] ?? [])]
			.sort((a, b) => b.datum.localeCompare(a.datum))
			.map((a) => {
				const art = abzeichenKatalog.find((x) => x.id === a.id);
				return {
					id: a.id,
					datum: a.datum,
					titel: art?.titel ?? 'Abzeichen',
					bild: asset(abzeichenBild(art?.motiv ?? a.id))
				};
			});
	const familie = (k: Kind): { text: string; gut: boolean } =>
		k.eltern.length
			? {
					text: k.eltern.length === 1 ? 'Eltern-Konto verbunden' : 'Eltern-Konten verbunden',
					gut: true
				}
			: k.ohneElternKonto
				? { text: wortschatz.ohneElternKonto.name, gut: false }
				: k.selbst
					? { text: 'Eigenes Konto', gut: true }
					: { text: 'Noch kein Eltern-Konto', gut: false };

	const quoteText = (q: number | null) => (q === null ? '–' : `${q} %`);
	// Das Arbeitsjahr beginnt immer am 1. September (`arbeitsjahrBeginn`).
	const beginnText = '1. Sept.';
</script>

{#snippet ring(q: number | null)}
	<span class="ring" class:gut={q !== null && q >= 75} class:leer={q === null}>
		<svg viewBox="0 0 36 36" aria-hidden="true">
			<circle class="spur" cx="18" cy="18" r="15" />
			{#if q}
				<circle
					class="wert"
					cx="18"
					cy="18"
					r="15"
					pathLength="100"
					stroke-dasharray="{q} 100"
					transform="rotate(-90 18 18)"
				/>
			{/if}
		</svg>
		<span class="ring-zahl">{quoteText(q)}</span>
	</span>
{/snippet}

{#snippet steckbrief(k: Kind)}
	{@const foto = erkennungsFoto(k, betrachter, heute)}
	{@const geb = geburtstag.get(k.id)}
	{@const abzeichen = abzeichenVon(k)}
	{@const fam = familie(k)}
	{@const fehlt = offen(k)}
	{@const daMal = daZahl.get(k.id) ?? 0}
	<div class="steckbrief-kopf">
		<MarkenKreis
			zeichen={buchstabe(k)}
			farbe="var(--akzent)"
			groesse={56}
			{foto}
			aria-hidden="true"
		/>
		<div>
			<h2 class="steckbrief-name" id="steckbrief-{uid}">{name(k)}</h2>
			<p class="leise">{gruppe.name}</p>
		</div>
	</div>

	<dl class="fakten">
		<div>
			<dt>Alter</dt>
			<dd>{k.geburtsdatum ? alterAm(k.geburtsdatum, heute) : 'offen'}</dd>
		</div>
		<div>
			<dt>Geburtstag</dt>
			<dd>
				{k.geburtsdatum ? geburtstagText(k.geburtsdatum) : 'offen'}{#if geb}<span class="feier"
						><Icon name="sparkles" groesse={14} /> {bald(geb.tag)}</span
					>{/if}
			</dd>
		</div>
		<div>
			<dt>Abzeichen</dt>
			<dd>{abzeichen.length}</dd>
		</div>
	</dl>

	<section class="block" aria-labelledby="steckbrief-da-{uid}">
		<h3 id="steckbrief-da-{uid}">
			Gruppenstunden seit {beginnText}
			<span class="block-zahl">{erfasste.length ? `${daMal} von ${erfasste.length}` : '–'}</span>
		</h3>
		{#if verlauf.stunden.length}
			<ol class="punkte">
				{#each verlauf.stunden as s (s.termin.id)}
					{@const stand =
						s.stand === 'erfasst'
							? daMengen.get(s.termin.id)?.has(k.id)
								? 'da'
								: 'fehlt'
							: s.stand}
					<li
						class="punkt {stand}"
						title="{formatTag(s.termin.start)}: {stand === 'da'
							? 'da'
							: stand === 'fehlt'
								? 'nicht da'
								: stand === 'abgesagt'
									? 'fiel aus'
									: 'noch nicht eingetragen'}"
					>
						<span class="unsichtbar"
							>{formatTag(s.termin.start)}: {stand === 'da'
								? 'da'
								: stand === 'fehlt'
									? 'nicht da'
									: stand === 'abgesagt'
										? 'fiel aus'
										: 'noch nicht eingetragen'}</span
						>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="leise">Seit {beginnText} gab es noch keine Gruppenstunde.</p>
		{/if}
	</section>

	<section class="block" aria-labelledby="steckbrief-abz-{uid}">
		<h3 id="steckbrief-abz-{uid}">Abzeichen</h3>
		{#if abzeichen.length}
			<ul class="medaillen">
				{#each abzeichen.slice(0, ABZEICHEN_ZEIGEN) as a (a.id + a.datum)}
					<li>
						<img src={a.bild} alt="" width="44" height="44" />
						<span class="medaille-titel">{a.titel}</span>
						<span class="leise klein">{monat(a.datum)}</span>
					</li>
				{/each}
			</ul>
			{#if abzeichen.length > ABZEICHEN_ZEIGEN}
				<p class="leise klein">+ {abzeichen.length - ABZEICHEN_ZEIGEN} weitere im Stammblatt</p>
			{/if}
		{:else}
			<p class="leise">Noch keines – das erste kommt bestimmt.</p>
		{/if}
	</section>

	<section class="block" aria-labelledby="steckbrief-wissen-{uid}">
		<h3 id="steckbrief-wissen-{uid}">Gut zu wissen</h3>
		<AufEinenBlick
			kind={k}
			stichtag={heute}
			gesundheit={gesundheitGueltig(k.einwilligung, heute)}
			ohneElternKonto={false}
			zumStammblatt
		/>
		<ul class="familie">
			<li class:gut={fam.gut}>
				<Icon name={fam.gut ? 'user-check' : 'user'} groesse={16} />
				{fam.text}
			</li>
			{#if fehlt}
				<li class="offen">
					<Icon name="circle-alert" groesse={16} />
					{mehrzahl(fehlt, 'Erlaubnis', 'Erlaubnisse')} noch offen
				</li>
			{/if}
		</ul>
	</section>

	<div class="wege">
		<a class="weg haupt" href={stammblatt(k)}
			><Icon name="file-text" groesse={18} /> Stammblatt öffnen</a
		>
		<a class="weg" href="{stammblatt(k)}#notfall"
			><Icon name="heart-pulse" groesse={18} /> Notfallkarte</a
		>
	</div>
{/snippet}

{#if kinder.length === 0}
	<Leer
		titel="Noch keine Kinder in der Gruppe"
		text={onanlegen
			? 'Lad die Eltern mit einem Code ein oder leg das erste Kind selbst an.'
			: 'Sobald ein Kind aufgenommen ist, steht es hier.'}
		bild="lichtung"
	>
		{#snippet aktion()}
			{#if onanlegen}
				<Knopf variante="haupt" onclick={oneinladen}>Eltern einladen</Knopf>
				<Knopf onclick={onanlegen}>Kind anlegen</Knopf>
			{/if}
		{/snippet}
	</Leer>
{:else}
	<div class="kinder-reiter form-{form}" class:mit-steckbrief={seitlich}>
		<section class="liste" aria-label="Kinder">
			{#if mitSuche || mitFiltern || kinder.length > 1}
				<div class="werkzeuge">
					{#if mitSuche}
						<div class="suche">
							<label class="unsichtbar" for="kinder-suche-{uid}">Kind suchen</label>
							<Icon name="search" groesse={18} />
							<input
								id="kinder-suche-{uid}"
								type="search"
								placeholder="Kind suchen"
								autocomplete="off"
								bind:value={suche}
								oninput={zuruecksetzenSeite}
							/>
						</div>
					{/if}
					{#if mitFiltern}
						<div class="filter" onchange={zuruecksetzenSeite}>
							<FilterChips
								optionen={filterOptionen}
								bind:wert={filter}
								bezeichnung="Zeigen"
								titelSichtbar={false}
							/>
						</div>
					{/if}
					<div class="sortieren">
						<Klappwahl
							aria-label="Sortieren"
							icon="arrow-up-down"
							wert={sortierung}
							optionen={[
								{ wert: 'name', text: 'A–Z' },
								{ wert: 'alter', text: 'Alter' },
								{ wert: 'geburtstag', text: 'Nächster Geburtstag' },
								{ wert: 'da', text: 'Wie oft da' }
							]}
							onwahl={(w) => {
								sortierung = w as typeof sortierung;
								zuruecksetzenSeite();
							}}
						/>
					</div>
				</div>
			{/if}

			{#if mitBuchstaben}
				<nav {@attach randVerlauf} class="buchstaben" aria-label="Nach Anfangsbuchstabe zeigen">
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
				<div class="kopfzeile">
					<span class="klein-gross">{anzahlText}</span>
					<span class="klein-gross" title="Anteil der erfassten Gruppenstunden seit {beginnText}"
						>Da seit {beginnText}</span
					>
				</div>
				<p class="unsichtbar" aria-live="polite">{begriff ? anzahlText : ''}</p>
				{#if sichtbar.length === 0}
					<p class="leise nichts">
						{begriff ? `Kein Kind passt zu „${suche.trim()}“.` : 'Gerade passt kein Kind dazu.'}
					</p>
				{:else}
					{#each abschnitte as abschnitt (abschnitt.titel)}
						{#if abschnitt.titel}<h3 class="jahrgang">{abschnitt.titel}</h3>{/if}
						<ul class={form === 'steckbriefe' ? 'karten-raster' : 'zeilen'}>
							{#each abschnitt.kinder as k (k.id)}
								{@const foto = erkennungsFoto(k, betrachter, heute)}
								{@const geb = geburtstag.get(k.id)}
								{@const fehlt = offen(k)}
								{@const gewaehlt = seitlich && aktiv?.id === k.id}
								<li>
									<button
										type="button"
										class="zeile"
										class:gewaehlt
										aria-pressed={seitlich ? gewaehlt : undefined}
										aria-haspopup={seitlich ? undefined : 'dialog'}
										onclick={() => (gewaehltId = k.id)}
									>
										<MarkenKreis
											zeichen={buchstabe(k)}
											farbe={gewaehlt ? 'var(--farbe-ocker-dunkel)' : 'var(--akzent)'}
											groesse={38}
											{foto}
											aria-hidden="true"
										/>
										<span class="text">
											<span class="name">{name(k)}</span>
											<span class="unter">{unterzeile(k)}</span>
										</span>
										<span class="marken">
											{#if allergie(k)}
												<!-- Prüfliste K8: in Listen nur „Allergie“, welche steht im Steckbrief. -->
												<span class="marke warnung"
													><Icon name="triangle-alert" groesse={14} /> Allergie</span
												>
											{/if}
											{#if geb}
												<span class="marke feier"
													><Icon name="sparkles" groesse={14} /><span class="unsichtbar"
														>Geburtstag</span
													>
													{bald(geb.tag)}</span
												>
											{/if}
											{#if fehlt}
												<span class="marke offen"
													><Icon name="circle-alert" groesse={14} />
													{fehlt} offen</span
												>
											{/if}
										</span>
										{@render ring(quote(k))}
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
							was="Kinder"
							onseite={(s) => (seite = s)}
						/>
					{/if}
				{/if}
			</div>
		</section>

		{#if seitlich && aktiv}
			<aside class="steckbrief" aria-labelledby="steckbrief-{uid}">
				{@render steckbrief(aktiv)}
			</aside>
		{/if}
	</div>

	<BottomSheet
		offen={sheetOffen}
		onschliessen={() => (gewaehltId = '')}
		ariaLabelledby="steckbrief-{uid}"
		klasse="steckbrief-blatt"
	>
		{#if sheetOffen && aktiv}
			<div class="steckbrief im-blatt">{@render steckbrief(aktiv)}</div>
		{/if}
	</BottomSheet>
{/if}

<style>
	.kinder-reiter {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	.kinder-reiter.mit-steckbrief {
		grid-template-columns: minmax(0, 1fr) minmax(340px, 420px);
	}
	.liste {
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
	.sortieren {
		margin-left: auto;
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
		padding: var(--abstand-1) var(--abstand-1) var(--abstand-2);
		display: grid;
		gap: var(--abstand-2);
	}
	.kopfzeile {
		display: flex;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3) var(--abstand-1);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.klein-gross {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.nichts {
		padding: var(--abstand-3);
	}
	.zeilen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1px;
	}
	.zeile {
		width: 100%;
		min-height: 56px;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto auto;
		grid-template-areas: 'kreis text marken ring';
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		padding: 6px var(--abstand-3);
		border: 1.5px solid transparent;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.zeile:hover {
		background: var(--hintergrund);
	}
	.zeile.gewaehlt {
		background: var(--farbe-ocker-hell);
		border-color: var(--farbe-ocker-dunkel);
	}
	.zeile:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.zeile :global(.kreis) {
		grid-area: kreis;
		border-radius: 12px;
	}
	.text {
		grid-area: text;
		display: grid;
		min-width: 0;
	}
	.name {
		font-weight: 700;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.unter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.marken {
		grid-area: marken;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 24px;
		padding: 0 7px;
		border-radius: 7px;
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.marke.warnung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.marke.feier {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.marke.offen {
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
	}
	.ring {
		grid-area: ring;
		position: relative;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
	}
	.ring svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.ring .spur {
		fill: none;
		stroke: var(--farbe-linie);
		stroke-width: 3.5;
	}
	.ring .wert {
		fill: none;
		stroke: var(--farbe-ocker);
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	.ring.gut .wert {
		stroke: var(--akzent);
	}
	.ring-zahl {
		position: relative;
		font-size: var(--text-etikett);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.ring.leer .ring-zahl {
		color: var(--text-leise);
	}

	/* Schmale Liste: Marken unter den Namen, der Ring bleibt rechts. */
	@container (max-width: 520px) {
		.zeile {
			grid-template-columns: auto minmax(0, 1fr) auto;
			grid-template-areas: 'kreis text ring' 'kreis marken ring';
		}
		.marken {
			justify-content: flex-start;
		}
		.marken:empty {
			display: none;
		}
	}
	.liste {
		container-type: inline-size;
	}

	/* Jahrgang: Überschrift je Jahrgang, dazwischen ruhiger Abstand. */
	.jahrgang {
		margin: var(--abstand-3) var(--abstand-3) 4px;
		padding-bottom: 4px;
		border-bottom: 2px solid var(--farbe-ocker-hell);
		font-size: var(--text-mittel);
		color: var(--farbe-ocker-dunkel);
	}

	/* Steckbriefe: jedes Kind eine Karte mit farbigem Kopf, Klick öffnet das Blatt. */
	.karten-raster {
		list-style: none;
		margin: 0;
		padding: var(--abstand-3);
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 140px), 1fr));
		gap: var(--abstand-3);
	}
	.karten-raster .zeile {
		height: 100%;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-areas: 'kreis ring' 'text text' 'marken marken';
		align-items: start;
		align-content: start;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: linear-gradient(
				180deg,
				color-mix(in srgb, var(--akzent) 14%, var(--flaeche)) 0 46px,
				var(--flaeche) 46px
			)
			border-box;
	}
	.karten-raster .zeile:hover {
		border-color: var(--akzent);
		background: linear-gradient(
				180deg,
				color-mix(in srgb, var(--akzent) 20%, var(--flaeche)) 0 46px,
				var(--flaeche) 46px
			)
			border-box;
	}
	.karten-raster .ring {
		justify-self: end;
	}
	.karten-raster .name {
		white-space: normal;
		font-family: var(--schrift-anzeige);
		font-size: 19px;
		font-weight: 400;
	}
	.karten-raster .marken {
		justify-content: flex-start;
	}
	.karten-raster .marken:empty {
		display: none;
	}

	.steckbrief {
		display: grid;
		gap: var(--abstand-4);
		align-content: start;
	}
	aside.steckbrief {
		position: sticky;
		top: var(--abstand-4);
		max-height: calc(100dvh - 2 * var(--abstand-4));
		overflow-y: auto;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-5);
	}
	.steckbrief.im-blatt {
		padding: 0 var(--abstand-4) var(--abstand-4);
	}
	.steckbrief-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	.steckbrief-kopf :global(.kreis) {
		border-radius: 16px;
		font-family: var(--schrift-anzeige);
		font-size: 26px;
	}
	.steckbrief-name {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-etikett);
	}
	.fakten {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-2);
	}
	.fakten div {
		padding: var(--abstand-2) var(--abstand-3);
		background: var(--hintergrund);
		border-radius: var(--radius-mittel);
	}
	.fakten dt {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.fakten dd {
		margin: 2px 0 0;
		font-weight: 700;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 6px;
	}
	.feier {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		color: var(--hinweis-text);
		font-size: var(--text-etikett);
	}
	.block {
		display: grid;
		gap: var(--abstand-2);
	}
	.block h3 {
		margin: 0;
		display: flex;
		justify-content: space-between;
		gap: var(--abstand-2);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.block-zahl {
		letter-spacing: 0;
		text-transform: none;
		color: var(--text);
		font-variant-numeric: tabular-nums;
	}
	.punkte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
	}
	.punkt {
		flex: 1 0 8px;
		max-width: 22px;
		height: 14px;
		border-radius: 4px;
		box-sizing: border-box;
	}
	.punkt.da {
		background: var(--akzent);
	}
	.punkt.fehlt {
		background: var(--farbe-ocker-hell);
	}
	.punkt.abgesagt {
		border: 1.5px dashed var(--farbe-linie);
	}
	.punkt.offen {
		border: 1.5px dotted var(--farbe-ocker);
	}
	.medaillen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
		gap: var(--abstand-2);
	}
	.medaillen li {
		display: grid;
		justify-items: center;
		text-align: center;
		gap: 2px;
	}
	.medaille-titel {
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.2;
	}
	.familie {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.familie li {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 11px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.familie li.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.familie li.offen {
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
	}
	.wege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.weg {
		flex: 1 1 auto;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
	}
	.weg:hover {
		border-color: var(--akzent);
	}
	.weg.haupt {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.weg.haupt:hover {
		background: var(--akzent-dunkel);
	}
	.weg:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
</style>
