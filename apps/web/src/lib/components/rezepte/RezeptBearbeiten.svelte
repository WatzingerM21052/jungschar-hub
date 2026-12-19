<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { slide } from 'svelte/transition';
	import RezeptBild from './RezeptBild.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import {
		ABTEILUNGEN,
		BILD_ARTEN,
		BILD_NAMEN,
		EINHEITEN,
		MAHLZEIT_ARTEN,
		SCHWIERIGKEITEN,
		rezeptBild,
		type BildArt,
		type Rezept,
		type Schwierigkeit,
		type Zutat
	} from '#lib/demo/rezepte.ts';
	import {
		REZEPT_MAX,
		rezeptSpeichern,
		type RezeptEntwurf
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Rezept anlegen oder ändern (Block E2, seit E2b für die ganze Sammlung):
	 * Name, Mahlzeiten, Ernährung, Allergene (LMIV-Liste), Zutaten je
	 * Kinderportion mit Einheit und Abteilung, Zubereitung, Quelle. Menge 0 =
	 * „nach Bedarf“ (kommt nicht auf die Einkaufsliste). Der Entwurf startet
	 * bei jedem Öffnen neu.
	 *
	 * E2c: in Abschnitten; Zutaten und Schritte je eine Zeile, Enter legt die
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

	const leer = (): Zutat => ({ name: '', menge: 0, einheit: 'g', abteilung: 'Trockenware' });
	type Form = Omit<
		RezeptEntwurf,
		'zubereitung' | 'dauer' | 'quelle' | 'beschreibung' | 'tipp' | 'schwierigkeit' | 'bild'
	> & {
		/** Schritte mit festem Schlüssel, damit Zeilen beim Ziehen gleiten. */
		schritte: Schritt[];
		dauer: number | null;
		quelle: string;
		beschreibung: string;
		tipp: string;
		schwierigkeit: Schwierigkeit | '';
		bild: BildArt | '';
	};
	type Schritt = { k: number; text: string };
	let schluessel = 0;
	const schritt = (text = ''): Schritt => ({ k: ++schluessel, text });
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
		quelle: '',
		beschreibung: '',
		tipp: '',
		schwierigkeit: '',
		bild: ''
	});
	let entwurf = $state<Form>(neu());
	let fehler = $state('');
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			const r = rezept ?? vorlage;
			if (r) {
				const k = JSON.parse(JSON.stringify(r)) as RezeptEntwurf;
				entwurf = {
					name: k.name,
					vegetarisch: k.vegetarisch,
					vegan: k.vegan,
					allergene: k.allergene,
					zutaten: k.zutaten.length ? k.zutaten : [leer()],
					mahlzeiten: k.mahlzeiten,
					portionen: k.portionen,
					schritte: (k.zubereitung.length ? k.zubereitung : ['']).map((t) => schritt(t)),
					dauer: k.dauer ?? null,
					quelle: k.quelle ?? '',
					beschreibung: k.beschreibung ?? '',
					tipp: k.tipp ?? '',
					schwierigkeit: k.schwierigkeit ?? '',
					bild: k.bild ?? ''
				};
			} else entwurf = neu();
			fehler = '';
		}
		warOffen = offen;
	});

	function allergenUmschalten(a: AllergenId, an: boolean) {
		entwurf.allergene = an ? [...entwurf.allergene, a] : entwurf.allergene.filter((x) => x !== a);
	}
	function mahlzeitUmschalten(m: (typeof MAHLZEIT_ARTEN)[number], an: boolean) {
		entwurf.mahlzeiten = an
			? MAHLZEIT_ARTEN.filter((x) => x === m || entwurf.mahlzeiten.includes(x))
			: entwurf.mahlzeiten.filter((x) => x !== m);
	}
	function pruefen() {
		fehler = entwurf.name.trim() ? '' : 'Bitte einen Namen eingeben.';
		return !fehler;
	}
	function alsEntwurf(): RezeptEntwurf {
		const { schritte, dauer, quelle, schwierigkeit, bild, ...rest } = entwurf;
		return {
			...rest,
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
			return;
		}
		const r = rezeptSpeichern({ ...alsEntwurf(), id: rezept?.id });
		if (!r) return;
		melden(rezept ? 'Rezept gespeichert.' : 'Rezept angelegt.', { rueckgaengig: r.umkehr });
		ongespeichert?.(r.id);
	}
	// ---------- Zeilen: Enter legt die nächste an, am Griff ziehen ----------
	let formular = $state<HTMLElement>();
	let ansage = $state('');
	/** Welche Zeile gerade gezogen wird (für die Hervorhebung). */
	let zieht = $state<{ art: Art; i: number } | null>(null);
	type Art = 'zutat' | 'schritt';
	const NAME: Record<Art, string> = { zutat: 'Zutat', schritt: 'Schritt' };
	const listeVon = (art: Art): unknown[] => (art === 'zutat' ? entwurf.zutaten : entwurf.schritte);
	function schieben(art: Art, i: number, d: number): number {
		const liste = listeVon(art);
		const j = i + d;
		if (j < 0 || j >= liste.length) return i;
		[liste[i], liste[j]] = [liste[j], liste[i]];
		ansage = `${NAME[art]} jetzt an Stelle ${j + 1} von ${liste.length}.`;
		return j;
	}
	/*
	 * Ziehen am Griff (Maus, Finger, Stift): Die Zeile tauscht mit der
	 * Nachbarin, sobald der Zeiger über deren Mitte kommt. Werte tauschen, die
	 * Zeilen bleiben stehen, darum bleibt jeder Fokus und jede Auswahl heil.
	 */
	// Bewegung: Zeilen gleiten (FLIP), kommen und gehen weich; bei
	// „weniger Bewegung“ sofort.
	const still =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const DAUER = still ? 0 : 200;
	/** Versatz der gezogenen Zeile zum Zeiger, damit sie am Finger klebt. */
	let zugY = $state(0);
	function griffRunter(e: PointerEvent, art: Art, start: number) {
		if (e.button !== 0) return;
		const griff = e.currentTarget as HTMLElement;
		const ol = griff.closest('ol');
		if (!ol) return;
		e.preventDefault();
		let i = start;
		zieht = { art, i };
		// Lage ohne laufende Animationen (offsetTop), sonst zappeln die Zeilen.
		const zeile = (n: number) => ol.children[n] as HTMLElement | undefined;
		const oben = () => ol.getBoundingClientRect().top;
		const mitte = (n: number) => {
			const z = zeile(n);
			return z ? oben() + z.offsetTop + z.offsetHeight / 2 : NaN;
		};
		const griffAbstand = e.clientY - (oben() + (zeile(i)?.offsetTop ?? 0));
		const bewegen = (ev: PointerEvent) => {
			while (i > 0 && ev.clientY < mitte(i - 1)) i = schieben(art, i, -1);
			while (i < listeVon(art).length - 1 && ev.clientY > mitte(i + 1)) i = schieben(art, i, 1);
			zieht = { art, i };
			zugY = ev.clientY - griffAbstand - (oben() + (zeile(i)?.offsetTop ?? 0));
		};
		const ende = () => {
			zieht = null;
			zugY = 0;
			window.removeEventListener('pointermove', bewegen);
			window.removeEventListener('pointerup', ende);
			window.removeEventListener('pointercancel', ende);
			void fokusGriff(art, i);
		};
		// Am Fenster horchen: Die Zeile wandert im DOM, ein Pointer-Capture am
		// Griff ginge dabei verloren.
		window.addEventListener('pointermove', bewegen);
		window.addEventListener('pointerup', ende);
		window.addEventListener('pointercancel', ende);
	}
	const gezogen = (art: Art, i: number) => zieht?.art === art && zieht.i === i;
	/** Tastatur am Griff: Pfeil hoch/runter verschiebt, der Fokus wandert mit. */
	function griffTaste(e: KeyboardEvent, art: Art, i: number) {
		const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
		if (!d) return;
		e.preventDefault();
		void fokusGriff(art, schieben(art, i, d));
	}
	async function fokusGriff(art: Art, i: number) {
		await tick();
		formular?.querySelector<HTMLElement>(`[data-griff-${art}="${i}"]`)?.focus();
	}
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

	const einheiten = EINHEITEN.map((e) => ({ wert: e, text: e === 'Stk' ? 'Stück' : e }));
	const abteilungen = ABTEILUNGEN.map((a) => ({ wert: a, text: a }));
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	icon="chef-hat"
	titel={rezept ? 'Rezept bearbeiten' : onentwurf ? 'Erkanntes Rezept prüfen' : 'Neues Rezept'}
	erklaerung="Mengen je Kinderportion; die Einkaufsliste rechnet mit allen, die mitessen. Menge 0 heißt „nach Bedarf“."
	bestaetigenText={onentwurf ? 'Fertig' : 'Speichern'}
	rueckmeldung={onentwurf ? undefined : 'speichern'}
	{pruefen}
	onbestaetigen={speichern}
	{onschliessen}
