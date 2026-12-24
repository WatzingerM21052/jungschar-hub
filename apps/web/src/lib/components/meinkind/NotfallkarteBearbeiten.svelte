<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import NotfallkarteFelder from './NotfallkarteFelder.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import { einwilligen, kindBearbeiten } from '#lib/demo/zustand.svelte.ts';
	import { fehlerFokus, kontakteFertig, kontaktFehler } from '#lib/verwaltung/notfallForm.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import type { Kind, KindErnaehrung, Kontaktperson } from '#lib/verwaltung/modell.ts';

	/*
	 * Notfallkarte der Familie (Paket 4, Spez. §4.5): zwei Kontakte, Allergene
	 * (die 14 Hauptallergene), Medikamente, Ernährung. Ohne gültige Einwilligung
	 * in Gesundheitsdaten gibt es nur „Einwilligen und ausfüllen“ (wenn man
	 * einwilligen darf): erst die Einwilligung, dann das Formular.
	 */
	let {
		kind,
		stichtag,
		darfEinwilligen
	}: { kind: Kind; stichtag: string; darfEinwilligen: boolean } = $props();

	const gueltig = $derived(gesundheitGueltig(kind.einwilligung, stichtag));
	const leer = (): Kontaktperson => ({ name: '', beziehung: '', telefon: '' });

	let einwilligenOffen = $state(false);
	let offen = $state(false);
	let kontakte = $state<Kontaktperson[]>([leer(), leer()]);
	let auswahl = $state<AllergenId[]>([]);
	let medikamente = $state('');
	let ernaehrung = $state<KindErnaehrung | ''>('');
	let versucht = $state(false);

	const fehler = $derived(versucht ? kontaktFehler(kontakte) : []);

	function oeffnen() {
		const n = $state.snapshot(kind.notfall);
		kontakte = [n.kontakte[0] ?? leer(), n.kontakte[1] ?? leer()];
		auswahl = [...n.allergene];
		medikamente = n.medikamente ?? '';
		ernaehrung = n.ernaehrung ?? '';
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		return !fehlerFokus(kontaktFehler(kontakte), kind.id);
	}

	function speichern() {
		const notfall: Kind['notfall'] = {
			...$state.snapshot(kind.notfall),
			kontakte: kontakteFertig(kontakte),
			// Reihenfolge wie in der Liste der 14 Allergene.
			allergene: allergene.map((a) => a.id).filter((id) => auswahl.includes(id)),
			medikamente: medikamente.trim() || undefined,
			ernaehrung: ernaehrung || undefined
		};
		melden(
			kindBearbeiten(kind.id, { notfall }, stichtag)
				? 'Notfallkarte gespeichert.'
				: 'Nichts geändert.'
		);
	}

	async function eingewilligt() {
		if (!einwilligen(kind.id, 'gesundheit', stichtag)) return;
		await tick();
		oeffnen();
	}
</script>

{#if gueltig}
	<Knopf onclick={oeffnen}>Notfallkarte bearbeiten</Knopf>
{:else if darfEinwilligen}
	<Knopf variante="haupt" onclick={() => (einwilligenOffen = true)}>Einwilligen und ausfüllen</Knopf
	>
	<Bestaetigung
		bind:offen={einwilligenOffen}
		rueckmeldung="einwilligen"
		titel="Gesundheitsdaten freigeben?"
		bestaetigenText="Einwilligen"
		onbestaetigen={eingewilligt}
	>
		Die Notfallkarte sehen nur die Gruppenleitung und bei Aktionen die Lagerleitung, damit {kind.vorname}
		im Notfall gut versorgt ist. Die Einwilligung lässt sich jederzeit widerrufen.
	</Bestaetigung>
{/if}

<Bestaetigung
	bind:offen
	rueckmeldung="karte"
	titel="Notfallkarte von {kind.vorname}"
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<NotfallkarteFelder
		id={kind.id}
		{fehler}
		bind:kontakte
		bind:auswahl
		bind:medikamente
		bind:ernaehrung
	/>
</Bestaetigung>
