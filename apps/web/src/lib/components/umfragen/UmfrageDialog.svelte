<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import GruppenPunkt from '#lib/components/GruppenPunkt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { briefGruppenErlaubt } from '#lib/demo/elternbriefeAktionen.svelte.ts';
	import { umfrageStarten } from '#lib/demo/umfragen.svelte.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { neueKennung } from '#lib/kennung.ts';
	import { tagPlus } from '#lib/minis/dienstwochen.ts';
	import { UMFRAGE_GRENZEN as G, umfrageGeprueft } from '#lib/umfragen.ts';

	let { offen = $bindable(false) }: { offen?: boolean } = $props();
	const uid = $props.id();
	const heute = $derived(tagSchluessel(demoJetzt()));
	const erlaubt = $derived(briefGruppenErlaubt());
	const gruppen = $derived(demo.gruppen.filter((g) => erlaubt.includes(g.id)));

	const leer = () => ({
		frage: '',
		antworten: ['Ja', 'Nein'],
		mehrfach: false,
		bis: tagPlus(heute, 7),
		gruppen: [...erlaubt]
	});
	let form = $state(leer());
	let id = '';
	let fehler = $state('');
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			form = leer();
			id = neueKennung('umfrage');
			fehler = '';
		}
		warOffen = offen;
	});

	async function dazu() {
		form.antworten.push('');
		await tick();
		document.getElementById(`antwort-${form.antworten.length - 1}-${uid}`)?.focus();
	}
	function umschalten(g: string) {
		form.gruppen = form.gruppen.includes(g)
			? form.gruppen.filter((x) => x !== g)
			: [...form.gruppen, g];
	}
	function pruefen() {
		const antworten = form.antworten.map((a) => a.trim()).filter(Boolean);
		fehler = umfrageGeprueft($state.snapshot(form), heute)
			? ''
			: !form.frage.trim()
				? 'Was willst du fragen?'
				: antworten.length < 2
					? 'Es braucht mindestens zwei Antworten.'
					: new Set(antworten).size < antworten.length
						? 'Zwei Antworten sind gleich.'
						: !form.gruppen.length
							? 'Wähle mindestens eine Gruppe.'
							: `Das Ende muss in den nächsten ${G.tage} Tagen liegen.`;
		return !fehler;
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="list-checks"
	titel="Neue Umfrage"
	bestaetigenText="Starten"
	rueckmeldung="speichern"
	{pruefen}
	absenden={() => umfrageStarten($state.snapshot(form), id)}
	onbestaetigen={() => {}}
>
	<div class="felder">
		<Feld id="frage-{uid}" label="Frage" pflicht>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.frage}
					autocomplete="off"
					placeholder="z. B. Wohin geht der Ausflug?"
					bind:value={form.frage}
				/>
			{/snippet}
		</Feld>
		<fieldset>
			<legend>Antworten</legend>
			{#each form.antworten, i (i)}
				<div class="zeile">
					<input
						id="antwort-{i}-{uid}"
						type="text"
						maxlength={G.antwort}
						autocomplete="off"
						aria-label="Antwort {i + 1}"
						bind:value={form.antworten[i]}
					/>
					{#if form.antworten.length > 2}
						<button
							type="button"
							class="weg"
							aria-label="Antwort {i + 1} entfernen"
							onclick={() => form.antworten.splice(i, 1)}><Icon name="x" groesse={18} /></button
						>
					{/if}
				</div>
			{/each}
			{#if form.antworten.length < G.antworten}
				<Knopf onclick={dazu}><Icon name="plus" groesse={18} />Antwort dazu</Knopf>
			{/if}
		</fieldset>
		<Schalter id="mehrfach-{uid}" label="Mehrere Antworten möglich" bind:an={form.mehrfach} />
		<Feld id="bis-{uid}" label="Bis" pflicht>
			{#snippet children(a)}
				<input {...a} type="date" min={heute} max={tagPlus(heute, G.tage)} bind:value={form.bis} />
			{/snippet}
		</Feld>
		{#if gruppen.length > 1}
			<fieldset>
				<legend>Für</legend>
				<div class="gruppen">
					{#each gruppen as g (g.id)}
						<button
							type="button"
							class="chip"
							aria-pressed={form.gruppen.includes(g.id)}
							onclick={() => umschalten(g.id)}
							><GruppenPunkt gruppe={g.id} groesse={8} /> {g.name}</button
						>
					{/each}
				</div>
			</fieldset>
		{/if}
		{#if fehler}<p class="fehler" role="alert">
				<Icon name="circle-alert" groesse={16} />
				{fehler}
			</p>{/if}
	</div>
</Bestaetigung>

<style>
	.felder,
	fieldset {
		display: grid;
		gap: var(--abstand-3);
	}
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
		gap: var(--abstand-2);
		justify-items: start;
	}
	legend {
		margin-bottom: var(--abstand-2);
		padding: 0;
		font-weight: 700;
	}
	.zeile {
		display: flex;
		gap: var(--abstand-2);
		width: 100%;
	}
	.zeile input {
		flex: 1;
		min-width: 0;
		min-height: 44px;
		box-sizing: border-box;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.weg {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.gruppen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
	}
	.chip[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		font-weight: 700;
	}
	:is(input, .weg, .chip):focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.fehler {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
		color: var(--fehler-text, var(--text));
		font-weight: 700;
	}
</style>
