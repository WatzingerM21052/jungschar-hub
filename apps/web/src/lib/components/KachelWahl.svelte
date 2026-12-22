<script lang="ts" generics="T extends string">
	import Icon from './Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Auswahl als Kacheln mit Icon und Wort (13.12., aus dem Minis-Dialog
	 * „Extra“ übernommen): für wenige Möglichkeiten, die man auf einen Blick
	 * sehen soll (Art, Ort). Echte Radios liegen unsichtbar über der ganzen
	 * Kachel, also Pfeiltasten wie bei jeder Radiogruppe. Optional ein kurzer
	 * Satz unter dem Wort. Hover und Auswahl nur über Farbe, kein `transform`.
	 */
	let {
		bezeichnung,
		optionen,
		wert = $bindable()
	}: {
		bezeichnung: string;
		optionen: readonly { wert: T; text: string; icon: IconName; hinweis?: string }[];
		wert: T;
	} = $props();
	const uid = $props.id();
</script>

<div class="kachel-wahl">
	<span class="legende" id="kw-{uid}">{bezeichnung}</span>
	<div
		class="kacheln"
		role="radiogroup"
		aria-labelledby="kw-{uid}"
		style:--spalten={optionen.length}
	>
		{#each optionen as o (o.wert)}
			<label class="kachel">
				<input type="radio" name="kw-{uid}" value={o.wert} bind:group={wert} />
				<span class="icon" aria-hidden="true"><Icon name={o.icon} groesse={18} /></span>
				<span class="wort">{o.text}</span>
				{#if o.hinweis}<span class="hinweis">{o.hinweis}</span>{/if}
			</label>
		{/each}
	</div>
</div>

<style>
	.kachel-wahl {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
		container-type: inline-size;
	}
	.legende {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.kacheln {
		display: grid;
		grid-template-columns: repeat(var(--spalten), minmax(0, 1fr));
		gap: 6px;
	}
	.kachel {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 56px;
		padding: 6px 4px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		font-size: var(--text-klein);
		font-weight: 500;
		text-align: center;
		line-height: 1.2;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.kachel input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.kachel:hover {
		border-color: var(--akzent);
	}
	.kachel:has(input:checked) {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
		box-shadow: inset 0 0 0 1px var(--akzent);
		font-weight: 700;
	}
	.kachel:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.icon {
		display: flex;
		color: var(--akzent);
	}
	.wort {
		max-width: 100%;
		overflow-wrap: anywhere;
	}
	.hinweis {
		font-size: var(--text-etikett);
		font-weight: 400;
		color: var(--text-leise);
	}
	@container (max-width: 300px) {
		.hinweis {
			display: none;
		}
	}
</style>
