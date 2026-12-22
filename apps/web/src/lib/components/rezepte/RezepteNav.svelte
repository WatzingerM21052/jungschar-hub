<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Zweiter Reiter der Rezepte (E2c): „Alle Rezepte“ und „Sammlungen“ als
	 * Links (eigene Seiten, Zurück-Taste geht), der aktive mit aria-current.
	 */
	let { aktuell }: { aktuell: 'alle' | 'sammlungen' } = $props();
	const alle = $derived(demo.rezepte.filter((r) => !r.archiviert).length);
</script>

<nav class="reiter" aria-label="Rezepte">
	<a href={resolve('/leitung/rezepte')} aria-current={aktuell === 'alle' ? 'page' : undefined}
		><Icon name="utensils" groesse={16} /> Alle Rezepte <span class="zahl">{alle}</span></a
	>
	<a
		href={resolve('/leitung/rezepte/sammlungen')}
		aria-current={aktuell === 'sammlungen' ? 'page' : undefined}
		><Icon name="bookmark" groesse={16} /> Sammlungen
		<span class="zahl">{demo.rezeptSammlungen.length}</span></a
	>
</nav>

<style>
	.reiter {
		display: inline-flex;
		gap: 4px;
		margin-bottom: var(--abstand-3);
		padding: 4px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	a {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border-radius: var(--radius-pille);
		color: var(--text);
		font-weight: 700;
		font-size: var(--text-lesen);
		text-decoration: none;
	}
	a:hover {
		background: color-mix(in srgb, var(--flaeche) 70%, transparent);
	}
	a[aria-current='page'] {
		background: var(--flaeche);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
	}
	.zahl {
		min-width: 22px;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 8%, transparent);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		text-align: center;
	}
	@media (max-width: 379px) {
		.reiter {
			display: flex;
		}
		a {
			flex: 1 1 auto;
			justify-content: center;
			padding: 0 8px;
			white-space: nowrap;
		}
		a > :global(svg) {
			display: none;
		}
	}
</style>
