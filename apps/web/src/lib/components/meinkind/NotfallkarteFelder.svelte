<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import type { KindErnaehrung, Kontaktperson } from '#lib/verwaltung/modell.ts';
	import type { KontaktFehler } from '#lib/verwaltung/notfallForm.ts';

	/* Felder der Notfallkarte, gleich für die Testversion und das echte Konto. */
	let {
		id,
		fehler,
		kontakte = $bindable(),
		auswahl = $bindable(),
		medikamente = $bindable(),
		ernaehrung = $bindable()
	}: {
		id: string;
		fehler: readonly KontaktFehler[];
		kontakte: Kontaktperson[];
		auswahl: AllergenId[];
		medikamente: string;
		ernaehrung: KindErnaehrung | '';
	} = $props();
	const ernaehrungen: KindErnaehrung[] = ['isst alles', 'vegetarisch', 'vegan'];
</script>

<div class="formular">
	{#each kontakte as k, i (i)}
		<fieldset>
			<legend
				>Kontakt {i + 1}{#if i === 1}<span class="optional">&nbsp;(freiwillig)</span>{/if}</legend
			>
			<Feld id="notfall-name-{i}-{id}" label="Name" pflicht fehler={fehler[i]?.name}>
				{#snippet children(a)}
					<input {...a} type="text" autocomplete="off" bind:value={k.name} />
				{/snippet}
			</Feld>
			<Feld id="notfall-beziehung-{i}-{id}" label="Beziehung" hilfe="z. B. Mama, Opa">
				{#snippet children(a)}
					<input {...a} type="text" autocomplete="off" bind:value={k.beziehung} />
				{/snippet}
			</Feld>
			<Feld id="notfall-telefon-{i}-{id}" label="Telefon" pflicht fehler={fehler[i]?.telefon}>
				{#snippet children(a)}
					<input {...a} type="tel" autocomplete="off" bind:value={k.telefon} />
				{/snippet}
			</Feld>
		</fieldset>
	{/each}

	<fieldset>
		<legend>Allergien</legend>
		<p class="hilfe">Die 14 Hauptallergene. Nichts angekreuzt heißt: keine bekannt.</p>
		<div class="allergene">
			{#each allergene as a (a.id)}
				<label class="haken">
					<input type="checkbox" value={a.id} bind:group={auswahl} />
					<span>{a.name}</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<Feld id="notfall-medikamente-{id}" label="Medikamente" hilfe="z. B. Asthmaspray im Rucksack">
		{#snippet children(a)}
			<input {...a} type="text" autocomplete="off" maxlength="120" bind:value={medikamente} />
		{/snippet}
	</Feld>

	<Feld id="notfall-ernaehrung-{id}" label="Ernährung">
		{#snippet children(a)}
			<Klappwahl
				{...a}
				art="feld"
				wert={ernaehrung}
				optionen={[
					{ wert: '', text: 'Keine Angabe' },
					...ernaehrungen.map((e) => ({ wert: e, text: e }))
				]}
				onwahl={(w) => (ernaehrung = w as typeof ernaehrung)}
			/>
		{/snippet}
	</Feld>
</div>

<style>
	.formular {
		display: grid;
		gap: var(--abstand-4);
		color: var(--text);
	}
	fieldset {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-3) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		display: grid;
		gap: var(--abstand-3);
		min-width: 0;
	}
	legend {
		padding: 0 var(--abstand-1);
		font-weight: 700;
	}
	.optional {
		font-weight: 400;
		color: var(--text-leise);
	}
	.hilfe {
		margin: -4px 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.allergene {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
		gap: var(--abstand-1) var(--abstand-2);
	}
	.haken {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		cursor: pointer;
		line-height: 1.25;
	}
	.haken input {
		width: 22px;
		height: 22px;
		flex-shrink: 0;
		margin: 0;
		accent-color: var(--akzent);
	}
</style>
