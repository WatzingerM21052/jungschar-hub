<script lang="ts">
	import { gruppenBild } from '#lib/bilder.ts';
	import { gruppenEmoji } from '#lib/gruppe/symbol.ts';

	/* Rundes Bild einer Gruppe: Aufnäher, eigenes Bild, Emoji oder der erste Buchstabe. Nur Dekoration. */
	let {
		name,
		symbol = '',
		groesse = 44
	}: { name: string; symbol?: string; groesse?: number } = $props();
	const bild = $derived(gruppenBild(symbol));
</script>

{#if bild}
	<img src={bild} alt="" width={groesse} height={groesse} />
{:else}
	<span aria-hidden="true" style:--groesse="{groesse}px"
		>{gruppenEmoji(symbol) || [...name][0]}</span
	>
{/if}

<style>
	img,
	span {
		flex: none;
		border-radius: 50%;
	}
	span {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--groesse);
		height: var(--groesse);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: calc(var(--groesse) * 0.45);
		font-weight: 700;
	}
</style>
