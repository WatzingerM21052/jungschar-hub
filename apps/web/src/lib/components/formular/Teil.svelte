<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import type { SchrittLauf } from '#lib/schritte.svelte.ts';

	/*
	 * Ein Teil eines langen Formulars. Alle Teile bleiben im Dokument, damit
	 * Eingaben und laufende Uploads beim Wechseln nicht verschwinden; sichtbar
	 * ist nur der offene. Die Überschrift bekommt beim Wechsel den Fokus.
	 */
	let { lauf, id, children }: { lauf: SchrittLauf<T>; id: string; children: Snippet } = $props();
	const uid = $props.id();
	const titel = $derived(lauf.teile.find((t) => t.id === id)?.titel);
</script>

<section hidden={lauf.aktiv.id !== id} aria-labelledby="teil-{uid}">
	<h3 id="teil-{uid}" tabindex="-1" data-teil-titel>{titel}</h3>
	{@render children()}
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		min-width: 0;
		color: var(--text);
	}
	section[hidden] {
		display: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		section {
			animation: ein 0.18s ease-out;
		}
	}
	@keyframes ein {
		from {
			opacity: 0;
		}
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-h3);
		font-weight: 700;
	}
	h3:focus {
		outline: none;
	}
	/* Schmal steht der Name schon in der Leiste darüber. */
	@media (max-width: 799px) {
		h3 {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
