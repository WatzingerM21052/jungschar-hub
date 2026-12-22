<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { Vertretung } from '#lib/minis/dienstwochen.ts';

	/** Status einer Abmeldung auf /minis: Icon und Farbe, kurz. */
	let { v, name }: { v: Vertretung; name: (id: string | undefined) => string } = $props();
</script>

{#if v.bestaetigt}
	<span class="status gut"
		><Icon name="circle-check" groesse="1.1em" /> {name(v.uebernimmt)} übernimmt</span
	>
{:else if v.uebernimmt}
	<span class="status wartet"
		><Icon name="clock" groesse="1.1em" />
		{name(v.uebernimmt)} übernimmt, wartet auf Bestätigung</span
	>
{:else}
	<span class="status gesucht"
		><Icon name="triangle-alert" groesse="1.1em" /> Vertretung gesucht</span
	>
{/if}

<style>
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-mittel);
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.status.gut {
		color: var(--erfolg);
	}
	.status.wartet {
		color: var(--hinweis-text);
	}
	.status.gesucht {
		color: var(--warnung);
	}
</style>
