<script lang="ts">
	import type { Snippet } from 'svelte';
	import MinisGeladen from '#lib/components/minis/MinisGeladen.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<MinisGeladen>{@render children()}</MinisGeladen>
