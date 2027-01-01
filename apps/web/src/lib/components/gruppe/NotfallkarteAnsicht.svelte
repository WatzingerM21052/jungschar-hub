<script lang="ts">
	import { allergenName } from '#lib/allergene.ts';
	import type { Karte } from '#lib/testraum/kinder.ts';

	let { karte }: { karte: Karte } = $props();
</script>

<dl>
	{#each karte.kontakte as k, i (i)}
		<div>
			<dt>{k.beziehung || 'Kontakt'}</dt>
			<dd>
				{k.name}, <a href="tel:{k.telefon.replace(/[^\d+]/g, '')}">{k.telefon}</a>
			</dd>
		</div>
	{/each}
	<div>
		<dt>Allergien</dt>
		<dd>{karte.allergene.map(allergenName).join(', ') || 'Keine bekannt'}</dd>
	</div>
	<div>
		<dt>Medikamente</dt>
		<dd>{karte.medikamente || 'Keine Angabe'}</dd>
	</div>
	<div>
		<dt>Ernährung</dt>
		<dd>{karte.ernaehrung || 'Keine Angabe'}</dd>
	</div>
	{#if karte.hinweis}<div>
			<dt>Hinweis</dt>
			<dd>{karte.hinweis}</dd>
		</div>{/if}
</dl>

<style>
	dl {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	dt {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	dd {
		margin: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	dd a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
</style>
