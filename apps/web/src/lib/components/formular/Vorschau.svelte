<script lang="ts">
	import type { Snippet } from 'svelte';

	/*
	 * Letzter Teil eines langen Formulars: die echte Karte, darunter alles
	 * Weitere als Liste. `zeigen` ist nur wahr, solange der Teil offen ist,
	 * sonst stünde die Karte unsichtbar ein zweites Mal auf der Seite.
	 */
	let {
		zeigen,
		bereit,
		satz,
		karte,
		zeilen,
		children
	}: {
		zeigen: boolean;
		/** Alles Nötige ist da. */
		bereit: boolean;
		satz: string;
		karte: Snippet;
		/** Leeres fällt weg; mehrere Texte stehen untereinander. */
		zeilen: { name: string; text: string | readonly string[] | undefined }[];
		children?: Snippet;
	} = $props();
	const sichtbar = $derived(
		zeilen
			.map((z) => ({ name: z.name, texte: [z.text ?? []].flat().filter(Boolean) }))
			.filter((z) => z.texte.length)
	);
</script>

{#if zeigen}
	{#if bereit}
		<p class="leise">{satz}</p>
		<!-- Nur zum Anschauen: Die Karte ist sonst ein Link. -->
		<div class="karte-halter" inert>{@render karte()}</div>
		<dl>
			{#each sichtbar as z (z.name)}
				<div>
					<dt>{z.name}</dt>
					{#each z.texte as t, i (i)}<dd>{t}</dd>{/each}
				</div>
			{/each}
		</dl>
	{:else}
		<p class="hinweis">Die Vorschau kommt, sobald alles Nötige ausgefüllt ist.</p>
	{/if}
	{@render children?.()}
{/if}

<style>
	p {
		margin: 0;
	}
	.leise {
		color: var(--text-leise);
	}
	.hinweis {
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
	}
	/* Karten sind Listenpunkte wie in der Sammlung, einzeln nicht breiter als dort. */
	.karte-halter > :global(ul) {
		max-width: 400px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	dl {
		display: grid;
		gap: var(--abstand-3);
		margin: 0;
	}
	dt {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	dd {
		margin: 0;
		color: var(--text-leise);
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
</style>
