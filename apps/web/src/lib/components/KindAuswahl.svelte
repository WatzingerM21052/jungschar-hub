<script lang="ts">
	import Klappwahl from './Klappwahl.svelte';
	import KindMarke from './KindMarke.svelte';
	import { gruppenText, kalenderKinder } from '#lib/demo/familie.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Für wen die Ansicht gilt (Spez. §2): „Alle Kinder“ oder ein Kind. Als
	 * Auswahlfeld statt einzelner Knöpfe, damit es auch mit mehr Kindern ruhig
	 * bleibt (Wunsch vom 17.10.2026). Gilt für Startseite und Kalender und
	 * bleibt beim Seitenwechsel erhalten.
	 */
	const uid = $props.id();
	const kinder = $derived(kalenderKinder());
	const gewaehlt = $derived(kinder.find((k) => k.id === demo.kind));
</script>

<div class="auswahl">
	<label for="kind-{uid}">Ansicht für</label>
	<div class="feld">
		{#if gewaehlt}<KindMarke kind={gewaehlt} groesse={26} />{/if}
		<Klappwahl
			id="kind-{uid}"
			wert={demo.kind ?? ''}
			optionen={[
				{ wert: '', text: 'Alle Kinder' },
				...kinder.map((kind) => ({
					wert: kind.id,
					text: `${kind.vorname} · ${gruppenText(kind)}`
				}))
			]}
			onwahl={(w) => (demo.kind = w || null)}
		/>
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
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.feld {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
</style>
