<script lang="ts">
	import type { FamilienKind } from '#lib/demo/familie.svelte.ts';
	import MarkenKreis from './MarkenKreis.svelte';

	/*
	 * Kreis mit Initiale in der Farbe des Kindes (Spez. §2). Der Name steht daneben im Text.
	 * Den Kreis teilt sie seit D1 mit `Namensmarke` (`MarkenKreis`).
	 */
	let { kind, groesse = 22 }: { kind: FamilienKind; groesse?: number } = $props();
</script>

<MarkenKreis
	klasse="kind"
	zeichen={kind.vorname.slice(0, 1)}
	farbe={kind.farbe}
	{groesse}
	aria-hidden="true"
	title={kind.vorname}
/>
