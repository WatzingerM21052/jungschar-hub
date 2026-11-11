<script lang="ts">
	import { asset } from '$app/paths';
	import { leerBild, type LeerBild } from '#lib/bilder.ts';

	/*
	 * Leerzustand mit einer kleinen Illustration aus der Bildwelt (Phase 4):
	 * Lagerfeuer, wenn nichts zu tun ist (Standard), Lichtung, wenn noch nichts
	 * da ist, Wegweiser, wenn es hier nicht weitergeht. Das Bild ist Dekoration.
	 */
	let {
		titel,
		text,
		bild = 'lagerfeuer'
	}: { titel: string; text?: string; bild?: LeerBild } = $props();
</script>

<div class="leer" role="status">
	<img src={asset(leerBild(bild))} alt="" width="120" height="90" />
	<strong>{titel}</strong>
	{#if text}<p>{text}</p>{/if}
</div>

<style>
	.leer {
		background: var(--flaeche);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-5) var(--abstand-5) var(--abstand-6);
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: var(--abstand-1);
	}
	img {
		display: block;
		width: 120px;
		height: 90px;
		margin-bottom: var(--abstand-1);
	}
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
</style>
