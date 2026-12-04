<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * Blättern durch lange Listen (Paket 7, Regel „jede Größe passt“): zwei
	 * Pfeile und „1–60 von 4.012“. Die Liste selbst gehört dem Aufrufer, hier
	 * steht nur, welche Seite gerade gilt. `was` benennt die Liste für
	 * Screenreader („Seiten: Kinder“).
	 */
	let {
		seite,
		proSeite,
		gesamt,
		was,
		onseite
	}: {
		/** Aktuelle Seite, ab 0. */
		seite: number;
		proSeite: number;
		gesamt: number;
		was: string;
		onseite: (seite: number) => void;
	} = $props();

	const seiten = $derived(Math.max(1, Math.ceil(gesamt / proSeite)));
	const jetzt = $derived(Math.min(seite, seiten - 1));
	const zahl = (n: number) => n.toLocaleString('de-AT');
</script>

<nav class="blaettern" aria-label="Seiten: {was}">
	<button
		type="button"
		aria-label="Vorherige Seite"
		disabled={jetzt === 0}
		onclick={() => onseite(jetzt - 1)}><Icon name="chevron-left" groesse={18} /></button
	>
	<span class="seite"
		>{zahl(jetzt * proSeite + 1)}–{zahl(Math.min(gesamt, (jetzt + 1) * proSeite))} von {zahl(
			gesamt
		)}</span
	>
	<button
		type="button"
		aria-label="Nächste Seite"
		disabled={jetzt >= seiten - 1}
		onclick={() => onseite(jetzt + 1)}><Icon name="chevron-right" groesse={18} /></button
	>
</nav>

<style>
	.blaettern {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
	}
	button {
		width: 44px;
		height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.seite {
		font-size: 14px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
</style>
