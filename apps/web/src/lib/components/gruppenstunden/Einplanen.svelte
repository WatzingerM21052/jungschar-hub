<script lang="ts">
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import type { TerminProgramm } from '#lib/demo/termine.ts';
	import {
		PLAN_WOCHEN,
		naechsteTermine,
		programmSetzen,
		programmVon
	} from '#lib/demo/wochenplan.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Idee einplanen (Block C, 14.12.): Gruppenstunde oder Spielgeschichte auf
	 * einen der nächsten Termine der eigenen Gruppen legen. Die Liste zeigt je
	 * Termin, ob dort schon etwas geplant ist; vorausgewählt ist der erste
	 * freie. Ersetzen ist erlaubt und steht dabei, Rückgängig holt das Alte.
	 */
	let {
		offen = $bindable(false),
		art,
		id,
		titel
	}: {
		offen?: boolean;
		art: TerminProgramm['art'];
		id: string;
		titel: string;
	} = $props();

	const uid = $props.id();
	const termine = $derived(offen ? naechsteTermine() : []);
	let wahl = $state('');
	let fehler = $state('');
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			const liste = naechsteTermine();
			wahl = (liste.find((t) => !t.programm) ?? liste[0])?.id ?? '';
			fehler = '';
		}
		warOffen = offen;
	});

	const istHier = (t: { programm?: TerminProgramm }) =>
		t.programm?.art === art && t.programm.id === id;

	function pruefen() {
		// Ohne Termine ist der Knopf nur zum Schließen da.
		if (termine.length === 0) return true;
		const t = termine.find((x) => x.id === wahl);
		fehler = !t
			? 'Bitte einen Termin wählen.'
			: istHier(t)
				? 'Dort ist diese Idee schon geplant. Wähl einen anderen Termin.'
				: '';
		return !fehler;
	}
	function einplanen() {
		/* Nicht `termine`: Der Dialog ist beim Bestätigen schon zu, die Liste dann leer. */
		const t = demo.termine.find((x) => x.id === wahl);
		if (!t) return;
		const umkehr = programmSetzen(t.id, { art, id });
		if (!umkehr) return;
		melden(`„${titel}“ ist für ${t.titel} am ${formatTag(t.start)} geplant.`, {
			rueckgaengig: umkehr
		});
	}
</script>

<Bestaetigung
	bind:offen
	icon="calendar-plus"
	titel="Einplanen"
	erklaerung="Auf welchen Termin legst du „{titel}“? Nur die Leitung sieht, was geplant ist."
	bestaetigenText={termine.length ? 'Einplanen' : 'Schließen'}
	abbrechen={termine.length > 0}
	{pruefen}
	onbestaetigen={einplanen}
>
	{#if termine.length === 0}
		<p class="leer">
			In den nächsten {PLAN_WOCHEN} Wochen gibt es keinen Termin deiner Gruppen, den du planen kannst.
			<a href={resolve('/kalender')}>Zum Kalender</a>
		</p>
	{:else}
		<fieldset class="termine">
			<legend class="unsichtbar">Termin</legend>
			{#each termine as t (t.id)}
				{@const p = programmVon(t)}
				<label class={['termin', { gewaehlt: wahl === t.id }]}>
					<input
						type="radio"
						name="einplanen-{uid}"
						value={t.id}
						bind:group={wahl}
						onchange={() => (fehler = '')}
					/>
					<span class="datum">
						<b>{formatTag(t.start)}</b>
						<small>{formatUhrzeit(t.start)}</small>
					</span>
					<span class="was">
						<b>{t.titel}</b>
						<small>{gruppenName(t.gruppe)}</small>
					</span>
					<span class={['status', { frei: !p, hier: istHier(t) }]}>
						{#if istHier(t)}
							<Icon name="circle-check" groesse={16} /> Schon geplant
						{:else if p}
							<Icon name="notebook-pen" groesse={16} />
							{p.titel ?? 'Idee nicht mehr da'}
						{:else}
							<Icon name="circle-alert" groesse={16} /> Noch offen
						{/if}
					</span>
				</label>
			{/each}
		</fieldset>
		{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
		{@const gewaehlt = termine.find((t) => t.id === wahl)}
		{@const belegt = gewaehlt ? programmVon(gewaehlt) : null}
		{#if gewaehlt && belegt && !istHier(gewaehlt)}
			<p class="ersetzen" role="status">
				<Icon name="triangle-alert" groesse={16} />
				Ersetzt „{belegt.titel ?? 'die bisherige Idee'}“ an diesem Termin.
			</p>
		{/if}
	{/if}
</Bestaetigung>

<style>
	.fehler {
		margin: var(--abstand-2) 0 0;
		color: var(--warnung);
		font-weight: 700;
	}
	.termine {
		margin: 0;
		padding: 0;
		border: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
		max-height: min(50vh, 420px);
		overflow-y: auto;
	}
	.termin {
		/* Nicht schrumpfen, sonst wird die Statuszeile in der scrollenden Liste abgeschnitten. */
		flex: none;
		position: relative;
		display: grid;
		grid-template-columns: 6.5em minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.termin:hover {
		border-color: color-mix(in srgb, var(--akzent) 50%, var(--farbe-linie));
	}
	.termin.gewaehlt {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
	}
	.termin input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.termin:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.datum,
	.was {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.3;
	}
	small {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.was b {
		overflow-wrap: anywhere;
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		max-width: 12em;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent);
		text-align: right;
	}
	.status.frei {
		color: var(--hinweis-text);
	}
	.status.hier {
		color: var(--erfolg);
	}
	@media (max-width: 520px) {
		.termin {
			grid-template-columns: 5.5em minmax(0, 1fr);
		}
		.status {
			grid-column: 2;
			max-width: none;
			text-align: left;
		}
	}
	.ersetzen {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: var(--abstand-3) 0 0;
		color: var(--hinweis-text);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.leer {
		margin: 0;
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
