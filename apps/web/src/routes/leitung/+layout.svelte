<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { ohneBasis } from '#lib/navigation.ts';

	let { children }: { children: Snippet } = $props();

	// Testversion: Wer den Leitungsbereich direkt aufruft, sieht ihn als Leitung.
	demo.rolle = 'leitung';
	// Wer zu einem anderen Konto wechselt, verlässt den Bereich.
	$effect(() => {
		if (demo.rolle !== 'leitung') goto(resolve('/'));
	});

	// Keine zweite Navigationsleiste: Der Leitungsraum führt zu den Bereichen,
	// jede Unterseite hat nur einen Weg zurück.
	const imRaum = $derived(
		ohneBasis(page.url.pathname, resolve('/')).replace(/\/$/, '') === '/leitung'
	);
</script>

{#if !imRaum}
	<a class="zurueck" href={resolve('/leitung')} aria-label="Zurück zum Leitungsraum"
		><span aria-hidden="true">←</span> Leitungsraum</a
	>
{/if}

{@render children()}

<style>
	.zurueck {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		margin-bottom: 4px;
		color: var(--akzent);
		font-weight: 700;
		text-decoration: none;
	}
	.zurueck:hover {
		text-decoration: underline;
	}
</style>
