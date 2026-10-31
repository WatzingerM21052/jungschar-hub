<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { bereichBetreten } from '#lib/demo/bereich.svelte.ts';

	let { children }: { children: Snippet } = $props();

	// GL zugleich Elternteil: Im Familienbereich handelt man als Elternteil.
	// Vor dem ersten Rendern, damit nichts unter der alten Rolle protokolliert wird.
	untrack(() => bereichBetreten('familie'));
</script>

{@render children()}
