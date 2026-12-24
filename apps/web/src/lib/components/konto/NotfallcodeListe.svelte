<script lang="ts">
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { kopieren } from '#lib/kopieren.ts';

	/* Notfallcodes zum Aufheben: kopieren oder als Textdatei speichern. */
	let { codes }: { codes: string[] } = $props();
	const text = $derived(
		`Jungschar-Hub, Notfallcodes (jeder gilt einmal):\n\n${codes.join('\n')}\n`
	);
</script>

<ul>
	{#each codes as c (c)}<li><code>{c}</code></li>{/each}
</ul>
<div class="knoepfe">
	<ErfolgKnopf
		art="kopieren"
		zuerst
		pruefen={() => !!navigator.clipboard}
		onaktion={() => kopieren(text, 'Notfallcodes kopiert.')}>Kopieren</ErfolgKnopf
	>
	<ErfolgKnopf
		zuerst
		ansage="Gespeichert"
		onaktion={() =>
			herunterladen(new Blob([text], { type: 'text/plain' }), 'jungschar-hub-notfallcodes.txt')}
		>Als Datei speichern</ErfolgKnopf
	>
</div>

<style>
	ul {
		margin: 0;
		padding: var(--abstand-3);
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: var(--abstand-2);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		text-align: center;
	}
	code {
		font-weight: 700;
		letter-spacing: 0.02em;
		white-space: nowrap;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
