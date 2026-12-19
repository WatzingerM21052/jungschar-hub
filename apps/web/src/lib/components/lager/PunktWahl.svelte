<script lang="ts">
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { ORT_TEXT, type Ort } from '#lib/demo/gruppenstunden.ts';
	import {
		IDEE_ART_TEXT,
		punktInfo,
		type IdeeArt,
		type LagerHinweis,
		type LagerPunkt,
		type LagerRahmen,
		type Sammlung
	} from '#lib/demo/lagerplan.ts';
	import { TEMPO_TEXT, type Tempo } from '#lib/demo/spielTempo.ts';

	/*
	 * Einen Lagerpunkt wählen (Block E1): eine Idee aus der Ideenkiste (Suche
	 * über alle vier Arten, passende zuerst, höchstens 60 Treffer zeigt das
	 * Auswahlfeld) oder ein eigener Punkt mit Titel, Minuten, Ort, Tempo und
	 * Material. Hinweise aus der Prüfung stehen gleich darunter.
	 */
	let {
		punkt = $bindable(),
		name,
		sammlung,
		rahmen,
		dunkel,
		fenster,
		hinweise,
		nurDrinnen = false
	}: {
		punkt: LagerPunkt | undefined;
		/** „Programm“ oder „Plan B“, für Beschriftungen. */
		name: string;
		sammlung: Sammlung;
		rahmen: LagerRahmen;
		/** Geht der Block bis in die Dunkelheit (Nachtspiele passen)? */
		dunkel: boolean;
		/** Minuten bis zum nächsten Fixpunkt. */
		fenster: number;
		hinweise: LagerHinweis[];
		/** Plan B: draußen-Ideen ans Ende. */
		nurDrinnen?: boolean;
	} = $props();

	const uid = $props.id();
	const leererFreier = () => ({
		titel: '',
		text: '',
		minuten: Math.min(90, Math.max(15, fenster)),
		ort: (nurDrinnen ? 'drinnen' : 'beides') as Ort,
		tempo: 'mittel' as Tempo,
		material: [] as string[]
	});

	let modus = $state<'idee' | 'frei'>(punkt && 'frei' in punkt ? 'frei' : 'idee');
	let artFilter = $state<IdeeArt | 'alle'>('alle');
	let suche = $state('');
	// Eigener Punkt bleibt beim Hin- und Herschalten erhalten.
	let freiEntwurf = $state(punkt && 'frei' in punkt ? { ...punkt.frei } : leererFreier());
	let materialText = $state(freiEntwurf.material.join('\n'));

	function modusSetzen(m: 'idee' | 'frei') {
		modus = m;
		if (m === 'frei') freiUebernehmen();
		else if (punkt && 'frei' in punkt) punkt = undefined;
	}
	function freiUebernehmen() {
		freiEntwurf.material = materialText
			.split('\n')
			.map((z) => z.trim())
			.filter(Boolean);
		punkt = freiEntwurf.titel.trim() ? { frei: { ...freiEntwurf } } : undefined;
	}

	type Eintrag = { art: IdeeArt; id: string; titel: string; passt: boolean };
	const eintraege = $derived.by((): Eintrag[] => {
		const liste: Eintrag[] = [];
		const mit = (art: IdeeArt, id: string) => {
			const info = punktInfo({ idee: { art, id } }, sammlung);
			const alterOk =
				!info.alter ||
				(info.alter.von <= rahmen.alterVon + 1 && info.alter.bis >= rahmen.alterBis - 1);
			const passt =
				alterOk &&
				info.minuten <= fenster &&
				(!info.abends || dunkel) &&
				!(nurDrinnen && info.ort === 'draussen');
			liste.push({ art, id, titel: info.titel, passt });
		};
		if (artFilter === 'alle' || artFilter === 'spiel')
			for (const s of sammlung.spiele) mit('spiel', s.id);
		if (artFilter === 'alle' || artFilter === 'gruppenstunde')
			for (const g of sammlung.gruppenstunden) mit('gruppenstunde', g.id);
		if (artFilter === 'alle' || artFilter === 'spielgeschichte')
			for (const g of sammlung.spielgeschichten) mit('spielgeschichte', g.id);
		if (artFilter === 'alle' || artFilter === 'ritual')
			for (const r of sammlung.rituale) mit('ritual', r.id);
		return liste;
	});
	/* Der angezeigte Wert ist eindeutig: Titel und Art (gleiche Titel in zwei Arten). */
	const anzeige = (e: Pick<Eintrag, 'art' | 'titel'>) => `${e.titel} (${IDEE_ART_TEXT[e.art]})`;
	const vorschlaege = $derived.by(() => {
		const sortiert = (l: Eintrag[]) => [...l].sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
		return [
			...sortiert(eintraege.filter((e) => e.passt)).map((e) => ({
				wert: anzeige(e),
				gruppe: 'Passt in diesen Block'
			})),
			...sortiert(eintraege.filter((e) => !e.passt)).map((e) => ({
				wert: anzeige(e),
				gruppe: 'Passt nicht ganz'
			}))
		];
	});
	function ideeWaehlen(wert: string) {
		const e = eintraege.find((x) => anzeige(x) === wert);
		if (!e) return;
		punkt = { idee: { art: e.art, id: e.id } };
		suche = '';
	}

	const info = $derived(punkt ? punktInfo(punkt, sammlung) : null);
	const ART_ICON = {
		spiel: 'spiele',
		gruppenstunde: 'notebook-pen',
		spielgeschichte: 'book-open',
		ritual: 'flame',
		frei: 'pencil'
	} as const;
