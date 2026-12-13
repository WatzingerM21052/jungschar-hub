<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import GruppenstundeFormular from '#lib/components/gruppenstunden/GruppenstundeFormular.svelte';
	import type { Gruppenstunde } from '#lib/demo/gruppenstunden.ts';
	import { gruppenstundeLoeschen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * ⋯-Menü einer Gruppenstunde für die Leitung (Ausbau 13.12.), wie beim
	 * Spiel: Bearbeiten und Löschen mit Rückfrage und Rückgängig.
	 */
	let { gruppenstunde, ongeloescht }: { gruppenstunde: Gruppenstunde; ongeloescht?: () => void } =
		$props();
	let bearbeitenOffen = $state(false);
	let loeschenOffen = $state(false);

	function loeschen() {
		const titel = gruppenstunde.titel;
		const umkehr = gruppenstundeLoeschen(gruppenstunde.id);
		if (!umkehr) return;
		melden(`„${titel}“ gelöscht.`, { rueckgaengig: umkehr });
		ongeloescht?.();
	}
</script>

<MehrMenue
	bezeichnung={gruppenstunde.titel}
	eintraege={[
		{ text: 'Bearbeiten', aktion: () => (bearbeitenOffen = true) },
		{ text: 'Idee löschen', gefahr: true, aktion: () => (loeschenOffen = true) }
	]}
/>

<GruppenstundeFormular bind:offen={bearbeitenOffen} {gruppenstunde} />

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="„{gruppenstunde.titel}“ löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	onbestaetigen={loeschen}
>
	Die Idee verschwindet aus der Sammlung. Die verlinkten Spiele bleiben.
</Bestaetigung>
