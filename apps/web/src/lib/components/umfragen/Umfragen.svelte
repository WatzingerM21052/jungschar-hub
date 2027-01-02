<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import {
		darfFragen,
		meineUmfragen,
		offeneUmfragen,
		umfragenLaden
	} from '#lib/demo/umfragen.svelte.ts';
	import UmfrageDialog from './UmfrageDialog.svelte';
	import UmfrageKarte from './UmfrageKarte.svelte';

	/* Umfragen (Entscheidung 0052) auf „Neuigkeiten“, mit `nurOffene` auf der Startseite. */
	let { nurOffene = false }: { nurOffene?: boolean } = $props();
	onMount(() => void umfragenLaden());

	// Auf der Startseite bleibt eine Umfrage nach der Stimme stehen, damit man das Ergebnis sieht.
	const gezeigt = new SvelteSet<string>();
	$effect(() => {
		if (nurOffene) for (const u of offeneUmfragen()) gezeigt.add(u.id);
	});
	const liste = $derived(
		nurOffene ? meineUmfragen().filter((u) => u.bekommt && gezeigt.has(u.id)) : meineUmfragen()
	);
	const fragen = $derived(!nurOffene && darfFragen());
	let neu = $state(false);
</script>

{#if liste.length || fragen}
	<section aria-label="Umfragen" class:frei={!nurOffene}>
		{#if fragen}
			<div>
				<Knopf onclick={() => (neu = true)}
					><Icon name="list-checks" groesse={18} />Neue Umfrage</Knopf
				>
			</div>
			<UmfrageDialog bind:offen={neu} />
		{/if}
		{#each liste as u (u.id)}<UmfrageKarte umfrage={u} />{/each}
	</section>
{/if}

<style>
	section {
		display: grid;
		gap: var(--abstand-3);
	}
	.frei {
		margin-bottom: var(--abstand-4);
	}
</style>
