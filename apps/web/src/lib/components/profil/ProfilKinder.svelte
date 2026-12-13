<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { FamilienKind } from '#lib/demo/familie.svelte.ts';
	import { PROFIL_KINDER_ZUERST } from '#lib/profil.ts';

	/*
	 * Liste der Kinder für alle Profil-Formen: bei vielen Kindern erst eine
	 * Auswahl, dann „Alle zeigen“. Wie ein Kind aussieht, bestimmt die Form.
	 */
	let {
		kinder,
		eintrag,
		klasse = ''
	}: {
		kinder: readonly FamilienKind[];
		eintrag: Snippet<[FamilienKind]>;
		klasse?: string;
	} = $props();
	let alle = $state(false);
	const sichtbar = $derived(alle ? kinder : kinder.slice(0, PROFIL_KINDER_ZUERST));
</script>

<ul class={klasse}>
	{#each sichtbar as kind (kind.id)}<li>{@render eintrag(kind)}</li>{/each}
</ul>
{#if kinder.length > PROFIL_KINDER_ZUERST}
	<button type="button" class="mehr" aria-expanded={alle} onclick={() => (alle = !alle)}>
		{alle ? 'Weniger zeigen' : `Alle ${kinder.length} zeigen`}
	</button>
{/if}

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.mehr {
		justify-self: start;
		margin-top: var(--abstand-2);
		min-height: 40px;
		padding: 6px 14px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.mehr:hover {
		border-color: var(--akzent);
	}
	.mehr:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
</style>
