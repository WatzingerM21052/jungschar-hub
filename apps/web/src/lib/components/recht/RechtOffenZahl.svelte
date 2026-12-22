<script lang="ts">
	import { rechtOffen, type RechtSeite } from '#lib/recht.ts';

	/* Kleine Marke „n offen“ neben einer Abschnittsüberschrift. */
	let { seite, id }: { seite: RechtSeite; id: string } = $props();
	const zahl = $derived(rechtOffen(seite).filter((o) => o.abschnitt.id === id).length);
</script>

{#if zahl}<span class="zahl" aria-hidden="true">{zahl} offen</span>{/if}

<style>
	.zahl {
		display: inline-block;
		margin-left: 8px;
		padding: 0 7px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, #c98a12 20%, transparent);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.02em;
		vertical-align: 0.2em;
		white-space: nowrap;
	}
</style>
