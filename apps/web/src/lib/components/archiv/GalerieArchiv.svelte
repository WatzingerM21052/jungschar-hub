<script lang="ts">
	import ArchivAbschnitt from '#lib/components/ArchivAbschnitt.svelte';
	import { albumImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { albumAlsNeuigkeitErlaubt } from '#lib/neuigkeiten.ts';

	/*
	 * Archiv der Galerie (Entscheidung 28.11.): Alben, die älter als ein Jahr
	 * sind. Es gilt dieselbe Sichtregel wie auf der Seite „Galerie“.
	 */
	const zeilen = $derived(
		demo.alben.filter((a) => albumAlsNeuigkeitErlaubt(a, demo.rolle)).filter(albumImArchiv)
	);
</script>

<ArchivAbschnitt
	titel="Galerie im Archiv"
	beschreibung="Alben, die älter als ein Jahr sind."
	eintraege={zeilen}
	suchtext={(a) => `${a.titel} ${a.datum}`}
	leer="Noch nichts im Archiv. Alben, die älter als ein Jahr sind, wandern hierher."
>
	{#snippet zeile(a)}
		<span><b>{a.titel}</b> · {a.datum} · {a.anzahl} Fotos</span>
	{/snippet}
</ArchivAbschnitt>
