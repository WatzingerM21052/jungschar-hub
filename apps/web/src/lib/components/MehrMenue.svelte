<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	type Eintrag = { text: string; aktion: () => void; gefahr?: boolean };
	let { bezeichnung, eintraege }: { bezeichnung: string; eintraege: Eintrag[] } = $props();

	let offen = $state(false);
	let wurzel = $state<HTMLElement>();
	let ausloeser = $state<HTMLButtonElement>();
	const uid = $props.id();
	const listeId = `mehr-${uid}`;

	function schliessen() {
		offen = false;
		ausloeser?.focus();
	}
	function waehlen(e: Eintrag) {
		schliessen();
		e.aktion();
	}
</script>

<svelte:window
	onclick={(ev) => {
		if (offen && wurzel && !wurzel.contains(ev.target as Node)) offen = false;
	}}
	onkeydown={(ev) => {
		if (offen && ev.key === 'Escape') {
			ev.preventDefault();
			schliessen();
		}
	}}
/>

<div class="mehr" bind:this={wurzel}>
	<button
		bind:this={ausloeser}
		type="button"
		class="ausloeser"
		aria-expanded={offen}
		aria-controls={listeId}
		aria-label="Weitere Aktionen: {bezeichnung}"
		onclick={() => (offen = !offen)}><Icon name="ellipsis" groesse={20} /></button
	>
	{#if offen}
		<ul id={listeId} class="liste">
			{#each eintraege as e (e.text)}
				<li>
					<button type="button" class:gefahr={e.gefahr} onclick={() => waehlen(e)}>{e.text}</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.mehr {
		position: relative;
		display: inline-block;
	}
	.ausloeser {
		width: 44px;
		height: 44px;
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text-leise);
		font-size: 22px;
		line-height: 1;
		cursor: pointer;
	}
	.ausloeser[aria-expanded='true'],
	.ausloeser:hover {
		background: var(--akzent-hell);
		color: var(--text);
	}
	.liste {
		position: absolute;
		right: 0;
		top: calc(100% + 4px);
		z-index: 20;
		min-width: 220px;
		/* Einträge möglichst einzeilig, aber nie breiter als der Bildschirm. */
		width: max-content;
		max-width: min(320px, calc(100vw - 32px));
		margin: 0;
		padding: var(--abstand-1);
		list-style: none;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		box-shadow: 0 12px 30px rgba(11, 74, 80, 0.18);
	}
	.liste button {
		width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: none;
		border-radius: var(--radius-klein);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.liste button:hover,
	.liste button:focus-visible {
		background: var(--akzent-hell);
	}
	.liste .gefahr {
		color: var(--warnung);
		font-weight: 700;
	}
</style>
