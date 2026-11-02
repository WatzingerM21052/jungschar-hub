<script lang="ts">
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';

	/*
	 * Farbpunkt einer Gruppe (Kalender-Monat, Legende). Die Farbe kommt aus
	 * `gruppenFarbe()`, wie der Rand der Terminzeile (B1 §1).
	 */
	let { gruppe, groesse = 6 }: { gruppe: string; groesse?: number } = $props();
</script>

<i
	class="punkt"
	data-gruppe={gruppe}
	style="--gruppenfarbe: {gruppenFarbe(gruppe)}; --groesse: {groesse}px"
	aria-hidden="true"
></i>

<style>
	.punkt {
		display: block;
		flex-shrink: 0;
		width: var(--groesse);
		height: var(--groesse);
		border-radius: 50%;
		background: var(--gruppenfarbe);
	}
</style>
