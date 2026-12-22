<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Icon from './Icon.svelte';

	/*
	 * Zahl mit −/+ (Rework P9f2b §0b.4), z. B. „Wie viele Minis?“. Das Feld
	 * bleibt ein echtes `input type="number"`: Eintippen geht, beim Verlassen
	 * wird auf `min`…`max` begrenzt. Mit `id` beschriftet der Aufrufer das
	 * Feld selbst (z. B. über `Feld`, das auch `aria-describedby` und
	 * `aria-invalid` mitgibt), sonst steht `bezeichnung` als eigenes Label da.
	 * Die Knöpfe heißen „Weniger: …“ und „Mehr: …“, 44 px, kein `transform`.
	 */
	let {
		wert = $bindable(),
		min,
		max,
		bezeichnung,
		id,
		schrittweite = 1,
		...rest
	}: {
		wert: number | null;
		min: number;
		max: number;
		bezeichnung: string;
		id?: string;
		/** −/+ springen auf das nächste Vielfache (z. B. 5 bei Minuten); Eintippen bleibt frei. */
		schrittweite?: number;
	} & Pick<HTMLInputAttributes, 'aria-describedby' | 'aria-invalid'> = $props();

	const uid = $props.id();
	const feldId = $derived(id ?? `stepper-${uid}`);
	const begrenzt = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
	const zahl = $derived(typeof wert === 'number' && Number.isFinite(wert) ? wert : null);

	function schritt(d: number) {
		const jetzt = zahl ?? min;
		const n = schrittweite;
		// 12 → + → 15, 12 → − → 10: auf das Raster, dann im Raster weiter.
		const ziel = d > 0 ? Math.floor(jetzt / n) * n + n : Math.ceil(jetzt / n) * n - n;
		wert = begrenzt(ziel);
	}
	function verlassen() {
		if (zahl !== null) wert = begrenzt(zahl);
	}
</script>

{#if !id}<label class="bezeichnung" for={feldId}>{bezeichnung}</label>{/if}
<div class="stepper">
	<button
		type="button"
		aria-label="Weniger: {bezeichnung}"
		disabled={zahl !== null && zahl <= min}
		onclick={() => schritt(-1)}><Icon name="minus" groesse={18} /></button
	>
	<input
		{...rest}
		id={feldId}
		class="zahl"
		type="number"
		inputmode="numeric"
		{min}
		{max}
		bind:value={wert}
		onblur={verlassen}
	/>
	<button
		type="button"
		aria-label="Mehr: {bezeichnung}"
		disabled={zahl !== null && zahl >= max}
		onclick={() => schritt(1)}><Icon name="plus" groesse={18} /></button
	>
</div>

<style>
	.bezeichnung {
		display: block;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.stepper {
		display: inline-flex;
		align-items: stretch;
		width: max-content;
		max-width: 100%;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		overflow: hidden;
	}
	.stepper:focus-within {
		border-color: var(--akzent);
	}
	button {
		display: grid;
		place-items: center;
		width: 44px;
		min-height: 44px;
		padding: 0;
		border: none;
		background: var(--flaeche);
		color: var(--akzent);
		cursor: pointer;
		transition: background-color 0.15s;
	}
	button:is(:hover, :active):not(:disabled) {
		background: var(--akzent-hell);
	}
	button:disabled {
		color: var(--text-leise);
		opacity: 0.45;
		cursor: not-allowed;
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	/* Schlägt die allgemeinen Feld-Regeln (`Feld.svelte`: volle Breite, Rand). */
	.stepper input.zahl {
		width: 3.5em;
		min-width: 0;
		min-height: 44px;
		padding: 0;
		border: none;
		border-inline: 1.5px solid var(--farbe-linie);
		border-radius: 0;
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-align: center;
		appearance: textfield;
		-moz-appearance: textfield;
	}
	.stepper input.zahl::-webkit-inner-spin-button,
	.stepper input.zahl::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}
	.stepper input.zahl:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
</style>
