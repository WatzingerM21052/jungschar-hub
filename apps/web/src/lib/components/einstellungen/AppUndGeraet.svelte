<script lang="ts">
	import AppInstallieren from '#lib/components/AppInstallieren.svelte';
	import ServerKarte from '#lib/components/ServerKarte.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { neuheitenZeigen } from '#lib/neuInDerApp.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { hatServer } from '#lib/testraum/abgleich.svelte.ts';

	/* Einstellungen, Bereich „App und Gerät“ (24.12.). */
</script>

<button type="button" class="neu" aria-haspopup="dialog" onclick={() => neuheitenZeigen(true)}>
	<Icon name="sparkles" groesse={20} />
	<span>Neu in der App</span>
	<Icon name="chevron-right" groesse={18} />
</button>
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
	.neu {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 56px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-align: left;
		cursor: pointer;
	}
	.neu span {
		flex: 1;
	}
	.neu > :global(svg) {
		color: var(--akzent);
	}
	.neu:hover {
		border-color: var(--akzent);
	}
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
</style>
