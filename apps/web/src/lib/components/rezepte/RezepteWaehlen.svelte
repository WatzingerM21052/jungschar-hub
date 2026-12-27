<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RezeptBild from './RezeptBild.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { rezepteSuchen } from '#lib/rezepte/suche.ts';

	/*
	 * Rezepte für eine Sammlung wählen (E2c): Haken je Rezept, Suche, höchstens
	 * 60 auf einmal sichtbar (jede Größe). Archivierte stehen nur da, wenn sie
	 * schon drin sind. Übernommen wird erst mit „Übernehmen“.
	 */
	let {
		offen = $bindable(false),
		titel,
		gewaehlt,
		onuebernehmen
	}: {
		offen?: boolean;
		titel: string;
		gewaehlt: string[];
		onuebernehmen: (ids: string[]) => void;
	} = $props();
	const uid = $props.id();
	const HOECHSTENS = 60;
	let suche = $state('');
	let auswahl = $state<string[]>([]);
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			auswahl = [...gewaehlt];
			suche = '';
		}
		warOffen = offen;
	});
	const kandidaten = $derived(
		demo.rezepte
			.filter((r) => !r.archiviert || gewaehlt.includes(r.id))
			.toSorted((a, b) => a.name.localeCompare(b.name, 'de'))
	);
	const treffer = $derived.by(() => {
		const gefunden = rezepteSuchen(kandidaten, suche);
		return gefunden.treffer.slice(0, gefunden.imNamen);
	});
	function umschalten(id: string, an: boolean) {
		auswahl = an ? [...auswahl, id] : auswahl.filter((x) => x !== id);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="plus"
	{titel}
	erklaerung="{auswahl.length} gewählt"
	bestaetigenText="Übernehmen"
	onbestaetigen={() => onuebernehmen(auswahl)}
>
	<label class="suche">
		<Icon name="search" groesse={18} />
		<span class="unsichtbar">Rezepte durchsuchen</span>
		<input id="{uid}-suche" type="search" placeholder="Rezept suchen …" bind:value={suche} />
	</label>
	{#if treffer.length}
		<ul class="liste">
			{#each treffer.slice(0, HOECHSTENS) as r (r.id)}
				<li>
					<label class="zeile">
						<input
							type="checkbox"
							checked={auswahl.includes(r.id)}
							onchange={(e) => umschalten(r.id, e.currentTarget.checked)}
						/>
						<span class="mini"><RezeptBild rezept={r} form="mini" /></span>
						<span class="name"
							>{r.name}{#if r.archiviert}<span class="leise"> · im Archiv</span>{/if}</span
						>
					</label>
				</li>
			{/each}
		</ul>
		{#if treffer.length > HOECHSTENS}
			<p class="leise">
				{treffer.length - HOECHSTENS} weitere: genauer suchen, um sie zu sehen.
			</p>
		{/if}
	{:else}
		<p class="leise">Kein Rezept passt zur Suche.</p>
	{/if}
</Bestaetigung>

<style>
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		margin-bottom: var(--abstand-2);
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 42px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: 50vh;
		overflow: auto;
	}
	.zeile {
		display: grid;
		grid-template-columns: 24px 44px minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-2);
		min-height: 56px;
		padding: 4px;
		border-bottom: 1px solid var(--farbe-linie);
		cursor: pointer;
	}
	.zeile input {
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	.mini {
		width: 44px;
		height: 44px;
		overflow: hidden;
		border-radius: var(--radius-klein);
	}
	.name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		font-weight: 400;
	}
</style>
