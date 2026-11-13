<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import { sichtbareGruppen as sichtbar } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag, type KalenderTermin } from '#lib/demo/termine.ts';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import {
		absageZuruecknehmen,
		demo,
		glRechtFehlt,
		terminAbsagen,
		terminAnlegen,
		terminLoeschen
	} from '#lib/demo/zustand.svelte.ts';
	import {
		grenzen,
		hatFehler,
		pruefeTermin,
		type Fehler,
		type TerminEingabe
	} from '#lib/eingaben.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));
	// Termine nur für die eigenen Gruppen.
	const meineGruppen = $derived(sichtbar());
	// Ohne Recht „Termine und Infos“ (Paket 5b Task 6): nur ansehen.
	const gesperrt = $derived(glRechtFehlt('planen'));

	const leer = (): TerminEingabe => ({
		titel: '',
		datum: '',
		beginn: '',
		ende: '',
		ort: '',
		hinweis: ''
	});
	let eingabe = $state(leer());
	let gruppeId = $state(sichtbar()[0].id);
	let gesendet = $state(false); // erst nach dem ersten Absenden live prüfen
	const fehler: Fehler<TerminEingabe> = $derived(gesendet ? pruefeTermin(eingabe, heute) : {});
	let fragen = $state(false);
	let zuletzt = $state<string | null>(null);

	const gruppe = $derived(meineGruppen.find((g) => g.id === gruppeId) ?? meineGruppen[0]);
	const gruppeName = $derived(gruppe.name);

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		gesendet = true;
		if (hatFehler(pruefeTermin(eingabe, heute))) {
			// Fokus auf das erste fehlerhafte Feld, damit man sofort korrigieren kann.
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		fragen = true;
	}

	function speichern() {
		if (!terminAnlegen(eingabe, gruppe.id)) return;
		melden(`„${eingabe.titel.trim()}“ steht jetzt im Kalender.`);
		zuletzt = eingabe.titel.trim();
		eingabe = leer();
		gesendet = false;
	}

	const kommende = $derived(
		demo.termine
			.filter((t) => meineGruppen.some((g) => g.id === t.gruppe) && t.start.slice(0, 10) >= heute)
			.sort((a, b) => a.start.localeCompare(b.start))
	);

	// Betrifft die Familien: immer mit Rückfrage (Spez. §4.2).
	type Frage = 'absagen' | 'zuruecknehmen' | 'loeschen';
	let frage = $state<{ art: Frage; termin: KalenderTermin } | null>(null);
	let frageOffen = $state(false);
	function nachfragen(art: Frage, termin: KalenderTermin) {
		frage = { art, termin };
		frageOffen = true;
	}
	const fragenText: Record<Frage, { titel: string; knopf: string; gefaehrlich: boolean }> = {
		absagen: { titel: 'Termin absagen?', knopf: 'Ja, absagen', gefaehrlich: true },
		zuruecknehmen: {
			titel: 'Absage zurücknehmen?',
			knopf: 'Ja, findet statt',
			gefaehrlich: false
		},
		loeschen: { titel: 'Termin löschen?', knopf: 'Ja, löschen', gefaehrlich: true }
	};
	function ausfuehren() {
		if (!frage) return;
		const { art, termin } = frage;
		if (art === 'absagen') {
			terminAbsagen(termin.id);
			melden(`„${termin.titel}“ ist abgesagt. Die Familien werden benachrichtigt.`);
		} else if (art === 'zuruecknehmen') {
			absageZuruecknehmen(termin.id);
			melden(`„${termin.titel}“ findet wieder statt. Die Familien werden benachrichtigt.`);
		} else if (terminLoeschen(termin.id)) {
			melden(`„${termin.titel}“ ist gelöscht.`);
		}
	}
</script>

