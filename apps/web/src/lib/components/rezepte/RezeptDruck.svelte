<script lang="ts">
	import { rezeptMenge, type Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * Druckblatt eines Rezepts (E2b, seit E2c auf der Rezeptseite): nur im
	 * Druck sichtbar, Zutaten zweispaltig für die gewählte Personenzahl.
	 */
	let { rezept: r, personen }: { rezept: Rezept; personen: number } = $props();
</script>

<div class="druck bogen">
	<h1>{r.name}</h1>
	<p>
		Für {personen} Personen{r.dauer ? ` · etwa ${r.dauer} Minuten` : ''}{r.vegan
			? ' · vegan'
			: r.vegetarisch
				? ' · vegetarisch'
				: ''}{r.allergene.length ? ` · enthält ${r.allergene.join(', ')}` : ''}
	</p>
	{#if r.beschreibung}<p>{r.beschreibung}</p>{/if}
	<h2>Zutaten</h2>
	<ul>
		{#each r.zutaten as z, i (i)}<li>
				<b>{rezeptMenge(z.menge * personen, z.einheit)}</b>
				{z.name}
			</li>{/each}
	</ul>
	{#if r.zubereitung.length}
		<h2>Zubereitung</h2>
		<ol>
			{#each r.zubereitung as s, i (i)}<li>{s}</li>{/each}
		</ol>
	{/if}
	{#if r.tipp}<p class="tipp"><b>Tipp:</b> {r.tipp}</p>{/if}
	{#if r.quelle}<p class="quelle">Quelle: {r.quelle}</p>{/if}
</div>

<style>
	.bogen {
		display: none;
	}
	@media print {
		.bogen {
			display: block !important;
			font-size: 12pt;
		}
		h1 {
			font-size: 18pt;
			margin: 0 0 2mm;
		}
		h2 {
			font-size: 13pt;
			margin: 5mm 0 2mm;
		}
		ul,
		ol {
			display: block !important;
			margin: 0;
			padding-left: 6mm;
		}
		ul {
			columns: 2;
			column-gap: 8mm;
		}
		li {
			display: list-item !important;
			break-inside: avoid;
			padding: 0.8mm 0;
		}
		.tipp {
			margin-top: 5mm;
		}
		.quelle {
			margin-top: 6mm;
			font-size: 9pt;
		}
	}
</style>
