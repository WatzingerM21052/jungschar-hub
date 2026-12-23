<script lang="ts" generics="T extends string">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	let {
		optionen,
		wert = $bindable(),
		bezeichnung,
		titelSichtbar = true,
		umbrechen = false
	}: {
		optionen: { id: T; label: string }[];
		wert: T;
		bezeichnung: string;
		/** Aus: Der Name bleibt für Vorleser, steht aber nicht sichtbar da (D5, kompakt am Handy). */
		titelSichtbar?: boolean;
		/** Wenige feste Punkte: in die nächste Zeile statt seitlich wischen. */
		umbrechen?: boolean;
	} = $props();

	// Eigener Gruppenname, damit gleich benannte Filter sich nicht gegenseitig abwählen.
	const uid = $props.id();
	const name = `filter-${uid}`;
</script>

<!-- Überschrift, damit klar ist, wonach gefiltert wird (sichtbar, außer wo die Chips für sich sprechen). -->
<div class="filter">
	<span class={['titel', { unsichtbar: !titelSichtbar }]} id="{name}-titel">{bezeichnung}</span>
	<div
		{@attach randVerlauf}
		class={['chips', { umbrechen }]}
		role="radiogroup"
		aria-labelledby="{name}-titel"
	>
		{#each optionen as option (option.id)}
			<label class:aktiv={wert === option.id}>
				<input type="radio" {name} value={option.id} bind:group={wert} />
				{option.label}
			</label>
		{/each}
	</div>
</div>

<style>
	.filter {
		min-width: 0;
		max-width: 100%;
	}
	.titel {
		display: block;
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
		padding: 0 2px var(--abstand-1);
	}
	.titel.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
	.chips {
		display: flex;
		flex-wrap: nowrap;
		gap: var(--abstand-2);
		overflow-x: auto;
		/* Platz für den Fokusring (3 px + 2 px Abstand), sonst schneidet der
		   Scroll-Container ihn ab. Der negative Rand hält die Chips an ihrer Stelle. */
		padding: 6px;
		margin: -4px -4px 0;
		scrollbar-width: none;
	}
	.chips.umbrechen {
		flex-wrap: wrap;
	}
	label {
		position: relative;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		/* Trefferfläche mindestens 44 px (Designbrief, Rework P1). */
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		font-size: var(--text-mittel);
		font-weight: 500;
		cursor: pointer;
	}
	label.aktiv {
		background: var(--akzent-hell);
		border-color: var(--akzent);
		color: var(--text-stark);
		font-weight: 700;
	}
	input {
		position: absolute;
		opacity: 0;
		inset: 0;
		margin: 0;
		cursor: pointer;
	}
	label:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
