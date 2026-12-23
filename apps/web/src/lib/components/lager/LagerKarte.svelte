<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { lagerPruefen, planStand } from '#lib/demo/lagerplan.ts';
	import { lagerRahmen, lagerSammlung } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Einstieg ins Lagerprogramm (Block E1) auf der Aktionsseite und im
	 * Leitungsraum: Stand als Zahl und Farbe (grün = alles belegt, ohne
	 * Hinweise), ein Tipp führt zum Raster. Nur für die Leitung eingebunden.
	 */
	let { aktionId, titel }: { aktionId: string; titel: string } = $props();
	const plan = $derived(demo.lagerplaene[aktionId]);
	const stand = $derived(plan ? planStand(plan) : null);
	const hinweise = $derived(
		plan ? lagerPruefen(plan, lagerRahmen(aktionId), lagerSammlung()).length : 0
	);
	const fertig = $derived(!!stand && stand.belegt === stand.alle && hinweise === 0);
</script>

{#if plan && stand}
	<a
		class={['lager-karte', { fertig }]}
		href={resolve('/aktionen/[id]/programm', { id: aktionId })}
	>
		<span class="symbol" aria-hidden="true"><Icon name="calendar-clock" groesse={24} /></span>
		<span class="text">
			<span class="ueber">Lagerprogramm</span>
			<b>{titel}</b>
			<span class="stand">
				{stand.belegt} von {stand.alle} Blöcken geplant{#if hinweise}
					· {hinweise} {hinweise === 1 ? 'Hinweis' : 'Hinweise'}{/if}
			</span>
		</span>
		<Icon name="chevron-right" groesse={18} />
	</a>
{/if}

<style>
	.lager-karte {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border: 1.5px solid var(--warnung-rand);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
	}
	.lager-karte:hover {
		border-color: var(--akzent);
	}
	.lager-karte.fertig {
		border-color: var(--erfolg-rand);
	}
	.symbol {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.fertig .symbol {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.ueber {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.stand {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
