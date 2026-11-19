<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Status-Chip im Minis-Plan der Leitung (Rework D4, Spez. §2.2 und §2.3):
	 * immer Farbe + Icon + Wort (Designbild §9.2), die Farbe trägt die Aussage
	 * nie allein. Das Icon ist Dekoration.
	 *
	 * | Ton     | Farbe | Icon           | z. B.                   |
	 * | wartet  | gelb  | clock          | wartet auf Bestätigung  |
	 * | gesucht | rot   | triangle-alert | noch ohne Vertretung    |
	 * | fehlt   | gelb  | circle-alert   | 1 Mini fehlt            |
	 * | gut     | grün  | circle-check   | vollständig             |
	 * | alle    | grau  | users          | Woche für alle          |
	 * | abgesagt| rot   | circle-x       | abgesagt (P9f2a)        |
	 */
	type StatusTon = 'wartet' | 'gesucht' | 'fehlt' | 'gut' | 'alle' | 'abgesagt';

	let { ton, text }: { ton: StatusTon; text: string } = $props();

	const icons: Record<StatusTon, IconName> = {
		wartet: 'clock',
		gesucht: 'triangle-alert',
		fehlt: 'circle-alert',
		gut: 'circle-check',
		alle: 'users',
		abgesagt: 'circle-x'
	};
</script>

<span class="status {ton}"
	><span class="icon" aria-hidden="true"><Icon name={icons[ton]} groesse={14} /></span>{text}</span
>

<style>
	.status {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 3px 10px;
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.3;
		white-space: nowrap;
	}
	.icon {
		display: inline-flex;
		flex: none;
	}
	.wartet,
	.fehlt {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.gesucht,
	.abgesagt {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.alle {
		background: var(--hintergrund);
		color: var(--text-leise);
	}
</style>
