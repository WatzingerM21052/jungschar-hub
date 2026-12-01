<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import type { MiniZeitraum } from '#lib/demo/minis.ts';
	import { formatTag } from '#lib/format.ts';

	/*
	 * „Abwesenheiten“ als Dialog (Rework P9f2b §0b.3, vorher „Wann … nicht
	 * kann“; Name seit P9f2c, Issue #145): mittel, nur Ansicht mit „Fertig“
	 * und Schließen-Kreuz. Die Liste der Abwesenheiten mit Löschen (die
	 * Rückfrage stellt die Seite), darunter „Abwesenheit eintragen“ (öffnet
	 * den Dialog der Seite darüber).
	 */
	let {
		offen = $bindable(false),
		name,
		zeitraeume,
		erklaerung,
		oneintragen,
		onloeschen
	}: {
		offen?: boolean;
		/** Vorname des Kindes; leer = das eigene Konto („Meine Abwesenheiten“). */
		name: string;
		zeitraeume: readonly MiniZeitraum[];
		erklaerung: string;
		oneintragen: () => void;
		onloeschen: (id: string) => void;
	} = $props();

	const tag = (iso: string) => formatTag(`${iso}T12:00`);
	// P9f2c: ein einzelner Tag (z. B. Sonntag nach den Ferien) ohne „bis“.
	const spanne = (z: MiniZeitraum) =>
		z.von === z.bis ? tag(z.von) : `${tag(z.von)} bis ${tag(z.bis)}`;
	const titel = $derived(name ? `Abwesenheiten von ${name}` : 'Meine Abwesenheiten');
</script>

<Bestaetigung
	bind:offen
	{titel}
	groesse="mittel"
	icon="calendar-x"
	{erklaerung}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	<div class="inhalt">
		<p class="leise">
			Trifft eine Abwesenheit eine schon geplante Woche, wird für diese Gottesdienste Ersatz
			gesucht.
		</p>
		{#if zeitraeume.length}
			<ul class="liste" aria-label="Eingetragene Abwesenheiten">
				{#each zeitraeume as z (z.id)}
					<li>
						<span class="zeitraum"><Icon name="calendar-x" groesse={18} />{spanne(z)}</span>
						<button
							type="button"
							class="loeschen"
							aria-label="Abwesenheit {spanne(z)} löschen"
							onclick={() => onloeschen(z.id)}><Icon name="x" groesse={18} /></button
						>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="leer">Noch keine Abwesenheit eingetragen.</p>
		{/if}
		<div>
			<Knopf onclick={oneintragen}><Icon name="plus" groesse={18} />Abwesenheit eintragen</Knopf>
		</div>
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	p {
		margin: 0;
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.leer {
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		color: var(--text-leise);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
	}
	.liste li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding-left: var(--abstand-3);
		min-width: 0;
	}
	.liste li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.zeitraum {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.zeitraum :global(svg) {
		flex: none;
		color: var(--text-leise);
	}
	.loeschen {
		flex: none;
		min-width: 44px;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.loeschen:is(:hover, :focus-visible) {
		background: var(--zweit-flaeche);
		color: var(--text);
	}
</style>
