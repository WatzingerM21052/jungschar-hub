<script lang="ts">
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/* Wer gerade eingeloggt ist (Spez. §1.4). Im Echtbetrieb aus dem Login. */
	// `hell`: auf hellem Grund (Menüseite, Rework P2), sonst dunkler Grund wie bisher.
	let { hell = false }: { hell?: boolean } = $props();
	const konto = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)]);
</script>

<p class="angemeldet" class:hell>
	<span class="kreis" style="--farbe: {konto.farbe}" aria-hidden="true">{konto.initialen}</span>
	<span class="text">
		<span class="unsichtbar">Eingeloggt als </span>
		<strong>{konto.name}</strong>
		{#if konto.zusatz}<span class="zusatz">{konto.zusatz}</span>{/if}
	</span>
</p>

<style>
	/* Standard: dunkler Grund (Seitenleiste). Mit `hell` auf heller Fläche. */
	.angemeldet {
		margin: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.kreis {
		width: 34px;
		height: 34px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: var(--text-klein);
		font-weight: 700;
		box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85);
	}
	.text {
		display: flex;
		flex-direction: column;
		line-height: 1.2;
		min-width: 0;
	}
	strong {
		font-size: 15px;
		color: var(--akzent-text);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.zusatz {
		font-size: 12px;
		color: var(--navigation-leise);
		white-space: nowrap;
	}
	.hell strong {
		color: var(--text);
	}
	.hell .zusatz {
		color: var(--text-leise);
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
