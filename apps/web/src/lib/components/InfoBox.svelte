<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		art = 'info',
		titel,
		children
	}: { art?: 'info' | 'achtung' | 'gut'; titel?: string; children: Snippet } = $props();
</script>

<div class="info {art}" role={art === 'achtung' ? 'note' : undefined}>
	{#if titel}<strong>{titel}</strong>{/if}
	<div>{@render children()}</div>
</div>

<style>
	.info {
		border-radius: var(--radius-mittel);
		padding: var(--abstand-3) var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-size: 14px;
		line-height: 1.5;
	}
	.info.info {
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.info.achtung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.info.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	strong {
		font-size: 15px;
	}
</style>