<div class="spalten">
	<section aria-labelledby="neu-titel">
		<h2 class="abschnitt" id="neu-titel">Neuer Termin</h2>
		{#if gesperrt}
			<NichtFreigeschaltet />
		{:else}
			{#if zuletzt}
				<div class="erfolg">
					<InfoBox art="gut" titel="Gespeichert">
						„{zuletzt}“ steht im Kalender. <a href={resolve('/kalender')}>Im Kalender ansehen</a>
					</InfoBox>
				</div>
			{/if}
			<form class="karte" novalidate onsubmit={absenden}>
				<Feld id="t-gruppe" label="Für welche Gruppe?" pflicht>
					{#snippet children(a)}
						<select {...a} bind:value={gruppeId}>
							{#each meineGruppen as g (g.id)}
								<option value={g.id}>Gruppe {g.name}</option>
							{/each}
						</select>
					{/snippet}
				</Feld>
				<Feld
					id="t-titel"
					label="Titel"
					pflicht
					fehler={fehler.titel}
					hilfe="z. B. Gruppenstunde, Herbstwerkstatt"
				>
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
					<Feld id="t-datum" label="Datum" pflicht fehler={fehler.datum}>
						{#snippet children(a)}
							<input {...a} type="date" min={heute} bind:value={eingabe.datum} />
						{/snippet}
					</Feld>
					<Feld id="t-beginn" label="Beginn" pflicht fehler={fehler.beginn}>
						{#snippet children(a)}
							<input {...a} type="time" bind:value={eingabe.beginn} />
						{/snippet}
					</Feld>
					<Feld id="t-ende" label="Ende" fehler={fehler.ende}>
						{#snippet children(a)}
							<input {...a} type="time" bind:value={eingabe.ende} />
						{/snippet}
					</Feld>
				</div>
				<Feld id="t-ort" label="Ort" pflicht fehler={fehler.ort}>
					{#snippet children(a)}
						<input
							{...a}
							type="text"
							list="orte"
							maxlength={grenzen.ort}
							bind:value={eingabe.ort}
						/>
					{/snippet}
				</Feld>
				<datalist id="orte">
					<option value="Pfarrheim"></option>
					<option value="Pfarrkirche"></option>
					<option value="Pfarrsaal"></option>
					<option value="Kirchenplatz"></option>
				</datalist>
				<Feld
					id="t-hinweis"
					label="Hinweis für die Familien"
					fehler={fehler.hinweis}
					hilfe="{eingabe.hinweis
						.length} von {grenzen.hinweis} Zeichen, z. B. „Hausschuhe mitnehmen“"
				>
					{#snippet children(a)}
						<!-- Mehrzeilig (Feinschliff 13.11.): Zeilenumbrüche bleiben in der Terminzeile erhalten. -->
						<textarea {...a} rows="2" maxlength={grenzen.hinweis} bind:value={eingabe.hinweis}
						></textarea>
					{/snippet}
				</Feld>
				{#if gesendet && hatFehler(fehler)}
					<p class="fehler-zusammen" role="alert">Bitte prüfe die markierten Felder.</p>
				{/if}
				<Knopf type="submit" variante="haupt">Termin speichern</Knopf>
			</form>
		{/if}
	</section>

	<section aria-labelledby="kommend-titel">
		<h2 class="abschnitt" id="kommend-titel">Kommende Termine deiner Gruppe</h2>
		{#if kommende.length === 0}
			<Leer titel="Noch nichts geplant" />
		{:else}
			<ul class="liste">
				{#each kommende as t (t.id)}
					<li class="eintrag">
						<span class="tag">{formatTag(t.start)}</span>
						<ul><TerminZeile termin={t} nurGruppe /></ul>
						{#if !gesperrt}
							<div class="aktionen">
								{#if demo.abgesagt.includes(t.id)}
									<Knopf variante="leise" onclick={() => nachfragen('zuruecknehmen', t)}
										>Absage zurücknehmen</Knopf
									>
								{:else}
									<button
										type="button"
										class="absagen"
										aria-label="{t.titel} am {formatTag(t.start)} absagen"
										onclick={() => nachfragen('absagen', t)}>Absagen</button
									>
								{/if}
								{#if demo.eigeneTermine.includes(t.id)}
									<MehrMenue
										bezeichnung="{t.titel} am {formatTag(t.start)}"
										eintraege={[
											{
												text: 'Termin löschen',
												aktion: () => nachfragen('loeschen', t),
												gefahr: true
											}
										]}
									/>
								{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<Bestaetigung
	bind:offen={fragen}
	titel="Termin speichern?"
	bestaetigenText="Speichern"
	onbestaetigen={speichern}
>
	<strong>{eingabe.titel.trim()}</strong> für die Gruppe {gruppeName}
	{#if eingabe.datum && eingabe.beginn}am {formatTag(`${eingabe.datum}T${eingabe.beginn}`)} um {formatUhrzeit(
			`${eingabe.datum}T${eingabe.beginn}`
		)} Uhr{/if}, {eingabe.ort.trim()}. Der Termin erscheint sofort im Kalender der Familien.
</Bestaetigung>

{#if frage}
	{@const f = fragenText[frage.art]}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={f.titel}
		bestaetigenText={f.knopf}
		gefaehrlich={f.gefaehrlich}
		onbestaetigen={ausfuehren}
	>
		<strong>{frage.termin.titel}</strong> am {formatTag(frage.termin.start)}.
		{#if frage.art === 'absagen'}
			Der Termin bleibt im Kalender sichtbar, aber als abgesagt markiert, und die Familien der
			Gruppe bekommen eine Nachricht.
		{:else if frage.art === 'zuruecknehmen'}
			Der Termin findet doch statt. Die Familien der Gruppe bekommen eine Nachricht.
		{:else}
			Der Termin verschwindet aus dem Kalender der Familien.
		{/if}
	</Bestaetigung>
{/if}

<style>
	.aktionen {
		align-self: flex-end;
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		flex-wrap: wrap;
	}
	.spalten {
		display: grid;
		gap: var(--abstand-2);
	}
	.spalten > section {
		min-width: 0;
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
			gap: var(--abstand-6);
			align-items: start;
		}
	}
	.abschnitt {
		margin: var(--abstand-1) 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.erfolg {
		margin-bottom: var(--abstand-3);
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.reihe {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
		gap: var(--abstand-3);
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
	button {
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	/* Hauptknopf über `Knopf.svelte` (B1 §5), links statt gestreckt. */
	.karte > :global(.knopf) {
		align-self: flex-start;
	}
	.liste,
	.eintrag ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.liste {
		display: grid;
		gap: var(--abstand-3);
	}
	.eintrag {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.tag {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
		padding-left: var(--abstand-1);
	}
	.absagen {
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: none;
		background: none;
		color: var(--warnung);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
