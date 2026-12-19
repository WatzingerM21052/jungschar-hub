<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import {
		ABTEILUNGEN,
		EINHEITEN,
		MAHLZEIT_ARTEN,
		type Rezept,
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
	type Form = Omit<RezeptEntwurf, 'zubereitung' | 'dauer' | 'quelle'> & {
		schritte: string;
		dauer: number | null;
		quelle: string;
	};
	const neu = (): Form => ({
		name: '',
		vegetarisch: false,
		vegan: false,
		allergene: [],
		zutaten: [leer()],
		mahlzeiten: [],
		portionen: 1,
		schritte: '',
		dauer: null,
		quelle: ''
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
					schritte: k.zubereitung.join('\n'),
					dauer: k.dauer ?? null,
					quelle: k.quelle ?? ''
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
	function speichern() {
		const { schritte, dauer, quelle, ...rest } = entwurf;
		const r = rezeptSpeichern({
			...rest,
			id: rezept?.id,
			zubereitung: schritte.split('\n'),
			dauer: dauer ?? undefined,
			quelle
		});
		if (!r) return;
		melden(rezept ? 'Rezept gespeichert.' : 'Rezept angelegt.', { rueckgaengig: r.umkehr });
		ongespeichert?.(r.id);
	}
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
	<div class="form">
		{#if hinweise.length}
			<InfoBox art="achtung" titel="Bitte prüfen">
				<ul class="hinweise-liste">
					{#each hinweise as h (h)}<li>{h}</li>{/each}
				</ul>
			</InfoBox>
		{/if}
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

		<fieldset class="optionen">
			<legend>Zutaten je Portion</legend>
			<ol class="zutaten">
				{#each entwurf.zutaten as z, i (i)}
					<li class="zutat">
						<input
							type="text"
							class="z-name"
							aria-label="Zutat {i + 1}"
							placeholder="Zutat"
							maxlength={REZEPT_MAX.text}
							bind:value={z.name}
						/>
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
						<button
							type="button"
							class="weg"
							aria-label="Zutat {i + 1} entfernen"
							onclick={() => entwurf.zutaten.splice(i, 1)}><Icon name="x" groesse={16} /></button
						>
					</li>
				{/each}
			</ol>
			{#if entwurf.zutaten.length < REZEPT_MAX.zutaten}
				<button type="button" class="dazu" onclick={() => entwurf.zutaten.push(leer())}
					><Icon name="plus" groesse={16} /> Zutat</button
				>
			{/if}
		</fieldset>

		<Feld id="{uid}-schritte" label="Zubereitung" hilfe="Ein Schritt pro Zeile.">
			{#snippet children(a)}
				<textarea {...a} rows="5" maxlength={REZEPT_MAX.schritt * 10} bind:value={entwurf.schritte}
				></textarea>
			{/snippet}
		</Feld>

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
	</div>
</Bestaetigung>

<style>
	.form {
		display: grid;
		gap: var(--abstand-3);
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
		grid-template-columns: minmax(0, 2fr) 80px minmax(80px, 1fr) minmax(120px, 1.6fr) 40px;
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
			grid-template-columns: minmax(0, 1fr) 72px 40px;
			padding-bottom: 8px;
			border-bottom: 1px solid var(--farbe-linie);
		}
		.z-einheit {
			grid-row: 2;
			grid-column: 1;
		}
		.z-abt {
			grid-row: 2;
			grid-column: 2 / 4;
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
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		margin-top: 8px;
		padding: 0 14px;
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
</style>
