<script lang="ts">
	import type { Snippet } from 'svelte';
	import Seitenleiste from './Seitenleiste.svelte';
	import UntereNavigation from './UntereNavigation.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="rahmen">
	<div class="nur-pc"><Seitenleiste /></div>
	<main class="inhalt">
		{@render children()}
	</main>
	<div class="nur-handy"><UntereNavigation /></div>
</div>

<style>
	.rahmen {
		min-height: 100vh;
	}
	.inhalt {
		padding: 28px 18px 110px;
		max-width: 1180px;
	}
	.nur-pc {
		display: none;
	}

	/* Ab Tablet quer / PC: Seitenleiste statt unterer Leiste. */
	@media (min-width: 960px) {
		.rahmen {
			display: grid;
			grid-template-columns: 260px minmax(0, 1fr);
			gap: 8px;
			padding: 16px;
		}
		.nur-pc {
			display: block;
		}
		.nur-handy {
			display: none;
		}
		.inhalt {
			padding: 22px 28px 40px;
		}
	}
</style>
