<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SpielFormular from '#lib/components/spiele/SpielFormular.svelte';
	import type { Spiel } from '#lib/demo/spiele.ts';
	import { spielLoeschen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * ⋯-Menü eines Spiels für die Leitung (User 30.11.): Bearbeiten und
	 * Löschen (mit Rückfrage und Rückgängig). Auf der Karte und auf der
	 * Detailseite.
	 */
	let { spiel, ongeloescht }: { spiel: Spiel; ongeloescht?: () => void } = $props();
	let bearbeitenOffen = $state(false);
	let loeschenOffen = $state(false);

	function loeschen() {
		const titel = spiel.titel;
		const umkehr = spielLoeschen(spiel.id);
		if (!umkehr) return;
		melden(`„${titel}“ gelöscht.`, { rueckgaengig: umkehr });
		ongeloescht?.();
	}
</script>

<MehrMenue
	bezeichnung={spiel.titel}
	eintraege={[
		{ text: 'Bearbeiten', aktion: () => (bearbeitenOffen = true) },
		{ text: 'Spiel löschen', gefahr: true, aktion: () => (loeschenOffen = true) }
	]}
/>

<SpielFormular bind:offen={bearbeitenOffen} {spiel} />

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="„{spiel.titel}“ löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	onbestaetigen={loeschen}
>
	Das Spiel verschwindet aus der Sammlung, auch bei allen, die es gemerkt haben.
</Bestaetigung>
