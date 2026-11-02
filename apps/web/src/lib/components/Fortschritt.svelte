<script lang="ts">
	import { belegung } from '#lib/demo/daten.ts';

	let { angemeldet, plaetze }: { angemeldet: number; plaetze: number } = $props();
	const prozent = $derived(belegung({ angemeldet, plaetze }));
</script>

<div class="fortschritt">
	<div
		class="balken"
		role="progressbar"
		aria-valuemin={0}
		aria-valuemax={plaetze}
		aria-valuenow={angemeldet}
		aria-label="Belegte Plätze"
	>
		<div class="fuellung" style="width: {prozent}%"></div>
	</div>
	<span class="text">{angemeldet} von {plaetze} Plätzen vergeben</span>
</div>

<style>
	.fortschritt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.balken {
		height: 8px;
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		overflow: hidden;
	}
	.fuellung {
		height: 100%;
		border-radius: inherit;
		background: var(--zweit-akzent);
	}
	.text {
		font-size: var(--text-klein);
		color: var(--text-leise);
		font-variant-numeric: tabular-nums;
	}
</style>
