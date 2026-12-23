<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { WerkzeugTon } from '#lib/demo/werkzeuge.svelte.ts';
	import type { IconName } from '#lib/icons.ts';

	/* Icon auf einer getönten Fläche; der Ton gehört zum Bereich. Reine Dekoration. */
	let {
		icon,
		ton,
		gross = false
	}: { icon: IconName; ton: WerkzeugTon; gross?: boolean } = $props();
</script>

<span class={['symbol', ton, { gross }]} aria-hidden="true"><Icon name={icon} groesse={20} /></span>

<style>
	.symbol {
		flex: none;
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 12px;
	}
	.gross {
		width: 48px;
		height: 48px;
	}
	.petrol {
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.ocker {
		background: color-mix(in srgb, var(--farbe-ocker) 22%, var(--flaeche));
		color: var(--goldbraun);
	}
	.gelb {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.gruen {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.dunkel {
		background: color-mix(in srgb, var(--text-stark) 14%, var(--flaeche));
		color: var(--text-stark);
	}
</style>
