<script lang="ts" generics="T extends string">
	let {
		optionen,
		wert = $bindable(),
		bezeichnung
	}: { optionen: { id: T; label: string }[]; wert: T; bezeichnung: string } = $props();
</script>

<div class="chips" role="radiogroup" aria-label={bezeichnung}>
	{#each optionen as option (option.id)}
		<label class:aktiv={wert === option.id}>
			<input type="radio" name={bezeichnung} value={option.id} bind:group={wert} />
			{option.label}
		</label>
	{/each}
</div>

<style>
	.chips {
		display: flex;
		flex-wrap: nowrap;
		gap: 8px;
		overflow-x: auto;
		padding: 2px 2px 6px;
		scrollbar-width: none;
	}
	label {
		position: relative;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		min-height: 40px;
		padding: 0 16px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
	}
	label.aktiv {
		background: var(--akzent-hell);
		border-color: var(--akzent);
		color: var(--navigation);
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
