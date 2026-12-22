<script lang="ts">
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import FotosDialog from '#lib/components/meinkind/FotosDialog.svelte';
	import { einwilligen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		fotoAnmerkungen,
		fotoStand,
		fotosWirksam,
		fotosZusammenfassung
	} from '#lib/verwaltung/fotos.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';

	/*
	 * Erstes Ausfüllen (Spez. §4.5): einmal Datenschutzinfo und Gesundheitsdaten
	 * bestätigen, jeweils mit Datum. Nur die Datenschutzinfo ist Pflicht.
	 * Fotos haben keinen eigenen Schalter mehr (Design-Runde D2, Review I-3,
	 * Entscheidung des Projektinitiators): Die Zeile „Fotos“ öffnet denselben
	 * Dialog wie bei den Einwilligungen. Mit `selbst` spricht die Karte das
	 * Mitglied direkt an.
	 */
	let {
		kind,
		stichtag,
		selbst = false
	}: { kind: Kind; stichtag: string; selbst?: boolean } = $props();

	let datenschutz = $state(false);
	let gesundheit = $state(false);
	let fotosOffen = $state(false);
	let versucht = $state(false);
	const uid = $props.id();

	const wer = $derived(selbst ? 'dich' : kind.vorname);
	const fotosText = $derived(
		fotoStand(kind, stichtag) === 'offen'
			? 'Noch nicht gewählt'
			: fotosZusammenfassung(
					fotosWirksam(kind, stichtag),
					fotoAnmerkungen(kind, stichtag).length > 0
				)
	);
	const fehler = $derived(
		versucht && !datenschutz
			? `Bitte ${selbst ? 'bestätige' : 'bestätigt'} zuerst die Datenschutzinfo.`
			: undefined
	);

	function bestaetigen() {
		versucht = true;
		if (!datenschutz) {
			document.getElementById(`ds-${uid}`)?.focus();
			return;
		}
		if (!einwilligen(kind.id, 'datenschutz', stichtag)) return;
		if (gesundheit) einwilligen(kind.id, 'gesundheit', stichtag);
		melden('Danke, bestätigt.');
	}
</script>

<section class="karte" aria-labelledby="einwilligung-{uid}">
	<h2 id="einwilligung-{uid}">Kurz zum Datenschutz</h2>
	<p>
		Gespeichert wird nur, was die Leitung für {wer} braucht: Stammdaten, Erlaubnisse, wer abholen darf
		und, wenn {selbst ? 'du willst' : 'ihr wollt'}, die Notfallkarte. Sehen können das nur die
		Gruppenleitung und die Verantwortlichen der Pfarre. Nichts davon geht an andere Familien.
	</p>

	<div class="schalter">
		<Schalter
			id="ds-{uid}"
			label="Datenschutzinfo gelesen"
			beschreibung="Pflicht, damit es weitergeht"
			bind:an={datenschutz}
		/>
		<Schalter
			id="gs-{uid}"
			label="Gesundheitsdaten (Notfallkarte)"
			beschreibung="Freiwillig. Allergien, Medikamente, Notfallkontakte. Ohne Einwilligung bleibt die Notfallkarte leer."
			bind:an={gesundheit}
		/>
	</div>
	<!-- Sprungziel aus den Einstellungen, solange die Karte die Foto-Zeile hat. -->
	<div class="fotos" id="fotos">
		<div class="was">
			<strong>Fotos</strong>
			<span class="leise">{fotosText}</span>
		</div>
		<Knopf aria-label="Fotos ändern" onclick={() => (fotosOffen = true)}>Ändern</Knopf>
	</div>
	{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
	<p class="leise">
		{selbst ? 'Du darfst' : `${kind.vorname} darf`} auch ohne die freiwilligen Punkte überall mitmachen.
		Gesundheitsdaten und Fotos lassen sich später unten bei den Einwilligungen ändern.
	</p>
	<div class="aktion">
		<ErfolgKnopf
			art="einwilligen"
			ansage="Bestätigt"
			pruefen={() => datenschutz}
			variante="haupt"
			onaktion={bestaetigen}>Bestätigen</ErfolgKnopf
		>
	</div>
</section>

<FotosDialog {kind} {stichtag} seite={selbst ? 'selbst' : 'eltern'} bind:offen={fotosOffen} />

<style>
	.karte {
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
		display: grid;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	p {
		margin: 0;
	}
	.schalter {
		display: grid;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 0;
	}
	.fotos {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) 0 var(--abstand-1);
		border-top: 1px solid var(--farbe-linie);
	}
	.was {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.leise {
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
	.aktion {
		display: flex;
	}
</style>
