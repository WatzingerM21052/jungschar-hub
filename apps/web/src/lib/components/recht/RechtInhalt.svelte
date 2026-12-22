<script lang="ts">
	import type { RechtAbschnitt } from '#lib/recht.ts';
	import RechtText from './RechtText.svelte';

	/* Inhalt eines Abschnitts, in allen Formen gleich: Absätze, Liste, Punkte. */
	let { abschnitt }: { abschnitt: RechtAbschnitt } = $props();
</script>

<div class="inhalt">
	{#each abschnitt.absaetze ?? [] as t, i (i)}<p><RechtText text={t} /></p>{/each}
	{#if abschnitt.liste}
		<ul>
			{#each abschnitt.liste as t, i (i)}<li><RechtText text={t} /></li>{/each}
		</ul>
	{/if}
	{#if abschnitt.punkte}
		<dl>
			{#each abschnitt.punkte as p (p.titel)}
				<div>
					<dt><RechtText text={p.titel} /></dt>
					<dd><RechtText text={p.text} /></dd>
				</div>
			{/each}
		</dl>
	{/if}
	{#each abschnitt.danach ?? [] as t, i (i)}<p><RechtText text={t} /></p>{/each}
</div>

<style>
	.inhalt {
		min-width: 0;
		display: grid;
		/* Lange Wörter dürfen die Spalte nicht verbreitern (320 px). */
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
		line-height: 1.65;
		hyphens: auto;
		overflow-wrap: break-word;
	}
	p,
	dd {
		margin: 0;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 6px;
	}
	li {
		position: relative;
		padding-left: 20px;
	}
	li::before {
		content: '';
		position: absolute;
		left: 4px;
		top: 0.72em;
		width: 6px;
		height: 6px;
		border-radius: 1px;
		background: var(--ton, var(--akzent));
		rotate: 45deg;
	}
	dl {
		margin: 0;
		display: grid;
		gap: 0;
		border-top: 1px solid color-mix(in srgb, var(--ton, var(--akzent)) 22%, var(--farbe-linie));
	}
	dl > div {
		display: grid;
		grid-template-columns: minmax(0, 13rem) minmax(0, 1fr);
		gap: var(--abstand-3);
		padding: 10px 0;
		border-bottom: 1px solid color-mix(in srgb, var(--ton, var(--akzent)) 22%, var(--farbe-linie));
	}
	dt {
		font-weight: 700;
	}
	@media (max-width: 639px) {
		dl > div {
			grid-template-columns: minmax(0, 1fr);
			gap: 2px;
		}
	}
</style>
