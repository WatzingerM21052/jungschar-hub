<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { istAktiv, leitungNavigation, ohneBasis } from '#lib/navigation.ts';

	let { children }: { children: Snippet } = $props();

	// Testversion: Wer den Leitungsbereich direkt aufruft, sieht ihn als Leitung.
	demo.rolle = 'leitung';
	// Wer zu einem anderen Konto wechselt, verlässt den Bereich.
	$effect(() => {
		if (demo.rolle !== 'leitung') goto(resolve('/'));
	});

	const pfadOhneBasis = $derived(ohneBasis(page.url.pathname, resolve('/')));
</script>

<!--
	Unter-Tabs statt weiterer Menüpunkte. Übergangsweise auch am PC, bis Paket 5
	den Bereich auf fünf Teile mit eigenen Unter-Tabs umbaut.
-->
<nav class="unter" aria-label="Leitungsbereich">
	{#each leitungNavigation as eintrag (eintrag.id)}
		{@const aktiv = istAktiv(eintrag.pfad, pfadOhneBasis, eintrag.exakt)}
		<a href={resolve(eintrag.pfad as '/')} class:aktiv aria-current={aktiv ? 'page' : undefined}>
			<Icon name={eintrag.icon} groesse={18} />{eintrag.label}
		</a>
	{/each}
</nav>

{@render children()}

<style>
	.unter {
		display: flex;
		gap: 6px;
		overflow-x: auto;
		scrollbar-width: none;
		margin: 0 -16px 14px;
		padding: 2px 16px 4px;
	}
	.unter a {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		color: var(--text);
		font-size: 14px;
		font-weight: 700;
		text-decoration: none;
		white-space: nowrap;
		flex-shrink: 0;
	}
	.unter a.aktiv {
		background: var(--navigation);
		border-color: var(--navigation);
		color: #ffffff;
	}
	@media (min-width: 960px) {
		.unter {
			flex-wrap: wrap;
			overflow: visible;
			margin: 0 0 18px;
			padding: 0;
		}
	}
</style>
