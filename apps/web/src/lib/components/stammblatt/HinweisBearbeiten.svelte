<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { hinweisSetzen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { HINWEIS_MAX } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * „Hinweis für die Leitung“ bearbeiten (Spez. §3): der einzige Freitext über
	 * ein Kind, höchstens HINWEIS_MAX Zeichen. Leer speichern entfernt ihn.
	 * Der Stichtag entscheidet, ob eine eingeteilte GL mithelfen darf (Paket 5c).
	 */
	let {
		kind,
		stichtag,
		absenden
	}: {
		kind: Pick<Kind, 'id' | 'vorname' | 'hinweisLeitung'>;
		stichtag: string;
		/** Im echten Konto speichert der Server. Zurück kommt der Fehlertext. */
		absenden?: (text: string) => Promise<string | undefined>;
	} = $props();

	let offen = $state(false);
	let entwurf = $state('');
	let versucht = $state(false);

	const laenge = $derived(entwurf.trim().length);
	const zuLang = $derived(laenge > HINWEIS_MAX);
	// Fehler erst nach dem ersten Speichern-Versuch, weg sobald der Text passt.
	const fehler = $derived(
		versucht && zuLang ? `Höchstens ${HINWEIS_MAX} Zeichen. Bitte kürze den Hinweis.` : undefined
	);

	function oeffnen() {
		entwurf = kind.hinweisLeitung ?? '';
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		if (!zuLang) return true;
		document.getElementById(`hinweis-${kind.id}`)?.focus();
		return false;
	}

	function speichern() {
		const vorher = kind.hinweisLeitung;
		if (!hinweisSetzen(kind.id, entwurf, stichtag)) return;
		melden(vorher && !kind.hinweisLeitung ? 'Hinweis entfernt.' : 'Hinweis gespeichert.');
	}
</script>

<Knopf onclick={oeffnen}>Hinweis bearbeiten</Knopf>

<Bestaetigung
	bind:offen
	rueckmeldung="karte"
	titel="Hinweis zu {kind.vorname}"
	bestaetigenText="Speichern"
	{pruefen}
	absenden={absenden && (() => absenden(entwurf.trim()))}
	onbestaetigen={absenden ? undefined : speichern}
>
	<p class="erklaerung">Die Familie kann ihn mitlesen. Leer speichern entfernt den Hinweis.</p>
	<Feld id="hinweis-{kind.id}" label="Hinweis" pflicht hilfe="{laenge} / {HINWEIS_MAX}" {fehler}>
		{#snippet children(a)}
			<textarea {...a} rows="4" bind:value={entwurf}></textarea>
		{/snippet}
	</Feld>
</Bestaetigung>

<style>
	.erklaerung {
		margin: 0 0 var(--abstand-3);
	}
</style>
