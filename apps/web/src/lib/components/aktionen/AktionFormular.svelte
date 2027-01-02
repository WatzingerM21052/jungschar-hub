<script lang="ts">
	import {
		AKTION_GRENZEN as G,
		aktionAlsEingabe,
		aktionAlsVorlage,
		aktionAusEingabe,
		leereAktion,
		schlussVorschlaege,
		type AktionEingabe
	} from '#lib/aktionEingabe.ts';
	import { schlussText, uhrzeitText, zeitraumText } from '#lib/aktionDatum.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import BildAuswahl from '#lib/components/bild/BildAuswahl.svelte';
	import Teil from '#lib/components/formular/Teil.svelte';
	import TeileDialog from '#lib/components/formular/TeileDialog.svelte';
	import Vorschau from '#lib/components/formular/Vorschau.svelte';
	import { aktionPruefen, aktionSpeichern } from '#lib/demo/aktionPflege.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { ORT_VORSCHLAEGE, gueltigesDatum, hatFehler } from '#lib/eingaben.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { aktionsVorlagen } from '#lib/bilder.ts';
	import { SchrittLauf } from '#lib/schritte.svelte.ts';
	import AblaufFelder from './AblaufFelder.svelte';
	import AktionEintrag from './AktionEintrag.svelte';
	import { saisonVorlagen } from '#lib/aktionTeams.ts';
	import AktionVorlagen from './AktionVorlagen.svelte';

	/*
	 * Aktion anlegen oder bearbeiten, in fünf Teilen (30.12., Variante A). Beim
	 * Anlegen fragt der Dialog zuerst, womit man beginnt: Angefangenes, leer oder
	 * eine frühere Aktion. Zuletzt kommt die Vorschau mit der echten Karte.
	 */
	let {
		offen = $bindable(false),
		aktion,
		ongespeichert
	}: {
		offen?: boolean;
		/** Vorhanden: bearbeiten, sonst neu anlegen. */
		aktion?: AktionDetail;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	let form = $state<AktionEingabe>(leereAktion());
	/** Titel der früheren Aktion, aus der die Werte stammen. */
	let vorlage = $state('');
	let vorlageTage = 0;
	const heute = $derived(tagSchluessel(demoJetzt()));
	const zeitspanne = $derived({
		beginn: `${form.vonTag}T${form.vonZeit}`,
		ende: `${form.bisTag}T${form.bisZeit}`
	});
	const datumDa = $derived(gueltigesDatum(form.vonTag) && gueltigesDatum(form.bisTag));
	const vorschlaege = $derived(schlussVorschlaege(form.vonTag, heute));
	const mitbringZahl = $derived(form.mitbringen.split('\n').filter((m) => m.trim()).length);
	const punkteZahl = $derived(form.ablauf.filter((p) => p.was.trim()).length);

	const lauf = new SchrittLauf<AktionEingabe>({
		teile: () => [
			{
				id: 'was',
				titel: 'Worum es geht',
				felder: ['titel', 'kurz', 'beschreibung'],
				info: form.titel.trim()
			},
			{
				id: 'wann',
				titel: 'Wann und wo',
				felder: ['art', 'vonTag', 'vonZeit', 'bisTag', 'bisZeit', 'ort'],
				info: [datumDa ? zeitraumText(zeitspanne) : '', form.ort.trim()].filter(Boolean).join(' · ')
			},
			{
				id: 'wer',
				titel: 'Wer mitkann',
				felder: ['anmeldeschluss', 'plaetze', 'fuer', 'alterVon', 'alterBis', 'kosten'],
				info: [
					form.plaetze ? mehrzahl(form.plaetze, 'Platz', 'Plätze') : '',
					gueltigesDatum(form.anmeldeschluss) ? `bis ${schlussText(form)}` : ''
				]
					.filter(Boolean)
					.join(' · ')
			},
			{
				id: 'bild',
				titel: 'Bild und Ablauf',
				felder: ['motiv', 'mitbringen', 'ablauf'],
				freiwillig: true,
				info: [
					mitbringZahl ? `${mitbringZahl} zum Mitbringen` : '',
					punkteZahl ? `${punkteZahl} im Ablauf` : ''
				]
					.filter(Boolean)
					.join(' · ')
			},
			{ id: 'vorschau', titel: 'Vorschau' }
		],
		pruefe: () => aktionPruefen(form, aktion?.id),
		frei: () => !!aktion
	});
	const fehler = $derived(lauf.fehler);

	/** Die Aktion, wie sie danach dasteht; `null`, solange etwas fehlt. */
	const zeigen = $derived(offen && lauf.aktiv.id === 'vorschau');
	const vorschau = $derived<AktionDetail | null>(
		!zeigen || hatFehler(aktionPruefen(form, aktion?.id))
			? null
			: {
					...aktionAusEingabe(form),
					id: aktion?.id ?? 'vorschau',
					angemeldet: aktion?.angemeldet ?? 0,
					ausgeschrieben: aktion?.ausgeschrieben ?? ''
				}
	);
	const fruehere = $derived(
		aktion ? [] : [...alleAktionen()].sort((a, b) => b.beginn.localeCompare(a.beginn))
	);

	const saison = $derived(
		aktion ? [] : saisonVorlagen(heute).filter((v) => !fruehere.some((a) => a.titel === v.titel))
	);

	function vonFrueher(a: AktionDetail): AktionEingabe {
		const { eingabe, tage } = aktionAlsVorlage(a);
		vorlage = a.titel;
		vorlageTage = tage;
		return eingabe;
	}

	/** Das Ende folgt dem Beginn, solange es leer ist oder davor läge. */
	function beginnGewaehlt() {
		if (!gueltigesDatum(form.vonTag) || form.vonTag < '2000') return;
		if (!form.bisTag || form.bisTag < form.vonTag) form.bisTag = tagPlus(form.vonTag, vorlageTage);
	}
	function speichern() {
		const id = aktionSpeichern(form, aktion?.id);
		if (!id) {
			melden('Das war nicht möglich.');
			return false;
		}
		melden(
			aktion
				? 'Aktion gespeichert.'
				: `„${form.titel.trim()}“ steht jetzt bei den Aktionen und im Kalender.`
		);
		ongespeichert?.(id);
		return true;
	}
</script>

{#snippet vorlagenWahl(beginnen: (werte: AktionEingabe) => void)}
	<AktionVorlagen
		{fruehere}
		{saison}
		onwahl={(a) => beginnen(vonFrueher(a))}
		onsaison={(v) => beginnen(structuredClone(v.werte))}
	/>
{/snippet}

{#snippet zeitpunkt(
	name: string,
	tag: 'vonTag' | 'bisTag',
	zeit: 'vonZeit' | 'bisZeit',
	nachTag?: () => void
)}
	<div class="zeitpunkt">
		<Feld id="ak-{tag}-{uid}" label={name} pflicht fehler={fehler[tag]}>
			{#snippet children(a)}
				<input
					{...a}
					type="date"
					min={tag === 'bisTag' ? form.vonTag : undefined}
					bind:value={form[tag]}
					onchange={nachTag}
				/>
			{/snippet}
		</Feld>
		<Feld id="ak-{zeit}-{uid}" label="Uhrzeit" pflicht fehler={fehler[zeit]}>
			{#snippet children(a)}
				<input {...a} type="time" bind:value={form[zeit]} />
			{/snippet}
		</Feld>
	</div>
{/snippet}

<TeileDialog
	bind:offen
	bind:form
	{lauf}
	formular="aktion"
	anfang={() => {
		vorlage = '';
		vorlageTage = 0;
		return aktion ? aktionAlsEingabe(aktion) : leereAktion();
	}}
	leer={leereAktion}
	name={(f) => f.titel}
	merken={!aktion}
	icon="aktionen"
	titel={aktion ? 'Aktion bearbeiten' : 'Neue Aktion'}
	bestaetigenText={aktion ? 'Speichern' : 'Anlegen'}
	onspeichern={speichern}
	vorlagen={fruehere.length || saison.length ? vorlagenWahl : undefined}
>
	<Teil {lauf} id="was">
		{#if vorlage}
			<p class="hinweis">
				Übernommen von „{vorlage}“. Die Termine wählst du neu, und schau auch Name und Ablauf durch.
			</p>
		{/if}
		<Feld id="ak-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.titel}
					autocomplete="off"
					placeholder="z. B. Badetag am See"
					bind:value={form.titel}
				/>
			{/snippet}
		</Feld>
		<Feld
			id="ak-kurz-{uid}"
			label="In einem Satz"
			hilfe="Steht auf der Karte · {form.kurz.length} / {G.kurz}"
			zaehler={{ laenge: form.kurz.length, max: G.kurz }}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.kurz}
					autocomplete="off"
					placeholder="z. B. Schwimmen, Spiele und Grillen"
					bind:value={form.kurz}
				/>
			{/snippet}
		</Feld>
		<Feld id="ak-beschreibung-{uid}" label="Beschreibung" pflicht fehler={fehler.beschreibung}>
			{#snippet children(a)}
				<textarea {...a} rows="6" maxlength={G.beschreibung} bind:value={form.beschreibung}
				></textarea>
			{/snippet}
		</Feld>
	</Teil>
	<Teil {lauf} id="wann">
		<KachelWahl
			bezeichnung="Art"
			bind:wert={form.art}
			optionen={[
				{ wert: 'aktion', text: 'Ausflug oder Fest', icon: 'tree-pine' },
				{ wert: 'lager', text: 'Lager', icon: 'aktionen' },
				{ wert: 'gruppen', text: 'In Gruppen unterwegs', icon: 'users' }
			]}
		/>
		{@render zeitpunkt('Beginn', 'vonTag', 'vonZeit', beginnGewaehlt)}
		{@render zeitpunkt('Ende', 'bisTag', 'bisZeit')}
		<Feld id="ak-ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
			{#snippet children(a)}
				<Auswahlfeld
					{...a}
					vorschlaege={ORT_VORSCHLAEGE}
					listeName="Orte"
					maxlength={G.ort}
					bind:wert={form.ort}
				/>
			{/snippet}
		</Feld>
	</Teil>
	<Teil {lauf} id="wer">
		<Feld
			id="ak-schluss-{uid}"
			label="Anmeldung möglich bis"
			pflicht
			fehler={fehler.anmeldeschluss}
		>
			{#snippet children(a)}
				<input {...a} type="date" max={form.vonTag} bind:value={form.anmeldeschluss} />
			{/snippet}
		</Feld>
		{#if vorschlaege.length}
			<div class="vorschlaege" role="group" aria-label="Anmeldeschluss vorschlagen">
				{#each vorschlaege as v (v.tag)}
					<button
						type="button"
						aria-pressed={form.anmeldeschluss === v.tag}
						onclick={() => (form.anmeldeschluss = v.tag)}>{v.text}</button
					>
				{/each}
			</div>
		{/if}
		<Feld id="ak-plaetze-{uid}" label="Plätze" pflicht fehler={fehler.plaetze}>
			{#snippet children(a)}
				<Stepper {...a} bezeichnung="Plätze" min={1} max={G.plaetze} bind:wert={form.plaetze} />
			{/snippet}
		</Feld>
		<Feld id="ak-fuer-{uid}" label="Für wen">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.fuer}
					autocomplete="off"
					placeholder="z. B. Kinder ab 8 Jahren"
					bind:value={form.fuer}
				/>
			{/snippet}
		</Feld>
		{#if form.art === 'lager'}
			<fieldset class="reihe">
				<legend>Alter der Kinder</legend>
				<div class="reihe-felder">
					<label class="unsichtbar" for="ak-von-{uid}">Alter von</label>
					<Stepper
						id="ak-von-{uid}"
						bezeichnung="Alter von"
						min={3}
						max={99}
						bind:wert={form.alterVon}
					/>
					<span aria-hidden="true">bis</span>
					<label class="unsichtbar" for="ak-bis-{uid}">Alter bis</label>
					<Stepper
						id="ak-bis-{uid}"
						bezeichnung="Alter bis"
						min={3}
						max={99}
						bind:wert={form.alterBis}
					/>
					<span aria-hidden="true">Jahre</span>
				</div>
			</fieldset>
		{/if}
		<Feld id="ak-kosten-{uid}" label="Kosten">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.kosten}
					autocomplete="off"
					placeholder="z. B. 12 € für Eintritt und Bus"
					bind:value={form.kosten}
				/>
			{/snippet}
		</Feld>
	</Teil>
	<Teil {lauf} id="bild">
		<div class="block">
			<h4>Titelbild</h4>
			<BildAuswahl bind:wert={form.motiv} vorlagen={aktionsVorlagen()} bezeichnung="Titelbild" />
		</div>
		<Feld id="ak-mitbringen-{uid}" label="Was die Kinder brauchen" hilfe="Eine Sache je Zeile.">
			{#snippet children(a)}
				<textarea
					{...a}
					rows="4"
					maxlength={G.mitbringen}
					placeholder="z. B. Badesachen"
					bind:value={form.mitbringen}></textarea>
			{/snippet}
		</Feld>
		<div class="block">
			<h4>Ablauf <span class="freiwillig">(freiwillig)</span></h4>
			<AblaufFelder bind:punkte={form.ablauf} />
		</div>
	</Teil>
	<Teil {lauf} id="vorschau">
		<Vorschau
			{zeigen}
			bereit={!!vorschau}
			satz="So sehen es die Familien."
			zeilen={vorschau
				? [
						{ name: 'Wann', text: [zeitraumText(vorschau), uhrzeitText(vorschau)] },
						{ name: 'Beschreibung', text: vorschau.beschreibung },
						{ name: 'Kosten', text: vorschau.kosten },
						{ name: 'Mitbringen', text: vorschau.mitbringen.join(', ') },
						{
							name: 'Ablauf',
							text: vorschau.ablauf.map((p) => [p.wann, p.was].filter(Boolean).join(' '))
						}
					]
				: []}
		>
			{#snippet karte()}
				{#if vorschau}<AktionEintrag aktion={vorschau} {heute} />{/if}
			{/snippet}
		</Vorschau>
	</Teil>
</TeileDialog>

<style>
	.hinweis {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	h4 {
		margin: 0;
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.vorschlaege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.vorschlaege button {
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.vorschlaege button:hover {
		border-color: var(--akzent);
	}
	.vorschlaege button[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.freiwillig {
		font-weight: 400;
		color: var(--text-leise);
	}
	textarea {
		resize: vertical;
	}
	.zeitpunkt {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 7.5rem);
		gap: var(--abstand-2);
		align-items: start;
	}
	.reihe {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.reihe legend {
		margin-bottom: var(--abstand-1);
		padding: 0;
		font-size: 14px;
		font-weight: 700;
	}
	.reihe-felder {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		color: var(--text-leise);
		font-size: 14px;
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
