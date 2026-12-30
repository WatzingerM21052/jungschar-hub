<script lang="ts">
	import IdeenBildWahl, { type IdeenBildWert } from '#lib/components/IdeenBildWahl.svelte';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import Feld from '#lib/components/Feld.svelte';
	import Teil from '#lib/components/formular/Teil.svelte';
	import TeileDialog from '#lib/components/formular/TeileDialog.svelte';
	import Vorschau from '#lib/components/formular/Vorschau.svelte';
	import { ORT_TEXT } from '#lib/demo/gruppenstunden.ts';
	import type { Spiel } from '#lib/demo/spiele.ts';
	import { hatFehler, type Fehler } from '#lib/eingaben.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { SchrittLauf } from '#lib/schritte.svelte.ts';
	import SpielKarte from './SpielKarte.svelte';
	import { spielSpeichern, type SpielDaten } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import {
		WORT_MAX,
		alleOrte,
		klassikerOrte,
		klassikerText,
		ordneOrte,
		ortAus,
		type KlassikerOrt
	} from '#lib/demo/orte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Spiel anlegen oder bearbeiten, seit 30.12. in vier Teilen: worum es geht,
	 * Eckdaten, Material und Bild (Hinweise und Varianten zugeklappt), Vorschau.
	 * Regeln und Quelle bleiben beim Bearbeiten, wie sie sind. Klassiker je Ort (12.12.):
	 * ausgewählte Orte als Chips; jeder Ort lässt sich frei eintippen
	 * (das Wort vor „Klassiker“), bekannte Orte stehen als Vorschläge da.
	 */
	let {
		offen = $bindable(false),
		spiel,
		ongespeichert
	}: {
		offen?: boolean;
		/** Vorhanden: bearbeiten, sonst neu anlegen. */
		spiel?: Spiel;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	const KURZ_MAX = 70;
	type Form = {
		titel: string;
		kurz: string;
		ablauf: string;
		alterVon: number | null;
		alterBis: number | null;
		dauer: number | null;
		ort: Spiel['ort'];
		gruppe: string;
		material: string;
		varianten: string;
		achtung: string;
		abends: boolean;
		bild: IdeenBildWert;
		klassiker: KlassikerOrt[];
	};
	const leer = (): Form => ({
		titel: '',
		kurz: '',
		ablauf: '',
		alterVon: 6,
		alterBis: 12,
		dauer: 15,
		ort: 'drinnen',
		gruppe: '',
		material: '',
		varianten: '',
		achtung: '',
		abends: false,
		bild: '',
		klassiker: []
	});
	let form = $state<Form>(leer());
	let weitereOffen = $state(false);
	let neuerOrt = $state('');

	const ausSpiel = (s: Spiel): Form => ({
		titel: s.titel,
		kurz: s.kurz,
		ablauf: s.ablauf,
		alterVon: s.alterVon,
		alterBis: s.alterBis,
		dauer: s.dauer,
		ort: s.ort,
		gruppe: s.gruppe,
		material: s.material.join('\n'),
		varianten: (s.varianten ?? []).join('\n'),
		achtung: (s.achtung ?? []).join('\n'),
		abends: !!s.abends,
		bild: s.bild ?? s.motiv ?? '',
		klassiker: klassikerOrte(s.klassiker)
	});

	/* Neuer Ort: freies Feld, Vorschläge ohne die schon gewählten. */
	const ortVorschlaege = $derived(
		alleOrte(demo.spiele)
			.filter((o) => !form.klassiker.some((k) => k.ort === o.ort))
			.map((o) => o.wort)
	);
	function ortHinzufuegen(eingabe = neuerOrt) {
		const o = ortAus(eingabe);
		if (o) form.klassiker = ordneOrte([...form.klassiker, o]);
		neuerOrt = '';
	}

	const pruefe = (): Fehler<Form> => ({
		titel: form.titel.trim() ? undefined : 'Wie heißt das Spiel?',
		ablauf: form.ablauf.trim() ? undefined : 'Beschreib kurz, wie es geht.'
	});
	/* Leere Zahlenfelder (−/+ geleert): auf vernünftige Werte zurückfallen. */
	const zahl = (n: number | null, sonst: number) =>
		typeof n === 'number' && Number.isFinite(n) ? n : sonst;

	const zeilen = (t: string) =>
		t
			.split('\n')
			.map((z) => z.trim())
			.filter(Boolean);
	const daten = (): SpielDaten => ({
		titel: form.titel,
		kurz: form.kurz,
		ablauf: form.ablauf,
		alterVon: zahl(form.alterVon, 6),
		alterBis: zahl(form.alterBis, 12),
		dauer: zahl(form.dauer, 15),
		ort: form.ort,
		gruppe: form.gruppe,
		material: zeilen(form.material),
		varianten: zeilen(form.varianten),
		achtung: zeilen(form.achtung),
		abends: form.abends,
		...(istEigenesBild(form.bild) ? { bild: form.bild } : { motiv: form.bild || undefined }),
		klassikerOrte: form.klassiker
	});

	const materialZahl = $derived(zeilen(form.material).length);
	const lauf = new SchrittLauf<Form>({
		teile: () => [
			{
				id: 'was',
				titel: 'Worum es geht',
				felder: ['titel', 'kurz', 'ablauf'],
				info: form.titel.trim()
			},
			{
				id: 'eck',
				titel: 'Eckdaten',
				felder: ['ort', 'alterVon', 'alterBis', 'dauer', 'gruppe', 'abends'],
				info: `${ORT_TEXT[form.ort]} · ${zahl(form.alterVon, 6)}–${zahl(form.alterBis, 12)} J. · ${zahl(form.dauer, 15)} Min`
			},
			{
				id: 'material',
				titel: 'Material und Bild',
				felder: ['material', 'bild', 'klassiker', 'achtung', 'varianten'],
				freiwillig: true,
				info: materialZahl ? mehrzahl(materialZahl, 'Sache', 'Sachen') : ''
			},
			{ id: 'vorschau', titel: 'Vorschau' }
		],
		pruefe,
		frei: () => !!spiel
	});
	const fehler = $derived(lauf.fehler);
	const zeigen = $derived(offen && lauf.aktiv.id === 'vorschau');
	const vorschau = $derived.by((): Spiel | null => {
		if (!zeigen || hatFehler(pruefe())) return null;
		const { klassikerOrte: orte, ...rest } = daten();
		return {
			...rest,
			id: spiel?.id ?? 'neu',
			klassiker: (orte ?? []).map((o) => ({ ...o, von: '', am: '' }))
		};
	});

	function speichern() {
		const id = spielSpeichern(daten(), spiel?.id);
		if (!id) return false;
		melden(spiel ? 'Spiel gespeichert.' : `„${form.titel.trim()}“ steht jetzt in der Sammlung.`);
		ongespeichert?.(id);
		return true;
	}
</script>

<TeileDialog
	bind:offen
	bind:form
	{lauf}
	formular="spiel"
	anfang={() => (spiel ? ausSpiel(spiel) : leer())}
	{leer}
	name={(f) => f.titel}
	merken={!spiel}
	icon="spiele"
	titel={spiel ? 'Spiel bearbeiten' : 'Neues Spiel'}
	bestaetigenText={spiel ? 'Speichern' : 'Anlegen'}
	onanfang={(f) => {
		weitereOffen = !!(f.achtung || f.varianten);
		neuerOrt = '';
	}}
	onspeichern={speichern}
>
	<Teil {lauf} id="was">
		<Feld id="sp-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength="40"
					autocomplete="off"
					placeholder="z. B. Obstsalat"
					bind:value={form.titel}
				/>
			{/snippet}
		</Feld>
		<Feld
			id="sp-kurz-{uid}"
			label="In einem Satz"
			hilfe="Steht auf der Karte · {form.kurz.length} / {KURZ_MAX}"
			zaehler={{ laenge: form.kurz.length, max: KURZ_MAX }}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={KURZ_MAX}
					autocomplete="off"
					placeholder="z. B. Platzwechselspiel im Sesselkreis"
					bind:value={form.kurz}
				/>
			{/snippet}
		</Feld>
		<Feld
			id="sp-ablauf-{uid}"
			label="So geht’s"
			pflicht
			fehler={fehler.ablauf}
			hilfe="Jeder Satz wird ein Schritt."
		>
			{#snippet children(a)}
				<textarea {...a} rows="8" maxlength="1500" bind:value={form.ablauf}></textarea>
			{/snippet}
		</Feld>
	</Teil>
	<Teil {lauf} id="eck">
		<KachelWahl
			bezeichnung="Wo"
			bind:wert={form.ort}
			optionen={[
				{ wert: 'drinnen', text: 'Drinnen', icon: 'start' },
				{ wert: 'draussen', text: 'Draußen', icon: 'tree-pine' },
				{ wert: 'beides', text: 'Beides', icon: 'arrow-left-right' }
			]}
		/>
		<fieldset class="reihe">
			<legend>Alter</legend>
			<div class="reihe-felder">
				<label class="unsichtbar" for="sp-von-{uid}">Alter von</label>
				<Stepper
					id="sp-von-{uid}"
					bezeichnung="Alter von"
					min={3}
					max={99}
					bind:wert={form.alterVon}
				/>
				<span aria-hidden="true">bis</span>
				<label class="unsichtbar" for="sp-bis-{uid}">Alter bis</label>
				<Stepper
					id="sp-bis-{uid}"
					bezeichnung="Alter bis"
					min={3}
					max={99}
					bind:wert={form.alterBis}
				/>
				<span aria-hidden="true">Jahre</span>
			</div>
		</fieldset>
		<fieldset class="reihe">
			<legend>Dauer</legend>
			<div class="reihe-felder">
				<label class="unsichtbar" for="sp-dauer-{uid}">Dauer in Minuten</label>
				<Stepper
					id="sp-dauer-{uid}"
					bezeichnung="Dauer in Minuten"
					min={1}
					max={600}
					schrittweite={5}
					bind:wert={form.dauer}
				/>
				<span aria-hidden="true">Min</span>
			</div>
		</fieldset>
		<Feld id="sp-gruppe-{uid}" label="Wie viele?" hilfe="z. B. „8–20 Kinder“">
			{#snippet children(a)}
				<input {...a} type="text" maxlength="30" bind:value={form.gruppe} autocomplete="off" />
			{/snippet}
		</Feld>
		<Schalter
			id="sp-abends-{uid}"
			label="Wird abends gespielt"
			beschreibung="Das Bild zeigt dann die Dämmerung."
			bind:an={form.abends}
		/>
	</Teil>
	<Teil {lauf} id="material">
		<Feld
			id="sp-material-{uid}"
			label="Was man braucht"
			hilfe="Eine Sache je Zeile. Kommt automatisch in Gruppenstunden, die das Spiel einbauen."
		>
			{#snippet children(a)}
				<textarea
					{...a}
					rows="5"
					maxlength="600"
					placeholder="z. B. Sessel für alle außer einem"
					bind:value={form.material}></textarea>
			{/snippet}
		</Feld>

		<IdeenBildWahl
			bind:wert={form.bild}
			idee={{
				id: spiel?.id ?? 'neu',
				ort: form.ort,
				abends: form.abends,
				titel: form.titel,
				kurz: form.kurz
			}}
			motive
		/>

		<div class="klassiker" role="group" aria-labelledby="sp-klassiker-{uid}">
			<span class="titel" id="sp-klassiker-{uid}"
				>Klassiker <span class="freiwillig">(freiwillig)</span></span
			>
			{#if form.klassiker.length}
				<ul class="chips">
					{#each form.klassiker as k (k.ort)}
						<li>
							<Icon name="star" groesse={14} />{klassikerText(k)}<button
								type="button"
								aria-label="{klassikerText(k)} entfernen"
								onclick={() => (form.klassiker = form.klassiker.filter((o) => o.ort !== k.ort))}
								><Icon name="x" groesse={14} /></button
							>
						</li>
					{/each}
				</ul>
			{/if}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="ort-neu"
				onkeydown={(e) => {
					// Enter mit Text fügt hinzu, statt den Dialog abzuschicken.
					if (e.key === 'Enter' && neuerOrt.trim() && !e.defaultPrevented) {
						e.preventDefault();
						ortHinzufuegen();
					}
				}}
			>
				<Auswahlfeld
					bind:wert={neuerOrt}
					vorschlaege={ortVorschlaege}
					aria-label="Klassiker welches Ortes? Wort vor „Klassiker“"
					placeholder="z. B. Kallhamer"
					maxlength={WORT_MAX}
					listeName="Bekannte Orte"
					onwahl={(w) => ortHinzufuegen(w)}
				/>
				<button
					type="button"
					class="hinzu"
					disabled={!ortAus(neuerOrt)}
					onclick={() => ortHinzufuegen()}><Icon name="plus" groesse={18} />Hinzufügen</button
				>
			</div>
			<p class="hilfe">Das Wort vor „Klassiker“, z. B. „Kallhamer“ für Kallham.</p>
		</div>
		<details class="weitere" bind:open={weitereOffen}>
			<summary>
				<Icon name="chevron-down" groesse={18} />
				Darauf achten und Varianten
				<span class="freiwillig">freiwillig</span>
			</summary>
			<div class="block">
				<Feld
					id="sp-achtung-{uid}"
					label="Darauf achten"
					hilfe="Sicherheit, Allergien, Absprachen; ein Hinweis je Zeile."
				>
					{#snippet children(a)}
						<textarea {...a} rows="3" maxlength="600" bind:value={form.achtung}></textarea>
					{/snippet}
				</Feld>
				<Feld
					id="sp-varianten-{uid}"
					label="Varianten"
					hilfe="Eine Abwandlung je Zeile, z. B. „Für Kleine: ohne Ausscheiden“."
				>
					{#snippet children(a)}
						<textarea {...a} rows="3" maxlength="800" bind:value={form.varianten}></textarea>
					{/snippet}
				</Feld>
			</div>
		</details>
	</Teil>
	<Teil {lauf} id="vorschau">
		<Vorschau
			{zeigen}
			bereit={!!vorschau}
			satz="So steht es in der Sammlung."
			zeilen={vorschau
				? [
						{ name: 'So geht’s', text: vorschau.ablauf },
						{ name: 'Material', text: vorschau.material.join(', ') },
						{ name: 'Darauf achten', text: vorschau.achtung },
						{ name: 'Varianten', text: vorschau.varianten }
					]
				: []}
		>
			{#snippet karte()}
				{#if vorschau}<ul><SpielKarte spiel={vorschau} /></ul>{/if}
			{/snippet}
		</Vorschau>
	</Teil>
</TeileDialog>

<style>
	.block {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	textarea {
		resize: vertical;
	}
	.reihe {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.reihe legend {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: 14px;
	}
	.reihe-felder {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		font-size: 14px;
		color: var(--text-leise);
	}
	.klassiker {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.klassiker .titel {
		font-size: 14px;
		font-weight: 700;
	}
	.freiwillig {
		font-weight: 400;
		font-size: 13px;
		color: var(--text-leise);
	}
	.ort-neu {
		display: flex;
		gap: var(--abstand-2);
		align-items: stretch;
	}
	.ort-neu > :global(:first-child) {
		flex: 1;
		min-width: 0;
	}
	.hinzu {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.hinzu:hover:not(:disabled) {
		background: var(--flaeche-zart);
	}
	.hinzu:disabled {
		border-color: var(--farbe-linie);
		color: var(--text-leise);
		cursor: default;
	}
	.hinzu:focus-visible,
	summary:focus-visible,
	.chips button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.hilfe {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.chips li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding-left: 12px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.chips button {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.chips button:hover {
		background: color-mix(in oklab, currentColor 14%, transparent);
	}

	/* Weitere Angaben */
	.weitere {
		border-top: 1px solid var(--farbe-linie);
		padding-top: var(--abstand-3);
	}
	summary {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		font-weight: 700;
		cursor: pointer;
		list-style: none;
		border-radius: var(--radius-mittel);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary :global(svg) {
		color: var(--akzent);
		transition: rotate 0.15s;
	}
	.weitere[open] summary :global(svg) {
		rotate: 180deg;
	}
	.weitere > .block {
		margin-top: var(--abstand-3);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: reduce) {
		summary :global(svg) {
			transition: none;
		}
	}
</style>
