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
	{#if seiten > 2}
		<!-- Seite eingeben (User 5.12.): bei vielen Seiten direkt springen. -->
		<label class="sprung"
			><span class="unsichtbar">Seite</span><input
				type="number"
				inputmode="numeric"
				min="1"
				max={seiten}
				value={jetzt + 1}
				onchange={(e) => {
					const n = Math.round(Number(e.currentTarget.value));
					if (Number.isFinite(n)) onseite(Math.min(seiten, Math.max(1, n)) - 1);
					e.currentTarget.value = String(Math.min(seiten, Math.max(1, n || 1)));
				}}
			/><span aria-hidden="true">/ {zahl(seiten)}</span><span class="unsichtbar">
				von {zahl(seiten)}</span
			></label
		>
	{/if}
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
		flex-wrap: wrap;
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
	.sprung {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.sprung input {
		width: 4.2em;
		min-height: 44px;
		padding: 0 var(--abstand-2);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: center;
	}
	.sprung input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.seite {
		font-size: var(--text-mittel);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
</style>
