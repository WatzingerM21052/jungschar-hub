<script lang="ts">
	import { konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/* Wer gerade angemeldet ist (Spez. §1.4). Im Echtbetrieb aus der Anmeldung. */
	let { dunkel = false }: { dunkel?: boolean } = $props();
	const konto = $derived(konten[demo.rolle]);
</script>

<p class="angemeldet" class:dunkel>
	<span class="unsichtbar">Angemeldet als </span>
	<strong>{konto.name}</strong>
	{#if konto.zusatz}<span class="zusatz">{konto.zusatz}</span>{/if}
</p>

<style>
	.angemeldet {
		margin: 0;
		display: flex;
		flex-direction: column;
		line-height: 1.2;
		min-width: 0;
	}
	strong {
		font-size: 15px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.zusatz {
		font-size: 12px;
		color: var(--text-leise);
		white-space: nowrap;
	}
	.dunkel strong {
		color: #ffffff;
	}
	.dunkel .zusatz {
		color: #8fc3c7;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
