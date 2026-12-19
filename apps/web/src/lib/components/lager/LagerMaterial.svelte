<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import MaterialMarke from '#lib/components/material/MaterialMarke.svelte';
	import type { ListenPunkt } from '#lib/demo/gruppenstunden.ts';

	/*
	 * Gesamtmaterial des Lagers (Block E1): jede Zeile einmal, darunter woher
	 * sie kommt (Tag und Block, Plan B eigens genannt). Die Leitung sieht
	 * „haben wir / fehlt“ aus der geltenden Materialkiste. Abhaken gilt nur
	 * am Gerät und nur, solange die Seite offen ist (Packen vor dem Lager).
	 */
	let { liste }: { liste: ListenPunkt[] } = $props();
	const uid = $props.id();
	let abgehakt = $state<string[]>([]);
	// Am Handy nie lange scrollen: erst zwölf, dann alle (jede Größe passt).
	const MAX = 12;
	let alle = $state(false);
	const sichtbar = $derived(alle ? liste : liste.slice(0, MAX));
</script>

{#if liste.length === 0}
	<p class="leer">Noch kein Material: Es kommt mit den Ideen und eigenen Punkten.</p>
{:else}
	<p class="stand" id="{uid}-stand">
		{abgehakt.length} von {liste.length} eingepackt
	</p>
	<ul class="material" aria-describedby="{uid}-stand">
		{#each sichtbar as m (m.text)}
			<li>
				<label>
					<input
						type="checkbox"
						checked={abgehakt.includes(m.text)}
						onchange={(e) =>
							(abgehakt = e.currentTarget.checked
								? [...abgehakt, m.text]
								: abgehakt.filter((x) => x !== m.text))}
					/>
					<span class="text">
						<span class="zeile">{m.text} <MaterialMarke zeile={m.text} /></span>
						<small>{m.spiele.join(' · ')}</small>
					</span>
				</label>
			</li>
		{/each}
	</ul>
	{#if liste.length > MAX}
		<button type="button" class="mehr" aria-expanded={alle} onclick={() => (alle = !alle)}>
			<Icon name={alle ? 'chevron-up' : 'chevron-down'} groesse={16} />
			{alle ? 'Weniger zeigen' : `Alle ${liste.length} zeigen`}
		</button>
	{/if}
{/if}

<style>
	.leer,
	.stand {
		margin: 0 0 var(--abstand-2);
		font-size: 14px;
		color: var(--text-leise);
	}
	.material {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 4px 16px;
	}
	label {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		min-height: 44px;
		padding: 6px 0;
		cursor: pointer;
	}
	input {
		flex: none;
		width: 20px;
		height: 20px;
		margin-top: 2px;
		accent-color: var(--akzent);
	}
	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.zeile {
		overflow-wrap: anywhere;
	}
	small {
		font-size: 12px;
		color: var(--text-leise);
	}
	label:has(input:checked) .zeile {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.mehr {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		margin-top: var(--abstand-2);
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
</style>
