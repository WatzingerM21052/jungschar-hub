<script lang="ts">
	import KindMarke from './KindMarke.svelte';
	import { familie, gruppenText } from '#lib/demo/familie.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Für wen die Ansicht gilt (Spez. §2): „Alle Kinder“ oder ein Kind. Als
	 * Auswahlfeld statt einzelner Knöpfe, damit es auch mit mehr Kindern ruhig
	 * bleibt (Wunsch vom 17.10.2026). Gilt für Startseite und Kalender und
	 * bleibt beim Seitenwechsel erhalten.
	 */
	const uid = $props.id();
	const gewaehlt = $derived(familie.kinder.find((k) => k.id === demo.kind));
</script>

<div class="auswahl">
	<label for="kind-{uid}">Ansicht für</label>
	<div class="feld">
		{#if gewaehlt}<KindMarke kind={gewaehlt} groesse={26} />{/if}
		<select
			id="kind-{uid}"
			value={demo.kind ?? ''}
			onchange={(e) => (demo.kind = e.currentTarget.value || null)}
		>
			<option value="">Alle Kinder</option>
			{#each familie.kinder as kind (kind.id)}
				<option value={kind.id}>{kind.vorname} · {gruppenText(kind)}</option>
			{/each}
		</select>
	</div>
</div>

<style>
	.auswahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
	label {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	.feld {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	select {
		font: inherit;
		font-weight: 700;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
</style>
