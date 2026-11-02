<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import Feld from '#lib/components/Feld.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import type { ProtokollFilter } from '#lib/verwaltung/protokoll.ts';

	/*
	 * Filter der Protokoll-Seite (Spez. §6): Person, Kind und Gruppe als
	 * Auswahl, Zeitraum als Umschalter, „Nur heikle Aktionen“ als Schalter. Am
	 * Handy klappen Person, Kind und Gruppe hinter den Knopf „Filter“ (mit
	 * Zähler aktiver Filter). Mit Kind-Filter gibt es keinen Zeitraum: Dann
	 * zeigt die Seite alle Einträge zum Kind.
	 */
	type Option = { id: string; name: string };
	let {
		personId = $bindable(''),
		kindId = $bindable(''),
		gruppeId = $bindable(''),
		zeitraum = $bindable('jahr'),
		nurHeikle = $bindable(false),
		personen,
		kinder,
		gruppen
	}: {
		personId?: string;
		kindId?: string;
		gruppeId?: string;
		zeitraum?: ProtokollFilter['zeitraum'];
		nurHeikle?: boolean;
		personen: Option[];
		kinder: Option[];
		gruppen: Option[];
	} = $props();

	const uid = $props.id();
	const breit = new MediaQuery('min-width: 720px');
	let aufgeklappt = $state(false);
	const aktive = $derived([personId, kindId, gruppeId].filter(Boolean).length);
	const auswahlZeigen = $derived(breit.current || aufgeklappt);
</script>

<div class="filter">
	{#if !breit.current}
		<button
			type="button"
			class="filter-knopf"
			aria-expanded={aufgeklappt}
			aria-controls="{uid}-auswahl"
			onclick={() => (aufgeklappt = !aufgeklappt)}
		>
			<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"
				><path
					d="M3 5h14M6 10h8M8.5 15h3"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
				/></svg
			>
			Filter{#if aktive}<span class="zaehler">{aktive}</span>{/if}
		</button>
	{/if}

	{#if auswahlZeigen}
		<div class="auswahl" id="{uid}-auswahl">
			<Feld id="{uid}-person" label="Person" pflicht>
				{#snippet children(a)}
					<select {...a} bind:value={personId}>
						<option value="">Alle Personen</option>
						{#each personen as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
					</select>
				{/snippet}
			</Feld>
			<Feld id="{uid}-kind" label="Kind" pflicht>
				{#snippet children(a)}
					<select {...a} bind:value={kindId}>
						<option value="">Alle Kinder</option>
						{#each kinder as k (k.id)}<option value={k.id}>{k.name}</option>{/each}
					</select>
				{/snippet}
			</Feld>
			<Feld id="{uid}-gruppe" label="Gruppe" pflicht>
				{#snippet children(a)}
					<select {...a} bind:value={gruppeId}>
						<option value="">Alle Gruppen</option>
						{#each gruppen as g (g.id)}<option value={g.id}>{g.name}</option>{/each}
					</select>
				{/snippet}
			</Feld>
		</div>
	{/if}

	<div class="unten">
		{#if !kindId}
			<div class="zeitraum">
				<Umschalter
					bezeichnung="Zeitraum"
					optionen={[
						{ id: 'woche', label: '7 Tage' },
						{ id: 'monat', label: '30 Tage' },
						{ id: 'jahr', label: '1 Jahr' }
					]}
					bind:wert={zeitraum}
				/>
			</div>
		{/if}
		<div class="heikel">
			<Schalter
				id="{uid}-heikel"
				label="Nur heikle Aktionen"
				beschreibung="Löschen, Rechte, Freigaben und Ähnliches"
				bind:an={nurHeikle}
			/>
			<!-- Design-Runde B2 (L-49): was „Heikel“ heißt. -->
			<Erklaerung begriff="heikel" />
		</div>
	</div>
</div>

<style>
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4) var(--abstand-4) var(--abstand-1);
		background: var(--flaeche);
		border-radius: var(--radius-gross);
	}
	.filter-knopf {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.filter-knopf[aria-expanded='true'] {
		background: var(--akzent-hell);
		border-color: var(--akzent-hell);
	}
	.zaehler {
		display: inline-grid;
		place-items: center;
		min-width: 22px;
		height: 22px;
		padding: 0 var(--abstand-1);
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: 12px;
	}
	.auswahl {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	@media (min-width: 720px) {
		.auswahl {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.unten {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-5);
	}
	.zeitraum {
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.heikel {
		flex: 1 1 260px;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.heikel :global(.schalter-zeile) {
		flex: 1;
		min-width: 0;
	}
	/* Der Schalter bringt eine Trennlinie mit, die hier nicht gebraucht wird. */
	.heikel :global(.schalter-zeile) {
		border-top: none;
	}
</style>
