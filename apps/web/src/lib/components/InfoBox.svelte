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
		border-radius: 18px;
		padding: 14px 16px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 14px;
		line-height: 1.5;
	}
	.info.info {
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.info.achtung {
		background: #fdecea;
		color: #7a1c14;
	}
	.info.gut {
		background: #e3f1e4;
		color: #1f4a22;
	}
	strong {
		font-size: 15px;
	}
</style>
