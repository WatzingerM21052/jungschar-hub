<script lang="ts">
	import ErledigenZeile from '../minis/ErledigenZeile.svelte';

	// Nur für `minis/p9f2b.svelte.spec.ts`: eine Zeile in einer Liste.
	let { gedaempft = false }: { gedaempft?: boolean } = $props();
</script>

<ul aria-label="Sachen" style="margin:0;padding:0">
	<ErledigenZeile
		datum="2026-11-15"
		titel="Wer war da?"
		meta="So., 15. Nov. · 9:30 · Pfarrgottesdienst"
		status={{ ton: 'wartet', text: 'noch offen' }}
		{gedaempft}
	>
		{#snippet knoepfe()}<button type="button" style="min-height:44px">Abhaken</button>{/snippet}
	</ErledigenZeile>
</ul>
