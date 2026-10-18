<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { gruppeBearbeiten } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { ALTER_MAX, GRUPPENNAME_MAX, gruppeEingabeFehler } from '#lib/verwaltung/gruppen.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Gruppe bearbeiten: Name, Symbol und Altersbereich. Dieselbe Prüfung wie im
	 * Zustand (`gruppeEingabeFehler`), Fehler erst nach dem ersten Speichern.
	 */
	let { gruppe }: { gruppe: Verwaltungsgruppe } = $props();

	const uid = $props.id();
	let offen = $state(false);
	let name = $state('');
	let symbol = $state('');
	let alterVon = $state<number | null>(null);
	let alterBis = $state<number | null>(null);
	let versucht = $state(false);

	const fehler = $derived(
		versucht ? gruppeEingabeFehler({ name, symbol, alterVon, alterBis }) : {}
	);

	function oeffnen() {
		name = gruppe.name;
		symbol = gruppe.symbol ?? '';
		alterVon = gruppe.alterVon;
		alterBis = gruppe.alterBis;
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		const f = gruppeEingabeFehler({ name, symbol, alterVon, alterBis });
		const erstes = f.name ? 'name' : f.symbol ? 'symbol' : f.alter ? 'von' : undefined;
		if (!erstes) return true;
		document.getElementById(`${erstes}-${uid}`)?.focus();
		return false;
	}

	function speichern() {
		if (gruppeBearbeiten(gruppe.id, { name, symbol, alterVon, alterBis }))
			melden('Gruppe gespeichert.');
	}
</script>

<Knopf onclick={oeffnen}>Gruppe bearbeiten</Knopf>

<Bestaetigung
	bind:offen
	titel="Gruppe bearbeiten"
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={speichern}
>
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
		<Feld
			id="symbol-{uid}"
			label="Symbol"
			hilfe="Ein Emoji, zum Beispiel 🦊"
			fehler={fehler.symbol}
		>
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
</Bestaetigung>

<style>
	.felder {
		display: grid;
		gap: 14px;
	}
	.felder :global(input.symbol) {
		max-width: 120px;
	}
	.alter {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: 6px;
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: 6px;
		font-weight: 700;
		font-size: 14px;
		color: var(--text);
	}
	.paar {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.paar :global(label) {
		font-weight: 400;
		color: var(--text-leise);
	}
	.hilfe {
		font-size: 13px;
		color: var(--text-leise);
	}
	.fehler {
		font-size: 14px;
		font-weight: 700;
		color: var(--farbe-warnung);
	}
</style>
