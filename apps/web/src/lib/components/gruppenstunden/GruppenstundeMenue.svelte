<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import GruppenstundeFormular from '#lib/components/gruppenstunden/GruppenstundeFormular.svelte';
	import type { Gruppenstunde } from '#lib/demo/gruppenstunden.ts';
	import { gruppenstundeKopieren, gruppenstundeLoeschen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * ⋯-Menü einer Gruppenstunde für die Leitung (Ausbau 13.12.), wie beim
	 * Spiel: Bearbeiten und Löschen mit Rückfrage und Rückgängig.
	 *
	 * User 13.12.: Auf der Detailseite steht „Bearbeiten“ als sichtbarer Knopf
	 * (`knopf`), das ⋯ hat dann nur noch Kopieren und Löschen. „Als Kopie
	 * anlegen“ macht aus einer Idee die Vorlage für eine eigene.
	 */
	let {
		gruppenstunde,
		knopf = false,
		ongeloescht
	}: { gruppenstunde: Gruppenstunde; knopf?: boolean; ongeloescht?: () => void } = $props();
	let bearbeitenOffen = $state(false);
	let loeschenOffen = $state(false);

	function loeschen() {
		const titel = gruppenstunde.titel;
		const umkehr = gruppenstundeLoeschen(gruppenstunde.id);
		if (!umkehr) return;
		melden(`„${titel}“ gelöscht.`, { rueckgaengig: umkehr });
		ongeloescht?.();
	}
	function kopieren() {
		const id = gruppenstundeKopieren(gruppenstunde.id);
		if (!id) return;
		melden('Kopie angelegt. Du kannst sie jetzt anpassen.');
		void goto(resolve('/gruppenstunden/[id]', { id }));
	}
</script>

{#if knopf}
	<Knopf
		class="nur-symbol-schmal"
		aria-label="Bearbeiten"
		title="Bearbeiten"
		onclick={() => (bearbeitenOffen = true)}
		><Icon name="pencil" groesse={18} /><span class="knopf-text">Bearbeiten</span></Knopf
	>
{/if}
<MehrMenue
	bezeichnung={gruppenstunde.titel}
	eintraege={[
		...(knopf ? [] : [{ text: 'Bearbeiten', aktion: () => (bearbeitenOffen = true) }]),
		{ text: 'Als Kopie anlegen', aktion: kopieren },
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
