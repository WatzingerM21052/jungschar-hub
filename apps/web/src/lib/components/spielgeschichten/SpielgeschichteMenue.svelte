<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SpielgeschichteFormular from '#lib/components/spielgeschichten/SpielgeschichteFormular.svelte';
	import type { Spielgeschichte } from '#lib/demo/spielgeschichten.ts';
	import { spielgeschichteKopieren, spielgeschichteLoeschen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * ⋯-Menü einer Spielgeschichte für die Leitung (Block B, 13.12.), gebaut
	 * wie bei den Gruppenstunden: auf der Detailseite „Bearbeiten“ als Knopf,
	 * im ⋯ Kopieren und Löschen mit Rückfrage und Rückgängig.
	 */
	let {
		spielgeschichte,
		knopf = false,
		ongeloescht
	}: { spielgeschichte: Spielgeschichte; knopf?: boolean; ongeloescht?: () => void } = $props();
	let bearbeitenOffen = $state(false);
	let loeschenOffen = $state(false);

	function loeschen() {
		const titel = spielgeschichte.titel;
		const umkehr = spielgeschichteLoeschen(spielgeschichte.id);
		if (!umkehr) return;
		melden(`„${titel}“ gelöscht.`, { rueckgaengig: umkehr });
		ongeloescht?.();
	}
	function kopieren() {
		const id = spielgeschichteKopieren(spielgeschichte.id);
		if (!id) return;
		melden('Kopie angelegt. Du kannst sie jetzt anpassen.');
		void goto(resolve('/spielgeschichten/[id]', { id }));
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
	bezeichnung={spielgeschichte.titel}
	eintraege={[
		...(knopf ? [] : [{ text: 'Bearbeiten', aktion: () => (bearbeitenOffen = true) }]),
		{ text: 'Als Kopie anlegen', aktion: kopieren },
		{ text: 'Geschichte löschen', gefahr: true, aktion: () => (loeschenOffen = true) }
	]}
/>

<SpielgeschichteFormular bind:offen={bearbeitenOffen} {spielgeschichte} />

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="„{spielgeschichte.titel}“ löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	onbestaetigen={loeschen}
>
	Die Geschichte verschwindet aus der Sammlung. Die verlinkten Spiele bleiben.
</Bestaetigung>
