<script lang="ts">
	import ArchivAbschnitt from '#lib/components/ArchivAbschnitt.svelte';
	import { INFO_FRISCH_TAGE, infoArchiv, type InfoArchivZeile } from '#lib/demo/archiv.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';

	/*
	 * Archiv der Infos (Entscheidung 28.11.): Die Leitung findet alle Infos
	 * ihrer Gruppen samt zurückgezogenen (mit wann und von wem), die Familie
	 * die älteren Infos der Gruppen ihrer Kinder.
	 */
	let { gruppeId }: { gruppeId?: string } = $props();
	const zeilen = $derived(infoArchiv(gruppeId));
	const suchtext = (z: InfoArchivZeile) =>
		[
			z.info.betreff,
			z.info.text,
			z.info.von,
			gruppenMarke(z.info.gruppe),
			z.zurueckgezogen ? 'zurückgezogen' : ''
		].join(' ');
</script>

<ArchivAbschnitt
	titel="Infos im Archiv"
	beschreibung={demo.rolle === 'leitung'
		? `Ältere Infos (über ${INFO_FRISCH_TAGE} Tage) und zurückgezogene. Zurückgezogene sehen Familien nicht mehr.`
		: `Infos, die älter als ${INFO_FRISCH_TAGE} Tage sind.`}
	eintraege={zeilen}
	{suchtext}
>
	{#snippet zeile(z)}
		<details class="info">
			<summary>
				<span class="tag">{formatTag(z.info.zeit)}</span>
				<b class="betreff">{z.info.betreff}</b>
				{#if z.zurueckgezogen}<span class="marke">zurückgezogen</span>{/if}
			</summary>
			<p class="leise">
				{gruppenMarke(z.info.gruppe)} · von {z.info.von}{#if z.zurueckgezogen}
					· zurückgezogen am {formatTag(z.zurueckgezogen.am)} von {z.zurueckgezogen.von}{/if}
			</p>
			<p class="text">{z.info.text}</p>
		</details>
	{/snippet}
</ArchivAbschnitt>

<style>
	summary {
		display: grid;
		grid-template-columns: 6.5em minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.tag {
		font-size: var(--text-klein);
		font-weight: 600;
		color: var(--text-leise);
	}
	.betreff {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.leise {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.text {
		margin: 0 0 var(--abstand-2);
		white-space: pre-line;
	}
	.marke {
		padding: 0 var(--abstand-2);
		border: 1px solid var(--warnung);
		border-radius: 999px;
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 600;
		white-space: nowrap;
	}
	@media (max-width: 479.98px) {
		summary {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.tag {
			grid-column: 1 / -1;
		}
	}
</style>
