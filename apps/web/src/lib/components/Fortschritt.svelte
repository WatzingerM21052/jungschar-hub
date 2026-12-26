<script lang="ts">
	import { belegung, platzStand, belegungText } from '#lib/demo/daten.ts';

	let { angemeldet, plaetze }: { angemeldet: number; plaetze: number } = $props();
	const prozent = $derived(belegung({ angemeldet, plaetze }));
</script>

<div class="fortschritt">
	<div
		class="balken"
		role="progressbar"
		aria-valuemin={0}
		aria-valuemax={plaetze}
		aria-valuenow={platzStand({ angemeldet, plaetze }).fix}
		aria-label="Belegte Plätze"
	>
		<div class="fuellung" style="width: {prozent}%"></div>
	</div>
	<span class="text">{belegungText({ angemeldet, plaetze })}</span>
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
	/*
	 * Beim Erscheinen füllt sich der Balken einmal von links, bei Änderungen
	 * gleitet er mit (User 28.11.). Ohne Bewegung steht er sofort.
	 */
	.fuellung {
		height: 100%;
		border-radius: inherit;
		background: var(--zweit-akzent);
		transition: width 0.5s cubic-bezier(0.3, 0, 0.2, 1);
		animation: fuellen 0.8s cubic-bezier(0.3, 0, 0.2, 1) 0.1s backwards;
	}
	@keyframes fuellen {
		from {
			width: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fuellung {
			transition: none;
			animation: none;
		}
	}
	.text {
		font-size: var(--text-klein);
		color: var(--text-leise);
		font-variant-numeric: tabular-nums;
	}
</style>
