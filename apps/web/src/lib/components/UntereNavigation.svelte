<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import { handyNavigation, istAktiv, ohneBasis } from '#lib/navigation.ts';

	const pfadOhneBasis = $derived(ohneBasis(page.url.pathname, resolve('/')));
</script>

<nav class="untere-navigation" aria-label="Hauptnavigation">
	{#each handyNavigation as eintrag (eintrag.id)}
		<a
			href={resolve(eintrag.pfad as '/')}
			class:aktiv={istAktiv(eintrag.pfad, pfadOhneBasis)}
			aria-current={istAktiv(eintrag.pfad, pfadOhneBasis) ? 'page' : undefined}
		>
			<Icon name={eintrag.icon} groesse={20} />
			<span>{eintrag.label}</span>
		</a>
	{/each}
</nav>

<style>
	.untere-navigation {
		position: fixed;
		left: 12px;
		right: 12px;
		bottom: calc(12px + env(safe-area-inset-bottom, 0px));
		display: flex;
		justify-content: space-between;
		gap: 2px;
		background: var(--navigation);
		border-radius: var(--radius-pille);
		padding: 6px;
		box-shadow: 0 8px 24px rgba(11, 74, 80, 0.25);
		z-index: 10;
	}
	a {
		flex: 1 1 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 48px;
		border-radius: var(--radius-pille);
		color: var(--navigation-text);
		text-decoration: none;
		font-size: 11px;
		font-weight: 700;
	}
	a.aktiv {
		background: var(--akzent-hell);
		color: var(--navigation);
	}
</style>
