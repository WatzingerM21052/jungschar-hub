<script lang="ts">
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import SeitenReiter, { type Reiter } from '#lib/components/SeitenReiter.svelte';

	/*
	 * „Anmeldungen & Küche“ (Block E2b, 19.12.): ein Menüpunkt, zwei Seiten.
	 * Die Rezeptsammlung gilt für alle Lager und Feste; die Ideenkiste bleibt
	 * für Spiele und Stunden (User 19.12.).
	 */
	let { aktuell }: { aktuell: 'anmeldungen' | 'rezepte' } = $props();
	const seiten: Reiter[] = [
		{
			id: 'anmeldungen',
			titel: 'Anmeldungen',
			kurz: geraet.echt ? 'Wer kommt mit' : 'Wer kommt mit, Küchenübersicht',
			pfad: '/leitung/aktionen',
			icon: 'users',
			ton: 'var(--akzent)'
		},
		{
			id: 'rezepte',
			titel: 'Rezepte',
			kurz: 'Sammlung für Lager und Feste',
			pfad: '/leitung/rezepte',
			icon: 'chef-hat',
			ton: 'var(--erfolg)'
		}
	];
</script>

{#if routeOffen('/leitung/aktionen')}
	<SeitenReiter {seiten} {aktuell} bezeichnung="Anmeldungen und Küche" />
{/if}
