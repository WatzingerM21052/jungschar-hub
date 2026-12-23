<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Symbol from './Symbol.svelte';
	import { meineKinderStand } from '#lib/demo/leitungsraum.svelte.ts';

	/* GL zugleich Elternteil: kurzer Weg in den Familienbereich, in jeder Ansicht gleich. */
	let { heute }: { heute: string } = $props();
	const stand = $derived(meineKinderStand(heute));
</script>

{#if stand}
	<a href={resolve('/mehr/kinder')}>
		<Symbol icon="smile" ton="petrol" />
		<span class="text"><strong>Meine Kinder</strong><span>{stand}</span></span>
		<Icon name="chevron-right" groesse={18} />
	</a>
{/if}

<style>
	a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: 20px;
		color: var(--text);
		text-decoration: none;
	}
	a:hover {
		border-color: var(--akzent);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	strong {
		font-size: var(--text-lesen);
		color: var(--text);
	}
</style>
