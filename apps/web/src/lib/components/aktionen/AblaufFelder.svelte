<script lang="ts">
	import { tick } from 'svelte';
	import { AKTION_GRENZEN, type Programmpunkt } from '#lib/aktionEingabe.ts';
	import Icon from '#lib/components/Icon.svelte';

	/* Programmpunkte einer Aktion: je Zeile wann und was, Zeilen kommen und gehen. */
	let { punkte = $bindable() }: { punkte: Programmpunkt[] } = $props();
	const uid = $props.id();

	const fokus = (id: string) => tick().then(() => document.getElementById(id)?.focus());
	function dazu() {
		punkte.push({ wann: '', was: '' });
		fokus(`wann-${uid}-${punkte.length - 1}`);
	}
	function weg(i: number) {
		punkte.splice(i, 1);
		fokus(punkte.length ? `was-${uid}-${Math.min(i, punkte.length - 1)}` : `dazu-${uid}`);
	}
</script>

{#if punkte.length}
	<ol>
		{#each punkte as punkt, i (i)}
			<li>
				<input
					id="wann-{uid}-{i}"
					type="text"
					aria-label="Punkt {i + 1}: Wann"
					placeholder="8:30"
					maxlength={AKTION_GRENZEN.wann}
					autocomplete="off"
					bind:value={punkt.wann}
				/>
				<input
					id="was-{uid}-{i}"
					type="text"
					aria-label="Punkt {i + 1}: Was"
					placeholder="Treffpunkt am Kirchenplatz"
					maxlength={AKTION_GRENZEN.was}
					autocomplete="off"
					bind:value={punkt.was}
				/>
				<button
					type="button"
					class="weg"
					aria-label="Punkt {i + 1} entfernen"
					title="Entfernen"
					onclick={() => weg(i)}><Icon name="x" groesse={18} /></button
				>
			</li>
		{/each}
	</ol>
{/if}
<button type="button" class="dazu" id="dazu-{uid}" onclick={dazu}
	><Icon name="plus" groesse={18} />Punkt hinzufügen</button
>

<style>
	ol {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: 5.5rem minmax(0, 1fr) 44px;
		gap: var(--abstand-2);
		align-items: center;
	}
	input {
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	button {
		font: inherit;
		cursor: pointer;
	}
	.weg {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text-leise);
	}
	.weg:hover {
		background: var(--flaeche-zart);
		color: var(--text);
	}
	.dazu {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 4px;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.dazu:hover {
		background: var(--flaeche-zart);
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
