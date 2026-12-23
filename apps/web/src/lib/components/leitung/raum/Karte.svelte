<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';

	/*
	 * Abschnitt im Leitungsraum: Überschrift mit höchstens einem Weg rechts,
	 * darunter der Inhalt. `frei` = ohne Kartenfläche (Kacheln, Anschlagbrett).
	 */
	let {
		titel,
		weg,
		frei = false,
		children
	}: {
		titel: string;
		weg?: { text: string; pfad: string };
		frei?: boolean;
		children: Snippet;
	} = $props();
	const uid = $props.id();
</script>

<section class={{ frei }} aria-labelledby="{uid}-titel">
	<div class="kopf">
		<h2 id="{uid}-titel">{titel}</h2>
		{#if weg}<a href={resolve(weg.pfad as '/')}>{weg.text}</a>{/if}
	</div>
	{@render children()}
</section>

<style>
	section {
		container-type: inline-size;
		min-width: 0;
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
	}
	section.frei {
		padding: 0;
		background: none;
		border: 0;
		border-radius: 0;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--abstand-3);
		min-height: 44px;
		margin-bottom: var(--abstand-1);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--akzent);
		text-underline-offset: 3px;
	}
	/* Ohne Fläche steht der Link auf Himmel und Bergen: Textfarbe statt Akzent. */
	.frei a {
		color: var(--text);
	}
</style>
