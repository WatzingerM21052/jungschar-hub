<script lang="ts">
	import type { Snippet } from 'svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import type { GruppenBestand } from '#lib/echt/gruppenBestand.svelte.ts';
	import type { Bestand } from '#lib/testraum/kinder.ts';

	/* Lädt noch, nicht erreichbar, keine Gruppe: überall gleich. Sonst der Inhalt. */
	let { bestand, children }: { bestand: GruppenBestand; children: Snippet<[Bestand]> } = $props();
</script>

{#if bestand.absage}
	<div class="karte">
		<p role="alert">{bestand.absage}</p>
		<Knopf onclick={() => void bestand.laden()}>Noch einmal versuchen</Knopf>
	</div>
{/if}
{#if bestand.daten && !bestand.gruppen.length && !bestand.verwaltet}
	<div class="karte">
		<p>
			Hier siehst du die Gruppen, die du leitest. Leitungsrechte gelten nur, wenn du dich mit
			Passkey oder Code einloggst.
		</p>
	</div>
{:else if bestand.daten}
	{@render children(bestand.daten)}
{:else if !bestand.absage}
	<Ladegeruest karten={2} />
{/if}

<style>
	.karte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
</style>
