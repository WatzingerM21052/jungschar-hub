<script lang="ts">
	import ArchivAbschnitt from '#lib/components/ArchivAbschnitt.svelte';
	import { fundArchiv, type FundArchivZeile } from '#lib/demo/archiv.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';

	/*
	 * Archiv des Fundbüros (Entscheidung 28.11.): ausgetragene Stücke der
	 * letzten 12 Monate, ohne Foto (das wird beim Austragen gelöscht). Die
	 * Familie sieht nur, was sie als „Das gehört uns!“ gemeldet hatte.
	 */
	const zeilen = $derived(fundArchiv());
	const suchtext = (z: FundArchivZeile) =>
		[z.stueck.was, z.stueck.beschreibung, z.stueck.wo].join(' ');
</script>

<ArchivAbschnitt
	titel="Fundbüro im Archiv"
	beschreibung={demo.rolle === 'leitung'
		? 'Abgeholte Fundstücke der letzten 12 Monate, ohne Foto.'
		: 'Was ihr als „Das gehört uns!“ gemeldet und abgeholt habt.'}
	eintraege={zeilen}
	{suchtext}
>
	{#snippet zeile(z)}
		<div class="zeile">
			<span class="was">
				<b>{z.stueck.was}</b>
				<span class="leise"
					>{z.stueck.beschreibung} · gefunden {formatTag(z.stueck.gefunden)}, {z.stueck.wo}</span
				>
			</span>
			<span class="leise rechts">
				abgeholt am {formatTag(z.am)}{#if demo.rolle === 'leitung'}, ausgetragen von {z.von}{/if}
			</span>
		</div>
	{/snippet}
</ArchivAbschnitt>

<style>
	.zeile {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--abstand-1) var(--abstand-3);
		align-items: start;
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
	.rechts {
		text-align: right;
	}
	@media (max-width: 479.98px) {
		.zeile {
			grid-template-columns: minmax(0, 1fr);
		}
		.rechts {
			text-align: left;
		}
	}
</style>
