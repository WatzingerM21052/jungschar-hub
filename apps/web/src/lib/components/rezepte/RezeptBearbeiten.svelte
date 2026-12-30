<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tick } from 'svelte';
	import { ZIEH_DAUER, zieher } from '#lib/ziehen.svelte.ts';
	import { flip } from 'svelte/animate';
	import { slide } from 'svelte/transition';
	import Teil from '#lib/components/formular/Teil.svelte';
	import TeileDialog from '#lib/components/formular/TeileDialog.svelte';
	import Vorschau from '#lib/components/formular/Vorschau.svelte';
	import { hatFehler, type Fehler } from '#lib/eingaben.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { neuerSchluessel } from '#lib/schluessel.ts';
	import { SchrittLauf } from '#lib/schritte.svelte.ts';
	import RezeptBild from './RezeptBild.svelte';
	import RezeptKarte from './RezeptKarte.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import {
		ABTEILUNGEN,
		BILD_ARTEN,
		BILD_NAMEN,
		EINHEITEN,
		ERGIBT_VORSCHLAEGE,
		MAHLZEIT_ARTEN,
		PERSONEN,
		personenSchaetzen,
		SCHWIERIGKEITEN,
		rezeptBild,
		rezeptMenge,
		type BildArt,
		type Rezept,
		type Schwierigkeit,
		type Zutat
	} from '#lib/demo/rezepte.ts';
	import {
		REZEPT_MAX,
		rezeptSaeubern,
		rezeptSpeichern,
		type RezeptEntwurf
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Rezept anlegen oder ändern (Block E2, seit E2b für die ganze Sammlung):
	 * Name, Mahlzeiten, Ernährung, Allergene (LMIV-Liste), Zutaten je
	 * Person (gespeichert; im Formular die ganze Vorlage) mit Einheit und
	 * Abteilung, Zubereitung, Quelle. Menge 0 = „nach Bedarf“ (kommt nicht auf die Einkaufsliste).
	 *
	 * Seit 30.12. in Teilen mit Vorschau. Die Import-Vorschau (`onentwurf`) merkt
	 * sich nichts am Gerät, und alle Teile sind gleich offen. Zutaten und Schritte je eine Zeile, Enter legt die
	 * nächste an, Pfeile ordnen um. Dazu Beschreibung, Tipp, Aufwand und Bild.
	 */
	let {
		offen = $bindable(false),
		rezept,
		vorlage,
		hinweise = [],
		ongespeichert,
		onentwurf,
		onschliessen
	}: {
		offen?: boolean;
		rezept: Rezept | null;
		/** Startwerte für ein neues Rezept (Import-Vorschau). */
		vorlage?: RezeptEntwurf;
		/** Was die Erkennung angenommen hat (Import-Vorschau). */
		hinweise?: string[];
		ongespeichert?: (id: string) => void;
		/** Statt zu speichern den Entwurf zurückgeben (Import-Vorschau). */
		onentwurf?: (e: RezeptEntwurf) => void;
		onschliessen?: () => void;
	} = $props();
	const uid = $props.id();

	/** Im Formular stehen die Mengen der ganzen Vorlage, gespeichert wird je Person. */
	const gesamt = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
	const leer = (): Zutat => ({ name: '', menge: 0, einheit: 'g', abteilung: 'Trockenware' });
	type Form = Omit<
		RezeptEntwurf,
		| 'zubereitung'
		| 'ergibt'
		| 'portionen'
		| 'dauer'
		| 'quelle'
		| 'beschreibung'
		| 'tipp'
		| 'schwierigkeit'
		| 'bild'
	> & {
		/** Schritte mit festem Schlüssel, damit Zeilen beim Ziehen gleiten. */
		schritte: Schritt[];
		dauer: number | null;
		portionen: number | null;
		ergibtMenge: number | null;
		ergibtEinheit: string;
		quelle: string;
		beschreibung: string;
		tipp: string;
		schwierigkeit: Schwierigkeit | '';
		bild: BildArt | '';
	};
	type Schritt = { schluessel: number; text: string };
	const schritt = (text = ''): Schritt => ({ schluessel: neuerSchluessel(), text });
	const neu = (): Form => ({
		name: '',
		vegetarisch: false,
		vegan: false,
		allergene: [],
		zutaten: [leer()],
		mahlzeiten: [],
		portionen: 1,
		schritte: [schritt()],
		dauer: null,
		ergibtMenge: 1,
		ergibtEinheit: PERSONEN,
		quelle: '',
		beschreibung: '',
		tipp: '',
		schwierigkeit: '',
		bild: ''
	});
	let entwurf = $state<Form>(neu());
	/** Beim Öffnen gemerkt: Wechselt die Seite darunter (Zurück-Taste), darf der
	   Entwurf nie ein anderes Rezept überschreiben. */
	let fuerId: string | undefined;
	function anfang(): Form {
		fuerId = rezept?.id;
		const r = rezept ?? vorlage;
		if (!r) return neu();
		const k = JSON.parse(JSON.stringify(r)) as RezeptEntwurf;
		return {
			name: k.name,
			vegetarisch: k.vegetarisch,
			vegan: k.vegan,
			allergene: k.allergene,
			zutaten: k.zutaten.length
				? k.zutaten.map((z) => ({ ...z, menge: gesamt(z.menge * k.portionen) }))
				: [leer()],
			mahlzeiten: k.mahlzeiten,
			portionen: k.portionen,
			schritte: (k.zubereitung.length ? k.zubereitung : ['']).map((t) => schritt(t)),
			dauer: k.dauer ?? null,
			ergibtMenge: k.ergibt?.menge ?? k.portionen,
			ergibtEinheit: k.ergibt?.einheit ?? PERSONEN,
			quelle: k.quelle ?? '',
			beschreibung: k.beschreibung ?? '',
			tipp: k.tipp ?? '',
			schwierigkeit: k.schwierigkeit ?? '',
			bild: k.bild ?? ''
		};
	}

	function allergenUmschalten(a: AllergenId, an: boolean) {
		entwurf.allergene = an ? [...entwurf.allergene, a] : entwurf.allergene.filter((x) => x !== a);
	}
	function mahlzeitUmschalten(m: (typeof MAHLZEIT_ARTEN)[number], an: boolean) {
		entwurf.mahlzeiten = an
			? MAHLZEIT_ARTEN.filter((x) => x === m || entwurf.mahlzeiten.includes(x))
			: entwurf.mahlzeiten.filter((x) => x !== m);
	}
	const pruefe = (): Fehler<Form> => ({
		name: entwurf.name.trim() ? undefined : 'Bitte einen Namen eingeben.',
		portionen:
			mitPersonen || entwurf.portionen
				? undefined
				: 'Bitte ungefähr angeben, sonst stimmt der Einkauf nicht.'
	});
	function alsEntwurf(): RezeptEntwurf {
		const { schritte, dauer, quelle, schwierigkeit, bild, ergibtMenge, ergibtEinheit, ...rest } =
			entwurf;
		const portionen = Math.max(1, Math.round((mitPersonen ? ergibtMenge : rest.portionen) || 1));
		return {
			...rest,
			portionen,
			zutaten: rest.zutaten.map((z) => ({ ...z, menge: (Number(z.menge) || 0) / portionen })),
			ergibt: mitPersonen ? undefined : { menge: ergibtMenge ?? 0, einheit: ergibtEinheit },
			zubereitung: schritte.map((x) => x.text),
			dauer: dauer ?? undefined,
			quelle,
			schwierigkeit: schwierigkeit || undefined,
			bild: bild || undefined
		};
	}
	function speichern() {
		if (onentwurf) {
			onentwurf(alsEntwurf());
			return true;
		}
		const r = rezeptSpeichern({ ...alsEntwurf(), id: fuerId });
		if (!r) return false;
		melden(fuerId ? 'Rezept gespeichert.' : 'Rezept angelegt.', { rueckgaengig: r.umkehr });
		ongespeichert?.(r.id);
		return true;
	}
	// ---------- Zeilen: Enter legt die nächste an, am Griff ziehen ----------
	let formular = $state<HTMLElement>();
	// Bewegung: Zeilen gleiten (FLIP), kommen und gehen weich; bei
	// „weniger Bewegung“ sofort. Ziehen selbst: `lib/ziehen.svelte.ts`.
	const DAUER = ZIEH_DAUER;
	const griffVon = (art: 'zutat' | 'schritt') => (i: number) =>
		formular?.querySelector<HTMLElement>(`[data-griff-${art}="${i}"]`);
	const zZutat = zieher({ liste: () => entwurf.zutaten, name: 'Zutat', griff: griffVon('zutat') });
	const zSchritt = zieher({
		liste: () => entwurf.schritte,
		name: 'Schritt',
		griff: griffVon('schritt')
	});
	async function fokus(art: 'zutat' | 'schritt', i: number) {
		await tick();
		formular?.querySelector<HTMLElement>(`[data-${art}="${i}"]`)?.focus();
	}
	function zutatDazu(nach = entwurf.zutaten.length - 1) {
		if (entwurf.zutaten.length >= REZEPT_MAX.zutaten) return;
		entwurf.zutaten.splice(nach + 1, 0, leer());
		void fokus('zutat', nach + 1);
	}
	function schrittDazu(nach = entwurf.schritte.length - 1) {
		if (entwurf.schritte.length >= REZEPT_MAX.schritte) return;
		entwurf.schritte.splice(nach + 1, 0, schritt());
		void fokus('schritt', nach + 1);
	}
	const enter = (dazu: () => void) => (e: KeyboardEvent) => {
		if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
			e.preventDefault();
			dazu();
		}
	};
	const bildAuto = $derived(rezeptBild({ name: entwurf.name, mahlzeiten: entwurf.mahlzeiten }));

	/** Leer oder „Person(en)“: der Normalfall, dann reicht eine Zahl. */
	const istPersonen = (einheit: string) => /^(?:pers(?:on(?:en)?)?\.?)?$/i.test(einheit.trim());
	const mitPersonen = $derived(istPersonen(entwurf.ergibtEinheit));
	const schaetzung = $derived(personenSchaetzen(entwurf.zutaten, entwurf.mahlzeiten));
	// Von „Personen“ auf „Stück“, „Blech“ …: Schätzung aus den Zutaten vorschlagen.
	let warMitPersonen = true;
	function einheitGeaendert() {
		if (warMitPersonen && !mitPersonen) entwurf.portionen = schaetzung;
		warMitPersonen = mitPersonen;
	}
	const einheiten = EINHEITEN.map((e) => ({ wert: e, text: e === 'Stk' ? 'Stück' : e }));
	const abteilungen = ABTEILUNGEN.map((a) => ({ wert: a, text: a }));

	// ---------- Teile ----------
	const zutatenZahl = $derived(entwurf.zutaten.filter((z) => z.name.trim()).length);
	const schritteZahl = $derived(entwurf.schritte.filter((x) => x.text.trim()).length);
	/** Nichts angehakt heißt nie „keine Allergene“: Vielleicht hat nur niemand nachgeschaut. */
	const allergenText = $derived(
		entwurf.allergene.length
			? `enthält ${entwurf.allergene.join(', ')}`
			: 'Allergene: keine Angaben'
	);
	const lauf = new SchrittLauf<Form>({
		teile: () => [
			{
				id: 'was',
				titel: 'Worum es geht',
				felder: ['name', 'beschreibung', 'mahlzeiten', 'dauer', 'schwierigkeit'],
				info: entwurf.name.trim()
			},
			{
				id: 'zutaten',
				titel: 'Zutaten',
				felder: ['ergibtMenge', 'ergibtEinheit', 'portionen', 'zutaten'],
				info: `${mehrzahl(zutatenZahl, 'Zutat', 'Zutaten')} · für ${mehrzahl((mitPersonen ? entwurf.ergibtMenge : entwurf.portionen) || 1, 'Person', 'Personen')}`
			},
			{
				id: 'zubereitung',
				titel: 'Zubereitung',
				felder: ['schritte', 'tipp'],
				info: mehrzahl(schritteZahl, 'Schritt', 'Schritte')
			},
			{
				id: 'allergene',
				titel: 'Ernährung und Allergene',
				felder: ['vegetarisch', 'vegan', 'allergene'],
				info: [entwurf.vegan ? 'vegan' : entwurf.vegetarisch ? 'vegetarisch' : '', allergenText]
					.filter(Boolean)
					.join(' · ')
			},
			{
				id: 'bild',
				titel: 'Bild und Quelle',
				felder: ['bild', 'quelle'],
				freiwillig: true,
				info: BILD_NAMEN[entwurf.bild || bildAuto]
			},
			{ id: 'vorschau', titel: 'Vorschau' }
		],
		pruefe,
		frei: () => !!rezept || !!onentwurf
	});
	const fehler = $derived(lauf.fehler);
	const zeigen = $derived(offen && lauf.aktiv.id === 'vorschau');
	const vorschau = $derived.by((): Rezept | null => {
		if (!zeigen || hatFehler(pruefe())) return null;
		const sauber = rezeptSaeubern(alsEntwurf());
		return sauber && { ...sauber, id: fuerId ?? 'neu', geaendert: '' };
	});
