<script lang="ts">
	/*
	 * Ladegerüst, solange der Server noch antwortet (25.12.): Die Umrisse der
	 * Karten stehen sofort da, damit nichts springt. `zeile` ist ein einzelner
	 * grauer Balken innerhalb einer Karte. Vorleseprogramme hören „Wird geladen“.
	 * Nur für Inhalte vom Server; alles andere ist ohnehin sofort da.
	 */
	let { karten = 3, zeile = false }: { karten?: number; zeile?: boolean } = $props();
</script>

{#if zeile}
	<span class="balken einzeln" aria-hidden="true"></span><span class="unsichtbar">Wird geladen</span
	>
{:else}
	<div class="geruest" role="status">
		<span class="unsichtbar">Wird geladen</span>
		{#each { length: karten }, i (i)}
			<div class="karte" aria-hidden="true">
				<span class="balken titel"></span>
				<span class="balken"></span>
				<span class="balken kurz"></span>
			</div>
		{/each}
	</div>
{/if}

<style>
	.geruest {
		display: grid;
		gap: var(--abstand-4);
	}
	.karte {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-5);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.balken {
		display: block;
		height: 12px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 14%, var(--flaeche));
	}
	.titel {
		width: 45%;
		height: 20px;
	}
	.kurz {
		width: 70%;
	}
	.einzeln {
		width: min(220px, 100%);
		margin: 6px 0;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: no-preference) {
		.balken {
			animation: atmen 1.4s ease-in-out infinite alternate;
		}
	}
	@keyframes atmen {
		to {
			opacity: 0.45;
		}
	}
</style>
