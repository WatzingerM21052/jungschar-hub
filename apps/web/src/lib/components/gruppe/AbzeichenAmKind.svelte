<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import type { GruppenQuelle } from '#lib/gruppe/quelle.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/* Abzeichen eines Kindes ansehen und einzeln abnehmen, solange es am Server kein Stammblatt gibt. */
	let { quelle, kind }: { quelle: GruppenQuelle; kind: { id: string; vorname: string } } = $props();

	let offen = $state(false);
	const katalog = $derived(new Map(quelle.katalog.map((a) => [a.id, a])));
	const liste = $derived(
		(quelle.abzeichen[kind.id] ?? [])
			.toSorted((a, b) => b.datum.localeCompare(a.datum))
			.map((v) => {
				const art = katalog.get(v.id);
				return {
					...v,
					titel: (art?.titel ?? 'Abzeichen').replaceAll('\u00ad', ''),
					bild: asset(abzeichenBild(art?.motiv ?? v.id))
				};
			})
	);
	async function abnehmen(v: (typeof liste)[number]) {
		const weg = await quelle.abnehmen(v.id, [kind.id], v.datum);
		if (weg?.length)
			melden(`„${v.titel}“ bei ${kind.vorname} abgenommen.`, {
				rueckgaengig: () => void quelle.vergeben(v.id, [kind.id], v.datum)
			});
	}
</script>

<!-- Der Dialog bleibt offen, auch wenn das letzte Abzeichen weg ist. -->
{#if liste.length}
	<Knopf aria-label="{liste.length} Abzeichen: {kind.vorname}" onclick={() => (offen = true)}
		>{liste.length} Abzeichen</Knopf
	>
{/if}

<Bestaetigung
	bind:offen
	titel="Abzeichen von {kind.vorname}"
	bestaetigenText="Fertig"
	abbrechen={false}
	onbestaetigen={() => {}}
>
	<ul>
		{#each liste as v (`${v.id}|${v.datum}`)}
			<li>
				<img src={v.bild} alt="" width="44" height="44" />
				<span class="text"><strong>{v.titel}</strong><span>{datumText(v.datum)}</span></span>
				{#if quelle.darf.vergeben}<Knopf
						variante="leise"
						aria-label="Abnehmen: {v.titel}, {datumText(v.datum)}"
						onclick={() => void abnehmen(v)}>Abnehmen</Knopf
					>{/if}
			</li>
		{:else}
			<li>Keine Abzeichen mehr.</li>
		{/each}
	</ul>
</Bestaetigung>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2) 0;
	}
	li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		overflow-wrap: anywhere;
	}
	.text span {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
</style>
