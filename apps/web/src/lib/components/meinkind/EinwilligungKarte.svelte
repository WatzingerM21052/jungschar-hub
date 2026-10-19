<script lang="ts">
	import Knopf from '#lib/components/Knopf.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { einwilligen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { mitgliedEntscheidetSelbst } from '#lib/verwaltung/einwilligung.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';

	/*
	 * Erstes Ausfüllen (Spez. §4.5): einmal Datenschutzinfo, Gesundheitsdaten
	 * und Fotos bestätigen, jeweils mit Datum. Nur die Datenschutzinfo ist
	 * Pflicht. Gesundheitsdaten und Fotos sind freiwillig und später getrennt
	 * widerrufbar. Mit `selbst` spricht die Karte das Mitglied direkt an.
	 */
	let {
		kind,
		stichtag,
		selbst = false
	}: { kind: Kind; stichtag: string; selbst?: boolean } = $props();

	let datenschutz = $state(false);
	let gesundheit = $state(false);
	let fotos = $state(false);
	let versucht = $state(false);
	const uid = $props.id();

	const wer = $derived(selbst ? 'dich' : kind.vorname);
	// Ab 18 mit eigenem Konto entscheidet das Mitglied allein, auch über Fotos von
	// sich selbst: der Schalter bestätigt dann `fotosSelbst`, nicht `fotos` (Paket 4,
	// Task 3 Review).
	const fotosArt = $derived<'fotos' | 'fotosSelbst'>(
		mitgliedEntscheidetSelbst(kind, stichtag) ? 'fotosSelbst' : 'fotos'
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
		if (fotos) einwilligen(kind.id, fotosArt, stichtag);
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
		<Schalter
			id="fo-{uid}"
			label="Fotos"
			beschreibung="Freiwillig. Fotos in der Gruppe und in der internen Galerie."
			bind:an={fotos}
		/>
	</div>
	{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
	<p class="leise">
		{selbst ? 'Du darfst' : `${kind.vorname} darf`} auch ohne die freiwilligen Punkte überall mitmachen.
		Beides lässt sich später unten bei den Einwilligungen ändern.
	</p>
	<div class="aktion">
		<Knopf variante="haupt" onclick={bestaetigen}>Bestätigen</Knopf>
	</div>
</section>

<style>
	.karte {
		padding: 20px;
		border-radius: var(--radius-karte);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
		display: grid;
		gap: 10px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		line-height: 1.15;
	}
	p {
		margin: 0;
	}
	.schalter {
		display: grid;
		gap: 4px;
		padding: 4px 0;
	}
	.leise {
		font-size: 14px;
		color: var(--text-leise);
	}
	.fehler {
		font-size: 14px;
		font-weight: 700;
		color: var(--farbe-warnung);
	}
	.aktion {
		display: flex;
	}
</style>
