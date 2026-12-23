<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tick, untrack } from 'svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import {
		darfGottesdienstAnlegen,
		glRechtFehlt,
		gottesdienstAnlegen,
		terminAnlegen
	} from '#lib/demo/zustand.svelte.ts';
	import {
		grenzen,
		hatFehler,
		ORT_VORSCHLAEGE,
		pruefeTermin,
		type Fehler,
		type TerminEingabe
	} from '#lib/eingaben.ts';
	import { formatTag } from '#lib/format.ts';
	import type { IconName } from '#lib/icons.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * „Neuer Termin“ direkt im Kalender (User 30.11.: Planen fällt weg, alles
	 * an einem Ort). Oben Vorlagen, die das Formular vorbefüllen; darunter die
	 * gewohnten Felder. Die Minis-Leitung bekommt zusätzlich „Gottesdienst“,
	 * vorbelegt nach der Wochenordnung der Pfarre (Sa 19:00 Vorabend,
	 * So 9:30 Pfarrgottesdienst, Do 19:00). Ein Gottesdienst steht als
	 * Minis-Termin im Kalender und damit auch im Minis-Plan.
	 */
	let {
		offen = $bindable(false),
		heute,
		datum = ''
	}: {
		offen?: boolean;
		heute: string;
		/** Vorgewählter Tag (z. B. der gewählte Tag im Monat), sonst leer. */
		datum?: string;
	} = $props();

	type VorlageId = 'gruppenstunde' | 'ausflug' | 'feier' | 'gottesdienst' | 'eigener';
	type Vorlage = { id: VorlageId; titel: string; text: string; icon: IconName };

	const gruppen = $derived(glRechtFehlt('planen') ? [] : sichtbareGruppen());
	const mitGottesdienst = $derived(darfGottesdienstAnlegen());
	const vorlagen = $derived<Vorlage[]>([
		...(gruppen.length
			? ([
					{
						id: 'gruppenstunde',
						titel: 'Gruppenstunde',
						text: 'Pfarrheim, 1½ Stunden',
						icon: 'gruppen'
					},
					{
						id: 'ausflug',
						titel: 'Ausflug',
						text: 'ganzer Tag, mit Treffpunkt',
						icon: 'tree-pine'
					},
					{ id: 'feier', titel: 'Feier oder Fest', text: 'Eltern eingeladen', icon: 'sparkles' }
				] satisfies Vorlage[])
			: []),
		...(mitGottesdienst
			? ([
					{
						id: 'gottesdienst',
						titel: 'Gottesdienst',
						text: 'Pfarrkirche, für den Minis-Plan',
						icon: 'church'
					}
				] satisfies Vorlage[])
			: []),
		{ id: 'eigener', titel: 'Eigener Termin', text: 'alles selbst eintragen', icon: 'pencil' }
	]);

	const uid = $props.id();
	const startDatum = untrack(() => (datum && datum >= heute ? datum : ''));
	let vorlage = $state<VorlageId>(untrack(() => vorlagen[0].id));
	let gruppeId = $state(untrack(() => gruppen[0]?.id ?? ''));
	let eingabe = $state<TerminEingabe>(
		befuellen(
			untrack(() => vorlage),
			startDatum
		)
	);
	let gesendet = $state(false);
	const fehler: Fehler<TerminEingabe> = $derived(gesendet ? pruefeTermin(eingabe, heute) : {});
	const istGottesdienst = $derived(vorlage === 'gottesdienst');

	/** Wochenordnung der Pfarre (Stand 30.11.2026, pfarre/4132/leben/gottesdienst). */
	function gottesdienstNach(tag: string): { titel: string; beginn: string } {
		const wochentag = tag ? new Date(tag + 'T12:00').getDay() : -1;
		if (wochentag === 6) return { titel: 'Vorabendgottesdienst', beginn: '19:00' };
		if (wochentag === 0) return { titel: 'Pfarrgottesdienst', beginn: '09:30' };
		return { titel: 'Gottesdienst', beginn: '19:00' };
	}

	function befuellen(id: VorlageId, tag: string): TerminEingabe {
		const leer = { titel: '', datum: tag, beginn: '', ende: '', ort: '', hinweis: '' };
		switch (id) {
			case 'gruppenstunde':
				return {
					...leer,
					titel: stundeTitel(untrack(() => gruppeId)),
					beginn: '16:00',
					ende: '17:30',
					ort: 'Pfarrheim'
				};
			case 'ausflug':
				return {
					...leer,
					titel: 'Ausflug',
					beginn: '09:00',
					ende: '17:00',
					ort: 'Kirchenplatz',
					hinweis: 'Treffpunkt Kirchenplatz. Jause und Regenjacke mitnehmen.'
				};
			case 'feier':
				return {
					...leer,
					titel: 'Feier',
					beginn: '15:00',
					ende: '17:00',
					ort: 'Pfarrsaal',
					hinweis: 'Eltern sind herzlich eingeladen.'
				};
			case 'gottesdienst':
				return { ...leer, ...gottesdienstNach(tag), ort: 'Pfarrkirche' };
			default:
				return leer;
		}
	}

	// „Gruppenstunde Füchse“ wie die übrigen Termine; folgt der gewählten Gruppe.
	function stundeTitel(id: string): string {
		const name = gruppen.find((g) => g.id === id)?.name;
		return name ? `Gruppenstunde ${name}` : 'Gruppenstunde';
	}
	function gruppeGewechselt() {
		if (vorlage === 'gruppenstunde' && eingabe.titel.startsWith('Gruppenstunde'))
			eingabe.titel = stundeTitel(gruppeId);
	}

	function waehlen(id: VorlageId) {
		vorlage = id;
		eingabe = befuellen(id, eingabe.datum);
		gesendet = false;
	}

	// Gottesdienst: ein anderer Wochentag schlägt Titel und Uhrzeit der Wochenordnung vor.
	let letzterTag = untrack(() => eingabe.datum);
	$effect(() => {
		const tag = eingabe.datum;
		if (tag === letzterTag) return;
		letzterTag = tag;
		if (untrack(() => vorlage) !== 'gottesdienst') return;
		const neu = gottesdienstNach(tag);
		untrack(() => {
			eingabe.titel = neu.titel;
			eingabe.beginn = neu.beginn;
		});
	});

	function pruefen(): boolean {
		gesendet = true;
		if (!hatFehler(pruefeTermin(eingabe, heute))) return true;
		tick().then(() =>
			document.querySelector<HTMLElement>(`#anlegen-${uid} [aria-invalid="true"]`)?.focus()
		);
		return false;
	}

	function speichern() {
		const titel = eingabe.titel.trim();
		const id = istGottesdienst ? gottesdienstAnlegen(eingabe) : terminAnlegen(eingabe, gruppeId);
		if (!id) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(
			istGottesdienst
				? `„${titel}“ am ${formatTag(`${eingabe.datum}T${eingabe.beginn}`)} steht im Kalender und im Minis-Plan.`
				: `„${titel}“ steht jetzt im Kalender. Die Familien sehen den Termin sofort.`
		);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="calendar-days"
	titel="Neuer Termin"
	bestaetigenText="Termin speichern"
	rueckmeldung="kalender"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="felder" id="anlegen-{uid}">
		<fieldset class="vorlagen">
			<legend>Was planst du?</legend>
			<div class="kacheln">
				{#each vorlagen as v (v.id)}
					<label class="kachel" class:gewaehlt={vorlage === v.id}>
						<input
							type="radio"
							name="vorlage-{uid}"
							value={v.id}
							checked={vorlage === v.id}
							onchange={() => waehlen(v.id)}
						/>
						<span class="symbol" aria-hidden="true"><Icon name={v.icon} groesse={24} /></span>
						<span class="text"><b>{v.titel}</b><span class="unter">{v.text}</span></span>
					</label>
				{/each}
			</div>
		</fieldset>

		{#if !istGottesdienst && gruppen.length > 1}
			<Feld id="a-gruppe-{uid}" label="Für welche Gruppe?" pflicht>
				{#snippet children(a)}
					<Klappwahl
						{...a}
						art="feld"
						wert={gruppeId}
						optionen={gruppen.map((g) => ({ wert: g.id, text: `Gruppe ${g.name}` }))}
						onwahl={(w) => {
							gruppeId = w;
							gruppeGewechselt();
						}}
					/>
				{/snippet}
			</Feld>
		{:else if !istGottesdienst && gruppen.length === 1}
			<p class="fuer">Für die Gruppe {gruppen[0].name}</p>
		{:else if istGottesdienst}
			<p class="fuer">Für die Minis: erscheint im Minis-Plan</p>
		{/if}

		<Feld id="a-titel-{uid}" label="Titel" pflicht fehler={fehler.titel}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={grenzen.titel}
					autocomplete="off"
					bind:value={eingabe.titel}
				/>
			{/snippet}
		</Feld>
		<div class="reihe">
			<Feld id="a-datum-{uid}" label="Datum" pflicht fehler={fehler.datum}>
				{#snippet children(a)}
					<input {...a} type="date" min={heute} bind:value={eingabe.datum} />
				{/snippet}
			</Feld>
			<Feld id="a-beginn-{uid}" label="Beginn" pflicht fehler={fehler.beginn}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={eingabe.beginn} />
				{/snippet}
			</Feld>
			<Feld id="a-ende-{uid}" label="Ende" fehler={fehler.ende}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={eingabe.ende} />
				{/snippet}
			</Feld>
		</div>
		<Feld id="a-ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
			{#snippet children(a)}
				<Auswahlfeld
					{...a}
					vorschlaege={ORT_VORSCHLAEGE}
					listeName="Orte"
					maxlength={grenzen.ort}
					bind:wert={eingabe.ort}
				/>
			{/snippet}
		</Feld>
		<Feld
			id="a-hinweis-{uid}"
			label="Hinweis für die Familien"
			fehler={fehler.hinweis}
			hilfe="{eingabe.hinweis.length} von {grenzen.hinweis} Zeichen"
			zaehler={{ laenge: eingabe.hinweis.length, max: grenzen.hinweis }}
		>
			{#snippet children(a)}
				<textarea {...a} rows="2" maxlength={grenzen.hinweis} bind:value={eingabe.hinweis}
				></textarea>
			{/snippet}
		</Feld>
		{#if gesendet && hatFehler(fehler)}
			<p class="fehler-zusammen" role="alert">Bitte prüfe die markierten Felder.</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.vorlagen {
		border: none;
		margin: 0;
		padding: 0;
		min-width: 0;
	}
	.vorlagen legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
	}
	.kacheln {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--abstand-2);
	}
	.kachel {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		cursor: pointer;
	}
	.kachel:hover {
		border-color: var(--akzent);
	}
	.kachel.gewaehlt {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
	}
	.kachel:has(input:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.kachel input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.symbol {
		flex-shrink: 0;
		width: 38px;
		height: 38px;
		border-radius: 12px;
		display: grid;
		place-items: center;
		background: var(--farbe-petrol-100);
		color: var(--akzent-dunkel);
	}
	.gewaehlt .symbol {
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.text {
		display: flex;
		flex-direction: column;
		line-height: 1.25;
		min-width: 0;
	}
	.unter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fuer {
		margin: 0;
		font-weight: 700;
	}
	.reihe {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: var(--abstand-3);
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
