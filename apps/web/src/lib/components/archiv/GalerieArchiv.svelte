<script lang="ts">
	import ArchivAbschnitt from '#lib/components/ArchivAbschnitt.svelte';
	import { albumImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { alben } from '#lib/galerie.svelte.ts';

	/*
	 * Archiv der Galerie (Entscheidung 28.11.): Alben, die älter als ein Jahr
	 * sind. Es gilt dieselbe Sichtregel wie auf der Seite „Galerie“.
	 */
	const zeilen = $derived((alben() ?? []).filter(albumImArchiv));
</script>

<ArchivAbschnitt
	titel="Galerie im Archiv"
	beschreibung="Alben, die älter als ein Jahr sind."
	eintraege={zeilen}
	suchtext={(a) => `${a.titel} ${a.datum}`}
	leer="Noch nichts im Archiv. Alben, die älter als ein Jahr sind, wandern hierher."
>
	{#snippet zeile(a)}
		<span><b>{a.titel}</b> · {a.datum}{a.anzahl ? ` · ${a.anzahl} Fotos` : ''}</span>
	{/snippet}
</ArchivAbschnitt>
