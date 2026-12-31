<script lang="ts">
	import { resolve } from '$app/paths';
	import Symbol from '#lib/components/leitung/raum/Symbol.svelte';
	import type { Schnellweg } from '#lib/demo/schnellwege.svelte.ts';

	/* Bis zu vier Wege als Kacheln: Leitungsraum und, auf Wunsch, die Startseite (0033). */
	let { wege }: { wege: readonly Schnellweg[] } = $props();
</script>

<div class="huelle">
	<ul style:--zahl={wege.length}>
		{#each wege as w (w.id)}
			<li>
				<a href={resolve(w.pfad as '/')}><Symbol icon={w.icon} ton={w.ton} gross />{w.kurz}</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	.huelle {
		container-type: inline-size;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 10px 8px;
		display: grid;
		grid-template-columns: repeat(var(--zahl), minmax(0, 1fr));
		gap: var(--abstand-1);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: 20px;
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 6px 0;
		border-radius: 14px;
		font-size: var(--text-etikett);
		letter-spacing: -0.01em;
		text-align: center;
		color: var(--text);
		text-decoration: none;
	}
	a:hover {
		background: var(--akzent-hell);
	}
	@container (max-width: 310px) {
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@container (min-width: 640px) {
		a {
			flex-direction: row;
			gap: var(--abstand-3);
			padding: 6px 10px;
			font-size: var(--text-mittel);
			font-weight: 700;
			text-align: left;
		}
	}
</style>
