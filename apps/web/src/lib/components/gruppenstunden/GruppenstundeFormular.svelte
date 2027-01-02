<script lang="ts">
	import { tick } from 'svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import IdeenBildWahl, { type IdeenBildWert } from '#lib/components/IdeenBildWahl.svelte';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import { ideenszene } from '#lib/ideenszene.ts';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import Teil from '#lib/components/formular/Teil.svelte';
	import TeileDialog from '#lib/components/formular/TeileDialog.svelte';
	import Vorschau from '#lib/components/formular/Vorschau.svelte';
	import { hatFehler, type Fehler } from '#lib/eingaben.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { neuerSchluessel } from '#lib/schluessel.ts';
	import { SchrittLauf } from '#lib/schritte.svelte.ts';
	import GruppenstundeKarte from './GruppenstundeKarte.svelte';
	import PhaseBearbeiten, { type FormPhase } from './PhaseBearbeiten.svelte';
	import {
		ANLAESSE,
		ART_TEXT,
		ORT_TEXT,
		ZEITRAUM_TEXT,
		achtungListe,
		anlassText,
		gehtDaheim,
		materialListe,
		type Anlass,
		type Gruppenstunde,
		type GruppenstundeArt,
		type Ort
	} from '#lib/demo/gruppenstunden.ts';
	import {
		demo,
		gruppenstundeSpeichern,
		type GruppenstundeDaten
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Gruppenstunde, Spielestunde oder Bastelidee anlegen und bearbeiten
	 * (neu gebaut 13.12. nach User-Rückmeldung „professioneller, vor allem
	 * der Bearbeitungsdialog“).
	 *
	 * Seit 30.12. in Teilen: worum es geht, Eckdaten, der Ablauf mit Zeitleiste
	 * und Phasen-Karten (Spiele hinzufügen und entfernen in der Phase), dann das
	 * Material, eigene Zeilen und was die verknüpften Spiele automatisch
	 * mitbringen (Hinweise und Varianten zugeklappt), zuletzt die Vorschau.
	 */
	let {
		offen = $bindable(false),
		gruppenstunde,
		basteln = false,
		ongespeichert
	}: {
		offen?: boolean;
		/** Neue Idee aus dem Reiter „Basteln“. */
		basteln?: boolean;
		gruppenstunde?: Gruppenstunde;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	const KURZ_MAX = 70;
	type Form = {
		titel: string;
		kurz: string;
		ziel: string;
		art: GruppenstundeArt;
		anlass: Anlass;
		ort: Ort;
		abends: boolean;
		daheim: boolean;
		bild: IdeenBildWert;
		alterVon: number | null;
		alterBis: number | null;
		material: string;
		achtung: string;
		varianten: string;
		phasen: FormPhase[];
	};

	const phase = (
		titel = '',
		minuten = 15,
		text = '',
		spiele: string[] = [],
		ritual?: string
	): FormPhase => ({
		schluessel: neuerSchluessel(),
		titel,
		minuten,
		text,
		spiele,
		ritual
	});
	const leer = (): Form => ({
		titel: '',
		kurz: '',
		ziel: '',
		art: basteln ? 'basteln' : 'gruppenstunde',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		abends: false,
		daheim: false,
		bild: '',
		alterVon: 6,
		alterBis: 12,
		material: '',
		achtung: '',
		varianten: '',
		phasen: basteln
			? [phase('Vorbereiten', 10), phase('Basteln', 30), phase('Fertig machen', 10)]
			: [phase('Ankommen', 10), phase('Hauptteil', 40), phase('Abschluss', 10)]
	});
	let form = $state<Form>(leer());
	let weitereOffen = $state(false);

	const ausStunde = (g: Gruppenstunde): Form => ({
		titel: g.titel,
		kurz: g.kurz,
		ziel: g.ziel,
		art: g.art,
		anlass: g.anlass,
		ort: g.ort,
		abends: !!g.abends,
		daheim: gehtDaheim(g),
		bild: g.bild ?? '',
		alterVon: g.alterVon,
		alterBis: g.alterBis,
		material: g.material.join('\n'),
		achtung: (g.achtung ?? []).join('\n'),
		varianten: (g.varianten ?? []).join('\n'),
		phasen: g.phasen.map((p) => phase(p.titel, p.minuten, p.text, [...(p.spiele ?? [])], p.ritual))
	});

	const zahl = (n: number | null, sonst: number) =>
		typeof n === 'number' && Number.isFinite(n) ? n : sonst;
	const stunde = $derived({
		alterVon: zahl(form.alterVon, 6),
		alterBis: zahl(form.alterBis, 12),
		ort: form.ort,
		abends: form.abends
	});
	const summe = $derived(form.phasen.reduce((s, p) => s + (Number(p.minuten) || 0), 0));
	const ausSpielen = $derived(
		materialListe({ material: [], phasen: form.phasen }, demo.spiele).filter((p) => p.spiele.length)
	);
	const achtungAusSpielen = $derived(
		achtungListe({ achtung: [], phasen: form.phasen }, demo.spiele)
	);
	const anlassOptionen = ANLAESSE.map((a) => ({
		wert: a.id,
		text: a.text,
		gruppe: ZEITRAUM_TEXT[a.zeitraum]
	}));

	let liste = $state<HTMLOListElement>();
	async function bewegen(i: number, richtung: -1 | 1) {
		const ziel = i + richtung;
		if (ziel < 0 || ziel >= form.phasen.length) return;
		const [p] = form.phasen.splice(i, 1);
		form.phasen.splice(ziel, 0, p);
		await tick();
		// Fokus wandert mit der Phase; am Rand auf den anderen Pfeil.
		const karte = liste?.children[ziel];
		const knopf =
			karte?.querySelector<HTMLButtonElement>(
				`[data-bewegen="${richtung < 0 ? 'hoch' : 'runter'}"]:not(:disabled)`
			) ?? karte?.querySelector<HTMLButtonElement>('[data-bewegen]:not(:disabled)');
		knopf?.focus();
	}
	async function entfernen(i: number) {
		form.phasen.splice(i, 1);
		await tick();
		const karte = liste?.children[Math.min(i, form.phasen.length - 1)];
		karte?.querySelector<HTMLInputElement>('input')?.focus();
	}
	async function hinzufuegen() {
		form.phasen.push(phase());
		await tick();
		liste?.lastElementChild?.querySelector<HTMLInputElement>('input')?.focus();
	}

	const pruefe = (): Fehler<Form> => ({
		titel: form.titel.trim() ? undefined : 'Wie heißt die Idee?',
		phasen: form.phasen.some((p) => p.titel.trim() || p.text.trim() || p.spiele.length)
			? undefined
			: 'Beschreib mindestens eine Phase.'
	});
	const zeilen = (t: string) =>
		t
			.split('\n')
			.map((z) => z.trim())
			.filter(Boolean);
	const daten = (): GruppenstundeDaten => ({
		titel: form.titel,
		kurz: form.kurz,
		ziel: form.ziel,
		art: form.art,
		anlass: form.anlass,
		ort: form.ort,
		abends: form.abends,
		...(form.art === 'basteln' ? { daheim: form.daheim } : {}),
		...(istEigenesBild(form.bild) ? { bild: form.bild } : {}),
		alterVon: stunde.alterVon,
		alterBis: stunde.alterBis,
		material: zeilen(form.material),
		achtung: zeilen(form.achtung),
		varianten: zeilen(form.varianten),
		phasen: form.phasen
			.filter((p) => p.titel.trim() || p.text.trim() || p.spiele.length)
			.map((p) => ({
				titel: p.titel,
				minuten: Number(p.minuten) || 0,
				text: p.text,
				spiele: [...p.spiele],
				...(p.ritual ? { ritual: p.ritual } : {})
			})),
		dauer: summe
	});

	const materialZahl = $derived(zeilen(form.material).length + ausSpielen.length);
	const lauf = new SchrittLauf<Form>({
		teile: () => [
			{
				id: 'was',
				titel: 'Worum es geht',
				felder: ['titel', 'kurz', 'ziel'],
				info: form.titel.trim()
			},
			{
				id: 'eck',
				titel: 'Eckdaten',
				felder: ['art', 'anlass', 'ort', 'alterVon', 'alterBis', 'abends', 'daheim', 'bild'],
				info: `${ART_TEXT[form.art]} · ${anlassText(form.anlass)} · ${stunde.alterVon}–${stunde.alterBis} J.`
			},
			{
				id: 'ablauf',
				titel: 'Ablauf',
				felder: ['phasen'],
				info: `${mehrzahl(form.phasen.length, 'Phase', 'Phasen')} · ${summe} Min`
			},
			{
				id: 'material',
				titel: 'Material und Hinweise',
				felder: ['material', 'achtung', 'varianten'],
				freiwillig: true,
				info: materialZahl ? mehrzahl(materialZahl, 'Sache', 'Sachen') : ''
			},
			{ id: 'vorschau', titel: 'Vorschau' }
		],
		pruefe,
		frei: () => !!gruppenstunde
	});
	const fehler = $derived(lauf.fehler);
	const zeigen = $derived(offen && lauf.aktiv.id === 'vorschau');
	const vorschau = $derived<Gruppenstunde | null>(
		!zeigen || hatFehler(pruefe()) ? null : { ...daten(), id: gruppenstunde?.id ?? 'neu' }
	);

	function speichern() {
		const id = gruppenstundeSpeichern(daten(), gruppenstunde?.id);
		if (!id) return false;
		melden(gruppenstunde ? 'Gespeichert.' : `„${form.titel.trim()}“ steht jetzt in der Sammlung.`);
		ongespeichert?.(id);
		return true;
	}
</script>

<TeileDialog
	bind:offen
	bind:form
	{lauf}
	formular={basteln ? 'basteln' : 'gruppenstunde'}
	anfang={() => (gruppenstunde ? ausStunde(gruppenstunde) : leer())}
	{leer}
	name={(f) => f.titel}
	merken={!gruppenstunde}
	icon="notebook-pen"
	titel={gruppenstunde ? 'Idee bearbeiten' : 'Neue Idee'}
	bestaetigenText={gruppenstunde ? 'Speichern' : 'Anlegen'}
	onanfang={(f) => (weitereOffen = !!(f.achtung || f.varianten))}
	onspeichern={speichern}
>
	<Teil {lauf} id="was">
		<Feld id="gs-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength="40"
					autocomplete="off"
					placeholder="z. B. Rund um die Krippe"
					bind:value={form.titel}
				/>
			{/snippet}
		</Feld>
		<Feld
			id="gs-kurz-{uid}"
			label="In einem Satz"
			hilfe="Steht auf der Karte · {form.kurz.length} / {KURZ_MAX}"
			zaehler={{ laenge: form.kurz.length, max: KURZ_MAX }}
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={KURZ_MAX} autocomplete="off" bind:value={form.kurz} />
			{/snippet}
		</Feld>
		<Feld id="gs-ziel-{uid}" label="Ziel der Stunde" hilfe="Ein bis zwei Sätze für die Leitung.">
			{#snippet children(a)}
				<textarea {...a} rows="3" maxlength="300" bind:value={form.ziel}></textarea>
			{/snippet}
		</Feld>
	</Teil>
	<Teil {lauf} id="eck">
		<KachelWahl
			bezeichnung="Art"
			bind:wert={form.art}
			optionen={[
				{ wert: 'gruppenstunde', text: ART_TEXT.gruppenstunde, icon: 'notebook-pen' },
				{ wert: 'spielestunde', text: ART_TEXT.spielestunde, icon: 'spiele' },
				{ wert: 'basteln', text: ART_TEXT.basteln, icon: 'palette' }
			]}
		/>
		<Feld id="gs-anlass-{uid}" label="Wann im Jahr">
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					icon="calendar-days"
					wert={form.anlass}
					optionen={anlassOptionen}
					onwahl={(w) => (form.anlass = w as Anlass)}
				/>
			{/snippet}
		</Feld>
		<KachelWahl
			bezeichnung="Wo"
			bind:wert={form.ort}
			optionen={[
				{ wert: 'drinnen', text: ORT_TEXT.drinnen, icon: 'start' },
				{ wert: 'draussen', text: ORT_TEXT.draussen, icon: 'tree-pine' },
				{ wert: 'beides', text: 'Beides', icon: 'arrow-left-right' }
			]}
		/>
		<fieldset class="alter">
			<legend>Alter</legend>
			<div class="alter-reihe">
				<label class="unsichtbar" for="gs-von-{uid}">Alter von</label>
				<Stepper
					id="gs-von-{uid}"
					bezeichnung="Alter von"
					min={3}
					max={99}
					bind:wert={form.alterVon}
				/>
				<span aria-hidden="true">bis</span>
				<label class="unsichtbar" for="gs-bis-{uid}">Alter bis</label>
				<Stepper
					id="gs-bis-{uid}"
					bezeichnung="Alter bis"
					min={3}
					max={99}
					bind:wert={form.alterBis}
				/>
				<span aria-hidden="true">Jahre</span>
			</div>
		</fieldset>
		{#if form.art === 'basteln'}
			<Schalter id="gs-daheim-{uid}" label="Geht auch daheim" bind:an={form.daheim} />
		{/if}
		<Schalter
			id="gs-abends-{uid}"
			label="Braucht Dunkelheit"
			beschreibung="Für Lagerabende und Nachtspiele."
			bind:an={form.abends}
		/>
		<IdeenBildWahl
			bind:wert={form.bild}
			idee={{ id: gruppenstunde?.id ?? 'neu', ort: form.ort, abends: form.abends }}
			szene={ideenszene({
				id: gruppenstunde?.id ?? 'neu',
				art: form.art,
				anlass: form.anlass,
				titel: form.titel,
				kurz: form.kurz
			})}
		/>
	</Teil>
	<Teil {lauf} id="ablauf">
		<span class="summe"><Icon name="clock" groesse={16} /> {summe} Min</span>
		{#if summe > 0}
			<div class="zeitleiste" aria-hidden="true">
				{#each form.phasen as p, i (p.schluessel)}
					{#if (Number(p.minuten) || 0) > 0}
						<span
							class="abschnitt"
							style:flex-grow={Number(p.minuten)}
							title="{p.titel || `Phase ${i + 1}`} · {p.minuten} Min"><span>{i + 1}</span></span
						>
					{/if}
				{/each}
			</div>
		{/if}
		{#if fehler.phasen}<p class="fehler" role="alert">{fehler.phasen}</p>{/if}
		<ol class="phasen" bind:this={liste}>
			{#each form.phasen as p, i (p.schluessel)}
				<PhaseBearbeiten
					bind:phase={form.phasen[i]}
					nummer={i + 1}
					anzahl={form.phasen.length}
					{stunde}
					spiele={demo.spiele}
					onbewegen={(r) => bewegen(i, r)}
					onentfernen={() => entfernen(i)}
					stelle={i === 0 ? 'einstieg' : i === form.phasen.length - 1 ? 'abschluss' : 'mitte'}
				/>
			{/each}
		</ol>
		<button type="button" class="hinzu" onclick={hinzufuegen}>
			<Icon name="plus" groesse={18} /> Phase hinzufügen
		</button>
	</Teil>
	<Teil {lauf} id="material">
		<Feld
			id="gs-material-{uid}"
			label="Zusätzlich für diese Stunde"
			hilfe="Eine Sache je Zeile. Was die Spiele brauchen, kommt automatisch dazu."
		>
			{#snippet children(a)}
				<textarea
					{...a}
					rows="5"
					maxlength="800"
					placeholder="z. B. Kerze (eine Sache je Zeile)"
					bind:value={form.material}></textarea>
			{/snippet}
		</Feld>
		<div class="aus-spielen">
			<span class="aus-titel" id="gs-aus-{uid}"
				><Icon name="spiele" groesse={16} /> Aus den Spielen</span
			>
			{#if ausSpielen.length}
				<ul aria-labelledby="gs-aus-{uid}">
					{#each ausSpielen as m (m.text)}
						<li>
							<Icon name="check" groesse={16} />
							<span>{m.text}<small>{m.spiele.join(', ')}</small></span>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="leer">
					Noch kein Spiel verknüpft. Füge im Ablauf ein Spiel hinzu, dann steht sein Material hier.
				</p>
			{/if}
		</div>
		<details class="weitere" bind:open={weitereOffen}>
			<summary>
				<Icon name="chevron-down" groesse={18} />
				Darauf achten und Varianten
				<span class="freiwillig">freiwillig</span>
			</summary>
			<div class="spalte">
				<div class="spalte">
					<Feld
						id="gs-achtung-{uid}"
						label="Darauf achten"
						hilfe="Sicherheit, Allergien, Absprachen; ein Hinweis je Zeile."
					>
						{#snippet children(a)}
							<textarea {...a} rows="3" maxlength="600" bind:value={form.achtung}></textarea>
						{/snippet}
					</Feld>
					{#if achtungAusSpielen.length}
						<div class="aus-spielen">
							<span class="aus-titel" id="gs-ach-{uid}"
								><Icon name="spiele" groesse={16} /> Aus den Spielen</span
							>
							<ul aria-labelledby="gs-ach-{uid}">
								{#each achtungAusSpielen as m (m.text)}
									<li>
										<Icon name="triangle-alert" groesse={16} />
										<span>{m.text}<small>{m.spiele.join(', ')}</small></span>
									</li>
								{/each}
							</ul>
						</div>
					{/if}
				</div>
				<Feld id="gs-varianten-{uid}" label="Varianten" hilfe="Eine Abwandlung je Zeile.">
					{#snippet children(a)}
						<textarea {...a} rows="3" maxlength="600" bind:value={form.varianten}></textarea>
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
						{ name: 'Ziel', text: vorschau.ziel },
						{
							name: 'Ablauf',
							text: vorschau.phasen.map((p, i) => {
								const spiele = demo.spiele
									.filter((s) => p.spiele?.includes(s.id))
									.map((s) => s.titel);
								const titel = p.titel.trim() || `Phase ${i + 1}`;
								return `${titel}, ${p.minuten} Min${spiele.length ? ` (${spiele.join(', ')})` : ''}`;
							})
						},
						{
							name: 'Material',
							text: materialListe(vorschau, demo.spiele)
								.map((m) => m.text)
								.join(', ')
						},
						{
							name: 'Darauf achten',
							text: achtungListe(vorschau, demo.spiele).map((a) => a.text)
						},
						{ name: 'Varianten', text: vorschau.varianten }
					]
				: []}
		>
			{#snippet karte()}
				{#if vorschau}<ul><GruppenstundeKarte gruppenstunde={vorschau} /></ul>{/if}
			{/snippet}
		</Vorschau>
	</Teil>
</TeileDialog>

<style>
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	textarea {
		resize: vertical;
	}
	.alter {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.alter legend {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: 14px;
	}
	.alter-reihe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		font-size: 14px;
		color: var(--text-leise);
	}

	.summe {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		color: var(--akzent);
		font-weight: 700;
		font-size: 14px;
	}
	.zeitleiste {
		display: flex;
		gap: 3px;
		height: 22px;
	}
	.abschnitt {
		display: grid;
		place-items: center;
		min-width: 18px;
		border-radius: 6px;
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: 11px;
		font-weight: 700;
		overflow: hidden;
	}
	.abschnitt:nth-child(even) {
		background: color-mix(in srgb, var(--akzent) 65%, var(--flaeche));
	}
	.phasen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.hinzu {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.hinzu:hover {
		background: var(--flaeche-zart);
	}
	.hinzu:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}

	.aus-spielen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		min-width: 0;
	}
	.aus-titel {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		font-size: 14px;
		color: var(--akzent);
	}
	.aus-spielen ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.aus-spielen li {
		display: grid;
		grid-template-columns: 16px minmax(0, 1fr);
		gap: var(--abstand-2);
		align-items: start;
		font-size: 14px;
	}
	.aus-spielen li > :global(svg) {
		margin-top: 2px;
		color: var(--akzent);
	}
	.aus-spielen small {
		display: block;
		color: var(--text-leise);
		font-size: 12px;
	}
	.leer {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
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
	.freiwillig {
		font-weight: 400;
		font-size: 13px;
		color: var(--text-leise);
	}
	.weitere > .spalte {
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
