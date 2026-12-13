<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * Suchfeld der Archiv-Designs Zeitstrahl, Jahrbuch und Karteikasten
	 * (Design-Runde 13.12.): überall gleich, damit man es sofort wiederfindet.
	 * Das Kreuz leert die Suche.
	 */
	let {
		wert = $bindable(''),
		bezeichnung = 'Archiv durchsuchen',
		platzhalter = 'Suchen nach Titel, Ort, Gruppe …'
	}: { wert?: string; bezeichnung?: string; platzhalter?: string } = $props();
	const uid = $props.id();
</script>

<label class="suche" for="archiv-suche-{uid}">
	<Icon name="search" groesse={18} />
	<input
		id="archiv-suche-{uid}"
		aria-label={bezeichnung}
		type="search"
		placeholder={platzhalter}
		autocomplete="off"
		bind:value={wert}
	/>
	{#if wert}
		<button type="button" class="leeren" aria-label="Suche leeren" onclick={() => (wert = '')}>
			<Icon name="x" groesse={16} />
		</button>
	{/if}
</label>

<style>
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 46px;
		padding: 0 var(--abstand-2) 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
		box-shadow: 0 1px 2px rgb(20 40 42 / 0.06);
	}
	.suche:focus-within {
		border-color: var(--akzent);
		outline: 3px solid color-mix(in srgb, var(--akzent) 30%, transparent);
		outline-offset: 0;
	}
	input {
		flex: 1;
		min-width: 0;
		min-height: 42px;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		outline: none;
	}
	input::-webkit-search-cancel-button {
		display: none;
	}
	.leeren {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border: 0;
		border-radius: 50%;
		background: var(--flaeche-zart);
		color: var(--text);
		cursor: pointer;
	}
	.leeren:hover {
		background: var(--akzent-hell);
	}
	.leeren:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
</style>
