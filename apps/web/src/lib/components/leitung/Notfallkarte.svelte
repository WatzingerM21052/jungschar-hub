<script lang="ts">
	import { allergenName } from '#lib/allergene.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { notfallkarteOeffnen } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Notfallkarte eines Kindes: zugeklappt, jedes Öffnen wird protokolliert
	 * (Konzept V13). In der Testversion sind alle Angaben erfunden.
	 */
	let { kind }: { kind: Kind } = $props();
	let offen = $state(false);

	function umschalten() {
		if (!offen) notfallkarteOeffnen(kind.id);
		offen = !offen;
	}
</script>

<div class="notfall" class:offen>
	<button
		type="button"
		class="knopf"
		aria-expanded={offen}
		aria-controls="karte-{kind.id}"
		onclick={umschalten}
	>
		<span>Notfallkarte</span>
		<span class="aktion">{offen ? 'Schließen' : 'Öffnen'}</span>
	</button>
	{#if offen}
		<dl class="inhalt" id="karte-{kind.id}">
			{#each kind.notfall.kontakte as kontakt, i (i)}
				<div>
					<dt>Kontakt {i + 1}</dt>
					<dd>
						{kontakt.name} ({kontakt.beziehung}) · {kontakt.telefon}
						<span class="leise">(Testnummer)</span>
					</dd>
				</div>
			{/each}
			<div>
				<dt>Allergien</dt>
				<dd>
					{kind.notfall.allergene.length
						? kind.notfall.allergene.map(allergenName).join(', ')
						: 'keine angegeben'}
				</dd>
			</div>
			{#if kind.notfall.medikamente}
				<div>
					<dt>Medikamente</dt>
					<dd>{kind.notfall.medikamente}</dd>
				</div>
			{/if}
			{#if kind.notfall.ernaehrung}
				<div>
					<dt>Ernährung</dt>
					<dd>{kind.notfall.ernaehrung}</dd>
				</div>
			{/if}
			{#if kind.notfall.hinweis}
				<div>
					<dt>Hinweis</dt>
					<dd>{kind.notfall.hinweis}</dd>
				</div>
			{/if}
		</dl>
	{/if}
</div>

<style>
	.notfall {
		background: var(--flaeche);
		border-radius: 18px;
		overflow: hidden;
	}
	.notfall.offen {
		box-shadow: inset 0 0 0 2px var(--farbe-warnung);
	}
	.knopf {
		width: 100%;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		min-height: 52px;
		padding: 0 16px;
		border: none;
		background: none;
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-align: left;
		cursor: pointer;
	}
	.aktion {
		font-size: 14px;
		color: var(--farbe-warnung);
	}
	.inhalt {
		margin: 0;
		padding: 0 16px 16px;
		display: grid;
		gap: 10px;
	}
	dt {
		font-size: 12px;
		font-weight: 700;
		color: var(--text-leise);
	}
	dd {
		margin: 2px 0 0;
	}
	.leise {
		font-size: 13px;
		color: var(--text-leise);
	}
</style>
