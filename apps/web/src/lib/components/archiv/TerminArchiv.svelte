<script lang="ts">
	import ArchivAbschnitt from '#lib/components/ArchivAbschnitt.svelte';
	import { terminArchiv, type TerminArchivZeile } from '#lib/demo/archiv.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';

	/*
	 * Archiv der Termine (Entscheidung 28.11.): vergangene der letzten 12
	 * Monate, abgesagte und für die Leitung auch gelöschte (mit wann und von
	 * wem; die Anwesenheit bleibt erhalten). Familien nur Eigenes.
	 */
	let { termine }: { termine?: readonly KalenderTermin[] } = $props();
	const zeilen = $derived(terminArchiv(termine));
	const ART = { vergangen: '', abgesagt: 'abgesagt', geloescht: 'gelöscht' } as const;
	const suchtext = (z: TerminArchivZeile) =>
		[
			z.termin.titel,
			z.termin.ort,
			gruppenMarke(z.termin.gruppe),
			ART[z.art],
			formatTag(z.termin.start)
		].join(' ');
</script>

<ArchivAbschnitt
	titel="Termine im Archiv"
	beschreibung={demo.rolle === 'leitung'
		? 'Vergangene Termine der letzten 12 Monate, abgesagte und gelöschte.'
		: 'Vergangene Termine der letzten 12 Monate.'}
	eintraege={zeilen}
	{suchtext}
>
	{#snippet zeile(z)}
		<div class="zeile">
			<span class="tag">{formatTag(z.termin.start)}</span>
			<span class="was">
				<b>{z.termin.titel}</b>
				<span class="leise">{gruppenMarke(z.termin.gruppe)} · {z.termin.ort}</span>
				{#if z.vermerk}
					<span class="leise">Gelöscht am {formatTag(z.vermerk.am)} von {z.vermerk.von}</span>
				{/if}
			</span>
			<span class="marken">
				{#if z.art !== 'vergangen'}<span class="marke marke-{z.art}">{ART[z.art]}</span>{/if}
				{#if z.anwesend !== undefined}<span class="marke">{z.anwesend} da</span>{/if}
			</span>
		</div>
	{/snippet}
</ArchivAbschnitt>

<style>
	.zeile {
		display: grid;
		grid-template-columns: 6.5em minmax(0, 1fr) auto;
		align-items: start;
		gap: var(--abstand-3);
	}
	.tag {
		font-size: var(--text-klein);
		font-weight: 600;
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
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
		justify-content: flex-end;
	}
	.marke {
		padding: 0 var(--abstand-2);
		border-radius: 999px;
		background: var(--farbe-linie);
		font-size: var(--text-klein);
		white-space: nowrap;
	}
	.marke-abgesagt,
	.marke-geloescht {
		background: none;
		border: 1px solid var(--warnung);
		color: var(--warnung);
		font-weight: 600;
	}
	@media (max-width: 479.98px) {
		.zeile {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.tag {
			grid-column: 1 / -1;
		}
	}
</style>
