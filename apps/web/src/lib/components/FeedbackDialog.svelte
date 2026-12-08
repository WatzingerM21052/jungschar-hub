<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from './Bestaetigung.svelte';
	import Feld from './Feld.svelte';
	import {
		feedbackArten,
		feedbackBetreff,
		geraetKurz,
		NACHRICHT_MAX,
		type FeedbackArt
	} from '#lib/feedback.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Formular für Feedback, Fehler und Kontakt (Rework P4, Spez. §5), im
	 * Muster `Bestaetigung.svelte`. Betreff ist vorbelegt und änderbar, die
	 * Nachricht ist Pflicht (höchstens 2000 Zeichen, mit Zähler). Bei „Fehler
	 * melden“ zusätzlich abwählbar die Seite, von der man kam, und das Gerät.
	 * Die Testversion verschickt und speichert nichts, sie meldet das nur.
	 */
	let {
		art,
		offen = $bindable(false),
		seite = '/feedback'
	}: {
		art: FeedbackArt;
		offen?: boolean;
		/** Pfad ohne Basis, von dem man auf /feedback kam. */
		seite?: string;
	} = $props();

	const uid = $props.id();
	const titel = $derived(feedbackArten.find((a) => a.art === art)?.titel ?? '');
	const geraet = typeof navigator === 'undefined' ? '' : geraetKurz(navigator.userAgent);

	let betreff = $state('');
	let nachricht = $state('');
	let seiteMit = $state(true);
	let geraetMit = $state(true);
	let fehler = $state<{ betreff?: string; nachricht?: string }>({});

	// Bei jedem Öffnen frisch, mit dem Betreff der gewählten Art.
	let warOffen = false;
	$effect(() => {
		const jetzt = offen;
		untrack(() => {
			if (jetzt && !warOffen) {
				betreff = feedbackBetreff(art);
				nachricht = '';
				seiteMit = true;
				geraetMit = true;
				fehler = {};
			}
			warOffen = jetzt;
		});
	});

	function pruefen(): boolean {
		fehler = {
			betreff: betreff.trim() ? undefined : 'Bitte gib einen Betreff an.',
			nachricht: nachricht.trim() ? undefined : 'Bitte schreib eine Nachricht.'
		};
		return !fehler.betreff && !fehler.nachricht;
	}

	function senden() {
		// Testversion: nichts verschicken, nichts speichern (Backend #38).
		melden('In der Testversion wird nichts verschickt.');
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="senden"
	{titel}
	bestaetigenText="Senden"
	abbrechenText="Abbrechen"
	{pruefen}
	onbestaetigen={senden}
>
	<div class="formular">
		<Feld id="betreff-{uid}" label="Betreff" pflicht fehler={fehler.betreff}>
			{#snippet children(a)}
				<input {...a} type="text" bind:value={betreff} />
			{/snippet}
		</Feld>
		<Feld
			id="nachricht-{uid}"
			label="Nachricht"
			pflicht
			hilfe="{nachricht.length} / {NACHRICHT_MAX}"
			zaehler={{ laenge: nachricht.length, max: NACHRICHT_MAX }}
			fehler={fehler.nachricht}
		>
			{#snippet children(a)}
				<textarea {...a} maxlength={NACHRICHT_MAX} bind:value={nachricht}></textarea>
			{/snippet}
		</Feld>
		{#if art === 'fehler'}
			<fieldset class="mit">
				<legend>Wird mitgeschickt</legend>
				<label><input type="checkbox" bind:checked={seiteMit} /> Seite: {seite}</label>
				<label><input type="checkbox" bind:checked={geraetMit} /> Gerät: {geraet}</label>
			</fieldset>
		{/if}
	</div>
</Bestaetigung>

<style>
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.mit {
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		display: flex;
		flex-direction: column;
	}
	legend {
		padding: 0 var(--abstand-1);
		font-size: 14px;
		font-weight: 700;
	}
	.mit label {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		font-size: 14px;
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	.mit input {
		width: 20px;
		height: 20px;
		flex-shrink: 0;
		margin: 0;
		accent-color: var(--akzent);
	}
</style>
