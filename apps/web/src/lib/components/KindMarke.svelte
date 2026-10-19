<script lang="ts">
	import type { FamilienKind } from '#lib/demo/familie.svelte.ts';

	/* Kreis mit Initiale in der Farbe des Kindes (Spez. §2). Der Name steht daneben im Text. */
	let { kind, groesse = 22 }: { kind: FamilienKind; groesse?: number } = $props();
</script>

<span
	class="kind"
	style="--farbe: {kind.farbe}; --groesse: {groesse}px"
	aria-hidden="true"
	title={kind.vorname}>{kind.vorname.slice(0, 1)}</span
>

<style>
	.kind {
		width: var(--groesse);
		height: var(--groesse);
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe);
		color: #ffffff;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: calc(var(--groesse) * 0.5);
		font-weight: 700;
		line-height: 1;
	}
</style>
