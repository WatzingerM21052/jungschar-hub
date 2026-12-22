<script lang="ts">
	import { resolve } from '$app/paths';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import { gruppenText } from '#lib/demo/familie.svelte.ts';
	import type { ProfilDaten } from '#lib/profil.ts';
	import ProfilKinder from './ProfilKinder.svelte';

	/* Profil „Karten“: die bisherige Form (Rework P4, bis 13.12.). */
	let { daten }: { daten: ProfilDaten } = $props();
</script>

<div class="raster">
	<section class="karte person" aria-labelledby="profil-person">
		<span class="kreis" style="--farbe: {daten.farbe}" aria-hidden="true">{daten.initialen}</span>
		<div class="wer">
			<h2 id="profil-person">{daten.name}</h2>
			<dl>
				{#each daten.zeilen as z (z.titel)}
					<div>
						<dt>{z.titel}</dt>
						<dd>{z.wert}</dd>
					</div>
				{/each}
			</dl>
		</div>
	</section>

	{#if daten.familienName}
		<section class="karte" aria-labelledby="profil-familie">
			<h2 id="profil-familie">Familie</h2>
			<p><strong>{daten.familienName}</strong></p>
			<ProfilKinder kinder={daten.kinder} klasse="kinder">
				{#snippet eintrag(kind)}
					<a href={resolve('/mehr/kinder/[kind]', { kind: kind.id })}
						><KindMarke {kind} groesse={30} /> {kind.vorname} · {gruppenText(kind)}</a
					>
				{/snippet}
			</ProfilKinder>
		</section>
	{/if}
</div>

<style>
	.raster {
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 960px) {
		.raster {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--abstand-4);
			align-items: start;
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.person {
		flex-direction: row;
		align-items: flex-start;
		gap: var(--abstand-4);
	}
	.kreis {
		width: 64px;
		height: 64px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: var(--text-h2);
		font-weight: 700;
	}
	.wer {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	dl {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	dt {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
	}
	.karte :global(.kinder) {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.karte :global(.kinder a) {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
	}
	.karte :global(.kinder a:hover) {
		text-decoration-color: var(--akzent);
	}
	/* Dunkel (Runde 7.12.): weiße Initiale auf tiefer Farbe (siehe MarkenKreis). */
	:global(:root[data-modus='dunkel']) .kreis {
		--akzent: var(--akzent-tief);
		--erfolg: #2e6b32;
		--farbe-ocker-dunkel: #6e5226;
	}
</style>