</script>

<div class="punkt-wahl">
	<KachelWahl
		bezeichnung="{name}: woher"
		bind:wert={() => modus, (w) => modusSetzen(w)}
		optionen={[
			{ wert: 'idee', text: 'Aus der Ideenkiste', icon: 'sparkles' },
			{ wert: 'frei', text: 'Eigener Punkt', icon: 'pencil' }
		] as const}
	/>

	{#if modus === 'idee'}
		{#if info && punkt && 'idee' in punkt}
			<div class={['gewaehlt', { warnt: info.fehlt }]}>
				<span class="symbol" aria-hidden="true"
					><Icon name={ART_ICON[info.art]} groesse={18} /></span
				>
				<span class="text">
					<b>{info.titel}</b>
					<span class="meta"
						>{[
							IDEE_ART_TEXT[punkt.idee.art],
							`${info.minuten} Min`,
							info.ort ? ORT_TEXT[info.ort] : '',
							info.alter ? `${info.alter.von}–${info.alter.bis} J.` : ''
						]
							.filter(Boolean)
							.join(' · ')}</span
					>
				</span>
				<button
					type="button"
					class="weg"
					aria-label="{info.titel} aus {name} nehmen"
					title="Entfernen"
					onclick={() => (punkt = undefined)}><Icon name="x" groesse={18} /></button
				>
			</div>
		{/if}
		<div class="suche">
			<Klappwahl
				icon="sliders-horizontal"
				aria-label="Art der Idee ({name})"
				wert={artFilter}
				an={artFilter !== 'alle'}
				optionen={[
					{ wert: 'alle', text: 'Alle Arten' },
					{ wert: 'spiel', text: 'Spiele' },
					{ wert: 'gruppenstunde', text: 'Gruppenstunden' },
					{ wert: 'spielgeschichte', text: 'Spielgeschichten' },
					{ wert: 'ritual', text: 'Rituale' }
				]}
				onwahl={(w) => (artFilter = w as IdeeArt | 'alle')}
			/>
			<div class="feld">
				<Auswahlfeld
					icon="search"
					aria-label="Idee suchen ({name})"
					listeName="Ideen aus der Ideenkiste"
					placeholder={info ? 'Andere Idee suchen …' : 'Idee suchen …'}
					{vorschlaege}
					bind:wert={suche}
					onwahl={ideeWaehlen}
				/>
			</div>
		</div>
	{:else}
		<Feld id="lp-titel-{uid}" label="Was" pflicht>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength="40"
					autocomplete="off"
					placeholder="z. B. Badetag am See"
					bind:value={freiEntwurf.titel}
					oninput={freiUebernehmen}
				/>
			{/snippet}
		</Feld>
		<Feld id="lp-text-{uid}" label="Kurz beschrieben" hilfe="Für den Tagesplan der Leitung.">
			{#snippet children(a)}
				<textarea
					{...a}
					rows="2"
					maxlength="200"
					bind:value={freiEntwurf.text}
					oninput={freiUebernehmen}></textarea>
			{/snippet}
		</Feld>
		<div class="zeile">
			<Feld id="lp-min-{uid}" label="Minuten" pflicht>
				{#snippet children(a)}
					<Stepper
						id={a.id}
						bezeichnung="Minuten"
						min={5}
						max={600}
						schrittweite={15}
						bind:wert={
							() => freiEntwurf.minuten,
							(v) => {
								freiEntwurf.minuten = v ?? 0;
								freiUebernehmen();
							}
						}
					/>
				{/snippet}
			</Feld>
		</div>
		<KachelWahl
			bezeichnung="Wo"
			bind:wert={
				() => freiEntwurf.ort,
				(v) => {
					freiEntwurf.ort = v;
					freiUebernehmen();
				}
			}
			optionen={[
				{ wert: 'drinnen', text: ORT_TEXT.drinnen, icon: 'start' },
				{ wert: 'draussen', text: ORT_TEXT.draussen, icon: 'tree-pine' },
				{ wert: 'beides', text: ORT_TEXT.beides, icon: 'arrow-left-right' }
			]}
		/>
		<KachelWahl
			bezeichnung="Tempo"
			bind:wert={
				() => freiEntwurf.tempo,
				(v) => {
					freiEntwurf.tempo = v;
					freiUebernehmen();
				}
			}
			optionen={[
				{ wert: 'bewegt', text: TEMPO_TEXT.bewegt, icon: 'zap' },
				{ wert: 'mittel', text: TEMPO_TEXT.mittel, icon: 'footprints' },
				{ wert: 'ruhig', text: TEMPO_TEXT.ruhig, icon: 'moon' }
			]}
		/>
		<Feld id="lp-mat-{uid}" label="Material" hilfe="Eine Zeile je Ding.">
			{#snippet children(a)}
				<textarea
					{...a}
					rows="3"
					maxlength="600"
					bind:value={materialText}
					oninput={freiUebernehmen}></textarea>
			{/snippet}
		</Feld>
	{/if}

	{#if hinweise.length}
		<ul class="hinweise" aria-label="Hinweise zu {name}">
			{#each hinweise as h, i (i)}
				<li><Icon name="triangle-alert" groesse={14} /> {h.text}</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.punkt-wahl {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.gewaehlt {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid color-mix(in srgb, var(--akzent) 45%, var(--farbe-linie));
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--akzent) 7%, var(--flaeche));
	}
	.gewaehlt.warnt {
		border-color: var(--hinweis-text);
	}
	.symbol {
		display: grid;
		place-items: center;
		color: var(--akzent);
	}
	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.meta {
		font-size: 13px;
		color: var(--text-leise);
	}
	.weg {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.weg:hover {
		color: var(--text);
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	.suche {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.suche .feld {
		flex: 1 1 220px;
		min-width: 0;
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	textarea {
		resize: vertical;
	}
	.hinweise {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 4px;
		font-size: 13px;
		color: var(--hinweis-text);
	}
	.hinweise li {
		display: flex;
		align-items: flex-start;
		gap: 6px;
	}
</style>
