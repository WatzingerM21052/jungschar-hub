<script lang="ts">
	import { resolve } from '$app/paths';
	import Karte from './Karte.svelte';
	import Symbol from './Symbol.svelte';
	import { werkzeugKacheln } from '#lib/demo/werkzeuge.svelte.ts';

	/* Die vier wichtigsten Werkzeuge je Rolle; alles andere unter „Alle Werkzeuge“. */
	const liste = $derived(werkzeugKacheln());
</script>

<Karte titel="Werkzeuge" weg={{ text: 'Alle Werkzeuge', pfad: '/leitung/werkzeuge' }} frei>
	<ul>
		{#each liste as w (w.id)}
			<li>
				<a href={resolve(w.pfad as '/')}><Symbol icon={w.icon} ton={w.ton} gross />{w.kurz}</a>
			</li>
		{/each}
	</ul>
</Karte>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 10px 8px;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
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
