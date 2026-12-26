<script lang="ts">
	import { resolve } from '$app/paths';
	import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import type { LagerStand } from '#lib/demo/leitungsraum.svelte.ts';

	/* Lager mit Bild und Fortschritt des Programms. */
	let { lager }: { lager: LagerStand } = $props();
	const anteil = $derived(lager.bloecke ? (lager.belegt / lager.bloecke) * 100 : 0);
</script>

<a href={resolve('/aktionen/[id]/programm', { id: lager.id })}>
	<span class="bild"><AktionsBild motiv={aktionVon(lager.id)?.motiv} form="klein" /></span>
	<span class="text">
		<strong>{lager.titel}</strong>
		<span>{lager.belegt} von {lager.bloecke} Blöcken geplant</span>
		<span class="balken" aria-hidden="true"><i style:width="{anteil}%"></i></span>
	</span>
</a>

<style>
	a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin-top: var(--abstand-1);
		padding: var(--abstand-2);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
	}
	a:hover {
		background: var(--akzent-hell);
	}
	.bild {
		flex: none;
		width: 76px;
		height: 60px;
		overflow: hidden;
		border-radius: 12px;
	}
	.bild :global(img) {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		border-radius: 0;
	}
	.text {
		flex: 1;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.4;
		color: var(--text-leise);
	}
	strong {
		display: block;
		font-size: var(--text-lesen);
		color: var(--text);
	}
	.balken {
		display: block;
		height: 8px;
		margin-top: 6px;
		border-radius: 9px;
		background: var(--farbe-linie);
		overflow: hidden;
	}
	.balken i {
		display: block;
		height: 100%;
		border-radius: 9px;
		background: var(--erfolg);
	}
</style>
