<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { aktionLoeschen, loeschHindernis } from '#lib/demo/aktionPflege.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import AktionFormular from './AktionFormular.svelte';

	/* ⋯-Menü einer Aktion für die Leitung: Bearbeiten und Löschen. */
	let { aktion, ongeloescht }: { aktion: AktionDetail; ongeloescht?: () => void } = $props();
	let bearbeitenOffen = $state(false);
	let loeschenOffen = $state(false);
	const hindernis = $derived(loeschHindernis(aktion));

	function loeschen() {
		const titel = aktion.titel;
		const umkehr = aktionLoeschen(aktion.id);
		if (!umkehr) return;
		melden(`„${titel}“ gelöscht.`, { rueckgaengig: umkehr });
		ongeloescht?.();
	}
</script>

<MehrMenue
	bezeichnung={aktion.titel}
	eintraege={[
		{ text: 'Bearbeiten', aktion: () => (bearbeitenOffen = true) },
		{ text: 'Aktion löschen', gefahr: true, aktion: () => (loeschenOffen = true) }
	]}
/>

<AktionFormular bind:offen={bearbeitenOffen} {aktion} />

{#if hindernis}
	<Bestaetigung
		bind:offen={loeschenOffen}
		titel="Löschen geht nicht mehr"
		bestaetigenText="Verstanden"
		abbrechen={false}
	>
		{hindernis} Du kannst „{aktion.titel}“ weiterhin bearbeiten.
	</Bestaetigung>
{:else}
	<Bestaetigung
		bind:offen={loeschenOffen}
		titel="„{aktion.titel}“ löschen?"
		bestaetigenText="Ja, löschen"
		gefaehrlich
		rueckmeldung="loeschen"
		onbestaetigen={loeschen}
	>
		Die Aktion verschwindet auch aus dem Kalender{aktion.art === 'lager'
			? ', mit Lagerprogramm und Organisation'
			: ''}.
	</Bestaetigung>
{/if}
