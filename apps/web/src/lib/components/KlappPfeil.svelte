<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * Pfeil für Aufklapper (User 28.11.: „höchst professionell“). Statt beim
	 * Umschalten hart das Symbol zu wechseln, dreht sich derselbe Pfeil weich:
	 * `runter` zeigt zu nach unten und offen nach oben, `rechts` zeigt zu nach
	 * rechts und offen nach unten. Nur das Zeichen dreht sich, der Knopf drum
	 * herum bleibt stehen. Ohne Bewegung sofort.
	 */
	let {
		offen,
		art = 'runter',
		groesse = 18
	}: { offen: boolean; art?: 'runter' | 'rechts'; groesse?: number } = $props();
</script>

<span class="klapp-pfeil {art}" class:offen aria-hidden="true"
	><Icon name={art === 'rechts' ? 'chevron-right' : 'chevron-down'} {groesse} /></span
>

<style>
	.klapp-pfeil {
		display: inline-flex;
		transition: rotate 0.2s ease;
	}
	.runter.offen {
		rotate: 180deg;
	}
	.rechts.offen {
		rotate: 90deg;
	}
	@media (prefers-reduced-motion: reduce) {
		.klapp-pfeil {
			transition: none;
		}
	}
</style>
