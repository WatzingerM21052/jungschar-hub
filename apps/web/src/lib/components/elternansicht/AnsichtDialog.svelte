<script lang="ts">
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { ansichtGruppen, ansichtOeffnen } from '#lib/echt/ansichtWechsel.svelte.ts';
	import { ansicht } from '#lib/echt/elternansicht.ts';

	/* „Als Elternteil ansehen“: Eltern welcher Gruppe? (Entscheidung 0031) */
	let {
		offen = $bindable(false),
		ziel,
		nur
	}: {
		offen?: boolean;
		/** Seite, die sich in der Ansicht öffnet, sonst die Startseite. */
		ziel?: string;
		/** Nur diese Gruppen zur Wahl, z. B. die Empfänger eines Briefs. */
		nur?: readonly string[];
	} = $props();

	const name = $props.id();
	const gruppen = $derived(ansichtGruppen().filter((g) => !nur || nur.includes(g.id)));
	let gewaehlt = $state<string | undefined>(ansicht.jetzt?.gruppe.id);
	const gruppe = $derived(gruppen.find((g) => g.id === gewaehlt) ?? gruppen[0]);
</script>

<Bestaetigung
	bind:offen
	icon="eye"
	titel={ansicht.jetzt ? 'Andere Gruppe' : 'Als Elternteil ansehen'}
	bestaetigenText="Ansehen"
	pruefen={() => !!gruppe}
	absenden={async () => {
		const grund = await ansichtOeffnen(gruppe, ziel ?? resolve('/'));
		// Die App lädt schon neu, bis dahin bleibt der Dialog stehen.
		return grund ?? false;
	}}
>
	{#if gruppen.length}
		<fieldset>
			<legend>Eltern welcher Gruppe?</legend>
			{#each gruppen as g (g.id)}
				<label class:an={g.id === gruppe?.id}>
					<input
						type="radio"
						{name}
						value={g.id}
						checked={g.id === gruppe?.id}
						onchange={() => (gewaehlt = g.id)}
					/>
					{g.name}
				</label>
			{/each}
		</fieldset>
		<p>Du siehst ein Beispielkind, nie eine echte Familie.</p>
	{:else}
		<p>Dafür braucht es zuerst eine Gruppe.</p>
	{/if}
</Bestaetigung>

<style>
	fieldset {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		padding: 0 0 var(--abstand-2);
		color: var(--text-leise);
	}
	label {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 48px;
		box-sizing: border-box;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		font-weight: 700;
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	label:hover {
		border-color: var(--akzent);
	}
	label.an {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	label:has(:focus-visible) {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	input {
		flex: none;
		width: 20px;
		height: 20px;
		margin: 0;
		accent-color: var(--akzent);
	}
	p {
		margin: var(--abstand-3) 0 0;
		color: var(--text-leise);
	}
</style>
