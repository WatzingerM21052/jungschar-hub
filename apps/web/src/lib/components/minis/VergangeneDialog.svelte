<script lang="ts">
	import type { Snippet } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import type { Dienstwoche } from '#lib/minis/dienstwochen.ts';

	/*
	 * „Vergangene Wochen“ als Dialog (Rework P9f2b §0b.3, vorher aufklappbar
	 * unter „Mehr“; Block 4 ersetzt ihn durch den Verlauf): mittel, nur
	 * Ansicht mit „Fertig“. Die jüngste Woche zuerst, jede Woche klappt wie
	 * bisher auf (die Zeile rendert die Seite über `zeile`, ohne Knöpfe).
	 */
	let {
		offen = $bindable(false),
		name,
		wochen,
		zeile
	}: {
		offen?: boolean;
		/** Vorname des Kindes; leer = das eigene Konto. */
		name: string;
		/** Vergangene Wochen, älteste zuerst (wie auf der Seite). */
		wochen: readonly Dienstwoche[];
		zeile: Snippet<[Dienstwoche]>;
	} = $props();

	const titel = $derived(name ? `Vergangene Wochen von ${name}` : 'Vergangene Wochen');
</script>

<Bestaetigung
	bind:offen
	{titel}
	groesse="mittel"
	icon="history"
	erklaerung="Die jüngste Woche zuerst. Antippen zeigt die Gottesdienste."
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	{#if wochen.length}
		<ul class="eingerueckt">
			{#each [...wochen].reverse() as w (w.id)}
				{@render zeile(w)}
			{/each}
		</ul>
	{:else}
		<p class="leer">Noch keine vergangene Dienstwoche.</p>
	{/if}
</Bestaetigung>

<style>
	.eingerueckt {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.leer {
		margin: 0;
		color: var(--text-leise);
	}
</style>
