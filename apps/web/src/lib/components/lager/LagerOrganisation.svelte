<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { fade } from 'svelte/transition';
	import DruckStil from '#lib/components/DruckStil.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import LagerAnlegen from '#lib/components/lager/LagerAnlegen.svelte';
	import OrgaDienste from '#lib/components/lager/orga/OrgaDienste.svelte';
	import OrgaDruck from '#lib/components/lager/orga/OrgaDruck.svelte';
	import OrgaEinkauf from '#lib/components/lager/orga/OrgaEinkauf.svelte';
	import OrgaEssen from '#lib/components/lager/orga/OrgaEssen.svelte';
	import OrgaKassa from '#lib/components/lager/orga/OrgaKassa.svelte';
	import OrgaPackliste from '#lib/components/lager/orga/OrgaPackliste.svelte';
	import OrgaTodos from '#lib/components/lager/orga/OrgaTodos.svelte';
	import {
		darfKassaFuehren,
		darfOrgaAendern,
		darfOrgaSehen
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { lagerKuecheLaden, lagerTeamLaden } from '#lib/echt/lager.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';

	// Reiterwechsel blendet weich über; bei „weniger Bewegung“ sofort.
	const still =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	/*
	 * Lager-Organisation (Block E2, 19.12.2026): Essen, Einkauf, Packliste,
	 * To-dos, Dienste und Kassa eines Lagers, nur für die Jungschar-Leitung.
	 * Ändern mit dem Recht „planen“. Keine Kinderdaten: Allergien und
	 * Ernährung nur als Zahlen, Dienste in Kleingruppen ohne Namen.
	 */
	let { aktion }: { aktion: AktionDetail } = $props();

	const aktionsId = $derived(aktion.id);
	const sehen = $derived(darfOrgaSehen());
	const darf = $derived(darfOrgaAendern());
	const orga = $derived(demo.lagerorga[aktion.id]);
	const plan = $derived(demo.lagerplaene[aktion.id] ?? null);

	onMount(() => {
		if (!geraet.echt) return;
		void lagerTeamLaden();
		void lagerKuecheLaden(aktion.id);
	});

	type Reiter = 'essen' | 'einkauf' | 'packliste' | 'todos' | 'dienste' | 'kassa';
	let reiter = $state<Reiter>('essen');
	const REITER: { id: Reiter; label: string }[] = [
		{ id: 'essen', label: 'Essen' },
		{ id: 'einkauf', label: 'Einkauf' },
		{ id: 'packliste', label: 'Packliste' },
		{ id: 'todos', label: 'To-dos' },
		{ id: 'dienste', label: 'Dienste' },
		{ id: 'kassa', label: 'Kassa' }
	];
	// Direkt in einen Bereich (Suche im Leitungsraum): ?bereich=packliste
	onMount(() => {
		const wahl = new URLSearchParams(location.search).get('bereich');
		const r = REITER.find((x) => x.id === wahl);
		if (r) reiter = r.id;
	});

	let druck = $state<'einkauf' | 'packliste' | 'dienste' | 'kassa'>('einkauf');
	async function druckStarten(was: typeof druck) {
		druck = was;
		await tick();
		window.print();
	}
</script>

<svelte:head><title>Lager-Organisation · {aktion.titel} · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve('/aktionen/[id]', { id: aktion.id })}
	text={aktion.titel}
	bezeichnung="Zurück zu {aktion.titel}"
/>

<SeitenKopf ueber={zeitraumText(aktion)} titel="Lager-Organisation" untertitel={aktion.titel}>
	{#snippet aktionen()}
		{#if sehen && orga}
			<MehrMenue
				bezeichnung="Drucken"
				text="Drucken"
				icon="printer"
				symbolSchmal
				eintraege={[
					{ text: 'Einkaufsliste', aktion: () => druckStarten('einkauf') },
					{ text: 'Packliste für die Kinder', aktion: () => druckStarten('packliste') },
					{ text: 'Dienste-Aushang', aktion: () => druckStarten('dienste') },
					{ text: 'Kassabuch', aktion: () => druckStarten('kassa') }
				]}
			/>
		{/if}
	{/snippet}
</SeitenKopf>

{#if !sehen}
	<Leer
		titel="Nur für die Leitung"
		text="Die Lager-Organisation macht die Jungschar-Leitung. Was die Kinder erwartet, steht auf der Seite der Aktion."
	/>
{:else if !orga}
	<Leer titel="Noch keine Lager-Organisation" text="Für dieses Lager gibt es noch nichts.">
		{#snippet aktion()}{#if darf}<LagerAnlegen aktionId={aktionsId} />{/if}{/snippet}
	</Leer>
{:else}
	<div class="kopfzeile">
		<div class="reiter">
			<Umschalter bezeichnung="Bereich" optionen={REITER} bind:wert={reiter} />
		</div>
		{#if plan}
			<a class="querverweis" href={resolve('/aktionen/[id]/programm', { id: aktion.id })}>
				<Icon name="calendar-clock" groesse={16} /> Lagerprogramm
			</a>
		{/if}
	</div>

	{#if !darf}
		<p class="nur-lesen">
			<Icon name="lock" groesse={16} /> Dir fehlt das Recht „planen“: Du siehst alles, ändern kann es
			die übrige Leitung.
		</p>
	{/if}

	<section class="bereich" aria-label={REITER.find((r) => r.id === reiter)?.label}>
		{#key reiter}
			<div class="bereich" in:fade={{ duration: still ? 0 : 200 }}>
				{#if reiter === 'essen'}
					<OrgaEssen aktionId={aktion.id} {orga} {plan} {darf} />
				{:else if reiter === 'einkauf'}
					<OrgaEinkauf aktionId={aktion.id} {orga} {plan} {darf} />
				{:else if reiter === 'packliste'}
					<OrgaPackliste aktionId={aktion.id} {orga} {plan} {darf} />
				{:else if reiter === 'todos'}
					<OrgaTodos aktionId={aktion.id} {orga} {plan} {darf} />
				{:else if reiter === 'dienste'}
					<OrgaDienste aktionId={aktion.id} {orga} {plan} {darf} />
				{:else}
					<OrgaKassa aktionId={aktion.id} {orga} darf={darfKassaFuehren()} />
				{/if}
			</div>
		{/key}
	</section>

	<DruckStil />
	<OrgaDruck was={druck} titel={aktion.titel} aktionId={aktion.id} {orga} {plan} />
{/if}

<style>
	.kopfzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-3);
		margin-bottom: var(--abstand-3);
	}
	.reiter {
		min-width: 0;
		max-width: 100%;
	}
	.querverweis {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font-size: var(--text-mittel);
		font-weight: 700;
		text-decoration: none;
		transition:
			border-color 0.18s ease,
			background-color 0.18s ease;
	}
	.querverweis:hover {
		border-color: var(--akzent);
	}
	.nur-lesen {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		margin: 0 0 var(--abstand-3);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.bereich {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
</style>
