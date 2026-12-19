<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import { ABTEILUNGEN, EINHEITEN, type Gericht, type Zutat } from '#lib/demo/lagerorga.ts';
	import { MAX, gerichtSpeichern } from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Gericht anlegen oder ändern (Block E2): Name, vegetarisch/vegan,
	 * Allergene (LMIV-Liste) und Zutaten je Kinderportion mit Einheit und
	 * Abteilung im Geschäft. Der Entwurf startet bei jedem Öffnen neu.
	 */
	let {
		offen = $bindable(false),
		aktionId,
		gericht
	}: { offen?: boolean; aktionId: string; gericht: Gericht | null } = $props();
	const uid = $props.id();

	const leer = (): Zutat => ({ name: '', menge: 0, einheit: 'g', abteilung: 'Trockenware' });
	let entwurf = $state<Omit<Gericht, 'id'>>({
		name: '',
		vegetarisch: false,
		vegan: false,
		allergene: [],
		zutaten: [leer()]
	});
	let fehler = $state('');
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			const g = gericht;
			entwurf = g
				? JSON.parse(JSON.stringify({ ...g, id: undefined }))
				: { name: '', vegetarisch: false, vegan: false, allergene: [], zutaten: [leer()] };
			if (entwurf.zutaten.length === 0) entwurf.zutaten.push(leer());
			fehler = '';
		}
		warOffen = offen;
	});

	function allergenUmschalten(a: AllergenId, an: boolean) {
		entwurf.allergene = an ? [...entwurf.allergene, a] : entwurf.allergene.filter((x) => x !== a);
	}
	function pruefen() {
		fehler = entwurf.name.trim() ? '' : 'Bitte einen Namen eingeben.';
		return !fehler;
	}
	function speichern() {
		const r = gerichtSpeichern(aktionId, { ...entwurf, id: gericht?.id });
		if (r)
			melden(gericht ? 'Gericht gespeichert.' : 'Gericht angelegt.', { rueckgaengig: r.umkehr });
	}
	const einheiten = EINHEITEN.map((e) => ({ wert: e, text: e === 'Stk' ? 'Stück' : e }));
	const abteilungen = ABTEILUNGEN.map((a) => ({ wert: a, text: a }));
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	icon="chef-hat"
	titel={gericht ? 'Gericht bearbeiten' : 'Neues Gericht'}
	erklaerung="Mengen je Kinderportion; die Einkaufsliste rechnet mit allen, die mitessen."
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="form">
		<Feld id="{uid}-name" label="Name" pflicht fehler={fehler || undefined}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={MAX.text}
					autocomplete="off"
					placeholder="z. B. Spaghetti Bolognese"
					bind:value={entwurf.name}
				/>
			{/snippet}
		</Feld>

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
							maxlength={MAX.text}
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
			{#if entwurf.zutaten.length < MAX.zutaten}
				<button type="button" class="dazu" onclick={() => entwurf.zutaten.push(leer())}
					><Icon name="plus" groesse={16} /> Zutat</button
				>
			{/if}
		</fieldset>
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
