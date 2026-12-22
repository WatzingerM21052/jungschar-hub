<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { todoGruppe } from '#lib/demo/lagerorga.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	/*
	 * Einstieg in die Lager-Organisation (Block E2) neben dem Lagerprogramm:
	 * offene To-dos als Zahl, rot umrandet, solange etwas überfällig ist.
	 */
	let { aktionId, titel }: { aktionId: string; titel: string } = $props();
	const orga = $derived(demo.lagerorga[aktionId]);
	const heute = demoStichtag(tagSchluessel(new Date()));
	const offen = $derived(orga ? orga.todos.filter((t) => !t.erledigt).length : 0);
	const ueberfaellig = $derived(
		orga ? orga.todos.filter((t) => todoGruppe(t, heute) === 'ueberfaellig').length : 0
	);
	const fertig = $derived(ueberfaellig === 0);
</script>

{#if orga}
	<a
		class={['lager-karte', { fertig }]}
		href={resolve('/aktionen/[id]/organisation', { id: aktionId })}
	>
		<span class="symbol" aria-hidden="true"><Icon name="clipboard-list" groesse={22} /></span>
		<span class="text">
			<span class="ueber">Lager-Organisation</span>
			<b>{titel}</b>
			<span class="stand">
				{offen}
				{offen === 1 ? 'To-do' : 'To-dos'} offen{#if ueberfaellig}
					· {ueberfaellig} überfällig{/if}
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
