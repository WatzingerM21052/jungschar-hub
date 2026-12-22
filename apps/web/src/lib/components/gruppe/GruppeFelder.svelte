<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import { ALTER_MAX, GRUPPENNAME_MAX } from '#lib/verwaltung/gruppen.ts';

	/*
	 * Die Felder einer Gruppe (Name, Symbol, Alter von/bis), gemeinsam für
	 * „Gruppe bearbeiten“ und „Gruppe anlegen“. Die Ids lauten `name-{uid}`,
	 * `symbol-{uid}` und `von-{uid}`, damit der Dialog bei einem Fehler das
	 * erste falsche Feld fokussieren kann.
	 */
	let {
		uid,
		name = $bindable(),
		symbol = $bindable(),
		alterVon = $bindable(),
		alterBis = $bindable(),
		fehler
	}: {
		uid: string;
		name: string;
		symbol: string;
		alterVon: number | null;
		alterBis: number | null;
		fehler: { name?: string; symbol?: string; alter?: string };
	} = $props();
</script>

<div class="felder">
	<Feld
		id="name-{uid}"
		label="Name"
		pflicht
		hilfe="Höchstens {GRUPPENNAME_MAX} Zeichen"
		fehler={fehler.name}
	>
		{#snippet children(a)}
			<input {...a} type="text" autocomplete="off" bind:value={name} />
		{/snippet}
	</Feld>
	<Feld id="symbol-{uid}" label="Symbol" hilfe="Ein Emoji, zum Beispiel 🦊" fehler={fehler.symbol}>
		{#snippet children(a)}
			<input {...a} type="text" autocomplete="off" class="symbol" bind:value={symbol} />
		{/snippet}
	</Feld>
	<fieldset
		class="alter"
		aria-describedby={fehler.alter ? `alter-${uid}-fehler` : `alter-${uid}-hilfe`}
	>
		<legend>Alter in Jahren</legend>
		<div class="paar">
			<Feld id="von-{uid}" label="von" pflicht>
				{#snippet children(a)}
					<input
						{...a}
						type="number"
						inputmode="numeric"
						min="0"
						max={ALTER_MAX}
						step="1"
						aria-invalid={fehler.alter ? 'true' : undefined}
						bind:value={alterVon}
					/>
				{/snippet}
			</Feld>
			<Feld id="bis-{uid}" label="bis" pflicht>
				{#snippet children(a)}
					<input
						{...a}
						type="number"
						inputmode="numeric"
						min="0"
						max={ALTER_MAX}
						step="1"
						aria-invalid={fehler.alter ? 'true' : undefined}
						bind:value={alterBis}
					/>
				{/snippet}
			</Feld>
		</div>
		{#if fehler.alter}
			<span class="fehler" id="alter-{uid}-fehler">{fehler.alter}</span>
		{:else}
			<span class="hilfe" id="alter-{uid}-hilfe">Ganze Jahre von 0 bis {ALTER_MAX}.</span>
		{/if}
	</fieldset>
</div>

<style>
	.felder {
		display: grid;
		gap: var(--abstand-3);
	}
	.felder :global(input.symbol) {
		max-width: 120px;
	}
	.alter {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: var(--abstand-1);
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: var(--text-mittel);
		color: var(--text);
	}
	.paar {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--abstand-3);
	}
	.paar :global(label) {
		font-weight: 400;
		color: var(--text-leise);
	}
	.hilfe {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
</style>
