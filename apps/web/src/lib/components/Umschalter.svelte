<script lang="ts" generics="T extends string">
	let {
		optionen,
		wert = $bindable(),
		bezeichnung,
		id,
		beschrieben,
		ungueltig = false
	}: {
		optionen: { id: T; label: string }[];
		wert: T;
		bezeichnung: string;
		id?: string;
		/** id eines Hilfe- oder Fehlertexts (aria-describedby). */
		beschrieben?: string;
		ungueltig?: boolean;
	} = $props();

	// Eigener Gruppenname je Umschalter, damit gleich benannte Umschalter
	// (z. B. in Seitenleiste und Seite) sich nicht gegenseitig abwählen.
	const uid = $props.id();
	const name = `umschalter-${uid}`;
</script>

<!-- Segment-Umschalter als echte Radio-Gruppe (Tastatur: Pfeiltasten). -->
<div
	{id}
	class="umschalter"
	role="radiogroup"
	aria-label={bezeichnung}
	aria-describedby={beschrieben}
	aria-invalid={ungueltig ? 'true' : undefined}
>
	{#each optionen as option (option.id)}
		<label class:aktiv={wert === option.id}>
			<input type="radio" {name} value={option.id} bind:group={wert} />
			{option.label}
		</label>
	{/each}
</div>

<style>
	.umschalter {
		display: inline-flex;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		padding: var(--abstand-1);
		gap: 2px;
	}
	label {
		position: relative;
		display: flex;
		align-items: center;
		/* Trefferfläche mindestens 44 px (STAND §0, Rework P1). */
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		font-weight: 700;
		font-size: 14px;
		color: var(--text-leise);
		cursor: pointer;
		white-space: nowrap;
		flex-shrink: 0;
	}
	label.aktiv {
		background: var(--navigation);
		color: var(--akzent-text);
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
