<script lang="ts">
	import AppInstallieren from '#lib/components/AppInstallieren.svelte';
	import ServerKarte from '#lib/components/ServerKarte.svelte';
	import { geraet } from '#lib/testraum/art.ts';
	import { hatServer } from '#lib/testraum/abgleich.svelte.ts';

	/* Einstellungen, Bereich „App und Gerät“ (24.12.). */
</script>

<div class="karte">
	<h3>App installieren</h3>
	<AppInstallieren />
</div>
{#if hatServer}
	<!-- Testraum am Server (Entscheidung 0005). -->
	<div class="karte">
		<h3>{geraet.echt ? 'Dein Login' : 'Testdaten speichern'}</h3>
		<ServerKarte />
	</div>
{/if}

<style>
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
</style>