>
	<div class="form" bind:this={formular}>
		<p class="unsichtbar" id="{uid}-griff">Ziehen oder mit Pfeil hoch und runter verschieben.</p>
		<p class="unsichtbar" aria-live="polite">{ansage}</p>
		{#if hinweise.length}
			<InfoBox art="achtung" titel="Bitte prüfen">
				<ul class="hinweise-liste">
					{#each hinweise as h (h)}<li>{h}</li>{/each}
				</ul>
			</InfoBox>
		{/if}

		<section class="abschnitt" aria-labelledby="{uid}-a1">
			<h3 id="{uid}-a1">Worum es geht</h3>
			<Feld id="{uid}-name" label="Name" pflicht fehler={fehler || undefined}>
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

			<div class="zweispaltig">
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
				<Feld id="{uid}-portionen" label="Vorlage war für" hilfe="Personen; nur zur Erinnerung.">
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
			</div>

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
		</section>

		<section class="abschnitt" aria-labelledby="{uid}-a2">
			<div class="kopfzeile">
				<h3 id="{uid}-a2">Zutaten je Portion</h3>
				<p class="hilfe">Menge für ein Kind. Enter fügt darunter eine ein, am Griff verschieben.</p>
			</div>
			<ol class="zutaten">
				{#each entwurf.zutaten as z, i (z)}
					<li
						class={['zutat', { zieht: gezogen('zutat', i) }]}
						style:transform={gezogen('zutat', i) && zugY ? `translateY(${zugY}px)` : undefined}
						animate:flip={{ duration: gezogen('zutat', i) ? 0 : DAUER }}
						in:slide={{ duration: DAUER }}
					>
						<button
							type="button"
							class="griff"
							aria-label="Zutat {i + 1} verschieben"
							aria-describedby="{uid}-griff"
							data-griff-zutat={i}
							onpointerdown={(e) => griffRunter(e, 'zutat', i)}
							onkeydown={(e) => griffTaste(e, 'zutat', i)}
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
		</section>

		<section class="abschnitt" aria-labelledby="{uid}-a3">
			<div class="kopfzeile">
				<h3 id="{uid}-a3">Zubereitung</h3>
				<p class="hilfe">Ein Schritt pro Zeile. Enter fügt darunter einen ein.</p>
			</div>
			<ol class="schritte">
				{#each entwurf.schritte as st, i (st.k)}
					<li
						class={['schritt', { zieht: gezogen('schritt', i) }]}
						style:transform={gezogen('schritt', i) && zugY ? `translateY(${zugY}px)` : undefined}
						animate:flip={{ duration: gezogen('schritt', i) ? 0 : DAUER }}
						in:slide={{ duration: DAUER }}
					>
						<button
							type="button"
							class="griff"
							aria-label="Schritt {i + 1} verschieben"
							aria-describedby="{uid}-griff"
							data-griff-schritt={i}
							onpointerdown={(e) => griffRunter(e, 'schritt', i)}
							onkeydown={(e) => griffTaste(e, 'schritt', i)}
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
		</section>

		<section class="abschnitt" aria-labelledby="{uid}-a4">
			<h3 id="{uid}-a4">Ernährung und Allergene</h3>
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
		</section>

		<section class="abschnitt" aria-labelledby="{uid}-a5">
			<h3 id="{uid}-a5">Bild und Quelle</h3>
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
		</section>
	</div>
</Bestaetigung>

<style>
	.form {
		display: grid;
		gap: var(--abstand-4);
	}
	.abschnitt {
		display: grid;
		gap: var(--abstand-3);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.abschnitt:first-of-type {
		padding-top: 0;
		border-top: 0;
	}
	h3 {
		margin: 0;
		font-size: 16px;
	}
	.hilfe {
		margin: 0;
		color: var(--text-leise);
		font-size: 13.5px;
	}
	.kopfzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px var(--abstand-3);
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
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: var(--abstand-3);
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
		grid-template-columns: 28px 76px minmax(80px, 0.8fr) minmax(0, 2fr) minmax(120px, 1.4fr) auto;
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
	@media (max-width: 599px) {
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
