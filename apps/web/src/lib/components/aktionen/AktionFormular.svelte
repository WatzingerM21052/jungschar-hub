<script lang="ts">
	import {
		AKTION_GRENZEN as G,
		aktionAlsEingabe,
		leereAktion,
		type AktionEingabe
	} from '#lib/aktionEingabe.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { aktionPruefen, aktionSpeichern } from '#lib/demo/aktionPflege.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { ORT_VORSCHLAEGE, hatFehler, type Fehler } from '#lib/eingaben.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { aktionsVorlagen } from '#lib/bilder.ts';
	import BildAuswahl from '#lib/components/bild/BildAuswahl.svelte';
	import AblaufFelder from './AblaufFelder.svelte';

	/*
	 * Aktion anlegen oder bearbeiten, im Dialogstil von Spielen und
	 * Gruppenstunden: oben worum es geht und wann, darunter wer mitkann,
	 * Bild und Mitbringen, zuletzt der Ablauf.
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
	let gesendet = $state(false);
	const fehler = $derived<Fehler<AktionEingabe>>(gesendet ? aktionPruefen(form, aktion?.id) : {});

	// Beim Öffnen mit den Werten der Aktion (oder leer) füllen.
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			form = aktion ? aktionAlsEingabe(aktion) : leereAktion();
			gesendet = false;
		}
		warOffen = offen;
	});

	/** Das Ende folgt dem Beginn, solange es leer ist oder davor läge. */
	function beginnGewaehlt() {
		if (!form.bisTag || form.bisTag < form.vonTag) form.bisTag = form.vonTag;
	}
	function pruefen() {
		gesendet = true;
		return !hatFehler(aktionPruefen(form, aktion?.id));
	}
	function speichern() {
		const id = aktionSpeichern(form, aktion?.id);
		if (!id) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(
			aktion
				? 'Aktion gespeichert.'
				: `„${form.titel.trim()}“ steht jetzt bei den Aktionen und im Kalender.`
		);
		ongespeichert?.(id);
	}
</script>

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

<Bestaetigung
	bind:offen
	groesse="gross"
	icon="aktionen"
	titel={aktion ? 'Aktion bearbeiten' : 'Neue Aktion'}
	erklaerung="Steht danach bei den Aktionen und im Kalender."
	bestaetigenText={aktion ? 'Speichern' : 'Anlegen'}
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="formular">
		<div class="dialog-spalten">
			<section class="spalte" aria-labelledby="ak-was-{uid}">
				<h3 class="ueberzeile" id="ak-was-{uid}">Worum es geht</h3>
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
			</section>

			<section class="spalte" aria-labelledby="ak-wann-{uid}">
				<h3 class="ueberzeile" id="ak-wann-{uid}">Wann und wo</h3>
				<KachelWahl
					bezeichnung="Art"
					bind:wert={form.art}
					optionen={[
						{ wert: 'aktion', text: 'Ausflug oder Fest', icon: 'tree-pine' },
						{ wert: 'lager', text: 'Lager', icon: 'aktionen' }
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
			</section>
		</div>

		<div class="dialog-spalten">
			<section class="spalte" aria-labelledby="ak-wer-{uid}">
				<h3 class="ueberzeile" id="ak-wer-{uid}">Wer mitkann</h3>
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
			</section>

			<div class="stapel">
				<section class="spalte" aria-labelledby="ak-bild-{uid}">
					<h3 class="ueberzeile" id="ak-bild-{uid}">Titelbild</h3>
					<BildAuswahl
						bind:wert={form.motiv}
						vorlagen={aktionsVorlagen()}
						bezeichnung="Titelbild"
					/>
				</section>
				<section class="spalte" aria-labelledby="ak-mit-{uid}">
					<h3 class="ueberzeile" id="ak-mit-{uid}">Mitbringen</h3>
					<Feld
						id="ak-mitbringen-{uid}"
						label="Was die Kinder brauchen"
						hilfe="Eine Sache je Zeile."
					>
						{#snippet children(a)}
							<textarea
								{...a}
								rows="4"
								maxlength={G.mitbringen}
								placeholder="z. B. Badesachen"
								bind:value={form.mitbringen}></textarea>
						{/snippet}
					</Feld>
				</section>
			</div>
		</div>

		<section class="spalte" aria-labelledby="ak-ablauf-{uid}">
			<h3 class="ueberzeile" id="ak-ablauf-{uid}">
				Ablauf <span class="freiwillig">(freiwillig)</span>
			</h3>
			<AblaufFelder bind:punkte={form.ablauf} />
		</section>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		color: var(--text);
	}
	.stapel {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
	}
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.freiwillig {
		font-weight: 400;
		letter-spacing: 0;
		text-transform: none;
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
