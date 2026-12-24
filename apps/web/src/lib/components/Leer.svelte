<script lang="ts">
	import { asset } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { leerBild, type LeerBild } from '#lib/bilder.ts';
	import LeerSzene from './LeerSzene.svelte';

	/*
	 * Leerzustand mit einer kleinen Illustration aus der Bildwelt (Phase 4):
	 * Lagerfeuer, wenn nichts zu tun ist (Standard), Lichtung, wenn noch nichts
	 * da ist, Wegweiser, wenn es hier nicht weitergeht. Das Bild ist Dekoration.
	 *
	 * D1 (Spez. §3.1, Designbild §5.2): eine Karte statt des gestrichelten
	 * Kastens, Titel in Serif, ein oder zwei Aktionen (Link oder Knopf): Sag, was
	 * man hier tun kann, und biete es gleich an. Steht der Knopf direkt darüber im
	 * Seitenkopf, reicht der Satz. Ab
	 * 480 px steht die Grafik links, darunter alles mittig untereinander.
	 *
	 * D2 (Spez. §4, Designbild §5.2): die quadratische Vignette in 112 × 112 auf
	 * einer Kachel (Petrol 50, Radius 16), nie gestreckt.
	 */
	let {
		titel,
		text,
		bild = 'lagerfeuer',
		aktion
	}: { titel: string; text?: string; bild?: LeerBild; aktion?: Snippet } = $props();
</script>

<div class="leer" role="status">
	<span class="bild">
		<img src={asset(leerBild(bild))} alt="" width="112" height="112" />
		<LeerSzene {bild} />
	</span>
	<div class="worte">
		<strong>{titel}</strong>
		{#if text}<p>{text}</p>{/if}
		{#if aktion}<div class="aktion">{@render aktion()}</div>{/if}
	</div>
</div>

<style>
	.leer {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-5);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-3);
	}
	/* Bild und Bewegung darüber im selben Rahmen. */
	.bild {
		position: relative;
		flex: 0 0 auto;
		display: block;
		width: 112px;
		height: 112px;
		overflow: hidden;
		border-radius: var(--radius-mittel);
	}
	img {
		display: block;
		width: 112px;
		height: 112px;
		object-fit: contain;
		background: var(--flaeche-zart);
		border-radius: var(--radius-mittel);
	}
	.worte {
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-2);
		text-align: center;
	}
	strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.aktion {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		font-weight: 700;
	}
	.aktion:empty {
		display: none;
	}
	@media (min-width: 480px) {
		.leer {
			flex-direction: row;
			gap: var(--abstand-4);
		}
		.worte {
			align-items: flex-start;
			text-align: left;
		}
		.aktion {
			justify-content: flex-start;
		}
	}
</style>