</script>

<TeileDialog
	bind:offen
	bind:form={entwurf}
	{lauf}
	formular="rezept"
	{anfang}
	leer={neu}
	name={(f) => f.name}
	merken={!rezept && !onentwurf}
	icon="chef-hat"
	titel={rezept ? 'Rezept bearbeiten' : onentwurf ? 'Erkanntes Rezept prüfen' : 'Neues Rezept'}
	bestaetigenText={onentwurf ? 'Fertig' : rezept ? 'Speichern' : 'Anlegen'}
	still={!!onentwurf}
	onanfang={(f) => (warMitPersonen = istPersonen(f.ergibtEinheit))}
	onspeichern={speichern}
	{onschliessen}
>
	<div class="form" bind:this={formular}>
		<p class="unsichtbar" id="{uid}-griff">Ziehen oder mit Pfeil hoch und runter verschieben.</p>
		<p class="unsichtbar" aria-live="polite">{zZutat.ansage}</p>
		<p class="unsichtbar" aria-live="polite">{zSchritt.ansage}</p>
		{#if hinweise.length}
			<InfoBox art="achtung" titel="Bitte prüfen">
				<ul class="hinweise-liste">
					{#each hinweise as h (h)}<li>{h}</li>{/each}
				</ul>
			</InfoBox>
		{/if}

		<Teil {lauf} id="was">
			<Feld id="{uid}-name" label="Name" pflicht fehler={fehler.name}>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={REZEPT_MAX.text}
						autocomplete="off"
						placeholder="z. B. Spaghetti Bolognese"
						bind:value={entwurf.name}
					/>
				{/snippet}
			</Feld>
			<Feld
				id="{uid}-beschreibung"
				label="Ein Satz dazu"
				zaehler={{ laenge: entwurf.beschreibung.length, max: REZEPT_MAX.beschreibung }}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={REZEPT_MAX.beschreibung}
						autocomplete="off"
						placeholder="z. B. Schnell gemacht, mögen fast alle Kinder."
						bind:value={entwurf.beschreibung}
					/>
				{/snippet}
			</Feld>

			<fieldset class="optionen">
				<legend>Passt zu</legend>
				<div class="mahlzeiten">
					{#each MAHLZEIT_ARTEN as m (m)}
						<label class={['allergen', 'kurz', { gut: entwurf.mahlzeiten.includes(m) }]}>
							<input
								type="checkbox"
								checked={entwurf.mahlzeiten.includes(m)}
								onchange={(e) => mahlzeitUmschalten(m, e.currentTarget.checked)}
							/>
							{m}
						</label>
					{/each}
				</div>
			</fieldset>

			<Feld id="{uid}-dauer" label="Dauer in Minuten">
				{#snippet children(a)}
					<input
						{...a}
						type="number"
						min="0"
						max="1440"
						inputmode="numeric"
						bind:value={entwurf.dauer}
					/>
				{/snippet}
			</Feld>

			<fieldset class="optionen">
				<legend>Aufwand</legend>
				<div class="mahlzeiten">
					{#each ['', ...SCHWIERIGKEITEN] as w (w)}
						<label class={['allergen', 'kurz', { gut: entwurf.schwierigkeit === w }]}>
							<input
								type="radio"
								name="{uid}-aufwand"
								value={w}
								checked={entwurf.schwierigkeit === w}
								onchange={() => (entwurf.schwierigkeit = w as Form['schwierigkeit'])}
							/>
							{w || 'offen'}
						</label>
					{/each}
				</div>
			</fieldset>
		</Teil>
		<Teil {lauf} id="zutaten">
			<div class="zweispaltig">
				<Feld id="{uid}-ergibt" label="Vorlage ergibt" pflicht>
					{#snippet children(a)}
						<span class="ergibt">
							<input
								{...a}
								type="number"
								min={mitPersonen ? 1 : 0}
								max={mitPersonen ? 500 : 999}
								step={mitPersonen ? 1 : 'any'}
								inputmode="decimal"
								bind:value={entwurf.ergibtMenge}
							/>
							<Auswahlfeld
								aria-label="Einheit der Vorlage"
								listeName="Einheiten"
								vorschlaege={ERGIBT_VORSCHLAEGE}
								maxlength={REZEPT_MAX.ergibt}
								oneingabe={einheitGeaendert}
								bind:wert={entwurf.ergibtEinheit}
							/>
						</span>
					{/snippet}
				</Feld>
				{#if !mitPersonen}
					<Feld
						id="{uid}-portionen"
						label="Reicht für Personen"
						pflicht
						fehler={fehler.portionen}
						hilfe={schaetzung ? `Aus den Zutaten geschätzt: etwa ${schaetzung}.` : undefined}
					>
						{#snippet children(a)}
							<input
								{...a}
								type="number"
								min="1"
								max="500"
								inputmode="numeric"
								bind:value={entwurf.portionen}
							/>
						{/snippet}
					</Feld>
				{/if}
			</div>
			<p class="hilfe">
				Mengen für die ganze Vorlage, die Einkaufsliste rechnet um. 0 heißt „nach Bedarf“. Enter
				fügt darunter eine Zutat ein, am Griff verschieben.
			</p>
			<ol class="zutaten">
				{#each entwurf.zutaten as z, i (z)}
					<li
						class={['zutat', { zieht: zZutat.gezogen === i }]}
						style:transform={zZutat.gezogen === i && zZutat.zugY
							? `translateY(${zZutat.zugY}px)`
							: undefined}
						animate:flip={{ duration: zZutat.dauer(i) }}
						in:slide={{ duration: DAUER }}
					>
						<button
							type="button"
							class="griff"
							aria-label="Zutat {i + 1} verschieben"
							aria-describedby="{uid}-griff"
							data-griff-zutat={i}
							onpointerdown={(e) => zZutat.runter(e, i)}
							onkeydown={(e) => zZutat.taste(e, i)}
							><Icon name="grip-vertical" groesse={18} /></button
						>
						<input
							type="number"
							class="z-menge"
							aria-label="Menge von Zutat {i + 1}"
							min="0"
							step="any"
							inputmode="decimal"
							bind:value={z.menge}
						/>
						<span class="z-einheit"
							><Klappwahl
								art="feld"
								aria-label="Einheit von Zutat {i + 1}"
								wert={z.einheit}
								optionen={einheiten}
								onwahl={(w) => (z.einheit = w as Zutat['einheit'])}
							/></span
						>
						<input
							type="text"
							class="z-name"
							aria-label="Zutat {i + 1}"
							placeholder="Zutat"
							maxlength={REZEPT_MAX.text}
							data-zutat={i}
							onkeydown={enter(() => zutatDazu(i))}
							bind:value={z.name}
						/>
						<span class="z-abt"
							><Klappwahl
								art="feld"
								aria-label="Abteilung von Zutat {i + 1}"
								wert={z.abteilung}
								optionen={abteilungen}
								listeMinBreite={200}
								onwahl={(w) => (z.abteilung = w as Zutat['abteilung'])}
							/></span
						>
						<span class="z-knoepfe">
							<button
								type="button"
								class="weg"
								aria-label="Zutat {i + 1} entfernen"
								onclick={() => entwurf.zutaten.splice(i, 1)}><Icon name="x" groesse={16} /></button
							>
						</span>
					</li>
				{/each}
			</ol>
			{#if entwurf.zutaten.length < REZEPT_MAX.zutaten}
				<button type="button" class="dazu" onclick={() => zutatDazu()}
					><Icon name="plus" groesse={16} /> Zutat hinzufügen</button
				>
			{/if}
		</Teil>
		<Teil {lauf} id="zubereitung">
			<p class="hilfe">Ein Schritt pro Zeile. Enter fügt darunter einen ein.</p>
			<ol class="schritte">
				{#each entwurf.schritte as st, i (st.schluessel)}
					<li
						class={['schritt', { zieht: zSchritt.gezogen === i }]}
						style:transform={zSchritt.gezogen === i && zSchritt.zugY
							? `translateY(${zSchritt.zugY}px)`
							: undefined}
						animate:flip={{ duration: zSchritt.dauer(i) }}
						in:slide={{ duration: DAUER }}
					>
						<button
							type="button"
							class="griff"
							aria-label="Schritt {i + 1} verschieben"
							aria-describedby="{uid}-griff"
							data-griff-schritt={i}
							onpointerdown={(e) => zSchritt.runter(e, i)}
							onkeydown={(e) => zSchritt.taste(e, i)}
							><Icon name="grip-vertical" groesse={18} /></button
						>
						<span class="nr" aria-hidden="true">{i + 1}</span>
						<textarea
							rows="2"
							aria-label="Schritt {i + 1}"
							maxlength={REZEPT_MAX.schritt}
							data-schritt={i}
							onkeydown={enter(() => schrittDazu(i))}
							bind:value={st.text}></textarea>
						<span class="z-knoepfe">
							<button
								type="button"
								class="weg"
								aria-label="Schritt {i + 1} entfernen"
								onclick={() => entwurf.schritte.splice(i, 1)}><Icon name="x" groesse={16} /></button
							>
						</span>
					</li>
				{/each}
			</ol>
			{#if entwurf.schritte.length < REZEPT_MAX.schritte}
				<button type="button" class="dazu" onclick={() => schrittDazu()}
					><Icon name="plus" groesse={16} /> Schritt hinzufügen</button
				>
			{/if}
			<Feld
				id="{uid}-tipp"
				label="Tipp für die Lagerküche"
				hilfe="Große Mengen, Vorbereitung am Vortag, was gern schiefgeht."
				zaehler={{ laenge: entwurf.tipp.length, max: REZEPT_MAX.tipp }}
			>
				{#snippet children(a)}
					<textarea {...a} rows="2" maxlength={REZEPT_MAX.tipp} bind:value={entwurf.tipp}
					></textarea>
				{/snippet}
			</Feld>
		</Teil>
		<Teil {lauf} id="allergene">
			<fieldset class="optionen">
				<legend>Ernährung</legend>
				<label class="haken"
					><input type="checkbox" bind:checked={entwurf.vegetarisch} disabled={entwurf.vegan} /> vegetarisch</label
				>
				<label class="haken"
					><input
						type="checkbox"
						bind:checked={
							() => entwurf.vegan,
							(v) => {
								entwurf.vegan = v;
								if (v) entwurf.vegetarisch = true;
							}
						}
					/> vegan</label
				>
			</fieldset>

			<fieldset class="optionen">
				<legend>Enthält (Allergene)</legend>
				<div class="allergene">
					{#each allergene as a (a.id)}
						<label class={['allergen', { an: entwurf.allergene.includes(a.id) }]}>
							<input
								type="checkbox"
								checked={entwurf.allergene.includes(a.id)}
								onchange={(e) => allergenUmschalten(a.id, e.currentTarget.checked)}
							/>
							<b>{a.id}</b>
							{a.name}
						</label>
					{/each}
				</div>
			</fieldset>
		</Teil>
		<Teil {lauf} id="bild">
			<fieldset class="optionen">
				<legend>Bild</legend>
				<div class="bilder">
					<label class={['bildwahl', { gut: entwurf.bild === '' }]}>
						<input
							type="radio"
							name="{uid}-bild"
							checked={entwurf.bild === ''}
							onchange={() => (entwurf.bild = '')}
						/>
						<span class="vorschau"
							><RezeptBild
								rezept={{ name: entwurf.name, mahlzeiten: entwurf.mahlzeiten }}
								form="mini"
							/></span
						>
						<span>Passend ({BILD_NAMEN[bildAuto]})</span>
					</label>
					{#each BILD_ARTEN as art (art)}
						<label class={['bildwahl', { gut: entwurf.bild === art }]}>
							<input
								type="radio"
								name="{uid}-bild"
								checked={entwurf.bild === art}
								onchange={() => (entwurf.bild = art)}
							/>
							<span class="vorschau"
								><RezeptBild rezept={{ name: '', mahlzeiten: [], bild: art }} form="mini" /></span
							>
							<span>{BILD_NAMEN[art]}</span>
						</label>
					{/each}
				</div>
			</fieldset>
			<Feld id="{uid}-quelle" label="Quelle" hilfe="Kochbuch, Person oder Webseite (https://…).">
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={REZEPT_MAX.quelle}
						autocomplete="off"
						bind:value={entwurf.quelle}
					/>
				{/snippet}
			</Feld>
		</Teil>
		<Teil {lauf} id="vorschau">
			<Vorschau
				{zeigen}
				bereit={!!vorschau}
				satz="So steht es in der Sammlung."
				zeilen={vorschau
					? [
							{ name: 'Beschreibung', text: vorschau.beschreibung },
							{
								name: 'Zutaten',
								text: vorschau.zutaten.map(
									(z) => `${rezeptMenge(z.menge * vorschau.portionen, z.einheit)} ${z.name}`
								)
							},
							{ name: 'Zubereitung', text: vorschau.zubereitung.map((t, i) => `${i + 1}. ${t}`) },
							{
								name: 'Allergene',
								text: vorschau.allergene.length
									? allergene
											.filter((a) => vorschau.allergene.includes(a.id))
											.map((a) => a.name)
											.join(', ')
									: 'keine Angaben'
							},
							{ name: 'Tipp', text: vorschau.tipp },
							{ name: 'Quelle', text: vorschau.quelle }
						]
					: []}
			>
				{#snippet karte()}
					{#if vorschau}<ul><li><RezeptKarte rezept={vorschau} /></li></ul>{/if}
				{/snippet}
			</Vorschau>
		</Teil>
	</div>
</TeileDialog>

<style>
	.form {
		display: grid;
		gap: var(--abstand-4);
	}
	.hilfe {
		margin: 0;
		color: var(--text-leise);
		font-size: 13.5px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.griff {
		display: grid;
		place-items: center;
		width: 28px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: grab;
		touch-action: none;
	}
	.griff:hover,
	.griff:focus-visible {
		color: var(--text);
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	.griff:active {
		cursor: grabbing;
	}
	.zutaten,
	.schritte {
		position: relative;
	}
	.zutat,
	.schritt {
		position: relative;
		border-radius: var(--radius-klein, 8px);
		transition:
			box-shadow 0.18s ease,
			background-color 0.18s ease;
	}
	/* Gezogene Zeile: hebt sich ab und liegt über den anderen. */
	.zieht {
		z-index: 2;
		background: var(--flaeche);
		box-shadow:
			0 0 0 6px var(--flaeche),
			0 10px 28px rgba(11, 40, 42, 0.22);
		cursor: grabbing;
	}
	@media (prefers-reduced-motion: reduce) {
		.zutat,
		.schritt {
			transition: none;
		}
	}
	.schritte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.schritt {
		display: grid;
		grid-template-columns: 28px 28px minmax(0, 1fr) auto;
		gap: 6px;
		align-items: start;
	}
	.nr {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		margin-top: 8px;
		border-radius: 50%;
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: 13px;
		font-weight: 700;
	}
	.schritt textarea {
		min-width: 0;
		min-height: 44px;
		padding: 8px 10px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		resize: vertical;
		field-sizing: content;
	}
	.schritt textarea:focus {
		outline: none;
		border-color: var(--akzent);
	}
	.z-knoepfe {
		display: inline-flex;
	}
	.weg:disabled {
		opacity: 0.3;
		cursor: default;
	}
	.bilder {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 6px;
	}
	.bildwahl {
		position: relative;
		display: grid;
		gap: 4px;
		padding: 4px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		font-size: 12.5px;
		font-weight: 700;
		text-align: center;
		cursor: pointer;
	}
	.bildwahl input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.bildwahl:has(input:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.bildwahl.gut {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 10%, transparent);
	}
	.vorschau {
		overflow: hidden;
		border-radius: 6px;
	}
	.optionen {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	legend {
		margin-bottom: 6px;
		padding: 0;
		font-size: 14px;
		font-weight: 700;
	}
	.haken {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		margin-right: var(--abstand-3);
		cursor: pointer;
	}
	.haken input,
	.allergen input {
		width: 18px;
		height: 18px;
		accent-color: var(--akzent);
	}
	.allergene {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		gap: 4px;
	}
	.allergen {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 8px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		font-size: 13px;
		cursor: pointer;
	}
	.hinweise-liste {
		margin: 0;
		padding-left: 1.2em;
	}
	.mahlzeiten {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.allergen.kurz {
		font-size: 14px;
	}
	.allergen.gut {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 10%, transparent);
	}
	.zweispaltig {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
		gap: var(--abstand-3);
	}
	.ergibt {
		display: grid;
		grid-template-columns: minmax(64px, 1fr) minmax(0, 2fr);
		gap: 8px;
	}
	.allergen.an {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
	}
	.zutaten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.zutat {
		display: grid;
		grid-template-columns: 28px 72px 80px minmax(0, 1fr) minmax(158px, 0.6fr) auto;
		gap: 6px;
		align-items: center;
	}
	.zutat input {
		min-width: 0;
		min-height: 44px;
		padding: 0 10px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.zutat input:focus {
		outline: none;
		border-color: var(--akzent);
	}
	@container (max-width: 559px) {
		.zutat {
			grid-template-columns: 28px 72px minmax(0, 1fr) 40px;
			padding-bottom: 8px;
			border-bottom: 1px solid var(--farbe-linie);
		}
		.zutat .griff {
			grid-row: 1 / 3;
		}
		.z-menge {
			grid-row: 1;
			grid-column: 2;
		}
		.z-name {
			grid-row: 1;
			grid-column: 3;
		}
		.zutat .z-knoepfe {
			grid-row: 1;
			grid-column: 4;
		}
		.z-einheit {
			grid-row: 2;
			grid-column: 2;
		}
		.z-abt {
			grid-row: 2;
			grid-column: 3 / 5;
		}
		.schritt {
			grid-template-columns: 28px 28px minmax(0, 1fr) 40px;
		}
	}
	.z-einheit,
	.z-abt {
		min-width: 0;
	}
	.weg {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: 10px;
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.weg:hover {
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	.dazu {
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 10px;
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.dazu:hover {
		background: color-mix(in srgb, var(--akzent) 10%, transparent);
	}
</style>
