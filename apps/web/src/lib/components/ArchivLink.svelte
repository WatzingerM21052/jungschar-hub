<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { ARCHIV_BEREICHE, type ArchivBereich } from '#lib/archiv.ts';

	/*
	 * Leiser Weg ins Archiv (Designplan 29.11., User: „nur Icon irgendwo“):
	 * ein Uhr-Symbol im Seitenkopf statt der Archiv-Leiste unten. Führt zur
	 * Seite „Archiv“ mit dem passenden Bereich vorgewählt. Name für
	 * Screenreader und Tooltip sagen, wohin es geht.
	 */
	let { bereich }: { bereich: ArchivBereich } = $props();
	const name = $derived(ARCHIV_BEREICHE.find((b) => b.id === bereich)?.label ?? '');
</script>

<a
	class="archiv-link"
	href="{resolve('/archiv')}?bereich={bereich}"
	aria-label="Archiv: {name}"
	title="Archiv: {name}"
>
	<Icon name="history" groesse={20} />
</a>

<style>
	.archiv-link {
		display: inline-grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		border-radius: 999px;
		color: var(--text-leise);
	}
	.archiv-link:hover {
		background: var(--farbe-linie);
		color: var(--text);
	}
	.archiv-link:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
