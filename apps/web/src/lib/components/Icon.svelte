<script lang="ts">
	import { icons, type IconName } from '#lib/icons.ts';

	/*
	 * Line-Icon aus dem eigenen Satz (`lib/icons.ts`). Immer dekorativ
	 * (`aria-hidden`): Was Screenreader vorlesen, steht als Text daneben.
	 * `groesse` in px (Navigation, Knöpfe) oder in em (im Fließtext „1em“,
	 * dann folgt das Icon der Schriftgröße des Elements um es herum).
	 * Raster in px: 12, 14, 16, 18 (Knöpfe), 20, 24 (H-GRA-02).
	 */
	let { name, groesse = 24 }: { name: IconName; groesse?: number | `${number}em` } = $props();
</script>

<svg
	class="icon"
	width={groesse}
	height={groesse}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#each icons[name] as teil, i (i)}
		{#if typeof teil === 'string'}
			<path d={teil} />
		{:else if 'kreis' in teil}
			<circle {...teil.kreis} />
		{:else if 'rechteck' in teil}
			<rect {...teil.rechteck} />
		{:else}
			<line {...teil.linie} />
		{/if}
	{/each}
</svg>

<style>
	.icon {
		flex-shrink: 0;
		vertical-align: -0.125em;
	}
</style>
