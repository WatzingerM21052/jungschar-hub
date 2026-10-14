<script lang="ts">
	import type { Snippet } from 'svelte';
	import KopfleisteHandy from './KopfleisteHandy.svelte';
	import Meldungen from './Meldungen.svelte';
	import Seitenleiste from './Seitenleiste.svelte';
	import UntereNavigation from './UntereNavigation.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<a class="zum-inhalt" href="#inhalt">Zum Inhalt springen</a>
<div class="nur-handy"><KopfleisteHandy /></div>
<div class="rahmen">
	<div class="nur-pc"><Seitenleiste /></div>
	<main class="inhalt" id="inhalt" tabindex="-1">
		{@render children()}
	</main>
	<div class="nur-handy"><UntereNavigation /></div>
</div>
<Meldungen />

<style>
	.rahmen {
		min-height: 100vh;
	}
	.inhalt {
		padding: 8px 16px 112px;
		max-width: 1180px;
		outline: none;
	}
	.zum-inhalt {
		position: absolute;
		left: 12px;
		top: -60px;
		z-index: 20;
		background: var(--navigation);
		color: #ffffff;
		padding: 10px 16px;
		border-radius: var(--radius-pille);
		font-weight: 700;
	}
	.zum-inhalt:focus {
		top: 12px;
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
