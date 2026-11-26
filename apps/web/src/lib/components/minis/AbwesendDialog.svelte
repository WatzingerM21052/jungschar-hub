<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { formatTag } from '#lib/format.ts';

	/*
	 * „Abwesenheit aktuell“ aus „Fällt auf“ (P9f2c, Issue #145): wer gerade
	 * abwesend ist, mit Zeitraum. „Abwesenheiten …“ schließt diesen Dialog und
	 * öffnet den Dialog des Minis (der Aufrufer, nie zwei Dialoge übereinander).
	 */
	let {
		offen = $bindable(false),
		eintraege,
		onoeffnen
	}: {
		offen?: boolean;
		eintraege: readonly { id: string; name: string; von: string; bis: string }[];
		onoeffnen: (id: string) => void;
	} = $props();

	const tag = (iso: string) => formatTag(`${iso}T12:00`).replaceAll(' ', ' ');
</script>

<Bestaetigung
	bind:offen
	titel="Abwesenheit aktuell"
	groesse="mittel"
	icon="calendar-x"
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	<ul class="zeilen">
		{#each eintraege as e (e.id + e.von)}
			<li>
				<span class="wer"><b>{e.name}</b><span>{tag(e.von)} bis {tag(e.bis)}</span></span>
				<Knopf
					variante="leise"
					aria-label="Abwesenheiten von {e.name}"
					onclick={() => onoeffnen(e.id)}>Abwesenheiten …</Knopf
				>
			</li>
		{/each}
	</ul>
</Bestaetigung>

<style>
	.zeilen {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.zeilen li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeilen li:first-child {
		border-top: none;
	}
	.wer {
		display: grid;
		gap: 2px;
	}
	.wer span {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
</style>
