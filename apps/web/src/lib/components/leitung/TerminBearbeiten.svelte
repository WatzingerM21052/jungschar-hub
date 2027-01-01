<script lang="ts">
	import { familienErfahren } from '#lib/demo/termineJetzt.svelte.ts';
	import { tick, untrack } from 'svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { terminAendern } from '#lib/demo/zustand.svelte.ts';
	import {
		familienBetroffen,
		grenzen,
		hatFehler,
		ORT_VORSCHLAEGE,
		pruefeTermin,
		terminAlsEingabe,
		type Fehler,
		type TerminEingabe
	} from '#lib/eingaben.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * „Bearbeiten…“ eines Termins (Rework P12b, E-P12b-3): dieselben Felder und
	 * Prüfungen wie „Neuer Termin“, vorbefüllt, die Gruppe nur als Text.
	 * Speichern ohne weitere Rückfrage. `vergangenErlaubt`: Die Verwaltung
	 * korrigiert einen vergangenen Termin (E-P12b-5). Den Fokus nach dem
	 * Schließen setzt der Aufrufer zurück auf das „⋯“ der Zeile.
	 */
	let {
		offen = $bindable(false),
		termin,
		heute,
		vergangenErlaubt = false
	}: {
		offen?: boolean;
		termin: KalenderTermin;
		heute: string;
		vergangenErlaubt?: boolean;
	} = $props();

	const uid = $props.id();
	// Beim Öffnen einmal vorbefüllen; der Dialog wird je Termin neu angelegt.
	const vorher = untrack(() => terminAlsEingabe(termin));
	let eingabe = $state<TerminEingabe>({ ...vorher });
	let gesendet = $state(false);
	const fehler: Fehler<TerminEingabe> = $derived(
		gesendet ? pruefeTermin(eingabe, heute, vergangenErlaubt) : {}
	);

	function pruefen(): boolean {
		gesendet = true;
		if (!hatFehler(pruefeTermin(eingabe, heute, vergangenErlaubt))) return true;
		// Fokus auf das erste fehlerhafte Feld, sobald die Fehler angezeigt sind.
		tick().then(() =>
			document.querySelector<HTMLElement>(`#bearbeiten-${uid} [aria-invalid="true"]`)?.focus()
		);
		return false;
	}

	function speichern() {
		const familien = familienBetroffen(vorher, eingabe);
		if (!terminAendern(termin.id, eingabe, heute)) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(`„${eingabe.titel.trim()}“ ist geändert.` + (familien ? ` ${familienErfahren()}` : ''));
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="kalender"
	titel="Termin bearbeiten"
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="felder" id="bearbeiten-{uid}">
		<p class="gruppe">Für {gruppenMarke(termin.gruppe)}</p>
		<Feld id="b-titel-{uid}" label="Titel" pflicht fehler={fehler.titel}>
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
		<Feld id="b-datum-{uid}" label="Datum" pflicht fehler={fehler.datum}>
			{#snippet children(a)}
				<input
					{...a}
					type="date"
					min={vergangenErlaubt ? undefined : heute}
					bind:value={eingabe.datum}
				/>
			{/snippet}
		</Feld>
		<div class="reihe">
			<Feld id="b-beginn-{uid}" label="Beginn" pflicht fehler={fehler.beginn}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={eingabe.beginn} />
				{/snippet}
			</Feld>
			<Feld id="b-ende-{uid}" label="Ende" fehler={fehler.ende}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={eingabe.ende} />
				{/snippet}
			</Feld>
		</div>
		<Feld id="b-ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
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
			id="b-hinweis-{uid}"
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
		<p class="hinweis">
			Ändern sich Datum, Uhrzeit oder Ort, bekommen die Familien eine Nachricht.
		</p>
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
	.gruppe {
		margin: 0;
		font-weight: 700;
	}
	.reihe {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: var(--abstand-3);
	}
	.hinweis {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
