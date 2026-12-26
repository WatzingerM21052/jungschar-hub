<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import { resolve } from '$app/paths';
	import ArchivAbschnitt from '#lib/components/ArchivAbschnitt.svelte';
	import { aktionArchiv, type AktionArchivZeile } from '#lib/demo/archiv.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';

	/*
	 * Archiv der Aktionen (Entscheidung 28.11.): vorbei ist eine Aktion, wenn
	 * alle ihre Termine hinter uns liegen. Die Familie sieht nur Aktionen, bei
	 * denen ein eigenes Kind angemeldet war.
	 */
	const zeilen = $derived(aktionArchiv());
	const suchtext = (z: AktionArchivZeile) =>
		[z.aktion.titel, z.aktion.kurz, z.aktion.ort, zeitraumText(z.aktion), ...z.dabei].join(' ');
</script>

<ArchivAbschnitt
	titel="Aktionen im Archiv"
	beschreibung={demo.rolle === 'leitung'
		? 'Aktionen, die vorbei sind.'
		: 'Vergangene Aktionen, bei denen eure Kinder dabei waren.'}
	eintraege={zeilen}
	{suchtext}
>
	{#snippet zeile(z)}
		<a class="zeile" href={resolve('/aktionen/[id]', { id: z.aktion.id })}>
			<span class="tag">{formatTag(z.ende)}</span>
			<span class="was">
				<b>{z.aktion.titel}</b>
				<span class="leise"
					>{zeitraumText(z.aktion)} · {z.aktion.ort}{#if z.dabei.length}
						· dabei: {z.dabei.join(', ')}{/if}</span
				>
			</span>
		</a>
	{/snippet}
</ArchivAbschnitt>

<style>
	.zeile {
		display: grid;
		grid-template-columns: 6.5em minmax(0, 1fr);
		gap: var(--abstand-3);
		min-height: 44px;
		align-items: start;
		color: inherit;
		text-decoration: none;
	}
	.zeile:hover b,
	.zeile:focus-visible b {
		text-decoration: underline;
	}
	.tag {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.was {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
