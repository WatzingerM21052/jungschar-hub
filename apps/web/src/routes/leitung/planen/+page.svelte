<script lang="ts">
	import { page } from '$app/state';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import InfosSchicken from '#lib/components/leitung/InfosSchicken.svelte';
	import TerminePlanen from '#lib/components/leitung/TerminePlanen.svelte';

	/*
	 * Bereich „Planen“ (Spez. §1.3): Termine (anlegen, absagen, löschen) und
	 * Infos an die Gruppe (schicken, zurückziehen). „#infos“ wählt den Teil vor.
	 */
	type Teil = 'termine' | 'infos';
	let teil = $state<Teil>(page.url.hash === '#infos' ? 'infos' : 'termine');
</script>

<svelte:head><title>Planen · Leitungsraum · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	archiv={teil === 'infos' ? 'infos' : 'termine'}
	titel="Planen"
	untertitel="Termine und Infos erscheinen sofort bei den Familien der Gruppe."
/>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Teil der Planung"
		optionen={[
			{ id: 'termine', label: 'Termine' },
			{ id: 'infos', label: 'Infos an die Gruppe' }
		]}
		bind:wert={teil}
	/>
</div>

{#if teil === 'termine'}
	<TerminePlanen />
{:else}
	<InfosSchicken />
{/if}

<style>
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
</style>
