<script lang="ts">
	import type { Termin } from '#lib/demo/daten.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';

	let { termin }: { termin: Termin } = $props();

	const ortZeile = $derived([termin.ort, termin.hinweis].filter(Boolean).join(' · '));
</script>

<article class="termin" aria-labelledby="termin-{termin.id}">
	<span class="meta">{formatTag(termin.datum)} · {formatUhrzeit(termin.datum)} · {termin.fuer}</span
	>
	<h2 id="termin-{termin.id}">{termin.titel}</h2>
	<p>{ortZeile}</p>
</article>

<style>
	.termin {
		background: var(--akzent);
		color: var(--akzent-text);
		border-radius: var(--radius-blatt-a);
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.meta {
		font-size: 13px;
		font-weight: 700;
		color: var(--farbe-petrol-100);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 25px;
		line-height: 1.1;
	}
	p {
		margin: 0;
		font-size: 14px;
		color: var(--farbe-petrol-50);
	}
</style>
